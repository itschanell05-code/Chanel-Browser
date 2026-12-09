'use strict';
// Only the three approved portals. No changes to page data, network, click handlers or form state.
const hosts=new Set(['cc.cashimax.com','cc.exprescredito.com','cc.rapikredito.com']);
function eligible(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.has(u.hostname);}catch{return false;}}
function portalCSS(low=false){
 const duration=low?40:90;
 return [
  '.el-select__popper.el-zoom-in-top-enter-active,.el-select__popper.el-zoom-in-top-leave-active,.el-select-dropdown.el-zoom-in-top-enter-active,.el-select-dropdown.el-zoom-in-top-leave-active,.el-popper.el-zoom-in-top-enter-active,.el-popper.el-zoom-in-top-leave-active,.el-dropdown__popper.el-zoom-in-top-enter-active,.el-dropdown__popper.el-zoom-in-top-leave-active{transition-duration:'+duration+'ms!important;transition-delay:0ms!important;animation-duration:'+duration+'ms!important;}',
  '.el-select__wrapper,.el-select__caret,.el-input__wrapper,.el-select-dropdown__item{transition-duration:'+duration+'ms!important;}',
  '.cd3-dock{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:#e9f2fc!important;box-shadow:0 3px 12px #20314a20!important;}.cd3-dock.cd3-pink{background:#f8e7ef!important;}',
  ...(low?['.el-select__popper,.el-dropdown__popper{box-shadow:0 2px 8px #0002!important;}']:[])
 ].join('\n');
}
// Electron reports working set in KiB. Sum is an approximation: shared pages may be counted twice.
function summarizeMetrics(metrics){
 if(!Array.isArray(metrics)||!metrics.length)return null;
 const rows=new Map();let memoryKiB=0,cpu=0;
 for(const p of metrics){const type=String(p.type||'Other'),mem=Math.max(0,Number(p.memory?.workingSetSize)||0),usage=Math.max(0,Number(p.cpu?.percentCPUUsage)||0);memoryKiB+=mem;cpu+=usage;const r=rows.get(type)||{type,count:0,memoryKiB:0,cpu:0};r.count++;r.memoryKiB+=mem;r.cpu+=usage;rows.set(type,r);}
 return {count:metrics.length,memoryMiB:Math.round(memoryKiB/1024),cpu:Math.round(cpu*10)/10,rows:[...rows.values()].map(r=>({type:r.type,count:r.count,memoryMiB:Math.round(r.memoryKiB/1024),cpu:Math.round(r.cpu*10)/10}))};
}
module.exports={eligible,portalCSS,summarizeMetrics};
