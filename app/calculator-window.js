'use strict';
const path=require('node:path');
// This is a child view of the existing browser, not a BrowserWindow.
function createCalculatorView({WebContentsView,ipcMain,owner,prefs,theme,onClose=()=>{}}){
 let view=null,pinned=false,visible=false,disposed=false,blocked=false;
 const channel='ne:calculator-pin',closeChannel='ne:calculator-close';
 function valid(e){return !disposed&&view&&!view.webContents.isDestroyed()&&e.sender===view.webContents&&e.senderFrame===view.webContents.mainFrame;}
 function pin(e,value){if(!valid(e)||typeof value!=='boolean')return;pinned=value;view.webContents.send('ne:calculator-pinned',pinned);}
 function close(e){if(valid(e))hide();}
 function hide(){if(!view||!visible)return;visible=false;pinned=false;view.setVisible(false);view.webContents.send('ne:calculator-pinned',false);onClose();}
 function layout(width,height,top,overlay=false){blocked=overlay;if(!view)return;const w=Math.min(260,Math.max(1,width-18)),h=Math.min(350,Math.max(1,height-top-18));view.setBounds({x:Math.max(0,width-w-9),y:top+9,width:w,height:h});view.setVisible(visible&&!blocked);}
 function raise(){if(view&&visible&&!blocked&&!owner.isDestroyed())owner.contentView.addChildView(view);}
 function toggle(){if(disposed||owner.isDestroyed())return;if(view&&visible){hide();return;}
  if(!view){const v=new WebContentsView({webPreferences:{...prefs,preload:path.join(__dirname,'calculator-preload.js')}});view=v;v.setBackgroundColor('#00000000');v.setVisible(false);owner.contentView.addChildView(v);const wc=v.webContents;
   ipcMain.on(channel,pin);ipcMain.on(closeChannel,close);
   wc.on('will-navigate',e=>e.preventDefault());wc.on('will-frame-navigate',e=>e.preventDefault());wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-attach-webview',e=>e.preventDefault());wc.on('devtools-opened',()=>wc.closeDevTools());
   wc.on('blur',()=>{if(!pinned&&!blocked)hide();});wc.on('render-process-gone',()=>{release();onClose();});
   wc.loadFile(path.join(__dirname,'calculator.html'),{query:{theme:theme==='dark'?'dark':'light'}}).catch(()=>{if(view===v){release();onClose();}});
  }
  visible=true;raise();view.setVisible(!blocked);view.webContents.focus();
 }
 function release(){const v=view;view=null;visible=false;pinned=false;ipcMain.removeListener(channel,pin);ipcMain.removeListener(closeChannel,close);if(v){try{owner.contentView.removeChildView(v);}catch{}try{if(!v.webContents.isDestroyed())v.webContents.close({waitForBeforeUnload:false});}catch{}}}
 function dismiss(){if(!pinned)hide();}
 function dispose(){disposed=true;release();}
 return {toggle,layout,raise,dismiss,dispose};
}
module.exports={createCalculatorView};
