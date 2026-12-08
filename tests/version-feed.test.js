'use strict';
const assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {createVersionReader,newer}=require('../app/version-feed');
const {createUpdates}=require('../app/updates');
(async()=>{
 assert.equal(newer('0.4.10','0.4.9'),true);assert.equal(newer('0.4.7','0.4.7'),false);assert.equal(newer('0.4.7','0.5.0'),false);assert.equal(newer('0.4.8-beta','0.4.7'),false);
 let time=150000,requests=[],status=200,version='0.4.7';
 const read=createVersionReader({fast:true,now:()=>time,fetcher:async(url,opts)=>{requests.push({url,opts});return {status,ok:status===200,headers:{get:k=>k==='etag'?'test-tag':k==='retry-after'?'90':null},text:async()=>JSON.stringify({schema:1,version})};}});
 assert.equal(await read(),'0.4.7');status=304;time+=15000;assert.equal(await read(),'0.4.7');assert.equal(requests[1].opts.headers['If-None-Match'],'test-tag');assert.notEqual(requests[0].url,requests[1].url);
 status=200;version='0.4.8';assert.equal(await read({fresh:true}),'0.4.8');assert(!requests.at(-1).opts.headers['If-None-Match']);assert.match(requests.at(-1).url,/manual=/);assert.equal(requests.at(-1).opts.cache,'no-store');
 status=429;await assert.rejects(read,e=>e.retryAfter===90000);status=200;version='bad';await assert.rejects(read,/Indicador inválido/);
 const u=new EventEmitter();let checks=0,reads=0,manifest='0.4.7',ticks=[],downloads=0;
 u.checkForUpdates=async()=>{checks++;u.emit('checking-for-update');u.emit('update-available',{version:manifest});};
 u.downloadUpdate=async()=>{downloads++;};
 const c=createUpdates({app:{isPackaged:true,getVersion:()=> '0.4.7'},updater:u,onChange:()=>{},save:()=>{},fast:true,interval:15000,readVersion:async()=>{reads++;return manifest;}});
 const set=global.setInterval,clear=global.clearInterval;
 try{global.setInterval=(fn,ms)=>{ticks.push({fn,ms});return 77;};global.clearInterval=()=>{};c.start();c.start();await new Promise(r=>setImmediate(r));assert.equal(ticks.length,1);assert.equal(ticks[0].ms,15000);assert.equal(c.get().phase,'current');assert.equal(checks,0);await ticks[0].fn();assert.equal(checks,0);manifest='0.4.8';await ticks[0].fn();assert.equal(checks,1);assert.equal(c.get().phase,'available');assert.equal(c.get().target,'0.4.8');await ticks[0].fn();assert.equal(checks,1);manifest='0.4.9';await ticks[0].fn();assert.equal(checks,2);assert.equal(c.get().target,'0.4.9');assert.equal(downloads,0);assert.ok(reads>=5);c.stop();}
 finally{global.setInterval=set;global.clearInterval=clear;}
 const stale=new EventEmitter();let expected='0.5.8',confirmed=false,manualReads=0,verifications=0;
 stale.checkForUpdates=async()=>{verifications++;stale.emit('checking-for-update');if(confirmed)stale.emit('update-available',{version:expected});else stale.emit('update-not-available');};
 const a=createUpdates({app:{isPackaged:true,getVersion:()=> '0.5.7'},updater:stale,onChange:()=>{},save:()=>{},readVersion:async opts=>{assert.equal(opts.fresh,true);manualReads++;return expected;}});
 await a.check();assert.equal(a.get().phase,'pending');assert.equal(a.get().target,'0.5.8');assert.equal(manualReads,1);assert.equal(verifications,1);
 confirmed=true;await a.check();assert.equal(a.get().phase,'available');assert.equal(a.get().target,'0.5.8');assert.equal(manualReads,2);assert.equal(verifications,2);
 console.log('Indicador de versión: sin comprobaciones completas repetidas, detección y caché condicional OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
