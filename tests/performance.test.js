'use strict';
const assert=require('node:assert/strict'),os=require('node:os'),fs=require('node:fs'),path=require('node:path'),{EventEmitter}=require('node:events'),perf=require('../app/performance');
const GiB=1024**3;
for(const platform of ['win32','darwin','linux']){
 assert.equal(perf.profile({total:2*GiB,free:GiB,cores:2,platform}).tier,'low');
 assert.equal(perf.profile({total:4*GiB,free:GiB,cores:4,platform}).idleMs,120000);
 assert.equal(perf.profile({total:8*GiB,free:2*GiB,cores:4,platform}).idleMs,300000);
 const high=perf.profile({total:64*GiB,free:32*GiB,cores:16,platform});assert.equal(high.tier,'ultra');assert.equal(high.cacheMiB,1024);assert.equal(perf.idleDelay(high,100*1024**2),120000);
}
const url='https://www.google.com/search?q=example',tab={id:2,url,inactiveSince:1};
const opts={active:1,delay:120000,now:121000,history:{entries:[{url}],index:0}};
assert(perf.canSleep(tab,opts));for(const key of ['loading','audible','capturing','popup','downloads'])assert(!perf.canSleep(tab,{...opts,[key]:true}));
for(const key of ['pinned','interacted','sleeping','error'])assert(!perf.canSleep({...tab,[key]:true},opts));
for(const bad of ['https://mail.google.com/mail/u/0','https://cc.cashimax.com','https://meet.google.com','https://docs.google.com','https://www.google.com.evil.com/search?q=x'])assert(!perf.canSleep({...tab,url:bad},opts));
assert(!perf.canSleep(tab,{...opts,active:2}));assert(!perf.canSleep(tab,{...opts,history:null}));
const w={navigationHistory:{getAllEntries:()=>[{url,title:'Search'}],getActiveIndex:()=>0}};
assert.deepEqual(perf.safeHistory(w,()=>true),{index:0,entries:[{url,title:'Search'}]});assert.equal(perf.safeHistory(w,()=>false),null);
assert.equal(perf.retryDelay(-106,0),900);assert.equal(perf.retryDelay(-106,1),2500);assert.equal(perf.retryDelay(-106,2),0);assert.equal(perf.retryDelay(-202,0),0);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-perf-')),file=path.join(dir,'gpu.json');try{
 const app=new EventEmitter();let now=1000;perf.observeGPU(app,file,()=>{},()=>now);
 app.emit('child-process-gone',{}, {type:'Utility',reason:'crashed'});assert(!perf.gpuFallback(file,now));
 app.emit('child-process-gone',{}, {type:'GPU',reason:'crashed'});assert(!perf.gpuFallback(file,now));now+=1000;app.emit('child-process-gone',{}, {type:'GPU',reason:'crashed'});assert(perf.gpuFallback(file,now));assert(!perf.gpuFallback(file,now+8*86400000));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
let calls=0;const ses={preconnect:()=>calls++},warm=perf.createPreconnect({sockets:1},{isOnline:()=>true});warm(ses,url,()=>true);warm(ses,url,()=>true);warm(ses,'https://evil.test/',()=>false);assert.equal(calls,1);
console.log('Performance: hardware profiles, safe idle tabs, history, retry bounds, preconnect and GPU fallback OK');

const low=perf.profile({total:4*GiB,free:GiB,cores:4});assert(perf.memoryPressure(low,256*1024**2));assert(!perf.memoryPressure(low,GiB));const ultra=perf.profile({total:32*GiB,free:16*GiB,cores:8});assert(perf.memoryPressure(ultra,GiB));assert(!perf.memoryPressure(ultra,8*GiB));
