'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
function parseIni(buf){const text=buf[0]===255&&buf[1]===254?buf.subarray(2).toString('utf16le'):buf.toString('utf8');let section='',updates='unknown',logs=[];
 for(const line of text.split(/\r?\n/)){const m=line.match(/^\[([^\]]+)\]$/);if(m){section=m[1].toLowerCase();continue;}const eq=line.indexOf('=');if(eq<0)continue;const k=line.slice(0,eq),v=line.slice(eq+1);
 if(section==='settings'&&k.toLowerCase()==='updatesinterval')updates=v.trim().toLowerCase()==='never'?'disabled':'configured';
 if(section!=='calls'||!/^\d+$/.test(k))continue;const a=v.split(';');if(a.length!==6||!/^[012]$/.test(a[2])||!/^\d{10}$/.test(a[3])||!/^\d{1,8}$/.test(a[4]))continue;const n=a[0].replace(/\D/g,'');if(n.length>=4)logs.push({number:'•••• '+n.slice(-4),timestamp:Number(a[3])*1000,duration:Number(a[4])});}
 return {updates,logs:logs.sort((a,b)=>b.timestamp-a.timestamp).slice(0,12)};}
function createBridge({file,isAdmin,dialog,host,bundledDir='',platform=process.platform}){
 const {stageEngine,verifyRuntime}=require('./phone-bundle');
 function exe(){try{const x=JSON.parse(fs.readFileSync(file,'utf8')).exe;return typeof x==='string'&&path.isAbsolute(x)&&path.basename(x).toLowerCase()==='infinitysip.exe'&&verifyRuntime(path.dirname(x))?x:'';}catch{return '';}}
 function state(){const x=exe();let data={updates:'unknown',logs:[]};if(x){try{const ini=path.join(path.dirname(x),'InfinitySip.ini');if(fs.statSync(ini).size<=2*1024*1024)data=parseIni(fs.readFileSync(ini));}catch{}}return {configured:!!x,bundled:!!bundledDir&&fs.existsSync(path.join(bundledDir,'InfinitySip.exe')),admin:!!isAdmin(),windows:platform==='win32',...data};}
 async function configure(){if(platform!=='win32'||!isAdmin())return false;const r=await dialog.showOpenDialog(host,{title:'Seleccionar InfinitySip autorizado',properties:['openFile'],filters:[{name:'InfinitySip',extensions:['exe']}]});const x=r.filePaths?.[0];if(r.canceled||!isAdmin()||!x||!path.isAbsolute(x)||path.basename(x).toLowerCase()!=='infinitysip.exe'||!verifyRuntime(path.dirname(x)))return false;const ok=await dialog.showMessageBox(host,{type:'warning',message:'¿Vincular esta instalación local autorizada?',detail:'No se copiarán credenciales ni archivos del programa al navegador.',buttons:['Cancelar','Vincular'],defaultId:0,cancelId:0});if(ok.response!==1||!isAdmin()||!verifyRuntime(path.dirname(x)))return false;fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify({exe:x}));return true;}
 async function native(){const x=exe();if(!x||platform!=='win32')return false;return new Promise(resolve=>{try{const p=spawn(x,[],{cwd:path.dirname(x),shell:false,detached:true,stdio:'ignore'});p.once('error',()=>resolve(false));p.once('spawn',()=>{p.unref();resolve(true);});}catch{resolve(false);}});}
 async function activate(){if(platform!=='win32'||!isAdmin()||!bundledDir||exe())return false;
 const dest=path.join(path.dirname(file),'InfinitySip-native');
 if(fs.existsSync(dest))return false;const ok=await dialog.showMessageBox(host,{type:'question',message:'¿Activar el motor InfinitySip incluido?',detail:'Se prepara una instalación local sin cuentas ni historial. Si ya tienes InfinitySip configurado, cancela y vincula la instalación existente para conservar tus datos.',buttons:['Cancelar','Activar'],defaultId:0,cancelId:0});if(ok.response!==1||!isAdmin()||exe())return false;
 const x=stageEngine(bundledDir,dest);fs.writeFileSync(file,JSON.stringify({exe:x}));return true;}
 async function importClean(){if(platform!=='win32'||!isAdmin()||exe())return false;
 const dest=path.join(path.dirname(file),'InfinitySip-native');if(fs.existsSync(dest))return false;
 const result=await dialog.showOpenDialog(host,{title:'Seleccionar la carpeta InfinitySip del ZIP limpio',properties:['openDirectory']});if(result.canceled||!isAdmin()||exe())return false;
 const source=result.filePaths?.[0];if(!source)return false;
 const ok=await dialog.showMessageBox(host,{type:'question',message:'¿Instalar InfinitySip original sin cuentas ni historial?',detail:'Se comprobarán los 19 archivos mediante SHA-256. No se sustituye una instalación existente.',buttons:['Cancelar','Instalar'],defaultId:0,cancelId:0});
 if(ok.response!==1||!isAdmin()||exe())return false;
 const x=stageEngine(source,dest);fs.writeFileSync(file,JSON.stringify({exe:x}));return true;}
 return {state,configure,native,activate,importClean};
}
module.exports={parseIni,createBridge};