'use strict';
const assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const fs=require('node:fs'),path=require('node:path');
const {startStartup,startupSize,overlayBounds,DURATION,FAILSAFE}=require('../app/startup');
function harness({reject=false}={}){
 const timers=new Map(),windows=[];let seq=0;
 class FakeWindow extends EventEmitter{
  constructor(options){super();this.options=options;this.dead=false;this.visible=false;this.webContents=new EventEmitter();this.webContents.setWindowOpenHandler=fn=>this.handler=fn;this.webContents.executeJavaScript=code=>{this.code=code;return Promise.resolve(true);};windows.push(this);}
  loadFile(file,options){this.file=file;this.query=options.query;return reject?Promise.reject(new Error('load failed')):Promise.resolve();}
  setAlwaysOnTop(on,level){this.top=[on,level];}showInactive(){this.visible=true;this.inactive=true;}moveTop(){this.raised=true;}show(){this.visible=true;}isDestroyed(){return this.dead;}destroy(){this.dead=true;this.emit('closed');}
 }
 const intro=startStartup({BrowserWindow:FakeWindow,mute:true,setTimer:(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id;},clearTimer:id=>timers.delete(id)});
 return {intro,w:windows[0],timers,fire(ms){const item=[...timers.values()].find(x=>x.ms===ms);assert.ok(item);item.fn();}};
}
(async()=>{
 assert.equal(DURATION,2800);assert.ok(FAILSAFE>DURATION);assert.deepEqual(startupSize({getPrimaryDisplay:()=>({workAreaSize:{width:1920,height:1080}})}),{width:1920,height:1080});assert.deepEqual(startupSize({getPrimaryDisplay:()=>({workAreaSize:{width:1280,height:720}})}),{width:1280,height:720});assert.deepEqual(startupSize(),{width:960,height:540});
 assert.deepEqual(overlayBounds({getPrimaryDisplay:()=>({bounds:{x:-1920,y:0,width:1920,height:1080}})}),{x:-1920,y:0,width:1920,height:1080});assert.deepEqual(overlayBounds({getCursorScreenPoint:()=>({x:2000,y:20}),getDisplayNearestPoint:()=>({bounds:{x:1920,y:0,width:1280,height:720}})}),{x:1920,y:0,width:1280,height:720});const a=harness();assert.equal(a.w.options.transparent,true);assert.equal(a.w.options.backgroundColor,'#00000000');assert.equal(a.w.options.show,false);assert.equal(a.w.options.webPreferences.nodeIntegration,false);assert.equal(a.w.options.webPreferences.webSecurity,true);assert.equal(a.w.options.webPreferences.autoplayPolicy,'no-user-gesture-required');assert.equal(a.w.query.mute,'1');assert.equal(a.w.handler().action,'deny');
 a.w.emit('ready-to-show');assert.equal(a.w.visible,false);await Promise.resolve();assert.equal(a.w.visible,true);assert.deepEqual(a.w.top,[true,'screen-saver']);assert.equal(a.w.inactive,true);assert.equal(a.w.raised,true);assert.equal(a.w.options.focusable,false);assert.equal(a.w.code,'window.startChanelIntro()');a.fire(DURATION);await a.intro.done;assert.equal(a.w.dead,true);assert.equal(a.timers.size,0);
 const b=harness();await Promise.resolve();assert.equal(b.w.visible,false);b.fire(FAILSAFE);await b.intro.done;assert.ok(b.w.dead);
 const c=harness({reject:true});await c.intro.done;assert.ok(c.w.dead);
 const d=harness();d.w.webContents.emit('before-input-event',{preventDefault(){}},{type:'keyDown',key:'Escape'});await d.intro.done;assert.ok(d.w.dead);
 const e=harness();e.intro.cancel();e.intro.cancel();await e.intro.done;assert.equal(e.timers.size,0);
 const html=fs.readFileSync(path.join(__dirname,'../app/startup.html'),'utf8');const css=fs.readFileSync(path.join(__dirname,'../app/startup.css'),'utf8');
 assert.match(html,/viewBox="0 0 1920 1080"/);assert.equal((html.match(/href="logo\.png"/g)||[]).length,2);assert.match(html,/class="wordmark"/);assert.match(css,/@keyframes emblem/);assert.match(css,/@keyframes logoWobble/);assert.match(css,/@keyframes edgePulse/);assert.match(css,/width:min\(68vw,1180px\)/);assert.match(css,/@keyframes wordmark/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/2800ms/);
 console.log('Startup: logo, duración, ventana segura, cancelación, recuperación y movimiento reducido OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
