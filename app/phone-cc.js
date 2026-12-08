'use strict';
// Passive observation only: never read authorization headers, cookies, storage, case IDs or replay requests.
const ORIGIN='https://cc.exprescredito.com';
const ENDPOINT=ORIGIN+'/api/cc/workstation/callInfinity';
function sameOrigin(url){try{return new URL(url).origin===ORIGIN;}catch{return false;}}
function eligible(d,top){return d?.url===ENDPOINT&&d.method==='POST'&&d.resourceType==='xhr'&&Number.isSafeInteger(d.id)&&Number.isSafeInteger(d.webContentsId)&&sameOrigin(top)&&(!d.initiatorOrigin||d.initiatorOrigin===ORIGIN);}
function numberFromUpload(parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>8)return '';
 let n=0;const chunks=[];for(const p of parts){if(!Buffer.isBuffer(p?.bytes)||p.file||p.blobUUID)return '';n+=p.bytes.length;if(n>4096)return '';chunks.push(p.bytes);}
 try{const phone=JSON.parse(Buffer.concat(chunks).toString('utf8'))?.phone;return typeof phone==='string'&&/^\+?[0-9]{6,15}$/.test(phone)?phone:'';}catch{return '';}
}
function createCallObserver({now=Date.now,ttl=60000}={}){
 const pending=new Map();let latest=null;
 function prune(){for(const [id,p] of pending)if(now()-p.at>=ttl)pending.delete(id);if(latest&&now()-latest.at>=ttl)latest=null;}
 function begin(d,top){prune();if(!eligible(d,top))return false;const phone=numberFromUpload(d.uploadData);if(!phone)return false;if(pending.size>=16)pending.delete(pending.keys().next().value);pending.set(d.id,{phone,at:now(),owner:d.webContentsId});return true;}
 function drop(d){pending.delete(d?.id);}
 function complete(d,top){prune();const p=pending.get(d?.id);drop(d);if(!p||!eligible(d,top)||p.owner!==d.webContentsId||d.statusCode!==200||d.fromCache||d.error&&d.error!=='net::OK')return false;latest={...p,at:now()};return true;}
 function snapshot(owner,top){prune();return latest&&latest.owner===owner&&sameOrigin(top)?{phone:latest.phone,status:'http-accepted'}:null;}
 function clear(){pending.clear();latest=null;}
 return {begin,drop,complete,snapshot,clear};
}
module.exports={createCallObserver,numberFromUpload,ENDPOINT};
