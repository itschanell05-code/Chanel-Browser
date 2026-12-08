'use strict';
// Handle Electron's event-object and older positional navigation signatures.
// Unknown frame metadata is always treated as a top-level navigation.
function navigationInfo(event,details,legacyMain){
 const d=details&&typeof details==='object'?details:null;
 const url=typeof event?.url==='string'?event.url:typeof d?.url==='string'?d.url:typeof details==='string'?details:'';
 const main=typeof event?.isMainFrame==='boolean'?event.isMainFrame:typeof d?.isMainFrame==='boolean'?d.isMainFrame:typeof legacyMain==='boolean'?legacyMain:true;
 return {url,main};
}
function safeDomain(raw){
 try{const h=new URL(raw).hostname.toLowerCase();
 if(!h||h.length>253||!/^[a-z0-9.-]+$/.test(h))return 'sin dominio';
 // Dynamic attachment names may contain identifiers; omit their subdomains.
 for(const suffix of ['googleusercontent.com','usercontent.google.com','usercontent.goog'])if(h.endsWith('.'+suffix))return '*.'+suffix;
 return h;
 }catch{return 'sin dominio';}
}
function createDiagnostics({limit=40,clock=Date.now}={}){
 const rows=new Map();
 return {record(kind,top,target,code){
  if(!['frame','main','image','xhr','media','object','popup','permission','script','stylesheet','font','webSocket','other'].includes(kind))return;
  const reason=typeof code==='number'&&Number.isInteger(code)?String(code):typeof code==='string'&&/^(?:net::ERR_[A-Z0-9_]+|POLICY|DENIED|STORAGE_ACCESS_DENIED|TOP_LEVEL_STORAGE_ACCESS_DENIED|CLIPBOARD_WRITE_DENIED|ERROR)$/.test(code)?code:'ERROR';
  const source=safeDomain(top),destination=safeDomain(target);
  const key=[kind,source,destination,reason].join(' | ');
  const row=rows.get(key);rows.delete(key);rows.set(key,{kind,source,destination,reason,count:(row?.count||0)+1,time:clock()});
  while(rows.size>limit)rows.delete(rows.keys().next().value);
 },snapshot(){return [...rows.values()].reverse().map(x=>({...x}));},clear(){rows.clear();}};
}
module.exports={navigationInfo,safeDomain,createDiagnostics};
