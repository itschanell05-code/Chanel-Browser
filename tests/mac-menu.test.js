'use strict';const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{menuModel,menuBounds}=require('../app/mac-menu');
let calls=0;const {rows,callbacks}=menuModel([{label:'Copy',click:()=>calls++},{type:'separator'},{label:'Disabled',enabled:false,click:()=>calls++},{label:'Groups',submenu:[{label:'One',click:()=>calls++}]}]);assert.equal(rows.length,4);assert.equal(callbacks.size,2);assert(!callbacks.has(rows[2].id));callbacks.get(rows[0].id)();callbacks.get(rows[3].children[0].id)();assert.equal(calls,2);assert.deepEqual(menuBounds({x:1910,y:1070},{x:0,y:0,width:1920,height:1080},5),{x:1700,y:943,width:220,height:137});assert.deepEqual(menuBounds({x:-1900,y:20},{x:-1920,y:0,width:1920,height:1080},30),{x:-1900,y:20,width:220,height:320});
const read=n=>fs.readFileSync(path.join(__dirname,'../app',n),'utf8');assert(read('index.html').includes('traffic-lights'));assert(read('index.html').includes('data-mac-menu="file"'));assert(read('style.css').includes('#ff5f57'));assert(read('main.js').includes('popupStyled(template,hostWindow,w)'));assert(read('main.js').includes("a.toolbarDensity=x.toolbarDensity==='compact'"));assert(!read('mac-menu.html').includes('http://'));console.log('Safari shell, menu data, placement, guarded callbacks: OK');

assert(read('main.js').includes("Object.hasOwn(choices,kind)"));assert(read('main.js').includes("a.showMenuBar=x.showMenuBar!==false"));

const {EventEmitter}=require('node:events'),{showMacMenu}=require('../app/mac-menu');
(async()=>{
 const ipc=new EventEmitter();let child,nativeCalls=0,selected=0,closed=0,focused=0;
 class FakeWindow extends EventEmitter{
  constructor(options){super();child=this;this.options=options;this.dead=false;this.webContents=new EventEmitter();this.webContents.mainFrame={};this.webContents.setWindowOpenHandler=fn=>this.guard=fn;this.webContents.send=(event,data)=>{this.data=data;};}
  loadFile(){return Promise.resolve();}show(){this.shown=true;}isDestroyed(){return this.dead;}destroy(){this.dead=true;this.emit('closed');}
 }
 const host={isDestroyed:()=>false,focus:()=>focused++},source={isDestroyed:()=>false,focus:()=>focused++};
 const opts={BrowserWindow:FakeWindow,Menu:{buildFromTemplate:()=>({popup:()=>nativeCalls++})},ipcMain:ipc,screen:{getCursorScreenPoint:()=>({x:10,y:10}),getDisplayNearestPoint:()=>({workArea:{x:0,y:0,width:1200,height:800}})},host,source,items:[{label:'Copiar',click:()=>selected++}],onClose:()=>closed++};
 const menu=showMacMenu(opts);await Promise.resolve();assert(child.shown);assert.equal(child.options.parent,host);assert.equal(child.options.webPreferences.nodeIntegration,false);assert.equal(child.guard().action,'deny');assert.equal(child.data.rows.length,1);
 const id=child.data.rows[0].id;
 ipc.emit('chanel:mac-menu',{sender:{},senderFrame:{}},id);assert.equal(selected,0);
 ipc.emit('chanel:mac-menu',{sender:child.webContents,senderFrame:{}},id);assert.equal(selected,0);
 ipc.emit('chanel:mac-menu',{sender:child.webContents,senderFrame:child.webContents.mainFrame},id);assert.equal(selected,1);assert.equal(focused,2);assert.equal(ipc.listenerCount('chanel:mac-menu'),0);assert.equal(closed,1);assert.equal(nativeCalls,0);menu.close();assert.equal(closed,1);
 showMacMenu(opts);await Promise.resolve();child.emit('blur');assert(child.dead);assert.equal(ipc.listenerCount('chanel:mac-menu'),0);
 showMacMenu({...opts,screen:null});assert.equal(nativeCalls,1);
 console.log('Custom menu: isolated IPC, focus restoration, close and fallback OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
