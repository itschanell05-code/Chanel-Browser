'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
function parseIni(buf){const text=buf[0]===255&&buf[1]===254?buf.subarray(2).toString('utf16le'):buf.toString('utf8');let section='',updates='unknown',logs=[];
 for(const line of text.split(/\r?\n/)){const m=line.match(/^\[([^\]]+)\]$/);if(m){section=m[1].toLowerCase();continue;}const eq=line.indexOf('=');if(eq<0)continue;const k=line.slice(0,eq),v=line.slice(eq+1);
 if(section==='settings'&&k.toLowerCase()==='updatesinterval')updates=v.trim().toLowerCase()==='never'?'disabled':'configured';
 if(section!=='calls'||!/^\d+$/.test(k))continue;const a=v.split(';');if(a.length!==6||!/^[012]$/.test(a[2])||!/^\d{10}$/.test(a[3])||!/^\d{1,8}$/.test(a[4]))continue;const n=a[0].replace(/\D/g,'');if(n.length>=4)logs.push({number:'•••• '+n.slice(-4),timestamp:Number(a[3])*1000,duration:Number(a[4])});}
 return {updates,logs:logs.sort((a,b)=>b.timestamp-a.timestamp).slice(0,12)};}
// Local-only call history evidence. Never expose raw numbers or INI data over IPC.
function historyRows(buf){
 if(!Buffer.isBuffer(buf)||buf.length>2*1024*1024)return [];
 const text=buf[0]===255&&buf[1]===254?buf.subarray(2).toString('utf16le'):buf.toString('utf8').replace(/^\uFEFF/,'');
 let section='',rows=[];
 for(const line of text.split(/\r?\n/)){
  const h=line.match(/^\s*\[([^\]]+)\]\s*$/);if(h){section=h[1].toLowerCase();continue;}
  if(section!=='calls')continue;
  const m=line.match(/^(\d+)=(.*)$/);if(!m)continue;
  const a=m[2].split(';');if(a.length!==6||!/^[012]$/.test(a[2])||!/^\d{10}$/.test(a[3])||!/^\d{1,8}$/.test(a[4]))continue;
  const user=a[0].trim().match(/^(?:sips?:)?(\+?[0-9]{6,15})(?:@[^;\s]+)?$/i);
  if(!user)continue;
  rows.push({number:user[1].replace(/^\+/,''),timestamp:Number(a[3])*1000,duration:Number(a[4]),terminal:/^(?:call ended|ended|disconnected|declined|busy here|request terminated|cancelled|canceled|temporarily unavailable|no answer)(?:\b|$)/i.test(a[5].trim())});
 }
 return rows;
}
function historyFinished(before,after,number,since,now=Date.now()){
 if(!Array.isArray(before)||!Array.isArray(after)||!Number.isFinite(since)||since<=0||typeof number!=='string'||!/^\+?[0-9]{6,15}$/.test(number))return false;
 const digits=number.replace(/^\+/,'');
 return after.some(r=>{
  if(r.number!==digits||r.timestamp<since-3000||r.timestamp>now+1000||r.duration<0||r.timestamp+r.duration*1000>now+2000)return false;
  const old=before.filter(x=>x.number===r.number&&x.timestamp===r.timestamp);
  if(old.some(x=>x.duration===r.duration&&x.terminal===r.terminal))return false;
  // The engine writes duration on disconnect. Zero-duration calls need explicit terminal info.
  return (r.duration>0||r.terminal)&&(!old.length||old.every(x=>x.duration<r.duration||!x.terminal&&r.terminal));
 });
}
const sipHooks=Object.freeze({cmdOutgoingCall:'ChanelSipEventOutgoing',cmdIncomingCall:'ChanelSipEventIncoming',cmdCallRing:'ChanelSipEventRing',cmdCallStart:'ChanelSipEventStart',cmdCallEnd:'ChanelSipEventEnd'});
function configureHookIni(buf,dir){
 if(!Buffer.isBuffer(buf)||buf.length>2*1024*1024)return null;
 const bom=buf[0]===255&&buf[1]===254?2:buf[0]===239&&buf[1]===187&&buf[2]===191?3:0,enc=bom===2?'utf16le':'utf8';
 const raw=buf.subarray(bom).toString(enc);if(raw.includes('\0')||raw.includes('\uFFFD'))return null;
 let section='',settings=0;const seen=new Set(),lines=[];
 for(const line of raw.split(/\r?\n/)){
  const h=line.match(/^\s*\[([^\]]+)\]\s*$/);if(h){section=h[1].toLowerCase();if(section==='settings')settings++;lines.push(line);continue;}
  const m=section==='settings'&&line.match(/^\s*(\w+)\s*=(.*)$/);
  const key=m&&Object.keys(sipHooks).find(x=>x.toLowerCase()===m[1].toLowerCase());
  if(!key){lines.push(line);continue;}if(seen.has(key))return null;seen.add(key);
  const exe=path.join(dir,sipHooks[key]+'.exe');if(m[2].trim()&&m[2].trim()!==exe)return null;lines.push(key+'='+exe);
 }
 if(settings!==1)return null;
 // Older profile INIs may omit unused command keys entirely. Add only absent keys,
 // without replacing any non-empty third-party command or modifying account settings.
 const missing=Object.keys(sipHooks).filter(k=>!seen.has(k));
 if(missing.length){const i=lines.findIndex(line=>/^\s*\[Settings\]\s*$/i.test(line));if(i<0)return null;lines.splice(i+1,0,...missing.map(k=>k+'='+path.join(dir,sipHooks[k]+'.exe')));}
 return Buffer.concat([buf.subarray(0,bom),Buffer.from(lines.join(raw.includes('\r\n')?'\r\n':'\n'),enc)]);
}
let startingEngine=false,resettingAccount=false;
function withoutAccounts(buf){
 if(!Buffer.isBuffer(buf)||buf.length>2*1024*1024)throw Error('INI no válido');
 const utf16=buf[0]===255&&buf[1]===254,utf8bom=buf[0]===239&&buf[1]===187&&buf[2]===191;
 const bom=utf16?2:utf8bom?3:0,encoding=utf16?'utf16le':'utf8',raw=buf.subarray(bom).toString(encoding);
 if(raw.includes('\0')||raw.includes('\uFFFD'))throw Error('Codificación INI no reconocida');
 let section='',settings=0,accountId=0;const lines=[];
 for(const line of raw.split(/\r?\n/)){
  const header=line.match(/^\s*\[([^\]]+)\]\s*$/);
  if(header){section=header[1].trim().toLowerCase();if(section==='settings')settings++;if(/^account\d*$/i.test(section))continue;lines.push(line);continue;}
  if(/^account\d*$/i.test(section))continue;
  if(section==='settings'&&/^\s*accountId\s*=/i.test(line)){if(++accountId===1)lines.push('accountId=0');continue;}
  if(section==='settings'&&/^\s*lastCallNumber\s*=/i.test(line)){lines.push('lastCallNumber=');continue;}
  lines.push(line);
 }
 if(settings!==1||accountId!==1)throw Error('Configuración de cuenta no reconocida');
 return Buffer.concat([buf.subarray(0,bom),Buffer.from(lines.join(raw.includes('\r\n')?'\r\n':'\n'),encoding)]);
}

function hasAccountBytes(b){try{if(!Buffer.isBuffer(b))return false;if(b.length>2*1024*1024)return false;const t=b[0]===255&&b[1]===254?b.subarray(2).toString('utf16le'):b.toString('utf8');const settings=t.match(/\[Settings\]([\s\S]*?)(?=\n\[|$)/i)?.[1]||'';const id=settings.match(/^accountId=(\d+)\s*$/mi)?.[1];return !!id&&Number(id)>0&&new RegExp('^\\[Account'+id+'\\]\\s*$','mi').test(t);}catch{return false;}}
function hasAccount(file){try{return hasAccountBytes(fs.readFileSync(file));}catch{return false;}}
function createBridge({file,isAdmin,dialog,host,bundledDir='',platform=process.platform}){
 const {stageEngine,verifyRuntime,verifyRuntimeAsync,roseManifest,verifyClean}=require('./phone-bundle');
 const dest=path.join(path.dirname(file),'InfinitySip-native'),roseDest=path.join(path.dirname(file),'ChanelSip-native');
 let backgroundWanted=true,backgroundRetryAt=0,configurationSeen=false;
 function selection(){try{return JSON.parse(fs.readFileSync(file,'utf8'))||{};}catch{return {};}}
 function saveSelection(v){invalidateDisplay();fs.mkdirSync(path.dirname(file),{recursive:true});const temp=file+'.'+process.pid+'.tmp';try{fs.writeFileSync(temp,JSON.stringify(v),{flag:'wx'});fs.renameSync(temp,file);}finally{fs.rmSync(temp,{force:true});}}
 function saveExe(x,mode='linked'){saveSelection({exe:x,mode});return x;}
 function exe(){try{const x=selection().exe;return typeof x==='string'&&path.isAbsolute(x)&&path.basename(x).toLowerCase()==='infinitysip.exe'&&verifyRuntime(path.dirname(x))?x:'';}catch{return '';}}
 let passiveTask=null;async function passiveExe(){if(passiveTask)return passiveTask;const task=(async()=>{const s=selection(),x=s.exe;if(s.mode==='unlinked')return '';if(typeof x==='string'&&path.isAbsolute(x)&&path.basename(x).toLowerCase()==='infinitysip.exe'&&await verifyRuntimeAsync(path.dirname(x))){const current=selection();return current.exe===x&&current.mode===s.mode?x:'';}if(selection().exe!==x||selection().mode!==s.mode)return '';return ensurePortable();})();passiveTask=task;try{return await task;}finally{if(passiveTask===task)passiveTask=null;}}
 async function historySnapshotAsync(){
  const x=await passiveExe();if(!x||selection().mode!=='bundled')return null;
  try{const ini=path.join(path.dirname(x),'InfinitySip.ini');if((await fs.promises.stat(ini)).size>2*1024*1024)return null;const bytes=await fs.promises.readFile(ini);return bytes.length<=2*1024*1024?historyRows(bytes):null;}catch{return null;}
 }
 function historySnapshot(){const x=exe();if(!x||selection().mode!=='bundled')return null;try{const ini=path.join(path.dirname(x),'InfinitySip.ini');if(fs.statSync(ini).size>2*1024*1024)return null;return historyRows(fs.readFileSync(ini));}catch{return null;}}
 function state(){const x=ensurePortable();let data={updates:'unknown',logs:[]};if(x){try{const ini=path.join(path.dirname(x),'InfinitySip.ini');if(fs.statSync(ini).size<=2*1024*1024)data=parseIni(fs.readFileSync(ini));}catch{}}const mode=selection().mode||'linked';return {configured:!!x,accountConfigured:!!x&&hasAccount(path.join(path.dirname(x),'InfinitySip.ini')),selection:mode,bundled:!!bundledDir&&fs.existsSync(path.join(bundledDir,'InfinitySip.exe')),admin:!!isAdmin(),windows:platform==='win32',...data};}
 // Presentation snapshots are read-only. Never used to authorize native actions.
 let displayCache=null,displayAt=0,displayTask=null,displayGeneration=0;
 function invalidateDisplay(){displayGeneration++;displayCache=null;displayAt=0;}
 async function presentationState(force=false){
  if(!force&&displayCache&&Date.now()-displayAt<4000)return {...displayCache,admin:!!isAdmin()};
  if(displayTask)return displayTask;
  const generation=displayGeneration;
  const task=(async()=>{const x=await passiveExe();let data={updates:'unknown',logs:[]},accountConfigured=false;
   if(x){const ini=path.join(path.dirname(x),'InfinitySip.ini');try{if((await fs.promises.stat(ini)).size<=2*1024*1024){const bytes=await fs.promises.readFile(ini);if(bytes.length<=2*1024*1024){data=parseIni(bytes);accountConfigured=hasAccountBytes(bytes);}}}catch{}}
   const result={configured:!!x,accountConfigured,selection:selection().mode||'linked',bundled:!!bundledDir&&fs.existsSync(path.join(bundledDir,'InfinitySip.exe')),admin:!!isAdmin(),windows:platform==='win32',...data};
   if(generation===displayGeneration){displayCache=result;displayAt=Date.now();}return result;
  })();displayTask=task;try{return await task;}finally{if(displayTask===task)displayTask=null;}
 }
 function ensurePortable(){const old=exe();if(old||platform!=='win32'||selection().mode==='unlinked')return old;try{if(fs.existsSync(file)&&selection().mode!=='bundled'&&selection().exe&&fs.existsSync(selection().exe))return '';if(fs.existsSync(roseDest)){return verifyRuntime(roseDest)?saveExe(path.join(roseDest,'InfinitySip.exe'),'bundled'):'';}if(fs.existsSync(dest)){return verifyRuntime(dest)?saveExe(path.join(dest,'InfinitySip.exe')):'';}if(bundledDir&&fs.existsSync(path.join(bundledDir,'InfinitySip.exe')))return saveExe(stageEngine(bundledDir,roseDest),'bundled');}catch{}return '';}
 async function configure(){if(platform!=='win32'||!isAdmin())return false;const r=await dialog.showOpenDialog(host,{title:'Seleccionar InfinitySip autorizado',properties:['openFile'],filters:[{name:'InfinitySip',extensions:['exe']}]});const x=r.filePaths?.[0];if(r.canceled||!isAdmin()||!x||!path.isAbsolute(x)||path.basename(x).toLowerCase()!=='infinitysip.exe'||!verifyRuntime(path.dirname(x)))return false;const ok=await dialog.showMessageBox(host,{type:'warning',message:'¿Vincular esta instalación local autorizada?',detail:'No se copiarán credenciales ni archivos del programa al navegador.',buttons:['Cancelar','Vincular'],defaultId:0,cancelId:0});if(ok.response!==1||!isAdmin()||!verifyRuntime(path.dirname(x)))return false;saveExe(x);return true;}
 function installEventHooks(x){
  if(selection().mode!=='bundled'||!verifyRuntime(path.dirname(x),roseManifest))return false;
  const dir=path.dirname(x),ini=path.join(dir,'InfinitySip.ini');if(fs.realpathSync(ini)!==path.join(fs.realpathSync(dir),'InfinitySip.ini'))return false;
  const before=fs.readFileSync(ini),after=configureHookIni(before,dir);if(!after)return false;
  const bytes=fs.readFileSync(helper);
  for(const name of Object.values(sipHooks)){const dest=path.join(dir,name+'.exe');if(fs.existsSync(dest)&&fs.realpathSync(dest)!==path.join(fs.realpathSync(dir),name+'.exe'))return false;const temp=dest+'.'+process.pid+'.tmp';try{fs.writeFileSync(temp,bytes,{flag:'wx'});fs.renameSync(temp,dest);}finally{fs.rmSync(temp,{force:true});}}
  if(!before.equals(after)){const temp=ini+'.'+process.pid+'.hooks.tmp';try{fs.writeFileSync(temp,after,{flag:'wx'});if(!fs.readFileSync(ini).equals(before))return false;fs.renameSync(temp,ini);}finally{fs.rmSync(temp,{force:true});}}
  return true;
 }
 async function launch(minimized=false){const x=ensurePortable();if(platform!=='win32'||startingEngine||resettingAccount||selection().mode==='unlinked'||minimized&&!x)return false;if(minimized&&!hasAccount(path.join(path.dirname(x),'InfinitySip.ini')))return false;startingEngine=true;try{const probe=await controlRaw('probe');if(probe.reason!=='probe')return false;if(probe.processCount>0){if(minimized)return false;let n=await controlRaw('state');if(n.reason==='identify-panel')n=await controlRaw('identify');if(!n.available)return false;let approval=0;if(n.external){if(!await confirmExternal())return false;approval=n.pid;}return (await controlRaw('show',approval)).actionOk===true;}if(!x)return false;if(selection().mode==='bundled'){try{installEventHooks(x);}catch{}}return await new Promise(resolve=>{try{const p=spawn(x,minimized?['/minimized']:[],{cwd:path.dirname(x),shell:false,detached:true,stdio:'ignore'});p.once('error',()=>resolve(false));p.once('spawn',()=>{p.unref();resolve(true);});}catch{resolve(false);}});}finally{startingEngine=false;}}
 async function native(){backgroundWanted=false;configurationSeen=false;const ok=await launch(false);if(!ok){backgroundWanted=true;configurationSeen=false;}return ok;}
 async function startBackground(){const x=ensurePortable();if(!x||!hasAccount(path.join(path.dirname(x),'InfinitySip.ini'))||selection().mode==='unlinked')return false;backgroundWanted=true;configurationSeen=false;backgroundRetryAt=0;const started=await launch(true);for(let i=0;i<(started?5:1);i++){if(started)await new Promise(resolve=>setTimeout(resolve,650));const n=await control('state');if(n.available)return true;if(n.reason==='ambiguous')break;}return started;}
 async function unlink(){if(platform!=='win32'||!exe())return false;const ok=await dialog.showMessageBox(host,{type:'question',message:'¿Desvincular el teléfono actual?',detail:'Solo se elimina la asociación con Chanel Browser. No se borran cuentas ni archivos, no se cierra el SIP y no se corta ninguna llamada. Para cambiar de motor, termina la llamada y sal del SIP anterior desde su bandeja.',buttons:['Cancelar','Desvincular'],defaultId:0,cancelId:0});if(ok.response!==1)return false;saveSelection({mode:'unlinked'});return true;}
 async function useBundled(){if(platform!=='win32'||!bundledDir)return false;const probe=await controlRaw('probe');if(probe.reason!=='probe'||probe.processCount!==0)return false;const chosenDir=fs.existsSync(roseDest)?roseDest:verifyRuntime(dest,roseManifest)?dest:roseDest;const existing=fs.existsSync(chosenDir);if(existing&&!verifyRuntime(chosenDir,roseManifest))return false;if(!existing&&!verifyClean(bundledDir,roseManifest))return false;const ok=await dialog.showMessageBox(host,{type:'question',message:'¿Usar Chanel SIP incluido?',detail:existing?'Se volverá a usar la copia local de Chanel SIP, conservando su cuenta.':'Se preparará Chanel SIP con una configuración limpia. Configura tu cuenta original una sola vez. El teléfono anterior y sus datos no se modificarán.',buttons:['Cancelar','Usar Chanel SIP'],defaultId:0,cancelId:0});if(ok.response!==1)return false;const check=await controlRaw('probe');if(check.reason!=='probe'||check.processCount!==0)return false;const x=existing?path.join(chosenDir,'InfinitySip.exe'):stageEngine(bundledDir,roseDest,roseManifest);saveExe(x,'bundled');return true;}
 async function activate(){if(platform!=='win32'||!isAdmin()||!bundledDir||exe())return false;
 const dest=path.join(path.dirname(file),'InfinitySip-native');
 if(fs.existsSync(dest))return false;const ok=await dialog.showMessageBox(host,{type:'question',message:'¿Activar el motor InfinitySip incluido?',detail:'Se prepara una instalación local sin cuentas ni historial. Si ya tienes InfinitySip configurado, cancela y vincula la instalación existente para conservar tus datos.',buttons:['Cancelar','Activar'],defaultId:0,cancelId:0});if(ok.response!==1||!isAdmin()||exe())return false;
 const x=stageEngine(bundledDir,dest);fs.writeFileSync(file,JSON.stringify({exe:x}));return true;}
 async function importClean(){if(platform!=='win32'||ensurePortable()||fs.existsSync(file))return false;if(fs.existsSync(dest))return false;
 const result=await dialog.showOpenDialog(host,{title:'Seleccionar la carpeta InfinitySip del ZIP limpio',properties:['openDirectory']});if(result.canceled||ensurePortable()||fs.existsSync(file))return false;
 const source=result.filePaths?.[0];if(!source)return false;
 const ok=await dialog.showMessageBox(host,{type:'question',message:'¿Instalar InfinitySip original sin cuentas ni historial?',detail:'Se comprobarán los 19 archivos mediante SHA-256. No se sustituye una instalación existente.',buttons:['Cancelar','Instalar'],defaultId:0,cancelId:0});
 if(ok.response!==1||ensurePortable()||fs.existsSync(file))return false;
 saveExe(stageEngine(source,dest));return true;}
 const helper=process.resourcesPath&&fs.existsSync(path.join(process.resourcesPath,'app.asar.unpacked','app','native','ChanelPhoneNative.exe'))?path.join(process.resourcesPath,'app.asar.unpacked','app','native','ChanelPhoneNative.exe'):path.join(__dirname,'native','ChanelPhoneNative.exe');
 const controlRaw=require('./phone-native').createNative({getExe:async action=>action==='state'?(await passiveExe()||path.join(dest,'InfinitySip.exe')):(exe()||path.join(dest,'InfinitySip.exe')),targetOnly:()=>selection().mode==='bundled',helper,platform});
 let stateTask=null,stateApproval=0;
 async function control(action='state',approval=0,number=''){
  if(action==='state'){if(stateTask){if(stateApproval===approval)return stateTask;await stateTask.catch(()=>{});return control(action,approval,number);}const task=controlImpl(action,approval,number);stateTask=task;stateApproval=approval;try{return await task;}finally{if(stateTask===task)stateTask=null;}}
  if(stateTask)await stateTask.catch(()=>{});invalidateDisplay();return controlImpl(action,approval,number);
 }
 async function controlImpl(action='state',approval=0,number=''){
  if(selection().mode==='unlinked')return {available:false,reason:'unlinked'};
  if(startingEngine&&action==='state')return {available:false,reason:'unavailable'};
  if(action!=='state')ensurePortable();const n=await controlRaw(action,approval,number);
  if(n.available&&!n.external&&selection().mode==='bundled'&&['state','hangup','dial','identify'].includes(action)){
   // Never resume tray mode just because ShowWindowAsync has not completed yet.
   // Resume only after the configuration window has actually appeared and the user closes it.
   if(!backgroundWanted){
    if(n.windowVisible||n.configurationOpen)configurationSeen=true;
    else if(configurationSeen){backgroundWanted=true;configurationSeen=false;}
   }
   const accountReady=backgroundWanted&&n.windowVisible&&!n.configurationOpen&&hasAccount(path.join(path.dirname((action==='state'?await passiveExe():exe())||path.join(dest,'InfinitySip.exe')),'InfinitySip.ini'));
   if(backgroundWanted&&accountReady&&n.windowVisible&&!n.configurationOpen&&Date.now()>=backgroundRetryAt){
    backgroundRetryAt=Date.now()+1500;
    const hidden=await controlRaw('background',approval);
    if(hidden.available)return {...n,windowVisible:hidden.windowVisible,backgroundOk:hidden.backgroundOk,foregroundNative:hidden.foregroundNative};
   }
  }
  return n;
 }
 async function resetAccount(){
  if(platform!=='win32'||resettingAccount||startingEngine||selection().mode!=='bundled')return 'unavailable';
  const x=exe();if(!x||!verifyRuntime(path.dirname(x),roseManifest))return 'unavailable';
  const dir=path.dirname(x);if(![roseDest,dest].some(d=>path.resolve(d)===path.resolve(dir)))return 'unavailable';
  const ini=path.join(dir,'InfinitySip.ini');
  if(!hasAccount(ini))return 'unavailable';
  resettingAccount=true;
  try{
   const check=await controlRaw('probe');if(check.reason!=='probe'||check.processCount!==0)return 'running';
   const r=await dialog.showMessageBox(host,{type:'warning',title:'Eliminar cuenta SIP',message:'¿Eliminar las cuentas SIP de Chanel SIP?',detail:'Se borrarán los datos de acceso de la copia local incluida. El historial, los contactos y los ajustes de audio se conservarán. No se podrá recuperar la contraseña desde el navegador.',buttons:['Cancelar','Eliminar cuenta'],defaultId:0,cancelId:0});
   if(r.response!==1)return 'cancelled';
   if(exe()!==x||selection().mode!=='bundled'||!verifyRuntime(dir,roseManifest)||fs.realpathSync(ini)!==path.join(fs.realpathSync(dir),'InfinitySip.ini'))return 'unavailable';
   const before=fs.readFileSync(ini),after=withoutAccounts(before);
   const checkAgain=await controlRaw('probe');if(checkAgain.reason!=='probe'||checkAgain.processCount!==0||!fs.readFileSync(ini).equals(before))return 'running';
   const temp=ini+'.'+process.pid+'.reset.tmp';
   try{fs.writeFileSync(temp,after,{flag:'wx'});fs.renameSync(temp,ini);}finally{fs.rmSync(temp,{force:true});}
   return 'done';
  }finally{resettingAccount=false;}
 }
 async function confirmExternal(){const r=await dialog.showMessageBox(host,{type:'question',message:'¿Controlar el InfinitySip original que está abierto?',detail:'Hay otra copia verificada del teléfono en esta sesión de Windows. Confirma que corresponde a tu llamada. No se cambiarán cuentas ni servidores.',buttons:['Cancelar','Usar teléfono abierto'],defaultId:0,cancelId:0});return r.response===1;}
 return {state,presentationState,configure,native,startBackground,activate,importClean,control,confirmExternal,unlink,useBundled,resetAccount,historySnapshot,historySnapshotAsync};
}
module.exports={parseIni,createBridge,hasAccount,withoutAccounts,historyRows,historyFinished,configureHookIni,sipHooks};