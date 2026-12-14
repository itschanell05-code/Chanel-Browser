'use strict';
// Experimental adapter for the visible Gmail UI. No private endpoints, OAuth tokens,
// mailbox scraping, CC/BCC, background sends, stored client data or automatic retries.
const crypto=require('node:crypto');
const ORIGINS=new Set(['https://chanelproyecciones.space','https://www.chanelproyecciones.space']);
const email=/^[a-z0-9.!#$%&'+/=?^_\x60{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function parts(date,tz){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(x=>[x.type,x.value]));return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute};}
function target(date,time,now=Date.now()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)||time<'09:20'||time>'18:10')throw Error('Horario permitido: 09:20–18:10 CDMX.');
 const tz='America/Mexico_City';if(date!==parts(new Date(now),tz).date)throw Error('Solo se programa para el día actual de CDMX.');
 const center=Date.parse(date+'T'+time+':00Z');let stamp;
 for(let offset=-14*60;offset<=14*60;offset+=15){const t=center+offset*60000,p=parts(new Date(t),tz);if(p.date===date&&p.time===time){stamp=t;break;}}
 if(!stamp||stamp<now+5*60000)throw Error('Selecciona una hora futura con al menos cinco minutos de margen.');
 return stamp;
}
function validate(data,now=Date.now()){
 if(!data||typeof data.sender!=='string'||!email.test(data.sender)||!Array.isArray(data.items)||data.items.length<1||data.items.length>100)throw Error('Selecciona de 1 a 100 destinatarios únicos y conecta Gmail.');
 const stamp=target(data.date,data.time,now),seen=new Set();let bytes=0;
 const items=data.items.map(x=>{
  if(!x||typeof x.email!=='string'||!email.test(x.email)||typeof x.subject!=='string'||!x.subject.trim()||x.subject.length>250||/[\r\n]/.test(x.subject)||typeof x.body!=='string'||!x.body.trim()||x.body.length>12000)throw Error('Hay un destinatario o texto inválido.');
  const address=x.email.toLowerCase();if(seen.has(address))throw Error('Hay direcciones repetidas. Revisa la base antes de programar.');seen.add(address);bytes+=x.subject.length+x.body.length;
  return {email:address,subject:x.subject,body:x.body.replace(/\r\n/g,'\n')};
 });if(bytes>1000000)throw Error('Lote demasiado grande.');
 return {sender:data.sender.toLowerCase(),date:data.date,time:data.time,stamp,items};
}
// All actions are limited to explicit visible elements in the Gmail tab; no generic eval from the page.
function gmailStep(action,value){
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
 const vis=e=>!!e&&e.isConnected&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
 const all=(root,sel)=>Array.from(root.querySelectorAll(sel)).filter(vis);
 const labels=e=>[e.getAttribute('aria-label'),e.getAttribute('data-tooltip'),e.getAttribute('title'),e.textContent].map(norm);
 const find=(root,sel,words)=>{const nodes=all(root,sel).filter(e=>labels(e).some(l=>words.includes(l)));return nodes.length===1?nodes[0]:null;};
 const click=e=>{if(!vis(e))return false;e.click();return true;};
 const dialog=()=>all(document,'[role="dialog"]').filter(e=>all(e,'input').length>=2).at(-1);
 const subject=()=>all(document,'input[name="subjectbox"]').at(-1);
 const compose=()=>{const s=subject();return s&&(s.closest('[role="dialog"]')||s.closest('form')||s.closest('table')?.parentElement?.parentElement);};
 const recipient=c=>all(c,'input[name="to"],textarea[name="to"],input[aria-label="Recipients"],input[aria-label="Destinatarios"],input[aria-label="Para"],input[aria-label="To"]').filter(e=>!e.readOnly).at(-1);
 const edit=e=>{if(!vis(e))return false;e.focus();if(typeof e.select==='function')e.select();else{const r=document.createRange();r.selectNodeContents(e);getSelection().removeAllRanges();getSelection().addRange(r);}return document.activeElement===e;};
 const controls='button,[role="button"],[role="menuitem"],[role="menuitemradio"]';
 const schedule=['schedule send','programar envio'];
 if(action==='account'){
  const names=all(document,'a[aria-label],a[title],button[aria-label]').filter(e=>labels(e).some(l=>/^(google account|cuenta de google)(:| |$)/.test(l)));
  const address=String(value).toLowerCase();return names.some(e=>[e.getAttribute('aria-label'),e.getAttribute('title')].some(l=>String(l||'').toLowerCase().split(/[\s(),<>]+/).includes(address)));
 }
 if(action==='ready')return !!find(document,'[gh="cm"],button,[role="button"]',['compose','redactar','nuevo mensaje'])&&!subject();
 if(action==='compose')return !subject()&&click(find(document,'[gh="cm"],button,[role="button"]',['compose','redactar','nuevo mensaje']));
 if(action==='to'){const c=compose();return !!c&&edit(recipient(c));}
 if(action==='subject')return edit(subject());
 if(action==='body'){const c=compose();if(!c)return false;const editors=all(c,'[contenteditable="true"][role="textbox"],[contenteditable="true"][aria-label]').filter(e=>labels(e).some(l=>/^(message body|cuerpo del mensaje|cuerpo del correo)/.test(l)));return editors.length===1&&edit(editors[0]);}
 if(action==='verify'){
  const c=compose();if(!c)return false;
  const chips=all(c,'[email],[data-email]').map(e=>e.getAttribute('email')||e.getAttribute('data-email')).filter(Boolean).map(x=>x.toLowerCase());
  const editors=all(c,'[contenteditable="true"]').filter(e=>labels(e).some(l=>/^(message body|cuerpo del mensaje|cuerpo del correo)/.test(l)));
  const bodies=editors.map(e=>e.innerText.replace(/\r\n/g,'\n').trim());
  return chips.length===1&&chips[0]===value.email&&subject().value===value.subject&&bodies.length===1&&bodies[0]===value.body.trim()&&!all(c,'input[name="cc"],input[name="bcc"]').some(e=>e.value.trim());
 }
 if(action==='more'){const c=compose();return !!c&&click(find(c,controls,['more send options','mas opciones de envio','send options','opciones de envio']));}
 if(action==='scheduleMenu')return click(find(document,controls,schedule));
 if(action==='custom')return click(find(document,controls,['pick date & time','pick date and time','elegir fecha y hora','seleccionar fecha y hora','elegir una fecha y hora']));
 if(action==='picker'){
  const d=dialog();if(!d)return null;
  const inputs=all(d,'input').filter(e=>!e.readOnly&&['text','date','time',''].includes(e.type));
  const date=inputs.filter(e=>e.type==='date'||labels(e).some(l=>/^(date|fecha)(:| |$)/.test(l))||/^(mm|dd|yyyy|aaaa)[\/.-]/i.test(e.placeholder)||/^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}$/.test(e.value));
  const time=inputs.filter(e=>e.type==='time'||labels(e).some(l=>/^(time|hora)(:| |$)/.test(l))||/^\d{1,2}:\d{2}/.test(e.value));
  if(date.length!==1||time.length!==1||date[0]===time[0])return null;
  return {date:date[0].value,dateType:date[0].type,dateHint:date[0].placeholder,time:time[0].value,timeType:time[0].type,timeHint:time[0].placeholder,zone:d.innerText.match(/(?:GMT|UTC)\s*[+-]\s*\d{1,2}(?::\d{2})?/i)?.[0]||'',localOffset:new Date(value).getTimezoneOffset()};
 }
 if(action==='focusDate'||action==='focusTime'){
  const d=dialog();if(!d)return false;const inputs=all(d,'input').filter(e=>!e.readOnly);
  const a=inputs.filter(e=>action==='focusDate'?(e.type==='date'||e.value===value&&/^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}$/.test(e.value)):(e.type==='time'||e.value===value&&/^\d{1,2}:\d{2}/.test(e.value)));
  return a.length===1&&edit(a[0]);
 }
 if(action==='setNative'){const e=document.activeElement;if(!(e instanceof HTMLInputElement)||!['date','time'].includes(e.type))return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return e.value===value;}
 if(action==='final'){const d=dialog();return !!d&&click(find(d,controls,schedule));}
 if(action==='confirmed')return !subject()&&all(document,'[role="alert"],[role="status"],[aria-live]').some(e=>/^(send scheduled|message scheduled|envio programado|mensaje programado)([ .!]|$)/.test(norm(e.innerText)));
 if(action==='clearToast')return !all(document,'[role="alert"],[role="status"],[aria-live]').some(e=>/^(send scheduled|message scheduled|envio programado|mensaje programado)([ .!]|$)/.test(norm(e.innerText)));
 return false;
}
function pickerValues(info,stamp){
 const d=new Date(stamp),[y,m,day]=[d.getFullYear(),d.getMonth()+1,d.getDate()],h=d.getHours(),min=d.getMinutes(),pad=n=>String(n).padStart(2,'0');
 // If Gmail's picker doesn't expose a verifiable zone, stop rather than schedule at a wrong hour.
 const zone=/^(?:GMT|UTC)\s*([+-])\s*(\d{1,2})(?::(\d{2}))?$/i.exec(info.zone);
 if(!zone||((zone[1]==='-'?1:-1)*(Number(zone[2])*60+Number(zone[3]||0)))!==d.getTimezoneOffset()||info.localOffset!==d.getTimezoneOffset())throw Error('No se pudo verificar la zona horaria de Gmail. Revisa la configuración.');
 let date,time;
 if(info.dateType==='date')date=y+'-'+pad(m)+'-'+pad(day);
 else{const hint=info.dateHint.toLowerCase(),v=info.date,sep=v.match(/[\/.-]/)?.[0]||'/';
  if(/^(yyyy|aaaa)/.test(hint)||/^\d{4}[\/.-]/.test(v))date=[y,pad(m),pad(day)].join(sep);
  else if(/^dd/.test(hint))date=[pad(day),pad(m),y].join(sep);
  else if(/^mm/.test(hint))date=[pad(m),pad(day),y].join(sep);
  else{const bits=v.split(/[\/.-]/).map(Number),local=new Date();if(bits[0]===local.getMonth()+1&&bits[1]===local.getDate()&&bits[0]!==bits[1])date=[pad(m),pad(day),y].join(sep);else if(bits[0]===local.getDate()&&bits[1]===local.getMonth()+1&&bits[0]!==bits[1])date=[pad(day),pad(m),y].join(sep);else throw Error('Formato de fecha de Gmail no reconocido.');}
 }
 if(info.timeType==='time')time=pad(h)+':'+pad(min);
 else if(/[ap]\.?[\s]*m\.?/i.test(info.time))time=(h%12||12)+':'+pad(min)+(h<12?' AM':' PM');
 else if(/^\d{1,2}:\d{2}$/.test(info.time))time=pad(h)+':'+pad(min);
 else throw Error('Formato de hora de Gmail no reconocido.');
 return {date,time};
}
function createScheduler({BrowserWindow,dialog,session,owner,allowed,sourceValid}){
 let job=null;const recent=new Set();
 const state=()=>job?{running:job.running,done:job.done,total:job.total,error:job.error||'',phase:job.phase||''}:{running:false,done:0,total:0,error:'',phase:''};
 const stop=()=>{if(job?.running)job.cancel=true;return state();};
 async function run(j,data){
  let w;let navigated=false;
  const onNavigation=(_event,details,_sameDocument,legacyMain)=>{if(typeof details==='object'?details.isMainFrame!==false:legacyMain!==false)navigated=true;};
  const onDestroyed=()=>{j.cancel=true;};
  j.source.on('did-start-navigation',onNavigation);j.source.once('destroyed',onDestroyed);
  const guard=()=>{if(j.cancel||navigated||!sourceValid(j.source)||!allowed('https://mail.google.com/')||!w||w.isDestroyed())throw Error('Programación detenida o sesión cambiada.');if(Date.now()>=data.stamp-60000)throw Error('Hora demasiado próxima.');const u=new URL(w.webContents.getURL());if(u.origin!=='https://mail.google.com')throw Error('Gmail necesita una sesión iniciada y autorizada.');};
  const step=async(a,v=null)=>{guard();return w.webContents.executeJavaScriptInIsolatedWorld(1007,[{code:'('+gmailStep.toString()+')('+JSON.stringify(a)+','+JSON.stringify(v)+')'}]);};
  const wait=async(a,v=null,timeout=15000)=>{const end=Date.now()+timeout;while(Date.now()<end){const x=await step(a,v);if(x)return x;await pause(200);}throw Error('Gmail no confirmó el paso: '+a+'. Revisa la ventana y los Programados antes de repetir.');};
  const input=async(a,text,previous,native=false)=>{await wait(a,previous);guard();if(native){if(!await step('setNative',text))throw Error('Gmail rechazó el valor.');}else await w.webContents.insertText(text);};
  const key=async(k)=>{guard();w.webContents.sendInputEvent({type:'keyDown',keyCode:k});w.webContents.sendInputEvent({type:'keyUp',keyCode:k});await pause(120);};
  try{
   w=new BrowserWindow({parent:owner(),width:1050,height:780,show:true,autoHideMenuBar:true,title:'Chanel · Programación Gmail (piloto)',webPreferences:{session:session(),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,devTools:false,backgroundThrottling:false}});
   w.setMenu(null);w.webContents.setWindowOpenHandler(()=>({action:'deny'}));const keep=(e,url)=>{try{if(new URL(typeof url==='string'?url:url?.url).origin!=='https://mail.google.com'||!allowed(typeof url==='string'?url:url?.url))e.preventDefault();}catch{e.preventDefault();}};w.webContents.on('will-navigate',keep);w.webContents.on('will-redirect',keep);w.webContents.on('will-attach-webview',e=>e.preventDefault());w.on('closed',()=>{if(j.running)j.cancel=true;});
   await w.loadURL('https://mail.google.com/mail/?authuser='+encodeURIComponent(data.sender));await wait('account',data.sender,25000);
   for(const item of data.items){
    j.phase='Verificando Gmail · '+(j.done+1)+'/'+j.total;
    await wait('account',data.sender);await wait('clearToast');await wait('ready');await wait('compose');
    await input('to',item.email);await key('Enter');await input('subject',item.subject);await input('body',item.body);
    await wait('verify',item);await wait('more');await wait('scheduleMenu');await wait('custom');
    const info=await wait('picker',data.stamp);const desired=pickerValues(info,data.stamp);
    await input('focusDate',desired.date,info.date,info.dateType==='date');await key('Tab');const next=await wait('picker',data.stamp);
    await input('focusTime',desired.time,next.time,next.timeType==='time');await key('Tab');
    const result=await wait('picker',data.stamp);const clean=x=>String(x).toLowerCase().replace(/\s/g,'').replace(/\./g,'');
    if(clean(result.date)!==clean(desired.date)||clean(result.time)!==clean(desired.time))throw Error('Gmail modificó la fecha u hora; no se ha pulsado Programar.');
    const fingerprint=crypto.createHash('sha256').update(data.sender+'|'+data.date+'|'+item.email).digest('hex');
    if(recent.has(fingerprint))throw Error('Este correo ya fue programado o quedó sin confirmar en esta sesión.');
    j.phase='Programando '+(j.done+1)+'/'+j.total;recent.add(fingerprint);
    await wait('final');await wait('confirmed',null,20000);j.done++;
   }
   j.phase='Lote programado por Gmail.';
  }catch(e){j.error=String(e.message||'No se confirmó la programación.').slice(0,250);j.phase='Detenido. Revisa Programados y Borradores de Gmail.';}
  finally{j.running=false;if(!j.source.isDestroyed()){j.source.removeListener('did-start-navigation',onNavigation);j.source.removeListener('destroyed',onDestroyed);}if(w&&!w.isDestroyed()){if(!j.error)w.close();else{w.show();w.focus();}}}
 }
 async function command(source,action,payload){
  if(!sourceValid(source))return {error:'Origen o sesión no autorizados.'};
  if(action==='status')return state();if(action==='cancel')return stop();
  if(action!=='start')return {error:'Acción inválida.'};if(job?.running)return {error:'Ya existe un lote activo.'};
  try{
   const data=validate(payload);if(!allowed('https://mail.google.com/'))throw Error('Gmail no está autorizado.');
   if(data.items.some(item=>recent.has(crypto.createHash('sha256').update(data.sender+'|'+data.date+'|'+item.email).digest('hex'))))throw Error('El lote contiene destinatarios ya programados o sin confirmar en esta sesión. Revisa Programados.');
   const answer=dialog.showMessageBoxSync(owner(),{type:'question',title:'Programar correos en Gmail',message:'¿Programar '+data.items.length+' correos individuales?',detail:'Remitente: '+data.sender+'\n'+data.date+' '+data.time+' CDMX.\nSolo titulares autorizados. Si un cliente paga después, cancela su correo en Gmail. Máximo 100 programados por cuenta.',buttons:['Cancelar','Programar'],defaultId:0,cancelId:0,noLink:true});
   if(answer!==1)return {error:'Programación cancelada.'};
   job={source,running:true,total:data.items.length,done:0,phase:'Abriendo Gmail…',cancel:false,error:''};void run(job,data);return state();
  }catch(e){return {error:String(e.message||'No se inició el lote.')};}
 }
 return {command,stop};
}
module.exports={createScheduler,validate,target,pickerValues,gmailStep,ORIGINS};
