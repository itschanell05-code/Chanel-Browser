'use strict';
const {newer}=require('./version-feed');
function createUpdates({app,updater,onChange,confirm,save,readVersion=null,interval=120000,fast=false}){
 let state={phase:'idle',version:app.getVersion(),target:'',percent:0,message:'',lastChecked:0,fast},timer=null,busy=false,installing=false,checking=false,lastAttempt=0,polling=false,lastPoll=0,nextPoll=0,lastConfirmedAttempt=0,attemptedVersion='',failures=0,announced='',manualPending=false;
 function set(x){if(Object.keys(x).every(k=>state[k]===x[k]))return;state={...state,...x};onChange({...state});}
 updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;updater.allowDowngrade=false;updater.requestHeaders={...(updater.requestHeaders||{}),'Cache-Control':'no-cache','Pragma':'no-cache'};
 updater.on('checking-for-update',()=>{if(state.phase!=='available')set({phase:'checking',message:'Buscando actualizaciones…'});});
 updater.on('update-available',i=>{if(pending()&&newer(announced,i.version)){waiting();return;}set({phase:'available',target:i.version,message:'Nueva versión disponible',percent:0});});
 function pending(){return newer(announced,state.version);}
 function waiting(){set({phase:'pending',target:announced,message:'Nueva versión publicada. Verificando el instalador…',percent:0});}
 updater.on('update-not-available',()=>{if(pending())waiting();else set({phase:'current',message:'El navegador está actualizado',target:''});});
 updater.on('download-progress',p=>set({phase:'downloading',percent:Math.round(p.percent),message:'Descargando. Se reiniciará al finalizar.'}));
 updater.on('update-downloaded',i=>set({phase:'ready',target:i.version,percent:100,message:'Actualización lista para instalar'}));
 updater.on('error',()=>{installing=false;if(checking&&pending()){waiting();return;}if(checking&&state.phase==='available')return;set({phase:'error',message:'No fue posible completar la actualización. Reintenta.'});});
 async function verify(){if(busy||installing||['downloading','ready','installing'].includes(state.phase))return false; if(!app.isPackaged){set({phase:'error',message:'Instala la versión oficial para buscar actualizaciones.'});return;}busy=true;checking=true;lastAttempt=Date.now();try{await updater.checkForUpdates();set({lastChecked:Date.now()});return true;}catch{if(pending())waiting();else if(state.phase!=='available')set({phase:'error',message:'No se pudo buscar actualizaciones. Reintenta.'});}finally{checking=false;busy=false;}}
 let preparing=false;async function download(){if(preparing||installing||!['available','pending'].includes(state.phase))return;if(busy||polling){manualPending=true;return;}preparing=true;try{if(readVersion)await poll(true);if(state.phase!=='available'||!await verify()||state.phase!=='available'){return;}}finally{preparing=false;}if(busy||installing)return;busy=true;set({phase:'downloading',percent:0,message:'Descargando. El navegador se reiniciará automáticamente al finalizar.'});try{await updater.downloadUpdate();}catch{set({phase:'error',message:'Error al descargar. Busca actualizaciones de nuevo.'});}finally{busy=false;}if(state.phase==='ready')await install();}
 async function install(){if(state.phase!=='ready'||busy||installing)return;installing=true;try{save();set({phase:'installing',message:'Instalando actualización y reiniciando…'});updater.quitAndInstall(true,true);}catch{installing=false;set({phase:'ready',message:'No se pudo iniciar la instalación. Reintenta.'});}}
 async function poll(manual=false){
 if(!readVersion)return verify();
 if(!app.isPackaged||installing||['downloading','ready','installing'].includes(state.phase))return;if(polling||busy){if(manual)manualPending=true;return;}if(!manual&&Date.now()<nextPoll)return;
 polling=true;lastPoll=Date.now();
 try{
  const version=await readVersion({fresh:manual===true});failures=0;nextPoll=0;if(newer(version,state.version)&&(!announced||newer(version,announced)))announced=version;
  set({lastChecked:Date.now()});
  if(pending()){
   const alreadyAvailable=state.phase==='available'&&!newer(announced,state.target);
   if(!alreadyAvailable&&(manual||announced!==attemptedVersion||Date.now()-lastConfirmedAttempt>=Math.min(30000,interval))){
    waiting();attemptedVersion=announced;lastConfirmedAttempt=Date.now();await verify();
   }
  }else if(manual)await verify();
  else if(['idle','checking','error'].includes(state.phase))set({phase:'current',message:'El navegador está actualizado',target:''});
 }catch(e){
  failures++;nextPoll=Date.now()+Math.max(e?.retryAfter||0,Math.min(900000,interval*Math.pow(2,Math.min(failures,5))));
  // A slow fallback preserves update discovery if the version file is unavailable.
  if(manual||failures>=3&&!e?.retryAfter&&(!lastAttempt||Date.now()-lastAttempt>=1800000))await verify();
  else if(pending())waiting();else if(state.phase!=='available')set({phase:'error',message:'No se pudo comprobar la versión. Se reintentará automáticamente.'});
 }finally{polling=false;if(manualPending){manualPending=false;await poll(true);}}
}
function check(){if(!app.isPackaged)return verify();return readVersion?poll(true):verify();}
function checkIfDue(){if(Date.now()-(readVersion?lastPoll:lastAttempt)>=interval)return poll();}
return {get:()=>({...state}),check,checkIfDue,download,install,start(){if(timer!==null)return;poll();timer=setInterval(()=>poll(),interval);},stop(){if(timer!==null)clearInterval(timer);timer=null;}};
}
module.exports={createUpdates};
