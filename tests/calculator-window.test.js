'use strict';
const assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),{createCalculatorWindow}=require('../app/calculator-window');
const ipcMain=new EventEmitter(),created=[];
class Window extends EventEmitter{
 constructor(options){super();this.options=options;this.dead=false;this.webContents=new EventEmitter();this.webContents.mainFrame={};this.webContents.send=(n,v)=>{this.sent=[n,v];};this.webContents.setWindowOpenHandler=fn=>{this.guard=fn;};created.push(this);}
 isDestroyed(){return this.dead;}show(){this.shown=true;}focus(){}setAlwaysOnTop(v){this.pinned=v;}loadFile(file){this.file=file;return Promise.resolve();}close(){this.dead=true;this.emit('closed');}
}
const owner={isDestroyed:()=>false,getBounds:()=>({x:10,y:20,width:850,height:600})};
const c=createCalculatorWindow({BrowserWindow:Window,ipcMain,owner,prefs:{sandbox:true,nodeIntegration:false,contextIsolation:true},theme:'dark'});
assert.equal(created.length,0);c.toggle();const w=created[0];assert.equal(w.options.modal,false);assert.equal(w.options.width,256);assert(w.options.webPreferences.sandbox);assert(w.file.endsWith('calculator.html'));assert.equal(w.guard().action,'deny');w.emit('ready-to-show');assert(w.shown);
const e={sender:w.webContents,senderFrame:w.webContents.mainFrame};ipcMain.emit('ne:calculator-pin',{sender:{},senderFrame:{}},true);assert.equal(w.pinned,undefined);ipcMain.emit('ne:calculator-pin',e,true);assert.equal(w.pinned,true);assert.deepEqual(w.sent,['ne:calculator-pinned',true]);ipcMain.emit('ne:calculator-pin',e,false);assert.equal(w.pinned,false);c.toggle();assert.equal(created.length,1);w.close();assert.equal(ipcMain.listenerCount('ne:calculator-pin'),0);c.toggle();assert.equal(created.length,2);c.dispose();assert(created[1].dead);assert.equal(ipcMain.listenerCount('ne:calculator-pin'),0);console.log('Calculator: nonmodal window, authorized pin, reuse and cleanup OK');
