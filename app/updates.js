'use strict';
const {newer}=require('./version-feed');
function createUpdates({app,updater,onChange,confirm,save,readVersion=null,interval=120000,fast=false}){
 let state={phase:'idle',version:app.getVersion(),target:'',percent:0,message:'',lastChecked:0,fast},timer=null,busy=false,installing=false,checking=false,lastAttempt=0,polling=false,lastPoll=0,nextPoll=0,lastConfirmedAttempt=0,attemptedVersion='',failures=0;
 function set(x){if(Object.keys(x).every(k=>state[k]===x[k]))return;state={...state,...x};onChange({...state});}
 updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;updater.allowDowngrade=false;updater.requestHeaders={...(updater.requestHeaders||{}),'Cache-Control':'no-cache','Pragma':'no-cache'};
 updater.on('checking-for-update',()=>{if(state.phase!=='available')set({phase:'checking',message:'Buscando actualizaciones…'});});
 updater.on('update-available',i=>set({phase:'available',target:i.version,message:'Nueva versión disponible',percent:0}));
 updater.on('update-not-available',()=>set({phase:'current',message:'El navegador está actualizado',target:''}));
 updater.on('download-progress',p=>set({phase:'downloading',percent:Math.round(p.percent),message:'Descargando. Se reiniciará al finalizar.'}));
 updater.on('update-downloaded',i=>set({phase:'ready',target:i.version,percent:100,message:'Actualización lista para instalar'}));
 updater.on('error',()=>{installing=false;if(checking&&state.phase==='available')return;set({phase:'error',message:'No fue posible completar la actualización. Reintenta.'});});
 async function check(){if(busy||installing||['downloading','ready','installing'].includes(state.phase))return; if(!app.isPackaged){set({phase:'error',message:'Instala la versión oficial para buscar actualizaciones.'});return;}busy=true;checking=true;lastAttempt=Date.now();try{await updater.checkForUpdates();set({lastChecked:Date.now()});}catch{if(state.phase!=='available')set({phase:'error',message:'No se pudo buscar actualizaciones. Reintenta.'});}finally{checking=false;busy=false;}}
 async function download(){if(busy||installing||state.phase!=='available')return;busy=true;set({phase:'downloading',percent:0,message:'Descargando. El navegador se reiniciará automáticamente al finalizar.'});try{await updater.downloadUpdate();}catch{set({phase:'error',message:'Error al descargar. Busca actualizaciones de nuevo.'});}finally{busy=false;}if(state.phase==='ready')await install();}
 async function install(){if(state.phase!=='ready'||busy||installing)return;installing=true;try{save();set({phase:'installing',message:'Instalando actualización y reiniciando…'});updater.quitAndInstall(true,true);}catch{installing=false;set({phase:'ready',message:'No se pudo iniciar la instalación. Reintenta.'});}}
 async function poll(){
 if(!readVersion)return check();
 if(!app.isPackaged||polling||busy||installing||['downloading','ready','installing'].includes(state.phase)||Date.now()<nextPoll)return;
 polling=true;lastPoll=Date.now();
 try{
  const version=await readVersion();failures=0;nextPoll=0;
  set({lastChecked:Date.now()});
  if(newer(version,state.version)){
   const alreadyAvailable=state.phase==='available'&&!newer(version,state.target);
   if(!alreadyAvailable&&(version!==attemptedVersion||Date.now()-lastConfirmedAttempt>=Math.max(30000,interval))){
    attemptedVersion=version;lastConfirmedAttempt=Date.now();await check();
   }
  }else if(['idle','checking','error'].includes(state.phase))set({phase:'current',message:'El navegador está actualizado',target:''});
 }catch(e){
  failures++;nextPoll=Date.now()+Math.max(e?.retryAfter||0,Math.min(900000,interval*Math.pow(2,Math.min(failures,5))));
  // A slow fallback preserves update discovery if the version file is unavailable.
  if(failures>=3&&!e?.retryAfter&&(!lastAttempt||Date.now()-lastAttempt>=1800000))await check();
  else if(state.phase!=='available')set({message:'No se pudo comprobar la versión. Se reintentará automáticamente.'});
 }finally{polling=false;}
}
function checkIfDue(){if(Date.now()-(readVersion?lastPoll:lastAttempt)>=interval)return poll();}
return {get:()=>({...state}),check,checkIfDue,download,install,start(){if(timer!==null)return;poll();const cadence=readVersion&&!fast?interval+Math.floor(Math.random()*30001)-15000:interval;timer=setInterval(poll,cadence);},stop(){if(timer!==null)clearInterval(timer);timer=null;}};
}
module.exports={createUpdates};
