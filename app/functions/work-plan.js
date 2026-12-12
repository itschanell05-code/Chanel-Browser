(() => {
  'use strict';
  const KEY = '__CHANEL_GESTION_V7__';
  for (const key of [KEY,'__CHANEL_GESTION_V6__','__CHANEL_GESTION_V5__','__CHANEL_GESTION_V4__','__CHANEL_V3_PATCH__','__CHANEL_GESTION_V3__','__CHANEL_GESTION_V2__','__CHANEL_CALL_STATUS__']) window[key]?.destroy?.();
  const AUTO_SAVE = true;
  const MIN_FILL_MS = 700;
  const MAX_ORDER_PASSES = 3;
  const MAX_CONFIRMATIONS = 3; // Solo confirmaciones distintas, nunca reenviar Guardar a ciegas.
  const INF = 'button[data-tracking-name="infinity"]';
  const HIDE = 'button[data-tracking-name="Enviar WhatsApp"],button[data-tracking-name="ML"]';
  const REG = 'button[data-tracking-name="agregar registro de cobro"]';
  const CHECK = '.cv4-check';
  const stats=typeof chanelWorkStats!=='undefined'?chanelWorkStats():null;
  const RESULTS = [['Llamada contestada','#16a34a'],['Llamada ocupada','#ca8a04'],['Buzón de voz','#9333ea'],['Fuera de cobertura','#0891b2'],['No contestado','#ea580c'],['Número no existente','#dc2626'],['Llamada finalizada por el usuario','#64748b'],['Número incorrecto','#be123c']];
  const CHANNELS = [['WhatsApp','#16a34a','WhatsApp','Se escribe por WhatsApp'],['Correo Electrónico','#2563eb','Cobranza por correo electrónico','Se escribe por Correo']];
  const controller = new AbortController(), {signal} = controller;
  const norm = x => String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
  const phone = x => String(x??'').match(/\d[\d*\s-]{4,}\d/)?.[0].replace(/[^\d*]/g,'') || '';
  const visible = e => !!(e?.isConnected && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none');
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  function active(){if(signal.aborted) throw Error('Módulo desactivado.');}
  async function wait(test,label,timeout=8000){const start=performance.now();while(performance.now()-start<timeout){active();const v=test();if(v)return v;await sleep(40);}throw Error('No se pudo verificar: '+label);}
  const svg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.6"/><path class="cv4-path" d="m7.5 12 3 3 6-6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const style=document.createElement('style');
  style.textContent=`${HIDE}{display:none!important;pointer-events:none!important}
  .cv4-check{display:inline-flex!important;align-items:center;justify-content:center;width:24px;height:24px;padding:0!important;margin-left:6px;border:0;background:transparent;color:#16a34a;cursor:pointer;transition:transform .2s;flex-shrink:0}
  .cv4-check:hover{transform:scale(1.15);filter:drop-shadow(0 0 3px currentColor)}.cv4-check svg{width:100%;height:100%;pointer-events:none}.cv4-path{stroke-dasharray:20;animation:cv4draw .6s ease both}@keyframes cv4draw{from{stroke-dashoffset:20}to{stroke-dashoffset:0}}
  .cv4-panel{position:fixed!important;z-index:2147483647!important;box-sizing:border-box;width:300px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:auto;padding:12px;border:1px solid #d5d9e0;border-radius:16px;background:rgba(255,255,255,.94);backdrop-filter:blur(24px) saturate(160%);box-shadow:0 14px 42px #0003;color:#20242b;font:13px/1.45 'Segoe UI',sans-serif;animation:cv4in .18s ease both}
  .cv4-panel *{box-sizing:border-box}.cv4-panel [hidden]{display:none!important}.cv4-panel button{font:inherit;cursor:pointer}.cv4-panel button:disabled{opacity:.5;cursor:wait}.cv4-option{display:flex;align-items:center;gap:9px;width:100%;padding:9px;border:0;border-radius:8px;background:transparent;color:#20242b;text-align:left}.cv4-option:hover,.cv4-option:focus-visible{background:#edf0f4}.cv4-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}.cv4-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:650}.cv4-close{background:#edf0f4;border:0;border-radius:8px;width:28px;height:28px;color:#444}.cv4-info{background:#eef1f5;border-radius:8px;padding:8px;margin:10px 0;font-size:11px;overflow-wrap:anywhere}.cv4-panel label,.cv4-label{display:block;font-weight:600;margin:10px 0 5px}.cv4-seg{display:flex;gap:5px;padding:4px;background:#e9edf2;border-radius:10px}.cv4-seg button{flex:1;border:0;padding:6px;border-radius:7px;background:transparent;color:#333}.cv4-seg button[aria-pressed=true]{background:white;box-shadow:0 1px 5px #0002}.cv4-panel textarea,.cv4-panel input{width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:9px;background:white;color:#222;font:inherit}.cv4-panel textarea{min-height:90px;resize:vertical}.cv4-foot{display:flex;align-items:center;justify-content:space-between;margin-top:10px}.cv4-ok{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:10px;background:#16a34a;color:white}.cv4-msg{font-size:11px;margin-top:9px;color:#475569}.cv4-msg.error{color:#b91c1c}@keyframes cv4in{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.cv4-panel,.cv4-check,.cv4-path{animation:none!important;transition:none!important}}`;
  document.head.append(style);
  let panel=null, anchor=null, busy=false, frame=0, lastDraft=null, opening=null;
  function close(){panel?.remove();panel=null;anchor?.setAttribute('aria-expanded','false');anchor=null;}
  function position(){if(!panel||!anchor)return;const r=anchor.getBoundingClientRect(),w=panel.offsetWidth,h=panel.offsetHeight;panel.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';panel.style.top=Math.max(8,Math.min(r.bottom+8+h>innerHeight?r.top-h-8:r.bottom+8,innerHeight-h-8))+'px';}
  function mount(button,kind){close();anchor=button;anchor.setAttribute('aria-expanded','true');panel=document.createElement('section');panel.className='cv4-panel';panel.dataset.kind=kind;panel.setAttribute('role','dialog');panel.setAttribute('aria-label',kind==='menu'?'Estado de llamada':'Registrar llamada');for(const type of ['click','dblclick','pointerdown','pointerup','mousedown','mouseup','submit'])panel.addEventListener(type,e=>e.stopPropagation());document.body.append(panel);return panel;}
  const colors=new Map([...RESULTS,...CHANNELS].map(([label,color])=>[label,color]));const colorEpoch=new WeakMap();
  function paint(b,status){b.style.color=colors.get(status)||'';const title=status||'Estado de llamada';if(b.title!==title)b.title=title;if(b.getAttribute('aria-label')!==title)b.setAttribute('aria-label',title);}
  function restoreColor(b){if(!stats)return;let c;try{c=contactFrom(b);}catch{paint(b,null);return;}const marker={};colorEpoch.set(b,marker);stats.color(c).then(status=>{if(signal.aborted||!b.isConnected||colorEpoch.get(b)!==marker)return;try{if(sameContact(c,contactFrom(b)))paint(b,status);}catch{paint(b,null);}}).catch(()=>{});}
  function sync(){if(signal.aborted||document.hidden)return;document.querySelectorAll(CHECK).forEach(e=>{if(!e.previousElementSibling?.matches(INF))e.remove();});document.querySelectorAll(INF).forEach(e=>{if(e.nextElementSibling?.matches(CHECK)){restoreColor(e.nextElementSibling);return;}const b=document.createElement('button');b.type='button';b.className='cv4-check';b.innerHTML=svg;b.title='Estado de llamada';b.setAttribute('aria-label',b.title);b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');const size=e.querySelector('img')?.getBoundingClientRect().width;if(size>=12&&size<=48)b.style.width=b.style.height=size+'px';e.after(b);restoreColor(b);});if(anchor&&!anchor.isConnected&&!busy)close();}
  function scheduleSync(){if(frame||signal.aborted||document.hidden)return;frame=requestAnimationFrame(()=>{frame=0;sync();});}
  const observer=new MutationObserver(records=>{if(frame||signal.aborted||document.hidden)return;const relevant=n=>n?.nodeType===1&&(n.matches(INF+','+CHECK)||n.querySelector(INF+','+CHECK));if(!records.some(r=>r.type==='attributes'?(r.attributeName==='data-tracking-name'||r.target.closest?.('.vxe-table--render-wrapper')):r.type==='characterData'?r.target.parentElement?.closest('.vxe-body--row'):r.target.closest?.('.vxe-body--row')||[...r.addedNodes,...r.removedNodes].some(relevant)))return;scheduleSync();});observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-tracking-name','rowid','data-rowid','data-row-key','data-row-id']});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleSync();},{signal});const unsubscribeStats=stats?.subscribe(scheduleSync);
  // VXE renders independent main/left/right copies of the same logical row.
  // Never correlate rows by visual order: virtualization can recycle DOM nodes.
  const ROW='tr,[role=row]', WRAPPER='.vxe-table--render-wrapper';
  const MAIN='.vxe-table--main-wrapper table.vxe-table--body';
  const HEAD='.vxe-table--main-wrapper table.vxe-table--header th';
  function rowIdentity(row){for(const key of ['rowid','data-rowid','data-row-key','data-row-id']){const value=row?.getAttribute(key);if(value&&value.trim())return {key,value};}return null;}
  function sameIdentity(row,id){return !!id&&row?.getAttribute(id.key)===id.value;}
  function cellText(e){const l=e?.querySelector('.vxe-cell--label');return (l?.getAttribute('title')||l?.querySelector('[title]')?.getAttribute('title')||e?.getAttribute('title')||l?.textContent||e?.textContent||'').trim();}
  function columns(headers,cells){
    const names=headers.map(h=>norm(cellText(h)));
    const predicates=[n=>/^(numero de tele|telefono|numero telefonico)/.test(n),n=>/^tipo de tele/.test(n),n=>/^relacion con el contacto/.test(n),n=>n==='nombre'||n==='nombre del contacto'];
    const indices=predicates.map(test=>{const matches=names.map((n,i)=>test(n)?i:-1).filter(i=>i>=0);return matches.length===1?matches[0]:-1;});
    if(indices.some(i=>i<0))return null;
    const picked=indices.map(i=>{const h=headers[i],id=h.getAttribute('colid')||h.getAttribute('data-colid');if(id){const found=cells.filter(c=>(c.getAttribute('colid')||c.getAttribute('data-colid'))===id);if(found.length===1)return found[0];if(found.length>1||cells.some(c=>c.getAttribute('colid')||c.getAttribute('data-colid')))return null;}return cells.length===headers.length?cells[i]:null;});
    return picked.every(Boolean)&&new Set(picked).size===4?picked:null;
  }
  function explicitCustomer(source){const node=source.closest('[data-customer-id],[data-client-id],[data-borrower-id]');for(const name of ['data-customer-id','data-client-id','data-borrower-id']){const v=node?.getAttribute(name);if(v&&/^[\w-]{1,128}$/.test(v))return v;}return '';}
  function contactFrom(b){
    const source=b?.closest(ROW);if(!source||!source.isConnected)throw Error('No se encontró la fila del contacto.');
    const wrapper=source.closest(WRAPPER),id=rowIdentity(source);
    let row=source,related=[source],fields;
    const cellsOf=r=>[...r.children].filter(e=>e.matches('td,[role=cell],[role=gridcell]'));
    if(wrapper){
      const table=wrapper.querySelector(MAIN),headers=[...wrapper.querySelectorAll(HEAD)];
      if(!table||!headers.length)throw Error('No se encontró la tabla principal de contactos.');
      if(source.closest(MAIN)!==table){
        if(!id)throw Error('La fila fija no tiene identificador; no se puede verificar el contacto.');
        const matches=[...table.querySelectorAll('tbody > tr,[role=row]')].filter(r=>sameIdentity(r,id)&&r.closest(WRAPPER)===wrapper);
        if(matches.length!==1)throw Error('No se pudo vincular de forma única la fila fija con el contacto.');
        row=matches[0];
      }
      if(id)related=[...new Set([source,row,...[...wrapper.querySelectorAll('tbody > tr,[role=row]')].filter(r=>r.closest(WRAPPER)===wrapper&&sameIdentity(r,id))])];
      else related=[row];
      fields=columns(headers,cellsOf(row));
    }else{
      // Normal HTML table: read its own headers, never another table.
      const table=source.closest('table');const headers=[...(table?.querySelectorAll('thead tr:last-child th')||[])];
      const cells=cellsOf(source);fields=headers.length?columns(headers,cells):(cells.length>=4?[...cells.slice(0,4)]:null);
    }
    if(!fields)throw Error('No se identificaron las columnas del contacto.');
    const [number,type,relation,name]=fields.map(cellText);
    const registerIn=r=>[...r.querySelectorAll(REG)].filter(x=>visible(x)&&!x.disabled&&x.getAttribute('aria-disabled')!=='true');
    let options=registerIn(source);if(!options.length)options=registerIn(row);
    if(!options.length)options=[...new Set(related.flatMap(registerIn))];
    if(options.length!==1)throw Error('No se encontró un botón de registro único para este contacto.');
    const c={row,source,wrapper,id,register:options[0],phone:phone(number),type,relation,name,customer:explicitCustomer(source),scope:''};
    if(wrapper&&!c.customer){const table=wrapper.querySelector(MAIN),headers=[...wrapper.querySelectorAll(HEAD)];const holders=[...table.querySelectorAll('tbody > tr,[role=row]')].filter(r=>r.closest(WRAPPER)===wrapper).map(r=>columns(headers,cellsOf(r))).filter(Boolean).map(a=>a.map(cellText)).filter(a=>norm(a[1])==='propio'&&norm(a[2])==='propio'&&phone(a[0])&&a[3]);if(holders.length===1)c.scope=JSON.stringify([phone(holders[0][0]),norm(holders[0][3])]);}
    if(!c.phone||!c.name||!c.type||!c.relation)throw Error('No se pudieron verificar los datos del contacto.');
    return c;
  }
  function phoneMatches(a,b){
    if(!a||!b||a.length!==b.length)return false;
    if(a===b)return a.replace(/\D/g,'').length>=4;
    if(a.includes('*')&&b.includes('*'))return false;
    let known=0;for(let i=0;i<a.length;i++){if(a[i]==='*'||b[i]==='*')continue;if(a[i]!==b[i])return false;known++;}
    return known>=4;
  }
  function sameContact(a,b){return a.wrapper===b.wrapper&&a.row===b.row&&a.source===b.source&&a.register===b.register&&(!a.id||sameIdentity(b.source,a.id)&&sameIdentity(b.row,a.id))&&['phone','name','type','relation','customer','scope'].every(k=>norm(a[k])===norm(b[k]));}
  function menu(b){const p=mount(b,'menu');const actions=[...RESULTS.map(([label,color])=>({label,color,kind:'call'})),...CHANNELS.map(([label,color])=>({label,color,kind:'channel'}))];for(const action of actions){const item=document.createElement('button');item.type='button';item.className='cv4-option';const dot=document.createElement('span');dot.className='cv4-dot';dot.style.background=action.color;const t=document.createElement('span');t.textContent=action.label;item.append(dot,t);item.onclick=event=>{event.stopPropagation();if(busy)return;try{draftPanel(b,contactFrom(b),action.label,action.color,action.kind);}catch(e){p.textContent=e.message;}};p.append(item);}position();p.querySelector('button')?.focus({preventScroll:true});}
  function field(form,name){return [...form.querySelectorAll('input,textarea')].find(e=>e.name===name);}
  function findForm(){const inputs=[...document.querySelectorAll('input[name="contactPhone"]')].filter(e=>visible(e.closest('.el-select')));if(inputs.length>1)throw Error('Hay varios formularios abiertos.');return inputs[0]?.closest('.el-dialog,[role="dialog"],.el-drawer')||inputs[0]?.closest('form')||null;}
  const labelOf=e=>(e.getAttribute('title')||e.textContent||'').trim();
  const selected=e=>e.getAttribute('aria-selected')==='true'||e.classList.contains('is-selected');
  const enabled=e=>e.getAttribute('aria-disabled')!=='true'&&!e.classList.contains('is-disabled');
  const selectedText=e=>e?.closest('.el-select')?.querySelector('.el-select__placeholder:not(.is-transparent)')?.textContent?.trim()||'';
  function listFor(input){const list=document.getElementById(input.getAttribute('aria-controls')||'');return visible(list)?list:null;}
  async function openSelect(input){active();const wrapper=input?.closest('.el-select')?.querySelector('.el-select__wrapper');if(!visible(wrapper)||input.disabled)throw Error('Selector no disponible: '+input?.name);if(input.getAttribute('aria-expanded')!=='true')wrapper.click();return wait(()=>{const l=listFor(input);return l?.querySelector('[role=option]')?l:null;},'opciones de '+input.name);}
  async function closeSelect(input){if(input?.getAttribute('aria-expanded')==='true'){input.closest('.el-select')?.querySelector('.el-select__wrapper')?.click();await wait(()=>input.getAttribute('aria-expanded')!=='true','cierre de lista',2000);}}
  async function traverse(input,visit){const list=await openSelect(input);const scroller=list.closest('.el-vl__window')||list.parentElement;const settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(scroller.scrollTop!==0){scroller.scrollTop=0;await settle();}const max=Math.max(0,scroller.scrollHeight-scroller.clientHeight),step=Math.max(34,scroller.clientHeight-34),passes=Math.ceil(max/step);if(passes>500)throw Error('Demasiadas opciones.');for(let i=0;i<=passes;i++){active();if(i){scroller.scrollTop=Math.min(max,i*step);await settle();}for(const option of list.querySelectorAll('[role=option]')){const result=visit(option);if(result)return result;}}return null;}
  async function scan(input){const map=new Map();await traverse(input,e=>{const label=labelOf(e);if(label)map.set(label,{label,selected:selected(e),enabled:enabled(e)});return null;});return [...map.values()];}
  async function findOption(input,label){const list=await openSelect(input);const item=[...list.querySelectorAll('[role=option]')].find(e=>norm(labelOf(e))===norm(label))||await traverse(input,e=>norm(labelOf(e))===norm(label)?e:null);if(!item)throw Error('Opción no encontrada: '+label);return item;}
  async function choose(input,label){if(norm(selectedText(input))!==norm(label)){const e=await findOption(input,label);if(!enabled(e))throw Error('Opción deshabilitada: '+label);e.click();await wait(()=>norm(selectedText(input))===norm(label),'selección '+label);}await closeSelect(input);}
  function compatible(a,b){a=norm(a);b=norm(b);if(!a||!b)return false;if(a===b)return true;const p=a.replace(/(?:\.{3}|…)$/,'');return p!==a&&p.length>=3&&b.startsWith(p);}
  async function chooseContact(form,c){const input=field(form,'contactPhone');const options=await scan(input);const matches=options.filter(o=>{const p=o.label.split('|').map(x=>x.trim());return o.enabled&&p.length>=4&&phoneMatches(phone(p[0]),c.phone)&&compatible(c.name,p[1])&&compatible(c.type,p[2])&&compatible(c.relation,p[3]);});if(matches.length!==1){await closeSelect(input);throw Error('Contacto ambiguo o no encontrado. Selección manual necesaria.');}await choose(input,matches[0].label);return matches[0].label;}
  const orderKey = label => norm(label.split('|')[0]);
  async function allOrders(form) {
    let expected = null;
    for (let pass=0; pass<MAX_ORDER_PASSES; pass++) {
      active();
      if(findForm()!==form) throw Error('El formulario original cambió.');
      const input=field(form,'orderIds');
      const available=(await scan(input)).filter(o=>o.enabled);
      const keys=available.map(o=>orderKey(o.label));
      if(!keys.length || new Set(keys).size!==keys.length) throw Error('Pedidos vacíos o ambiguos.');
      if(expected && (keys.length!==expected.length || keys.some(k=>!expected.includes(k)))) throw Error('Cambió la lista de préstamos disponibles. Revisa la gestión.');
      expected=keys;
      for(const o of available){
        const e=await findOption(input,o.label);
        if(!selected(e)){
          e.click();
          await sleep(55);
          const current=await findOption(input,o.label);
          if(!selected(current)) break;
        }
      }
      const after=await scan(input);
      await closeSelect(input);
      await sleep(60);
      const tags=[...input.closest('.el-select').querySelectorAll('.el-select__tags-text')].map(e=>orderKey(e.textContent));
      const complete=expected.every(k=>after.some(o=>orderKey(o.label)===k&&o.selected));
      if(complete && expected.every(k=>tags.includes(k))) return expected;
      // Los selectores múltiples pueden colapsar etiquetas; verifica el estado real dos veces.
      if(complete){
        const stable=await scan(input);
        await closeSelect(input);
        if(expected.every(k=>stable.some(o=>orderKey(o.label)===k&&o.selected)) && stable.filter(o=>o.enabled).every(o=>selectedState(o))) return expected;
      }
      await sleep(80);
    }
    throw Error('No se estabilizó la selección de pedidos tras 3 comprobaciones.');
  }
  const selectedState = o => o.selected === true;
  async function followField(form,expected){const excluded=new Set(['contactPhone','orderIds','collectType','collectCallStatus','promiseRepaymentTime']);const inputs=[...form.querySelectorAll('.el-select input[role=combobox]')].filter(e=>!excluded.has(e.name)&&!e.disabled&&visible(e.closest('.el-select')));const matches=[];for(const e of inputs){const options=await scan(e);await closeSelect(e);if(options.some(o=>norm(o.label)===norm(expected))&&options.some(o=>norm(o.label)===norm('Demora maliciosa')||norm(o.label)===norm('Dar seguimiento')||norm(o.label)===norm('Compromiso de pago parcial')))matches.push(e);}if(matches.length!==1)throw Error('No se identificó de forma única Nivel de seguimiento.');return matches[0];}
  function setValue(e,value){const proto=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}
  async function fillDate(form,d){
    const input=field(form,'promiseRepaymentTime');
    if(!d.promise){
      if(!input?.value)return true;
      const clear=input.closest('.el-input')?.querySelector('.clear-icon');
      if(clear){clear.click();await sleep(60);}
      return !field(form,'promiseRepaymentTime')?.value;
    }
    if(!input||input.disabled||input.readOnly)throw Error('El campo de promesa no admite escritura directa.');
    const expected=d.date.replace('T',' ')+(d.date.length===16?':00':'');
    if(!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(expected)||!Number.isFinite(new Date(d.date).getTime()))throw Error('Fecha de promesa inválida.');
    input.focus();
    const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    setter.call(input,expected);
    input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:expected}));
    await sleep(50);
    input.dispatchEvent(new Event('change',{bubbles:true}));
    input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));
    input.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',code:'Enter',bubbles:true}));
    input.blur();
    await sleep(150);
    await wait(()=>field(form,'promiseRepaymentTime')?.value.trim()===expected,'fecha escrita '+expected,2500);
    const picker=document.getElementById(input.getAttribute('aria-controls')||'');
    if(visible(picker)&&picker.getAttribute('aria-hidden')!=='true')throw Error('El calendario sigue abierto. Confirma manualmente la fecha.');
    if(input.closest('.el-form-item')?.querySelector('[aria-invalid="true"]'))throw Error('La fecha no pasó la validación del formulario.');
    return true;
  }
  async function automate(c,d,report){
    active();
    if(findForm())throw Error('Cierra la gestión abierta antes de iniciar otra.');
    if(!c.source.isConnected||!c.row.isConnected||!c.register.isConnected)throw Error('La fila cambió. Selecciona nuevamente el contacto.');
    const current=contactFrom(anchor);
    if(!sameContact(c,current))throw Error('El contacto cambió.');
    report('Abriendo gestión…');opening=c.register;try{c.register.click();}finally{opening=null;}
    const form=await wait(findForm,'Agregar gestión');
    const started=performance.now();
    report('Seleccionando contacto…');const contactLabel=await chooseContact(form,c);
    const collectType=d.kind==='channel'?d.collectType:'Cobranza telefónica';
    await choose(field(form,'collectType'),collectType);
    let result=null;
    if(d.kind!=='channel'){
      result=await wait(()=>{const e=field(form,'collectCallStatus');return e&&!e.disabled&&visible(e.closest('.el-select'))?e:null;},'collectCallStatus',10000);
      await choose(result,d.status);
    }
    const follow=d.promise?'Compromiso de pago parcial':'Dar Seguimiento';
    report('Configurando seguimiento…');const followInput=await followField(form,follow);await choose(followInput,follow);
    const textareas=[...form.querySelectorAll('textarea')].filter(visible);
    if(textareas.length!==1)throw Error('No se identificó Contenido de forma única.');
    setValue(textareas[0],d.summary);
    report('Configurando promesa…');const dateVerified=await fillDate(form,d);
    // Los cambios anteriores pueden reiniciar pedidos; seleccionarlos al final.
    report('Seleccionando todos los pedidos…');const orders=await allOrders(form);
    await sleep(Math.max(0,MIN_FILL_MS-(performance.now()-started)));
    const checks=[[field(form,'contactPhone'),contactLabel],[field(form,'collectType'),collectType],[followInput,follow]];
    if(result)checks.push([result,d.status]);
    for(const [e,v] of checks)if(norm(selectedText(e))!==norm(v))throw Error('Cambió la selección: '+v);
    if(textareas[0].value!==d.summary)throw Error('Cambió el resumen.');
    if(findForm()!==form)throw Error('El formulario original cambió.');
    if(d.promise && field(form,'promiseRepaymentTime')?.value.trim()!==d.date.replace('T',' ')+(d.date.length===16?':00':''))throw Error('La fecha cambió durante el rellenado.');
    if(!AUTO_SAVE||!dateVerified||d.promise)return {orders,form,submitted:false,message:d.promise?'Fecha escrita directamente. Revisa la promesa y pulsa Guardar.':'Formulario preparado. Revisa y pulsa Guardar.'};
  const buttons=[...form.querySelectorAll('button')].filter(e=>visible(e)&&norm(e.textContent)==='guardar');if(buttons.length!==1||buttons[0].disabled||buttons[0].getAttribute('aria-disabled')==='true'||buttons[0].classList.contains('is-loading')||form.querySelector('[aria-invalid=true],.is-error'))throw Error('Formulario no listo para guardar.');active();
  const existing=new Set([...document.querySelectorAll('.el-message-box,[role="alertdialog"]')].filter(visible));
  const clicked=new Set([buttons[0]]);let count=1;buttons[0].click();
  const start=performance.now();while(performance.now()-start<8000){active();
    const boxes=[...document.querySelectorAll('.el-message-box,[role="alertdialog"]')].filter(e=>visible(e)&&!existing.has(e));
    if(boxes.length===1&&count<MAX_CONFIRMATIONS){const box=boxes[0];const text=norm(box.textContent);if(/guardar|gestion|registro de cobro/.test(text)&&!/eliminar|borrar|cancelar la gestion/.test(text)){const choices=[...box.querySelectorAll('button')].filter(e=>visible(e)&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&!e.classList.contains('is-loading')&&!clicked.has(e)&&/^(confirmar|aceptar|guardar|si)$/.test(norm(e.textContent)));if(choices.length===1){clicked.add(choices[0]);count++;choices[0].click();await sleep(40);continue;}}}
    if(!visible(form)&&!boxes.length){return {orders,submitted:true,message:`Formulario cerrado tras ${count} clic(s). Verifica el registro.`};}
    await sleep(25);
  }throw Error('Guardado sin confirmar. No se reenviará automáticamente. Revisa el formulario.');}

  let stopManual=null;
  // The manual promise path only counts after an explicit Save and a new success
  // notice plus closure of that exact form. Closing/cancelling alone is not enough.
  function watchManual(form,c,orders,status){
    stopManual?.();if(!stats||!form?.isConnected)return;
    const success='.el-message--success,.el-notification.success,.el-notification--success';
    const baseline=new Set(document.querySelectorAll(success));let submitted=false,ack=false,timer=0,grace=0;
    const observer=new MutationObserver(()=>{if(!submitted)return;for(const e of document.querySelectorAll(success)){if(!baseline.has(e)&&visible(e)&&/guard|registr|gestion|exito|correct|success/.test(norm(e.textContent)))ack=true;}if(ack&&!visible(form)){stop();stats.record(c,orders,status).catch(()=>toast('No se pudo guardar el conteo local.'));}else if(!visible(form)&&!grace)grace=setTimeout(stop,4000);});
    const click=e=>{if(!e.isTrusted)return;const b=e.target?.closest?.('button');if(!b||!form.contains(b))return;if(norm(b.textContent)==='guardar'){submitted=true;for(const x of document.querySelectorAll(success))baseline.add(x);}else if(/^(cancelar|cerrar)$/.test(norm(b.textContent)))stop();};
    function stop(){observer.disconnect();document.removeEventListener('click',click,true);clearTimeout(timer);clearTimeout(grace);if(stopManual===stop)stopManual=null;}
    stopManual=stop;document.addEventListener('click',click,true);observer.observe(document.body,{childList:true,subtree:true});timer=setTimeout(stop,120000);
  }
  function toast(message){const e=document.createElement('div');e.className='cv4-panel';e.style.cssText='bottom:16px;right:16px';e.setAttribute('role','status');e.textContent=message;document.body.append(e);setTimeout(()=>e.remove(),6500);}
  function draftPanel(b,c,status,color,kind='call'){const channel=kind==='channel'?CHANNELS.find(x=>x[0]===status):null;const p=mount(b,'draft');p.innerHTML=`<div class="cv4-head"><span></span><button type="button" class="cv4-close" aria-label="Cerrar">×</button></div><div class="cv4-info"></div><form><div class="cv4-promise"><span class="cv4-label">¿Promesa de Pago?</span><div class="cv4-seg"><button type="button" data-p="yes" aria-pressed="false">Sí</button><button type="button" data-p="no" aria-pressed="true">No</button></div><div class="cv4-date" hidden><label for="cv4-date">Fecha y hora</label><input id="cv4-date" type="datetime-local" disabled></div></div><label for="cv4-summary">Resumen:</label><textarea id="cv4-summary" maxlength="999" required placeholder="Resumen de la llamada..."></textarea><div class="cv4-msg" role="status" aria-live="polite"></div><div class="cv4-foot"><button type="submit" class="cv4-ok" aria-label="Confirmar gestión" title="Confirmar gestión">${svg}</button><span class="cv4-count">0/999</span></div></form>`;p.querySelector('.cv4-head span').textContent=status;p.querySelector('.cv4-info').textContent=[c.phone,c.name,c.type,c.relation].join(' | ');const form=p.querySelector('form'),date=p.querySelector('input'),summary=p.querySelector('textarea'),msg=p.querySelector('.cv4-msg'),confirm=p.querySelector('.cv4-ok'),closer=p.querySelector('.cv4-close');let promise=false;const now=new Date();date.min=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16);p.querySelector('.cv4-promise').hidden=kind==='channel'||status!==RESULTS[0][0];if(channel)summary.value=channel[3];else if(status!==RESULTS[0][0])summary.value=status;summary.placeholder=kind==='channel'?'Contenido del seguimiento...':'Resumen de la llamada...';const count=()=>p.querySelector('.cv4-count').textContent=summary.value.length+'/999';count();summary.oninput=count;closer.onclick=()=>{if(!busy)close();};for(const btn of p.querySelectorAll('[data-p]'))btn.onclick=()=>{if(busy)return;promise=btn.dataset.p==='yes';for(const item of p.querySelectorAll('[data-p]'))item.setAttribute('aria-pressed',String(item===btn));p.querySelector('.cv4-date').hidden=!promise;date.disabled=!promise;date.required=promise;if(!promise)date.value='';position();};const report=(text,error=false)=>{msg.textContent=text;msg.classList.toggle('error',error);};form.onsubmit=async event=>{event.preventDefault();event.stopImmediatePropagation();if(busy||p.dataset.started==='true')return;if(!summary.value.trim())return report('Escribe el resumen.',true);if(promise&&(!date.value||!Number.isFinite(new Date(date.value).getTime())||new Date(date.value).getTime()<=Date.now()))return report('Selecciona una fecha y hora futura.',true);busy=true;p.dataset.started='true';const controls=[...p.querySelectorAll('button,input,textarea')];const previous=controls.map(e=>e.disabled);controls.forEach(e=>e.disabled=true);lastDraft=Object.freeze({kind,status,collectType:channel?.[2]||null,promise:kind==='channel'?false:promise,date:kind==='channel'?null:(promise?date.value:null),summary:summary.value.trim()});try{const result=await automate(c,lastDraft,report);let message=result.message;if(result.submitted){if(b.isConnected)try{if(sameContact(c,contactFrom(b)))paint(b,status);}catch{}if(stats)try{await stats.record(c,result.orders,status);}catch{message+=' No se pudo guardar el conteo local.';}}else if(result.form)watchManual(result.form,c,result.orders,status);close();toast(message);}catch(e){console.error('[Chanel V7]',e);report(e.message+' Cierra esta ventana y revisa la gestión original antes de repetir.',true);}finally{busy=false;controls.forEach((e,i)=>e.disabled=previous[i]);}};position();summary.focus({preventScroll:true});}
  document.addEventListener('click',event=>{const target=event.target instanceof Element?event.target:null;const reg=target?.closest(REG);if(reg&&busy&&reg!==opening){event.preventDefault();event.stopImmediatePropagation();return;}const b=target?.closest(CHECK);if(!b)return;event.preventDefault();event.stopImmediatePropagation();if(!event.isTrusted||busy||findForm())return;if(anchor===b&&panel)close();else menu(b);},{capture:true,signal});
  document.addEventListener('pointerdown',event=>{if(panel&&!busy&&!panel.contains(event.target)&&!anchor?.contains(event.target))close();},{capture:true,signal});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&panel&&!busy){event.preventDefault();const b=anchor;close();b?.focus({preventScroll:true});}},{signal});window.addEventListener('resize',position,{signal});
  window[KEY]=Object.freeze({getDraft:()=>lastDraft?{...lastDraft}:null,destroy(){controller.abort();stopManual?.();unsubscribeStats?.();observer.disconnect();if(frame)cancelAnimationFrame(frame);close();style.remove();document.querySelectorAll(CHECK).forEach(e=>e.remove());lastDraft=null;delete window[KEY];}});sync();console.info('[Chanel V7] Instalado. Guardado automático:',AUTO_SAVE);
})();
