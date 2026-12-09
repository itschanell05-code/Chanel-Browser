'use strict';
(()=>{const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,fn,cls)=>{const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;};
 const row=(...items)=>{const n=node('div',undefined,'quick-row');n.append(...items);return n;};
 const input=(placeholder,cls='quick-input')=>{const n=node('input',undefined,cls);n.placeholder=placeholder;n.setAttribute('aria-label',placeholder);return n;};
 const area=(placeholder)=>{const n=node('textarea',undefined,'quick-text');n.placeholder=placeholder;n.setAttribute('aria-label',placeholder);return n;};
 const call=(cmd,value)=>window.ne.quickTool(cmd,value).catch(()=>({error:'No se pudo completar la acción.'}));
 function calculator(root){
  const display=input('0','quick-input quick-display'),status=node('p','','hint'),grid=node('div',undefined,'quick-grid');
  display.inputMode='decimal';display.maxLength=160;display.autocomplete='off';
  function equals(){try{display.value=calculate(display.value);status.textContent='';}catch{status.textContent='Operación no válida';}}
  function key(k){status.textContent='';if(k==='AC'){display.value='';return;}if(k==='⌫'){display.value=display.value.slice(0,-1);return;}if(k==='='){equals();return;}if(display.value.length<160)display.value+=k;}
  for(const k of ['AC','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','%','+','='])grid.append(button(k,()=>key(k),k==='='?'quick-equals':undefined));
  grid.lastChild.style.gridColumn='span 4';
  display.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();equals();}else if(e.key==='Escape'){e.preventDefault();display.value='';status.textContent='';}};
  root.append(display,grid,status);
 }
 async function notes(root){
  const status=node('p','Cargando…','hint'),list=node('div',undefined,'quick-list'),title=input('Título de la nota'),text=area('Escribe una nota…');title.maxLength=80;text.maxLength=12000;text.rows=4;
  let items=[],id='',busy=false,baseline='',selectedTitle='';const changed=()=>title.value!==selectedTitle||text.value!==baseline;
  const set=(n)=>{id=n?.id||'';title.value=selectedTitle=n?.title||'';text.value=baseline=n?.text||'';};
  const choose=async n=>{if(busy)return;if(changed()&&!await save())return;set(n?items.find(x=>x.id===n.id)||n:null);status.textContent='';};
  function draw(){list.replaceChildren();for(const n of items){const b=button(n.title,()=>choose(n));b.title=n.title;const d=button('×',async()=>{if(busy)return;if(!window.confirm('¿Eliminar esta nota?'))return;busy=true;try{const r=await call('deleteNote',n.id);if(r?.error){status.textContent=r.error;return;}items=items.filter(x=>x.id!==n.id);if(id===n.id)set(null);draw();status.textContent='Nota eliminada';}finally{busy=false;}});d.setAttribute('aria-label','Eliminar '+n.title);list.append(node('div',undefined,'quick-note'));list.lastChild.append(b,d);}}
  async function save(){if(busy)return false;if(!changed()&&id)return true;if(!title.value.trim()&&!text.value.trim())return true;busy=true;const draft={id,title:title.value,text:text.value};try{const r=await call('saveNote',draft);if(!r?.note){status.textContent=r?.error||'No se pudo guardar';return false;}const n=r.note;items=items.filter(x=>x.id!==n.id);items.unshift(n);id=n.id;selectedTitle=n.title;baseline=n.text;if(title.value===draft.title)title.value=n.title;draw();status.textContent='Guardada en este perfil';return true;}finally{busy=false;}}
  const add=button('＋ Nueva',()=>choose(null)),saveBtn=button('Guardar',save,'primary');
  const mark=()=>{status.textContent=changed()?'Cambios sin guardar':'';};title.oninput=text.oninput=mark;
  root.append(row(add,node('span','Hasta 100 notas','hint quick-grow')),list,title,text,row(saveBtn),status,node('p','Guarda los cambios antes de cerrar el panel. Almacenamiento local cifrado.','hint'));
  const r=await call('notes');if(!root.isConnected)return;if(r?.error){status.textContent=r.error;saveBtn.disabled=add.disabled=true;return;}items=r?.notes||[];draw();set(items[0]);status.textContent='';
 }
 async function gemini(root){
  const status=node('p','Comprobando configuración…','hint'),key=input('Clave API de Google AI Studio');key.type='password';key.autocomplete='off';key.maxLength=250;
  const keyBox=node('div',undefined,'quick-stack'),prompt=area('Pregunta a Gemini…');prompt.maxLength=6000;prompt.rows=3;
  const result=node('div','','quick-result');result.hidden=true;
  const consent=node('input');consent.type='checkbox';const check=node('label',undefined,'quick-check');check.append(consent,node('span','Acepto enviar esta consulta a Google. No incluyas datos de clientes, teléfonos, contraseñas ni información confidencial.'));
  const saveKey=button('Guardar clave',async()=>{saveKey.disabled=true;const r=await call('setKey',key.value);key.value='';saveKey.disabled=false;status.textContent=r?.error||'Clave guardada';if(!r?.error){configured=!!r.configured;update();}});
  const change=button('Configurar clave',()=>{keyBox.hidden=!keyBox.hidden;});let configured=false,busy=false;
  const send=button('Preguntar',async()=>{if(busy||!configured||!consent.checked||!prompt.value.trim())return;busy=true;update();result.hidden=true;status.textContent='Consultando Gemini…';const r=await call('ask',{prompt:prompt.value,consent:true});if(!root.isConnected)return;busy=false;consent.checked=false;update();if(r?.text){result.textContent=r.text;result.hidden=false;status.textContent='Respuesta de Gemini';}else status.textContent=r?.error||'No se obtuvo respuesta';},'primary quick-grow');
  const cancel=button('Cancelar',()=>call('cancel'));const clear=button('Eliminar clave',async()=>{if(busy)return;const r=await call('setKey','');if(!r?.error){configured=false;update();}status.textContent=r?.error||'Clave eliminada';});
  function update(){send.disabled=busy||!configured||!consent.checked||!prompt.value.trim();cancel.hidden=!busy;clear.disabled=busy||!configured;saveKey.disabled=busy;}
  consent.onchange=prompt.oninput=update;keyBox.append(node('p','Crea tu clave en aistudio.google.com/apikey con tu cuenta de Google. Usa un proyecto sin facturación si deseas el nivel gratuito.','hint'),key,row(saveKey,clear));
  root.append(node('p','Gemini 3.5 Flash-Lite · API oficial','hint'),row(change),keyBox,prompt,check,row(send,cancel),status,result,node('p','Google limita la cuota gratuita y puede usar las consultas para mejorar sus servicios. No se envía contenido de las pestañas ni de las notas.','hint'));
  update();const r=await call('status');if(!root.isConnected)return;configured=!!r?.configured;keyBox.hidden=configured;status.textContent=r?.error||(configured?'Listo para consultar':'Configura tu clave para comenzar');update();
 }
 window.drawQuickTool=(mode,parent)=>{const root=node('div',undefined,'quick-stack');parent.append(root);if(mode==='calculator')calculator(root);else if(mode==='notes')notes(root);else if(mode==='gemini')gemini(root);};
})();
