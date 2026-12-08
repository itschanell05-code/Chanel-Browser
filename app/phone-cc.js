'use strict';
// Passive observation only: never read authorization headers, cookies, storage, case IDs or replay requests.
const {hosts,supported}=require('./functions/registry');
const PATH='/api/cc/workstation/callInfinity';
const ORIGINS=Object.freeze(hosts.map(h=>'https://'+h));
const PORTALS=Object.freeze({'https://cc.exprescredito.com':'Exprescredito','https://cc.rapikredito.com':'Rapikredito','https://cc.cashimax.com':'Cashimax'});
function portalOrigin(url){try{if(!supported(url))return '';const o=new URL(url).origin;return ORIGINS.includes(o)?o:'';}catch{return '';}}
function eligible(d,top){const o=portalOrigin(top);return !!o&&d?.url===o+PATH&&d.method==='POST'&&d.resourceType==='xhr'&&Number.isSafeInteger(d.id)&&Number.isSafeInteger(d.webContentsId)&&(!d.initiatorOrigin||d.initiatorOrigin===o);}
function numberFromUpload(parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>8)return '';
 let n=0;const chunks=[];for(const p of parts){if(!Buffer.isBuffer(p?.bytes)||p.file||p.blobUUID)return '';n+=p.bytes.length;if(n>4096)return '';chunks.push(p.bytes);}
 try{const phone=JSON.parse(Buffer.concat(chunks).toString('utf8'))?.phone;return typeof phone==='string'&&/^\+?[0-9]{6,15}$/.test(phone)?phone:'';}catch{return '';}
}
function createCallObserver({now=Date.now,ttl=60000}={}){
 const pending=new Map();let latest=null;
 function prune(){for(const [id,p] of pending)if(now()-p.at>=ttl)pending.delete(id);if(latest&&now()-latest.at>=ttl)latest=null;}
 function begin(d,top){prune();if(!eligible(d,top))return false;const phone=numberFromUpload(d.uploadData);if(!phone)return false;if(pending.size>=16)pending.delete(pending.keys().next().value);pending.set(d.id,{phone,at:now(),owner:d.webContentsId,origin:portalOrigin(top)});return true;}
 function drop(d){pending.delete(d?.id);}
 function complete(d,top){prune();const p=pending.get(d?.id);drop(d);if(!p||!eligible(d,top)||p.owner!==d.webContentsId||p.origin!==portalOrigin(top)||d.statusCode!==200||d.fromCache||d.error&&d.error!=='net::OK')return false;latest={...p,at:now()};return true;}
 function snapshot(owner,top){prune();return latest&&latest.owner===owner&&latest.origin===portalOrigin(top)?{phone:latest.phone,status:'http-accepted',portal:PORTALS[latest.origin]}:null;}
 function clear(){pending.clear();latest=null;}
 return {begin,drop,complete,snapshot,clear};
}
module.exports={createCallObserver,numberFromUpload,PATH,ORIGINS};
