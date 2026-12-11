'use strict';
const hosts=Object.freeze(['cc.exprescredito.com','cc.rapikredito.com','cc.cashimax.com']);
function supported(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname);}catch{return false;}}
function cleanShortcuts(raw){
 const seen=new Set(),out=[];for(const item of Array.isArray(raw)?raw.slice(0,200):[]){
  if(typeof item?.key!=='string'||typeof item?.text!=='string')continue;
  const key=item.key.trim().toLowerCase(),text=item.text.trim();
  if(!/^[a-z0-9_-]{1,24}$/.test(key)||!text||text.length>2000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)||seen.has(key))continue;
  seen.add(key);out.push({key,text});
 }return out;
}
function cleanPrefs(raw){return {powerText:raw?.powerText===true,shortcuts:cleanShortcuts(Array.isArray(raw?.shortcuts)?raw.shortcuts:[{key:'nn',text:'no contesta'}]),dock:raw?.dock!==false,references:raw?.references===true,workPlan:raw?.workPlan===true,never:[...new Set(Array.isArray(raw?.never)?raw.never.filter(v=>supported(v)&&new URL(v).origin===v):[])].slice(0,3)};}
module.exports={hosts,supported,cleanPrefs,cleanShortcuts};
