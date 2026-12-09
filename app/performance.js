'use strict';
const os=require('node:os');
const fs=require('node:fs');
const MiB=1024*1024;
function profile({total=os.totalmem(),free=os.freemem(),cores=os.availableParallelism?.()||os.cpus().length,platform=process.platform}={}){
 const ramMiB=Math.max(1,Math.round(total/MiB)),freeMiB=Math.max(0,Math.round(free/MiB));
 const tier=ramMiB<=4608||cores<=2?'low':ramMiB>=15360&&cores>=6?'ultra':'balanced';
 const spec={low:{name:'Bajo consumo',idleMs:120000,cacheMiB:128,sockets:1},balanced:{name:'Equilibrado',idleMs:300000,cacheMiB:512,sockets:1},ultra:{name:'Ultra rendimiento',idleMs:900000,cacheMiB:1024,sockets:2}}[tier];
 return {tier,ramMiB,freeMiB,cores,platform,...spec};
}
function memoryPressure(spec,free=os.freemem()){return free<Math.max(512*MiB,Math.min(2048*MiB,spec.ramMiB*MiB*.08));}
function idleDelay(spec,free=os.freemem()){return free<512*MiB?Math.min(spec.idleMs,120000):spec.idleMs;}
function safeReadURL(raw){try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='www.google.com'&&!u.port&&!u.username&&!u.password&&u.pathname==='/search'&&u.searchParams.has('q');}catch{return false;}}
function canSleep(t,{now=Date.now(),delay,active,loading,audible,capturing,popup,downloads,history}={}){
 return !!t&&t.id!==active&&!t.pinned&&!t.error&&!t.sleeping&&!t.interacted&&!loading&&!audible&&!capturing&&!popup&&!downloads&&safeReadURL(t.url)&&Number.isFinite(t.inactiveSince)&&now-t.inactiveSince>=delay&&!!history;
}
function safeHistory(w,allowed){try{const h=w.navigationHistory,entries=h.getAllEntries(),index=h.getActiveIndex();if(!Array.isArray(entries)||!entries.length||entries.length>50||!Number.isInteger(index)||index<0||index>=entries.length||!entries.every(e=>safeReadURL(e.url)&&allowed(e.url)))return null;return {index,entries:entries.map(e=>({url:e.url,title:String(e.title||'').slice(0,80)}))};}catch{return null;}}
const transient=new Set([-21,-100,-101,-102,-106,-118,-109,-130,-137]);
function retryDelay(code,attempt){return transient.has(code)&&attempt<2?[900,2500][attempt]:0;}
function gpuFallback(file,now=Date.now()){try{const x=JSON.parse(fs.readFileSync(file,'utf8'));return Number.isFinite(x.time)&&x.time<=now&&now-x.time<7*86400000;}catch{return false;}}
function observeGPU(app,file,trace=()=>{},now=Date.now){
 let failures=[];app.on('child-process-gone',(_e,d)=>{if(d?.type!=='GPU'||!['crashed','abnormal-exit','oom','launch-failed','integrity-failure'].includes(d.reason))return;const t=now();failures=failures.filter(x=>t-x<120000);failures.push(t);if(failures.length!==2)return;try{fs.writeFileSync(file,JSON.stringify({time:t}),{mode:0o600});trace('GPU: fallos repetidos; modo gráfico seguro en el próximo arranque.');}catch{}});
}
function createPreconnect(spec,net){const sessions=new WeakMap();return (ses,raw,allowed)=>{try{if(typeof ses?.preconnect!=='function'||net.isOnline?.()===false||!allowed(raw))return;const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return;let last=sessions.get(ses);if(!last){last=new Map();sessions.set(ses,last);}const key=u.origin,now=Date.now();if(last.has(key)&&now-last.get(key)<60000)return;if(last.size>=24)last.delete(last.keys().next().value);last.set(key,now);ses.preconnect({url:key,numSockets:spec.sockets});}catch{}};}
module.exports={profile,memoryPressure,idleDelay,safeReadURL,canSleep,safeHistory,retryDelay,gpuFallback,observeGPU,createPreconnect};
