'use strict';
const path=require('node:path');
function createCalculatorWindow({BrowserWindow,ipcMain,owner,prefs,theme}){
 let win=null,pinned=false,disposed=false;
 const channel='ne:calculator-pin';
 function pin(e,value){
  if(disposed||!win||win.isDestroyed()||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame||typeof value!=='boolean')return;
  pinned=value;win.setAlwaysOnTop(pinned);win.webContents.send('ne:calculator-pinned',pinned);
 }
 function toggle(){
  if(disposed||owner.isDestroyed())return;
  if(win&&!win.isDestroyed()){if(win.isMinimized?.())win.restore();win.show();win.focus();return;}
  pinned=false;const parentBounds=owner.getBounds?.();const position=parentBounds?{x:parentBounds.x+Math.max(0,parentBounds.width-274),y:parentBounds.y+105}:{};
  const w=new BrowserWindow({...position,width:256,height:365,useContentSize:true,resizable:false,maximizable:false,minimizable:true,show:false,autoHideMenuBar:true,skipTaskbar:false,parent:owner,modal:false,title:'Calculadora · Chanel',backgroundColor:theme==='dark'?'#252730':'#f6f3f7',webPreferences:{...prefs,preload:path.join(__dirname,'calculator-preload.js')}});
  win=w;const wc=w.webContents;w.setMenu?.(null);ipcMain.on(channel,pin);
  wc.on('will-navigate',e=>e.preventDefault());wc.on('will-frame-navigate',e=>e.preventDefault());wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-attach-webview',e=>e.preventDefault());wc.on('devtools-opened',()=>wc.closeDevTools());
  w.once('ready-to-show',()=>{if(!disposed&&win===w&&!w.isDestroyed())w.show();});
  wc.on('render-process-gone',()=>{if(!w.isDestroyed())w.close();});
  w.once('closed',()=>{ipcMain.removeListener(channel,pin);if(win===w){win=null;pinned=false;}});
  w.loadFile(path.join(__dirname,'calculator.html'),{query:{theme:theme==='dark'?'dark':'light'}}).catch(()=>{if(!w.isDestroyed())w.close();});
 }
 function dispose(){disposed=true;ipcMain.removeListener(channel,pin);if(win&&!win.isDestroyed())win.close();win=null;}
 return {toggle,dispose};
}
module.exports={createCalculatorWindow};
