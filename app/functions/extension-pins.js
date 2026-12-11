'use strict';
const {createHash,timingSafeEqual}=require('node:crypto');
const defaults=Object.freeze({references:'9aa1a911dbe9f519205ae216531e280867f5ed00fde2ef6ca1fd2d87bee2a9ac',workPlan:'0670b5b20e4aa72779ee5068d74d8aa4e66ebe67e273da55a32351e82c34fa59'});
const ids=Object.keys(defaults);
// Public policy: PIN digests are an activation convenience, not a security boundary.
function validatePins(raw){if(raw===undefined)return {...defaults};if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!ids.includes(k))||ids.some(k=>typeof raw[k]!=='string'||!/^[a-f0-9]{64}$/.test(raw[k])))throw Error('Claves de extensiones inválidas.');return Object.fromEntries(ids.map(k=>[k,raw[k]]));}
function hashPin(id,pin){if(!ids.includes(id)||typeof pin!=='string'||!/^\d{4,12}$/.test(pin))throw Error('Usa de 4 a 12 dígitos.');return createHash('sha256').update('chanel-extension:'+id+':'+pin).digest('hex');}
function verifyPin(id,pin,config){try{return timingSafeEqual(Buffer.from(hashPin(id,pin),'hex'),Buffer.from(validatePins(config)[id],'hex'));}catch{return false;}}
function updatePins(current,changes){const next=validatePins(current);if(changes===undefined)return next;if(!changes||typeof changes!=='object'||Array.isArray(changes)||Object.keys(changes).some(k=>!ids.includes(k)))throw Error('Claves de extensiones inválidas.');for(const id of ids){if(changes[id]!==undefined&&changes[id]!=='')next[id]=hashPin(id,changes[id]);}return next;}
module.exports={defaults,validatePins,hashPin,verifyPin,updatePins};
