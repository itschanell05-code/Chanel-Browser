'use strict';
// Isolated, sandboxed preload. No page-facing API, no network or logging.
// A password is read only after an explicit consent dialog in the browser.
const {ipcRenderer,contextBridge,webFrame}=require('electron');
if(process.isMainFrame&&location.protocol==='https:'&&['cc.exprescredito.com','cc.rapikredito.com','cc.cashimax.com'].includes(location.hostname)){
 let last=0;
 const visible=e=>e instanceof HTMLInputElement&&!e.disabled&&!e.readOnly&&e.getClientRects().length>0;
 function fields(scope){const inputs=[...scope.querySelectorAll('input')].filter(visible);const passwords=inputs.filter(e=>e.type==='password'&&e.autocomplete!=='new-password');if(passwords.length!==1)return null;const p=passwords[0];const users=inputs.filter(e=>['text','email','tel'].includes(e.type)&&!/captcha|otp|verification|verify|code|verificaci/i.test([e.name,e.id,e.autocomplete,e.placeholder].join(' ')));const u=users.find(e=>e.autocomplete==='username')||users.find(e=>/user|login|account|usuario|correo|email/i.test([e.name,e.id,e.placeholder].join(' ')))||users.filter(e=>e.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING).at(-1);return u?{u,p}:null;}
 function scopeFor(target){const form=target.closest?.('form');if(form)return form;let node=target;for(let i=0;i<7&&node&&node!==document.body;i++,node=node.parentElement)if(fields(node))return node;return null;}
 async function offer(event,scope){if(!event.isTrusted||!scope||Date.now()-last<2500)return;const f=fields(scope);if(!f||!f.u.value.trim())return;last=Date.now();const url=location.href,username=f.u.value;try{const ticket=await ipcRenderer.invoke('ne:password-consent');if(typeof ticket!=='string'||!ticket||location.href!==url||!f.u.isConnected||!f.p.isConnected||f.u.value!==username)return;const password=f.p.value;if(!password)return;ipcRenderer.send('ne:password-save',{ticket,username,password});}catch{}}
 document.addEventListener('submit',e=>{if(e.target instanceof HTMLFormElement)offer(e,e.target);},true);
 document.addEventListener('click',e=>{const b=e.target.closest?.('button,input[type=submit],[role=button]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;const label=(b.textContent||b.value||b.getAttribute('aria-label')||'').trim();if(!/^(iniciar sesión|iniciar sesion|ingresar|acceder|entrar|login|log in|sign in)$/i.test(label))return;offer(e,scopeFor(b));},true);
 ipcRenderer.on('ne:password-fill',(_e,data)=>{if(data?.origin!==location.origin||typeof data.username!=='string'||typeof data.password!=='string')return;const forms=[...document.forms].map(fields).filter(Boolean);const f=forms.length===1?forms[0]:forms.length===0?fields(document):null;if(!f)return;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;for(const [input,value] of [[f.u,data.username],[f.p,data.password]]){setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}});
}

// Read only the result of the already-issued exact same-origin callInfinity request.
// No header/cookie/storage access, request replay or native command is exposed.
if(process.isMainFrame&&['https://cc.exprescredito.com','https://cc.rapikredito.com','https://cc.cashimax.com'].includes(location.origin)){
 try{
  window.addEventListener('chanel-cc-result',e=>{try{const v=JSON.parse(e.detail);if(typeof v.phone==='string'&&/^\+?[0-9]{6,15}$/.test(v.phone)&&typeof v.ok==='boolean')ipcRenderer.send('ne:phone-cc-result',{phone:v.phone,ok:v.ok});}catch{}});
  contextBridge.executeInMainWorld({func:function(){
   const endpoint=location.origin+'/api/cc/workstation/callInfinity';
   function target(method,url){try{return String(method).toUpperCase()==='POST'&&new URL(url,location.href).href===endpoint;}catch{return false;}}
   function phone(body){try{if(typeof body!=='string'||body.length>4096)return '';const p=JSON.parse(body)?.phone;return typeof p==='string'&&/^\+?[0-9]{6,15}$/.test(p)?p:'';}catch{return '';}}
   function report(p,status,url,data){try{if(!p)return;let ok=false;if(status===200&&url===endpoint){if(typeof data==='string'&&data.length<=4096)data=JSON.parse(data);ok=data?.code===0;}window.dispatchEvent(new CustomEvent('chanel-cc-result',{detail:JSON.stringify({phone:p,ok})}));}catch{try{window.dispatchEvent(new CustomEvent('chanel-cc-result',{detail:JSON.stringify({phone:p,ok:false})}));}catch{}}}
   const X=XMLHttpRequest.prototype,open=X.open,send=X.send,requests=new WeakMap();
   X.open=function(method,url,...args){const ret=Reflect.apply(open,this,[method,url,...args]);requests.set(this,target(method,url));return ret;};
   X.send=function(body){const p=requests.get(this)?phone(body):'';if(p){this.addEventListener('loadend',()=>{try{const data=this.responseType==='json'?this.response:this.responseType===''||this.responseType==='text'?this.responseText:null;report(p,this.status,this.responseURL,data);}catch{report(p,0,'',null);}},{once:true});}return Reflect.apply(send,this,arguments);};
   const originalFetch=window.fetch;
   if(typeof originalFetch==='function')window.fetch=function(input,init){let p='';try{const url=typeof input==='string'||input instanceof URL?String(input):input.url;const method=init?.method||(typeof input==='object'&&input?.method)||'GET';if(target(method,url))p=phone(init?.body);}catch{}
    const ret=Reflect.apply(originalFetch,this,arguments);if(p)ret.then(res=>{try{const len=Number(res.headers.get('content-length'));if(res.status!==200||res.url!==endpoint||!len||len>4096){report(p,0,'',null);return;}res.clone().text().then(text=>report(p,res.status,res.url,text),()=>report(p,0,'',null));}catch{report(p,0,'',null);}},()=>report(p,0,'',null));return ret;};
  }});
 }catch{} // If observation is unavailable, fail closed: never infer acceptance from HTTP alone.
}

/* Local isolated preload: installed by the browser on dom-ready and every preference change. */
if(process.isMainFrame){
 const hosts=['https://cc.exprescredito.com','https://cc.rapikredito.com','https://cc.cashimax.com'];
 const supported=()=>hosts.includes(location.origin);
 const BTN='button[data-tracking-name="Copiar teléfono del contacto"]',MAIN='.vxe-table--main-wrapper table.vxe-table--body';
 const clean=s=>String(s??'').replace(/[\t\r\n]+/g,' ').trim(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 let enabled=false,busy=false,timer,toast,generation=0;
 function notify(message,ms=3000){if(!enabled||!document.body)return;if(!toast?.isConnected){toast=document.createElement('div');toast.style.cssText='position:fixed;bottom:24px;right:24px;z-index:2147483647;padding:14px 20px;background:#fff1f7;color:#a32a62;border:1px solid #f5b5d2;border-radius:16px;box-shadow:0 8px 32px #0002;font:600 14px system-ui;max-width:360px;pointer-events:none;white-space:pre-line';document.body.append(toast);}clearTimeout(timer);toast.textContent=message;toast.hidden=false;if(ms)timer=setTimeout(()=>{toast.hidden=true;},ms);}
 const read=row=>({id:row.getAttribute('rowid'),mask:clean(row.cells[0]?.querySelector('.inline-flex > span')?.textContent||row.cells[0]?.textContent),type:clean(row.cells[1]?.textContent),name:clean(row.cells[3]?.textContent)});
 const firstTwo=table=>[...table.querySelectorAll('tbody > tr.vxe-body--row')].slice(0,2);
 // Renew the gesture only for the two existing Copy buttons in the clicked table.
 // No permission changes, direct API calls, hidden-number guessing or page-facing IPC.
 function clickWithGesture(expected,index,url){
  if(location.href!==url||document.hidden||![0,1].includes(index))return false;
  const clean=s=>String(s??'').replace(/[\t\r\n]+/g,' ').trim();
  const selector='button[data-tracking-name="Copiar teléfono del contacto"]';
  const candidates=[...document.querySelectorAll('.vxe-table--render-wrapper')].map(w=>{
   const t=w.querySelector('.vxe-table--main-wrapper table.vxe-table--body');
   if(!t)return null;
   const headers=[...w.querySelectorAll('.vxe-table--main-wrapper table.vxe-table--header th')].map(h=>clean(h.textContent).toLowerCase());
   if(!['nombre','tipo de teléfono','relación con el contacto'].every(h=>headers.includes(h)))return null;
   const rows=[...t.querySelectorAll('tbody > tr.vxe-body--row')].slice(0,2);
   const snapshot=rows.map(row=>({id:row.getAttribute('rowid'),mask:clean(row.cells[0]?.querySelector('.inline-flex > span')?.textContent||row.cells[0]?.textContent),type:clean(row.cells[1]?.textContent),name:clean(row.cells[3]?.textContent)}));
   return JSON.stringify(snapshot)===expected?rows:null;
  }).filter(Boolean);
  if(candidates.length!==1)return false;
  const buttons=candidates[0][index]?.querySelectorAll(selector);
  if(buttons?.length!==1)return false;
  const b=buttons[0];
  if(!b.isConnected||b.disabled||b.getAttribute('aria-disabled')==='true')return false;
  b.click();return true;
 }
 async function pressCopy(snapshot,index,url){
  const code='('+clickWithGesture.toString()+')('+JSON.stringify(snapshot)+','+index+','+JSON.stringify(url)+')';
  return await webFrame.executeJavaScriptInIsolatedWorld(1003,[{code}],true)===true;
 }
 async function onReferenceClick(e){
  if(!enabled||!supported()||busy||!e.isTrusted||e.button!==0||document.hidden||!e.target.closest||e.target.closest('button,a,input,select,textarea,[role="button"]'))return;
  const wrapper=e.target.closest('.vxe-table--render-wrapper'),table=wrapper?.querySelector(MAIN);if(!table)return;
  const headers=[...wrapper.querySelectorAll('.vxe-table--main-wrapper table.vxe-table--header th')].map(th=>clean(th.textContent).toLowerCase());
  if(!['nombre','tipo de teléfono','relación con el contacto'].every(h=>headers.includes(h)))return;
  const rows=firstTwo(table);
  if(rows.length!==2){notify('No hay referencias en esta tabla.');return;}
  if(rows.some(r=>!r.querySelector(BTN))){notify('El titular o la primera referencia no tiene botón de copia.');return;}
  const ids=rows.map(r=>r.getAttribute('rowid'));if(ids[0]&&ids[0]===ids[1]){notify('Las primeras dos filas son iguales.');return;}
  const data=rows.map(read),snapshot=JSON.stringify(data),url=location.href,epoch=generation;
  const verify=()=>{if(!enabled||epoch!==generation||!supported()||location.href!==url||document.hidden||!wrapper.isConnected)throw Error('La copia fue cancelada.');const currentTable=wrapper.querySelector(MAIN),current=currentTable?firstTwo(currentTable):[];if(current.length!==2||JSON.stringify(current.map(read))!==snapshot)throw Error('La tabla cambió. Vuelve a intentarlo.');return current;};
  let ticket;busy=true;
  const call=async(cmd,v={})=>{const out=await ipcRenderer.invoke('ne:reference-copy',cmd,{ticket,...v});if(out?.error)throw Error(out.error);if(out?.disabled)throw Error('Función desactivada.');return out;};
  try{
   const start=await ipcRenderer.invoke('ne:reference-copy','begin',{rows:data});if(start?.error)throw Error(start.error);if(start?.disabled)throw Error('La función no está disponible en esta pestaña.');if(!start?.ticket)throw Error('No se inició la copia.');ticket=start.ticket;
   for(let i=0;i<2;i++){
    verify();notify(i===0?'Copiando titular…':'Titular verificado. Copiando primera referencia…',0);
    await call('prepare',{index:i});
    const b=verify()[i].querySelector(BTN);if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')throw Error('Botón de copia no disponible en fila '+(i+1)+'.');
    if(!await pressCopy(snapshot,i,url))throw Error('El botón de copia de la fila '+(i+1)+' cambió o no está disponible.');
    let ok=false,reason='unchanged';
    for(let a=0;a<35;a++){await sleep(120);verify();const result=await call('poll',{index:i});if(result?.ok){ok=true;break;}reason=result?.reason||reason;}
    if(!ok){const detail=reason==='unchanged'?'El portal no escribió en el portapapeles.':reason==='mismatch'?'El número copiado no coincide con la fila.':'El portal devolvió un formato de teléfono no válido.';throw Error('Fila '+(i+1)+': '+detail);}
   }
   verify();await call('finish');ticket=null;notify('✓ 1 referencia copiada.\nPega en Excel con Ctrl + V.');
  }catch(err){if(ticket)try{await ipcRenderer.invoke('ne:reference-copy','cancel',{ticket});}catch{}if(enabled&&epoch===generation)notify('No se completó la copia.\n'+err.message,5500);}finally{busy=false;}
 }
 ipcRenderer.on('ne:reference-state',(_event,state)=>{
  const next=state?.enabled===true&&supported();
  if(next!==enabled){enabled=next;generation++;if(enabled)document.addEventListener('click',onReferenceClick);else{document.removeEventListener('click',onReferenceClick);clearTimeout(timer);toast?.remove();toast=null;}}
  if(enabled&&state?.announce)notify('✓ Copiar referencias activado.\nHaz clic en la tabla de contactos.',4500);
 });
}

/* Power Text: local, on-demand expansion. No clipboard, network, or page-wide scans. */
if(process.isMainFrame){
 const allowedHosts=new Set(['https://cc.exprescredito.com','https://cc.rapikredito.com','https://cc.cashimax.com']);
 let expansions=new Map(),enabled=false,replacing=false;
 const word=/(?:^|[\s.,;:!?()[\]{}])([a-zA-Z0-9_-]{1,24})$/;
 function expansion(prefix){const m=word.exec(prefix.slice(-25));if(!m)return null;const value=expansions.get(m[1].toLowerCase());return value?{length:m[1].length,text:value}:null;}
 function safeField(e){
  if(!e||e.disabled||e.readOnly||e.closest('[inert],[aria-disabled="true"],[aria-readonly="true"]'))return false;
  const info=[e.name,e.id,e.autocomplete,e.placeholder,e.getAttribute('aria-label')].join(' ');
  if(/password|contrase|captcha|otp|verification|verify|verificaci|passcode|pin\b|token|login|usuario|username|email|correo|tel[eé]fono|phone|tarjeta|card|account|cuenta|search|buscar/i.test(info))return false;
  if(e.closest('form')?.querySelector('input[type="password"]'))return false;
  return true;
 }
 function expand(e){
  if(!enabled||replacing||!allowedHosts.has(location.origin)||!e.isTrusted||e.isComposing||e.inputType!=='insertText'||typeof e.data!=='string'||!/^[a-zA-Z0-9_-]$/.test(e.data)||document.hidden)return;
  const field=e.target;if(!safeField(field))return;
  if(field instanceof HTMLTextAreaElement||field instanceof HTMLInputElement&&field.type==='text'){
   const end=field.selectionEnd;if(!Number.isInteger(end)||field.selectionStart!==end)return;
   const change=expansion(field.value.slice(Math.max(0,end-26),end));if(!change||field instanceof HTMLInputElement&&/[\r\n]/.test(change.text))return;
   if(field.maxLength>=0&&field.value.length-change.length+change.text.length>field.maxLength)return;
   replacing=true;try{field.setRangeText(change.text,end-change.length,end,'end');
   field.dispatchEvent(new InputEvent('input',{bubbles:true,composed:true,inputType:'insertReplacementText',data:change.text}));}finally{replacing=false;}return;
  }
  // Rich editors: only replace plain text within the current text node, never cross formatting boundaries.
  if(!field.isContentEditable)return;
  const sel=document.getSelection();if(!sel?.isCollapsed||sel.rangeCount!==1||sel.anchorNode?.nodeType!==3||!field.contains(sel.anchorNode))return;
  const node=sel.anchorNode,end=sel.anchorOffset,change=expansion(node.data.slice(Math.max(0,end-26),end));if(!change)return;
  const range=document.createRange();range.setStart(node,end-change.length);range.setEnd(node,end);sel.removeAllRanges();sel.addRange(range);
  replacing=true;try{if(!document.execCommand('insertText',false,change.text)){range.collapse(false);sel.removeAllRanges();sel.addRange(range);}}finally{replacing=false;}
 }
 ipcRenderer.on('ne:power-text',(_e,state)=>{
  const next=state?.enabled===true&&allowedHosts.has(location.origin);
  expansions=new Map((next&&Array.isArray(state.shortcuts)?state.shortcuts:[]).slice(0,200).map(x=>[x.key,x.text]));
  if(next!==enabled){enabled=next;if(enabled)document.addEventListener('input',expand,true);else document.removeEventListener('input',expand,true);}
 });
}

// Only the official top-level Proyecciones site gets these fixed IPC methods.
if(process.isMainFrame&&['https://chanelproyecciones.space','https://www.chanelproyecciones.space'].includes(location.origin)){
 contextBridge.exposeInMainWorld('chanelGmailScheduler',Object.freeze({
  version:1,
  start:payload=>ipcRenderer.invoke('ne:gmail-scheduler','start',payload),
  status:()=>ipcRenderer.invoke('ne:gmail-scheduler','status'),
  cancel:()=>ipcRenderer.invoke('ne:gmail-scheduler','cancel')
 }));
}
