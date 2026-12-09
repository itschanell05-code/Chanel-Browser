'use strict';
const path=require('node:path');
const DURATION=2800,FAILSAFE=5500;
function startupSize(screen){
 try{const {width,height}=screen.getPrimaryDisplay().workAreaSize;const scale=Math.min(1,width/1920,height/1080);if(scale>0)return {width:Math.floor(1920*scale),height:Math.floor(1080*scale)};}catch{}
 return {width:960,height:540};
}
function overlayBounds(screen){try{const display=screen.getDisplayNearestPoint&&screen.getCursorScreenPoint?screen.getDisplayNearestPoint(screen.getCursorScreenPoint()):screen.getPrimaryDisplay();const b=display.bounds;if(b?.width>0&&b?.height>0)return {x:b.x,y:b.y,width:b.width,height:b.height};}catch{}return startupSize(screen);}
function startStartup({BrowserWindow,screen,prefs={},mute=false,trace=()=>{},setTimer=setTimeout,clearTimer=clearTimeout}){
 let window,settled=false,loaded=false,painted=false,started=false,fallback,timer,resolve;
 const done=new Promise(r=>{resolve=r;});
 function finish(){if(settled)return;settled=true;clearTimer(fallback);clearTimer(timer);resolve();try{if(window&&!window.isDestroyed())window.destroy();}catch{}}
 function begin(){if(settled||started||!loaded||!painted)return;started=true;
  try{window.setAlwaysOnTop?.(true,'screen-saver');if(typeof window.showInactive==='function')window.showInactive();else window.show();window.moveTop?.();timer=setTimer(finish,DURATION);Promise.resolve(window.webContents.executeJavaScript('window.startChanelIntro()')).catch(e=>{trace('Inicio visual: '+e.message);finish();});}catch(e){trace('Inicio visual: '+e.message);finish();}
 }
 try{
  window=new BrowserWindow({...overlayBounds(screen),center:false,transparent:true,hasShadow:false,frame:false,resizable:false,maximizable:false,minimizable:false,fullscreenable:false,skipTaskbar:true,focusable:false,alwaysOnTop:true,show:false,backgroundColor:'#00000000',title:'Chanel Browser',icon:path.join(__dirname,'icon.png'),webPreferences:{...prefs,sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,webSecurity:true,webviewTag:false,allowRunningInsecureContent:false,autoplayPolicy:'no-user-gesture-required',partition:'chanel-startup',backgroundThrottling:false}});
  window.setIgnoreMouseEvents?.(true);const wc=window.webContents;
  wc.on('will-navigate',e=>e.preventDefault());wc.on('will-frame-navigate',e=>e.preventDefault());wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-attach-webview',e=>e.preventDefault());wc.on('render-process-gone',finish);
  wc.on('before-input-event',(e,input)=>{if(input.type==='keyDown'&&input.key==='Escape'){e.preventDefault();finish();}});
  window.once('closed',finish);window.once('ready-to-show',()=>{painted=true;begin();});
  fallback=setTimer(finish,FAILSAFE);
  Promise.resolve(window.loadFile(path.join(__dirname,'startup.html'),{query:{mute:mute?'1':'0'}})).then(()=>{loaded=true;begin();}).catch(e=>{trace('Inicio visual: '+e.message);finish();});
 }catch(e){trace('Inicio visual: '+e.message);finish();}
 return {done,cancel:finish};
}
module.exports={startStartup,startupSize,overlayBounds,DURATION,FAILSAFE};
