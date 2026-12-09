'use strict';
// Only the three approved portals. No changes to page data, network, click handlers or form state.
const hosts=new Set(['cc.cashimax.com','cc.exprescredito.com','cc.rapikredito.com']);
function eligible(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.has(u.hostname);}catch{return false;}}
// Electron reports working set in KiB. Sum is an approximation: shared pages may be counted twice.
function summarizeMetrics(metrics){
 if(!Array.isArray(metrics)||!metrics.length)return null;
 const rows=new Map();let memoryKiB=0,cpu=0;
 for(const p of metrics){const type=String(p.type||'Other'),mem=Math.max(0,Number(p.memory?.workingSetSize)||0),usage=Math.max(0,Number(p.cpu?.percentCPUUsage)||0);memoryKiB+=mem;cpu+=usage;const r=rows.get(type)||{type,count:0,memoryKiB:0,cpu:0};r.count++;r.memoryKiB+=mem;r.cpu+=usage;rows.set(type,r);}
 return {count:metrics.length,memoryMiB:Math.round(memoryKiB/1024),cpu:Math.round(cpu*10)/10,rows:[...rows.values()].map(r=>({type:r.type,count:r.count,memoryMiB:Math.round(r.memoryKiB/1024),cpu:Math.round(r.cpu*10)/10}))};
}
module.exports={eligible,summarizeMetrics};
