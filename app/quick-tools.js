'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {atomicWriter}=require('./session-store');
const MODEL='gemini-3.5-flash-lite',ENDPOINT='https://generativelanguage.googleapis.com/v1beta/models/'+MODEL+':generateContent';
const empty=()=>({version:1,notes:[],key:''});
const validKey=k=>typeof k==='string'&&/^[A-Za-z0-9_-]{20,250}$/.test(k);
const colors=new Set(['yellow','pink','blue','green','purple','gray']);
function cleanNote(raw){if(typeof raw?.title!=='string'||typeof raw?.text!=='string'||raw.title.length>80||raw.text.length>12000)return null;return {title:raw.title.trim()||'Sin título',text:raw.text,color:colors.has(raw.color)?raw.color:'yellow'};}
function createTools({file,safeStorage,fetcher,now=Date.now}){
 let data=null,loading=null,queue=Promise.resolve(),request=null;const writer=atomicWriter(file);
 const encryption=()=>safeStorage.isEncryptionAvailable()&&(process.platform!=='linux'||safeStorage.getSelectedStorageBackend?.()!=='basic_text');
 async function load(){if(data)return data;if(loading)return loading;loading=(async()=>{if(!encryption())throw Error('Almacenamiento seguro no disponible.');try{const s=await fs.promises.stat(file);if(s.size>8*1024*1024)throw Error('Archivo demasiado grande');const d=JSON.parse(safeStorage.decryptString(await fs.promises.readFile(file)));if(d.version!==1||!Array.isArray(d.notes)||d.notes.length>100||d.notes.some(n=>!cleanNote(n)||typeof n.id!=='string'||!Number.isFinite(n.updated))||!(d.key===''||validKey(d.key)))throw Error('Formato inválido');data=d;}catch(e){if(e.code!=='ENOENT')throw Error('No se pudo leer el almacenamiento seguro.');data=empty();}return data;})();try{return await loading;}finally{loading=null;}}
 function mutate(fn){const task=queue.then(async()=>{const old=await load(),next=structuredClone(old),result=fn(next);if(result?.error)return result;if(!encryption())return {error:'Almacenamiento seguro no disponible.'};if(!await writer.write(safeStorage.encryptString(JSON.stringify(next))))return {error:'No se pudo guardar.'};data=next;return result;});queue=task.catch(()=>{});return task;}
 async function ask(value){
  if(request)return {error:'Hay una consulta en curso.'};
  const prompt=typeof value?.prompt==='string'?value.prompt.trim():'';
  if(!prompt||prompt.length>6000||value?.consent!==true)return {error:'Escribe una consulta y confirma el envío a Google.'};
  const controller=new AbortController();request=controller;const timeout=setTimeout(()=>controller.abort(),30000);
  try{const d=await load();if(!d.key)return {error:'Configura primero tu clave de Google AI Studio.'};if(controller.signal.aborted)return {error:'Consulta cancelada.'};
   const r=await fetcher(ENDPOINT,{method:'POST',credentials:'omit',redirect:'error',signal:controller.signal,headers:{'Content-Type':'application/json','x-goog-api-key':d.key},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:1024}})});
   if(!r.ok)return {error:r.status===429?'Cuota de Google agotada. Intenta más tarde.':[401,403].includes(r.status)?'Clave sin autorización. Revisa AI Studio.':'Google no respondió correctamente ('+r.status+').'};
   const raw=await r.text();if(raw.length>256000)return {error:'Respuesta demasiado larga.'};const j=JSON.parse(raw);
   const text=(j.candidates?.[0]?.content?.parts||[]).filter(p=>typeof p.text==='string'&&p.thought!==true).map(p=>p.text).join('\n').trim().slice(0,16000);
   return text?{text}:{error:'Google no devolvió texto. Reformula tu consulta.'};
  }catch{return {error:controller.signal.aborted?'Consulta cancelada o tiempo agotado.':'No se pudo conectar con Google.'};}finally{clearTimeout(timeout);if(request===controller)request=null;}
 }
 async function run(cmd,value){try{
  if(cmd==='cancel'){request?.abort();return {ok:true};}
  if(cmd==='status'){const d=await load();return {configured:!!d.key};}
  if(cmd==='notes'){await queue;return {notes:(await load()).notes.map(n=>({...n}))};}
  if(cmd==='saveNote'){const note=cleanNote(value);if(!note)return {error:'Nota inválida o demasiado larga.'};return await mutate(d=>{const index=d.notes.findIndex(n=>n.id===value.id);if(value.id&&index<0)return {error:'Nota no encontrada.'};if(index<0&&d.notes.length>=100)return {error:'Límite de 100 notas.'};const n={...note,id:index>=0?d.notes[index].id:crypto.randomUUID(),updated:now()};if(index>=0)d.notes[index]=n;else d.notes.unshift(n);return {note:n};});}
  if(cmd==='deleteNote')return await mutate(d=>{const i=d.notes.findIndex(n=>n.id===value);if(i<0)return {error:'Nota no encontrada.'};d.notes.splice(i,1);return {ok:true};});
  if(cmd==='setKey'){const key=typeof value==='string'?value.trim():null;if(key===null||key!==''&&!validKey(key))return {error:'Clave no válida.'};return await mutate(d=>{d.key=key;return {configured:!!key};});}
  if(cmd==='ask')return await ask(value);
  return {error:'Acción no disponible.'};
 }catch{return {error:'No se pudo acceder al almacenamiento seguro.'};}}
 return {run,cancel:()=>request?.abort()};
}
module.exports={createTools,MODEL,ENDPOINT,cleanNote,validKey};
