'use strict';
const path=require('node:path');
function bounds(p,a,h=162){const width=Math.min(360,a.width),height=Math.min(h,a.height);return {x:Math.round(Math.max(a.x,Math.min(p.x-width/2,a.x+a.width-width))),y:Math.round(Math.max(a.y,Math.min(p.y+18,a.y+a.height-height))),width,height};}
function openPhone({BrowserWindow,ipcMain,screen,host,bridge,prefs,dark=false,onClose=()=>{}}){
 if(!screen?.getCursorScreenPoint||!screen?.getDisplayNearestPoint||host.isDestroyed())return null;const point=screen.getCursorScreenPoint(),area=screen.getDisplayNearestPoint(point).workArea;
 let win,closed=false,pinned=false,busy=false,timer,handler;
 const close=()=>{if(closed)return;closed=true;clearTimeout(timer);if(handler)ipcMain.removeListener('chanel:phone',handler);try{if(win&&!win.isDestroyed())win.destroy();}catch{}onClose();};
 try{win=new BrowserWindow({...bounds(point,area),parent:host,frame:false,show:false,resizable:false,skipTaskbar:true,hasShadow:true,backgroundColor:dark?'#292831':'#f6f4fb',webPreferences:{...prefs,sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,webSecurity:true,webviewTag:false,preload:path.join(__dirname,'phone-preload.js')}});
 const wc=win.webContents,send=(message='')=>{if(!closed&&!win.isDestroyed())wc.send('chanel:phone-state',{...bridge.state(),dark,pinned,message});};
 handler=async(e,action)=>{if(closed||e.sender!==wc||e.senderFrame!==wc.mainFrame||typeof action!=='string'||busy)return;if(action==='close')return close();if(action==='pin'){pinned=!pinned;send();return;}if(['Phone','Logs','Settings'].includes(action)){win.setBounds(bounds(point,area,action==='Phone'?162:action==='Logs'?260:214));send();return;}if(action==='refresh'){send();return;}if(action==='configure'||action==='native'||action==='activate'||action==='importClean'){busy=true;try{const ok=await bridge[action]();send(ok?'Listo':'Acción no realizada');}catch{send('No se pudo completar la acción');}finally{busy=false;}}};
 ipcMain.on('chanel:phone',handler);wc.on('will-navigate',e=>e.preventDefault());wc.on('will-frame-navigate',e=>e.preventDefault());wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-attach-webview',e=>e.preventDefault());wc.on('render-process-gone',close);win.on('blur',()=>{if(!pinned&&!busy)close();});win.on('closed',close);timer=setTimeout(close,3000);Promise.resolve(win.loadFile(path.join(__dirname,'phone.html'))).then(()=>{if(closed)return;clearTimeout(timer);send();win.show();}).catch(close);return {close};
 }catch{close();return null;}
}
module.exports={bounds,openPhone};