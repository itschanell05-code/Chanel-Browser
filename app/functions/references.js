'use strict';
const crypto=require('node:crypto');
const clean=v=>typeof v==='string'?v.replace(/[\t\r\n]+/g,' ').trim().slice(0,200):'';
function phone(v){if(typeof v!=='string'||!/^\+?[\d\s().-]+$/.test(v.trim()))return null;const n=v.replace(/\D/g,'');return n.length===10?n:n.length===12&&n.startsWith('52')?n.slice(2):null;}
function matches(n,mask){if(!n||typeof mask!=='string')return false;if(!mask.includes('*'))return phone(mask)===n;if(!/^[+\d\s().*-]+$/.test(mask))return false;const [first,...rest]=mask.split(/\*+/),a=first.replace(/\D/g,''),b=(rest.at(-1)||'').replace(/\D/g,'');return !!(a||b)&&n.startsWith(a)&&n.endsWith(b);}
function createReferenceCopy(clipboard,{now=Date.now}={}){
 let tx=null,timer,tail=Promise.resolve();
 // Electron >=44 reads AND writes asynchronously. Serialize the entire transaction,
 // including cancellation, so a pending write cannot overwrite the next copy.
 function enqueue(fn){const task=tail.then(fn);tail=task.catch(()=>{});return task;}
 async function cancel(){const t=tx;tx=null;clearTimeout(timer);if(!t)return;try{if(t.touched&&await clipboard.readText()===t.owned)await clipboard.writeText(t.original);}catch{}}
 async function run(owner,cmd,v,authorized){
  if(!authorized()){if(tx?.owner===owner)await cancel();return {disabled:true};}
  if(cmd==='begin'){
   if(tx){if(now()>tx.expires)await cancel();else return {error:'Hay una copia en curso.'};}
   if(!Array.isArray(v?.rows)||v.rows.length!==2)return {error:'Se requieren dos filas.'};
   const rows=v.rows.map(r=>({name:clean(r?.name),mask:clean(r?.mask)}));
   if(rows.some(r=>!r.name||!r.mask))return {error:'Datos incompletos.'};
   const original=await clipboard.readText();if(!authorized())return {disabled:true};
   const ticket=crypto.randomUUID();tx={owner,ticket,rows,original,owned:'',touched:false,numbers:[],expires:now()+15000,marker:'',step:-1};
   timer=setTimeout(()=>{enqueue(async()=>{if(tx?.ticket===ticket)await cancel();}).catch(()=>{});},15000);timer.unref?.();return {ticket};
  }
  if(!tx||tx.owner!==owner||v?.ticket!==tx.ticket)return {error:'Copia no disponible.'};
  if(now()>tx.expires){await cancel();return {error:'Tiempo agotado.'};}
  if(cmd==='cancel'){await cancel();return {ok:true};}
  if(cmd==='prepare'&&v.index===tx.numbers.length&&v.index<2&&tx.step!==v.index){
   if(tx.touched&&await clipboard.readText()!==tx.owned){await cancel();return {error:'El portapapeles cambió.'};}
   if(!authorized()){await cancel();return {disabled:true};}
   tx.step=v.index;tx.marker='CHANEL-'+crypto.randomUUID();tx.owned=tx.marker;tx.touched=true;
   await clipboard.writeText(tx.marker);return {ok:true};
  }
  if(cmd==='poll'&&tx.step===v.index&&v.index===tx.numbers.length&&v.index<2){
   const value=await clipboard.readText();if(!authorized()){await cancel();return {disabled:true};}
   const n=phone(value);if(value!==tx.marker&&matches(n,tx.rows[v.index].mask)){tx.numbers.push(n);tx.owned=value;return {ok:true,count:tx.numbers.length};}
   return {ok:false,reason:value===tx.marker?'unchanged':n?'mismatch':'invalid'};
  }
  if(cmd==='finish'&&tx.numbers.length===2){
   if(await clipboard.readText()!==tx.owned){await cancel();return {error:'El portapapeles cambió.'};}
   if(!authorized()){await cancel();return {disabled:true};}
   const out=['52'+tx.numbers[1],tx.rows[1].name,tx.rows[0].name,tx.numbers[0]].join('\t');
   await clipboard.writeText(out);tx=null;clearTimeout(timer);return {ok:true};
  }
  return {error:'Orden de copia inválida.'};
 }
 return {run:(owner,cmd,v,authorized=()=>true)=>enqueue(async()=>{try{return await run(owner,cmd,v,authorized);}catch{if(tx?.owner===owner)await cancel();return {error:'No se pudo acceder al portapapeles.'};}}),cancelOwner:owner=>enqueue(async()=>{if(tx?.owner===owner)await cancel();})};
}
module.exports={phone,matches,createReferenceCopy};
