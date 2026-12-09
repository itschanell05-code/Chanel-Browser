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
  const status=node('p','Cargando…','hint'),list=node('div',undefined,'sticky-list'),search=input('Buscar notas…'),title=input('Título (opcional)'),text=area('Escribe aquí…'),editor=node('div',undefined,'sticky-editor');
  title.maxLength=80;text.maxLength=12000;text.rows=5;let items=[],id='',color='yellow',busy=false,baseline='',selectedTitle='',selectedColor='yellow';
  const changed=()=>title.value!==selectedTitle||text.value!==baseline||color!==selectedColor;
  const colors=['yellow','pink','blue','green','purple','gray'],names=['Amarillo','Rosa','Azul','Verde','Lila','Gris'];
  const palette=node('div',undefined,'sticky-palette');
  function paint(){editor.dataset.color=color;for(const sw of palette.children)sw.setAttribute('aria-pressed',String(sw.dataset.color===color));}
  const set=n=>{id=n?.id||'';title.value=selectedTitle=n?.title||'';text.value=baseline=n?.text||'';color=selectedColor=colors.includes(n?.color)?n.color:'yellow';paint();};
  const choose=async n=>{if(busy)return;if(changed()&&!await save())return;set(n?items.find(x=>x.id===n.id)||n:null);status.textContent='';if(!n)text.focus();};
  function draw(){list.replaceChildren();const query=search.value.trim().toLowerCase();for(const n of items.filter(n=>!query||(n.title+' '+n.text).toLowerCase().includes(query))){const card=node('div',undefined,'sticky-card');card.dataset.color=colors.includes(n.color)?n.color:'yellow';const b=button('',()=>choose(n),'sticky-select');b.append(node('strong',n.title),node('span',n.text.trim().slice(0,90)||'Nota vacía'));const d=button('×',async()=>{if(busy||!window.confirm('¿Eliminar esta nota?'))return;busy=true;try{const r=await call('deleteNote',n.id);if(r?.error){status.textContent=r.error;return;}items=items.filter(x=>x.id!==n.id);if(id===n.id)set(items[0]);draw();status.textContent='Nota eliminada';}finally{busy=false;}});d.setAttribute('aria-label','Eliminar '+n.title);card.append(b,d);list.append(card);}}
  async function save(){if(busy)return false;if(!changed()&&id)return true;if(!title.value.trim()&&!text.value.trim()&&!id)return true;busy=true;const draft={id,title:title.value,text:text.value,color};try{const r=await call('saveNote',draft);if(!r?.note){status.textContent=r?.error||'No se pudo guardar';return false;}const n=r.note;items=items.filter(x=>x.id!==n.id);items.unshift(n);id=n.id;selectedTitle=n.title;baseline=n.text;selectedColor=n.color;if(title.value===draft.title)title.value=n.title;draw();status.textContent=changed()?'Cambios sin guardar':'Guardada';return true;}finally{busy=false;}}
  const add=button('＋',()=>choose(null),'sticky-new'),saveBtn=button('Guardar',save,'sticky-save');add.title='Nueva nota';add.setAttribute('aria-label','Nueva nota');
  const mark=()=>{status.textContent=changed()?'Cambios sin guardar':'';};title.oninput=text.oninput=mark;search.oninput=draw;
  for(let i=0;i<colors.length;i++){const sw=button('',()=>{color=colors[i];paint();mark();},'sticky-swatch');sw.dataset.color=colors[i];sw.title=names[i];sw.setAttribute('aria-label',names[i]);palette.append(sw);}
  editor.append(title,text,row(palette,saveBtn));root.append(row(search,add),list,editor,status);
  const r=await call('notes');if(!root.isConnected)return;if(r?.error){status.textContent=r.error;saveBtn.disabled=add.disabled=true;return;}items=r?.notes||[];draw();set(items[0]);status.textContent='Guarda antes de cerrar.';
 }
 function gemini(root){
  const status=node('p','','hint');const open=button('Abrir ChatGPT',async()=>{const r=await call('openAI');if(r?.error)status.textContent=r.error;},'primary full');
  const external=button('Abrir en navegador del sistema',async()=>{const r=await call('openAIExternal');if(r?.error)status.textContent=r.error;},'full');
  root.append(node('div','✦','ai-mark'),node('strong','¿En qué te puedo ayudar?','ai-title'),node('p','Conversa, redacta textos y resuelve dudas con ChatGPT. No necesitas una clave API ni Google Cloud.','hint'),open,external,status,node('p','El servicio oficial tiene un plan gratuito con límites. Inicia sesión si se solicita. No compartas datos confidenciales de clientes.','hint'));
 }
 window.drawQuickTool=(mode,parent)=>{const root=node('div',undefined,'quick-stack');parent.append(root);if(mode==='calculator')calculator(root);else if(mode==='notes')notes(root);else if(mode==='gemini')gemini(root);};
})();
