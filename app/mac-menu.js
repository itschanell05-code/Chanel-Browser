'use strict';
const path=require('node:path');
function menuModel(items){const callbacks=new Map();let seq=0;const visit=list=>list.map(item=>{if(item.type==='separator')return {separator:true};const id=++seq;if(typeof item.click==='function'&&item.enabled!==false)callbacks.set(id,item.click);return {id,label:String(item.label||'').slice(0,120),enabled:item.enabled!==false,children:Array.isArray(item.submenu)?visit(item.submenu):undefined};});return {rows:visit(items),callbacks};}
function menuBounds(point,area,count){const width=Math.min(300,area.width),height=Math.min(Math.max(100,count*32+18),420,area.height);return {x:Math.max(area.x,Math.min(point.x,area.x+area.width-width)),y:Math.max(area.y,Math.min(point.y,area.y+area.height-height)),width,height};}
// A local-only child surface; selection identifiers never invoke arbitrary renderer commands.
function showMacMenu({BrowserWindow,Menu,ipcMain,screen,host,source,items,dark=false,prefs={},onClose=()=>{}}){
 const native=()=>Menu.buildFromTemplate(items).popup({window:host});
 if(!host||host.isDestroyed())return;if(!screen?.getCursorScreenPoint||!screen?.getDisplayNearestPoint)return native();
 const {rows,callbacks}=menuModel(items);if(!rows.length)return;
 let child,closed=false,timer,loaded=false,choose;
 const clean=()=>{if(closed)return;closed=true;clearTimeout(timer);if(choose)ipcMain.removeListener('chanel:mac-menu',choose);onClose();try{if(child&&!child.isDestroyed())child.destroy();}catch{}};
 const fallback=()=>{if(closed)return;clean();if(!host.isDestroyed())native();};
 try{
  const point=screen.getCursorScreenPoint(),area=screen.getDisplayNearestPoint(point).workArea;
  const bounds=menuBounds(point,area,rows.length);
  child=new BrowserWindow({...bounds,parent:host,frame:false,show:false,skipTaskbar:true,resizable:false,movable:false,alwaysOnTop:false,hasShadow:true,backgroundColor:dark?'#29292e':'#f5f5f7',webPreferences:{...prefs,sandbox:true,contextIsolation:true,nodeIntegration:false,devTools:false,webSecurity:true,webviewTag:false,preload:path.join(__dirname,'mac-menu-preload.js')}});
  const wc=child.webContents;
  choose=(e,id)=>{if(closed||e.sender!==wc||e.senderFrame!==wc.mainFrame)return;if(id===0){clean();return;}const fn=Number.isSafeInteger(id)&&callbacks.get(id);if(!fn)return;clean();if(host.isDestroyed()||source?.isDestroyed())return;try{host.focus();source?.focus();fn();}catch{}};
  ipcMain.on('chanel:mac-menu',choose);
  wc.on('will-navigate',e=>e.preventDefault());wc.on('will-frame-navigate',e=>e.preventDefault());wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-attach-webview',e=>e.preventDefault());
  wc.on('render-process-gone',fallback);child.on('blur',()=>{if(loaded)clean();});child.on('closed',clean);
  timer=setTimeout(fallback,1800);
  Promise.resolve(child.loadFile(path.join(__dirname,'mac-menu.html'))).then(()=>{if(closed||child.isDestroyed())return;wc.send('chanel:mac-menu-data',{rows,dark});loaded=true;clearTimeout(timer);child.show();}).catch(fallback);
  return {close:clean};
 }catch{fallback();}
}
module.exports={menuModel,menuBounds,showMacMenu};
