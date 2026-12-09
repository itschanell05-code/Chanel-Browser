'use strict';
const crypto=require('node:crypto');
const clean=v=>typeof v==='string'?v.replace(/[\t\r\n]+/g,' ').trim().slice(0,200):'';
function phone(v){if(typeof v!=='string'||!/^\+?[\d\s().-]+$/.test(v.trim()))return null;const n=v.replace(/\D/g,'');return n.length===10?n:n.length===12&&n.startsWith('52')?n.slice(2):null;}
function matches(n,mask){if(!n||typeof mask!=='string')return false;if(!mask.includes('*'))return phone(mask)===n;if(!/^[+\d\s().*-]+$/.test(mask))return false;const [first,...rest]=mask.split(/\*+/),a=first.replace(/\D/g,''),b=(rest.at(-1)||'').replace(/\D/g,'');return !!(a||b)&&n.startsWith(a)&&n.endsWith(b);}
function createReferenceCopy(clipboard,{now=Date.now}={}){
 let tx=null,timer;
 function cancel(){const t=tx;tx=null;clearTimeout(timer);if(!t)return;try{if(t.touched&&clipboard.readText()===t.owned)clipboard.writeText(t.original);}catch{}}
 function run(owner,cmd,v){
  if(cmd==='begin'){
   if(tx){if(now()>tx.expires)cancel();else return {error:'Hay una copia en curso.'};}
   if(!Array.isArray(v?.rows)||v.rows.length!==2)return {error:'Se requieren dos filas.'};
   const rows=v.rows.map(r=>({name:clean(r?.name),mask:clean(r?.mask)}));
   if(rows.some(r=>!r.name||!r.mask))return {error:'Datos incompletos.'};
   const ticket=crypto.randomUUID();tx={owner,ticket,rows,original:clipboard.readText(),owned:'',touched:false,numbers:[],expires:now()+15000,marker:'',step:-1};timer=setTimeout(cancel,15000);timer.unref?.();return {ticket};
  }
  if(!tx||tx.owner!==owner||v?.ticket!==tx.ticket)return {error:'Copia no disponible.'};
  if(now()>tx.expires){cancel();return {error:'Tiempo agotado.'};}
  if(cmd==='cancel'){cancel();return {ok:true};}
  if(cmd==='prepare'&&v.index===tx.numbers.length&&v.index<2&&tx.step!==v.index){
   if(tx.touched&&clipboard.readText()!==tx.owned){cancel();return {error:'El portapapeles cambió.'};}
   tx.step=v.index;tx.marker='CHANEL-'+crypto.randomUUID();clipboard.writeText(tx.marker);tx.owned=tx.marker;tx.touched=true;return {ok:true};
  }
  if(cmd==='poll'&&tx.step===v.index&&v.index===tx.numbers.length&&v.index<2){
   const value=clipboard.readText(),n=phone(value);if(value!==tx.marker&&matches(n,tx.rows[v.index].mask)){tx.numbers.push(n);tx.owned=value;return {ok:true};}return {ok:false,reason:value===tx.marker?'unchanged':n?'mismatch':'invalid'};
  }
  if(cmd==='finish'&&tx.numbers.length===2){
   if(clipboard.readText()!==tx.owned){cancel();return {error:'El portapapeles cambió.'};}
   const out=['52'+tx.numbers[1],tx.rows[1].name,tx.rows[0].name,tx.numbers[0]].join('\t');clipboard.writeText(out);tx=null;clearTimeout(timer);return {ok:true};
  }
  return {error:'Orden de copia inválida.'};
 }
 return {run,cancelOwner:owner=>{if(tx?.owner===owner)cancel();}};
}
module.exports={phone,matches,createReferenceCopy};
