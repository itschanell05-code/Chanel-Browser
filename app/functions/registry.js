'use strict';
const hosts=Object.freeze(['cc.exprescredito.com','cc.rapikredito.com','cc.cashimax.com']);
function supported(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname);}catch{return false;}}
function cleanPrefs(raw){return {dock:raw?.dock!==false,references:raw?.references===true,never:[...new Set(Array.isArray(raw?.never)?raw.never.filter(v=>supported(v)&&new URL(v).origin===v):[])].slice(0,3)};}
module.exports={hosts,supported,cleanPrefs};
