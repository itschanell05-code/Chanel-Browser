'use strict';
function createUpdates({app,updater,onChange,confirm,save,interval=120000}){
 let state={phase:'idle',version:app.getVersion(),target:'',percent:0,message:'',lastChecked:0},timer=null,busy=false,installing=false,checking=false,lastAttempt=0;
 function set(x){state={...state,...x};onChange({...state});}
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
 function checkIfDue(){if(Date.now()-lastAttempt>=interval)return check();}return {get:()=>({...state}),check,checkIfDue,download,install,start(){if(timer!==null)return;check();timer=setInterval(check,interval);},stop(){if(timer!==null)clearInterval(timer);timer=null;}};
}
module.exports={createUpdates};
