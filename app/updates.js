'use strict';
function createUpdates({app,updater,onChange,confirm,save,interval=900000}){
 let state={phase:'idle',version:app.getVersion(),target:'',percent:0,message:''},timer,busy=false;
 function set(x){state={...state,...x};onChange({...state});}
 updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowPrerelease=false;updater.allowDowngrade=false;
 updater.on('checking-for-update',()=>set({phase:'checking',message:'Buscando actualizaciones…'}));
 updater.on('update-available',i=>set({phase:'available',target:i.version,message:'Nueva versión disponible',percent:0}));
 updater.on('update-not-available',()=>set({phase:'current',message:'El navegador está actualizado',target:''}));
 updater.on('download-progress',p=>set({phase:'downloading',percent:Math.round(p.percent),message:'Descargando actualización…'}));
 updater.on('update-downloaded',i=>set({phase:'ready',target:i.version,percent:100,message:'Actualización lista para instalar'}));
 updater.on('error',()=>set({phase:'error',message:'No fue posible completar la actualización. Reintenta.'}));
 async function check(){if(busy||['downloading','ready'].includes(state.phase))return; if(!app.isPackaged){set({phase:'error',message:'Instala la versión de GitHub Releases para probar actualizaciones.'});return;}busy=true;try{await updater.checkForUpdates();}catch{set({phase:'error',message:'No se pudo consultar GitHub Releases.'});}finally{busy=false;}}
 async function download(){if(busy||state.phase!=='available')return;busy=true;set({phase:'downloading',percent:0});try{await updater.downloadUpdate();}catch{set({phase:'error',message:'Error al descargar. Busca actualizaciones de nuevo.'});}finally{busy=false;}}
 async function install(){if(state.phase!=='ready'||busy)return;busy=true;try{if(await confirm()){save();updater.quitAndInstall(false,true);}}finally{busy=false;}}
 return {get:()=>({...state}),check,download,install,start(){check();timer=setInterval(check,interval);},stop(){clearInterval(timer);}};
}
module.exports={createUpdates};
