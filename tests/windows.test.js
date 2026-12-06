'use strict';
const assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),Module=require('node:module');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-windows-')),oldLoad=Module._load,oldFetch=global.fetch;
let seq=0,focused=null,installArgs=null;const all=[],partitions=new Map(),ipcMain=new EventEmitter(),updater=new EventEmitter();
class Contents extends EventEmitter{
 constructor(options={}){super();this.id=++seq;this.mainFrame={};this.session=options.session;this.url='';this.dead=false;}
 isDestroyed(){return this.dead;}send(event,payload){if(event==='ne:state')this.state=payload;}focus(){}setWindowOpenHandler(){}stopFindInPage(){}setZoomFactor(z){this.zoom=z;}getZoomFactor(){return this.zoom||1;}getURL(){return this.url;}loadURL(url){this.url=url;this.emit('did-navigate',{},url);return Promise.resolve();}close(){this.dead=true;this.emit('destroyed');}
}
class Window extends EventEmitter{
 constructor(options){super();this.webContents=new Contents(options.webPreferences);this.dead=false;this.contentView={addChildView(){},removeChildView(){}};all.push(this);}
 static getFocusedWindow(){return focused;}isDestroyed(){return this.dead;}isMinimized(){return false;}restore(){}show(){}focus(){focused=this;}setTitle(t){this.title=t;}getContentSize(){return [1380,850];}loadFile(){return Promise.resolve();}close(){this.emit('close');this.dead=true;this.emit('closed');}
}
class View{constructor(options){this.webContents=new Contents(options.webPreferences);}setBackgroundColor(){}setBounds(){}setVisible(){}}
const paths=new Map();const app=Object.assign(new EventEmitter(),{getPath:key=>paths.get(key)||root,setPath(key,value){paths.set(key,value);},setName(){},requestSingleInstanceLock:()=>true,disableHardwareAcceleration(){},commandLine:{appendSwitch(){}},enableSandbox(){},whenReady:()=>Promise.resolve(),isReady:()=>true,getVersion:()=> '0.4.3',isPackaged:true,quit(){},exit(){process.exitCode=1;}});
const session={fromPartition(id){if(!partitions.has(id)){const s=Object.assign(new EventEmitter(),{id,setPermissionCheckHandler(){},setPermissionRequestHandler(){},webRequest:{onBeforeRequest(fn){this.guard=fn;}},clearStorageData:async()=>{},clearCache:async()=>{}});partitions.set(id,s);}return partitions.get(id);}};
const safeStorage={isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=> 'test',encryptString:x=>Buffer.from(x),decryptString:b=>b.toString()};
let clip='';const clipboard={readText:()=>clip,writeText:v=>clip=v,clear:()=>clip=''};
updater.checkForUpdates=async()=>updater.emit('update-available',{version:'0.4.4'});updater.downloadUpdate=async()=>updater.emit('update-downloaded',{version:'0.4.4'});updater.quitAndInstall=(...args)=>{installArgs=args;};
const {defaultConfig}=require('../app/policy');let reads=0;global.fetch=async()=>{reads++;return {ok:true,json:async()=>({revision:1,config:defaultConfig})};};
Module._load=function(id,...args){if(id==='electron')return {app,BrowserWindow:Window,WebContentsView:View,Menu:{setApplicationMenu(){}},ipcMain,session,dialog:{showErrorBox(_t,m){console.error(m);}},net:{fetch:global.fetch},safeStorage,clipboard};if(id==='electron-updater')return {autoUpdater:updater};return oldLoad.call(this,id,...args);};
const send=(w,cmd,value)=>ipcMain.emit('ne:command',{sender:w.webContents,senderFrame:w.webContents.mainFrame},cmd,value);
const wait=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{try{
 require('../app/main');await wait();await wait();const a=all[0];assert.ok(a);send(a,'ready');send(a,'navigate','https://cc.exprescredito.com/');send(a,'action','new');send(a,'navigate','https://mail.google.com/');send(a,'action','zoomIn');assert.equal(a.webContents.state.tabs.length,2);
 send(a,'profileCreate','Segundo');await wait();let b=all[1];assert.ok(b);send(b,'ready');const id=b.webContents.state.profileId;assert.notEqual(id,'default');assert.equal(a.webContents.state.tabs.length,2);send(b,'navigate','https://cc.cashimax.com/');assert.equal(b.webContents.state.tabs.length,1);assert.ok(partitions.has('persist:chanel-work'));assert.ok(partitions.has('persist:chanel-profile-'+id));assert.equal(reads,1);
 b.close();send(a,'profileSelect',id);await wait();b=all[2];send(b,'ready');assert.equal(b.webContents.state.tabs[0].url,'https://cc.cashimax.com/');assert.equal(a.webContents.state.tabs[1].zoom,110);send(a,'profileSelect',id);assert.equal(all.length,3);assert.equal(focused,b);
 send(b,'action','updateDownload');await wait();assert.deepEqual(installArgs,[true,true]);const dir=path.join(root,'ChanelBrowserOfficial');assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'open-profiles-043.json'),'utf8')),['default',id]);const saved=JSON.parse(fs.readFileSync(path.join(dir,'session-043.dat'),'utf8'));assert.equal(saved.tabs.length,2);assert.equal(saved.active,1);assert.equal(saved.tabs[1].zoom,110);assert.equal(reads,1);console.log('Ventanas: perfiles, sesiones, reapertura, actualización y única consulta global OK (Electron simulado)');
 }finally{app.emit('before-quit');for(const w of all)if(!w.dead)w.close();Module._load=oldLoad;global.fetch=oldFetch;fs.rmSync(root,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
