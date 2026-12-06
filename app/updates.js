'use strict';
function createUpdates({app,updater,onChange,confirm,save,interval=300000}){
 let state={phase:'idle',version:app.getVersion(),target:'',percent:0,message:''},timer,busy=false,installing=false;
 function set(x){state={...state,...x};onChange({...state});}
 updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;updater.allowDowngrade=false;
 updater.on('checking-for-update',()=>set({phase:'checking',message:'Buscando actualizaciones…'}));
 updater.on('update-available',i=>set({phase:'available',target:i.version,message:'Nueva versión disponible',percent:0}));
 updater.on('update-not-available',()=>set({phase:'current',message:'El navegador está actualizado',target:''}));
 updater.on('download-progress',p=>set({phase:'downloading',percent:Math.round(p.percent),message:'Descargando. Se reiniciará al finalizar.'}));
 updater.on('update-downloaded',i=>set({phase:'ready',target:i.version,percent:100,message:'Actualización lista para instalar'}));
 updater.on('error',()=>{installing=false;set({phase:'error',message:'No fue posible completar la actualización. Reintenta.'});});
 async function check(){if(busy||installing||['downloading','ready','installing'].includes(state.phase))return; if(!app.isPackaged){set({phase:'error',message:'Instala la versión de GitHub Releases para probar actualizaciones.'});return;}busy=true;try{await updater.checkForUpdates();}catch{set({phase:'error',message:'No se pudo consultar GitHub Releases.'});}finally{busy=false;}}
 async function download(){if(busy||installing||state.phase!=='available')return;busy=true;set({phase:'downloading',percent:0,message:'Descargando. El navegador se reiniciará automáticamente al finalizar.'});try{await updater.downloadUpdate();}catch{set({phase:'error',message:'Error al descargar. Busca actualizaciones de nuevo.'});}finally{busy=false;}if(state.phase==='ready')await install();}
 async function install(){if(state.phase!=='ready'||busy||installing)return;installing=true;try{save();set({phase:'installing',message:'Instalando actualización y reiniciando…'});updater.quitAndInstall(true,true);}catch{installing=false;set({phase:'ready',message:'No se pudo iniciar la instalación. Reintenta.'});}}
 return {get:()=>({...state}),check,download,install,start(){check();timer=setInterval(check,interval+Math.floor(Math.random()*60000));},stop(){clearInterval(timer);}};
}
module.exports={createUpdates};
