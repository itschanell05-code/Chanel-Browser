'use strict';
const assert=require('node:assert/strict');
const {createCallObserver,numberFromUpload,PATH,ORIGINS}=require('../app/phone-cc');
const top='https://cc.exprescredito.com/workbench';let time=1000;const ENDPOINT=new URL(top).origin+PATH;
const c=createCallObserver({now:()=>time,ttl:1000});
const payload=Buffer.from(JSON.stringify({caseNo:'SYNTHETIC',phone:'5550101234',ignored:'NOT_RETAINED'}));
const d={id:1,webContentsId:12,method:'POST',resourceType:'xhr',url:ENDPOINT,initiatorOrigin:new URL(top).origin,uploadData:[{bytes:payload.subarray(0,10)},{bytes:payload.subarray(10)}]};
assert.equal(numberFromUpload(d.uploadData),'5550101234');
assert.equal(numberFromUpload([{file:'test'}]),'');
assert.equal(numberFromUpload([{bytes:Buffer.alloc(4097)}]),'');
assert.equal(numberFromUpload([{bytes:Buffer.from('{"phone":"invalid"}')}]),'');
assert(!c.begin({...d,url:ENDPOINT+'/fake'},top));
assert(!c.begin({...d,method:'GET'},top));
assert(!c.begin({...d,initiatorOrigin:'https://example.com'},top));
assert(!c.begin(d,'https://example.com'));
assert(!c.begin({...d,resourceType:'subFrame'},top));
assert(c.begin(d,top));
assert.equal(c.snapshot(12,top),null);
assert(!c.complete({...d,statusCode:403},top));
assert(c.begin(d,top));
assert(!c.complete({...d,webContentsId:13,statusCode:200},top));
assert(c.begin(d,top));
assert(!c.complete({...d,statusCode:200,fromCache:true},top));
assert(c.begin(d,top));
assert(!c.complete({...d,statusCode:200},top));assert.equal(c.snapshot(12,top),null);assert(c.result(12,top,'5550101234',true));
assert.deepEqual(c.snapshot(12,top),{phone:'5550101234',status:'cc-accepted',portal:'Exprescredito'});
assert.equal(c.snapshot(13,top),null);
assert.equal(c.snapshot(12,'https://example.com'),null);
assert(!c.complete({...d,statusCode:200},top));
time+=1001;assert.equal(c.snapshot(12,top),null);
assert(c.begin(d,top));c.drop(d);assert(!c.complete({...d,statusCode:200},top));
assert(c.begin(d,top));c.clear();assert(!c.complete({...d,statusCode:200},top));
console.log('CC phone: passive exact origin, bounded body, HTTP completion, no credential retention, no replay, expiration and isolation OK');

assert.equal(ORIGINS.length,3);
for(const [host,label] of [['cc.exprescredito.com','Exprescredito'],['cc.rapikredito.com','Rapikredito'],['cc.cashimax.com','Cashimax']]){
 const origin='https://'+host, page=origin+'/workbench',request={...d,url:origin+PATH,initiatorOrigin:origin};
 c.clear();assert(c.begin(request,page));assert(!c.result(12,page,'5550101234',true));assert(c.complete({...request,statusCode:200},page));
 assert.deepEqual(c.snapshot(12,page),{phone:'5550101234',status:'cc-accepted',portal:label});
 for(const other of ORIGINS.filter(o=>o!==origin)){
 assert.equal(c.snapshot(12,other+'/workbench'),null);
 assert(!c.begin(request,other+'/workbench'));
 c.clear();assert(c.begin(request,page));assert(!c.complete({...request,url:other+PATH,initiatorOrigin:other,statusCode:200},other+'/workbench'));
 }
 assert(!c.begin({...request,url:origin+PATH+'?x=1'},page));
 assert(!c.begin(request,'https://'+host+'.example.com/workbench'));
 assert(!c.begin(request,'http://'+host+'/workbench'));
 assert(!c.begin(request,'https://'+host+':444/workbench'));
}
console.log('Three exact corporate CC origins; no cross-portal call leakage');

c.clear();assert(c.begin(d,top));assert(!c.result(12,top,'5550101234',false));assert(!c.complete({...d,statusCode:200},top));assert.equal(c.snapshot(12,top),null);
c.clear();assert(c.begin(d,top));assert(!c.complete({...d,statusCode:200},top));assert(!c.result(12,top,'5550101234',false));assert.equal(c.snapshot(12,top),null);
c.clear();assert(c.begin(d,top));assert(!c.result(13,top,'5550101234',true));assert(!c.result(12,top,'5550109999',true));assert(!c.complete({...d,statusCode:200},top));assert.equal(c.snapshot(12,top),null);
console.log('HTTP 200 is not application success; rejected calls never appear');
