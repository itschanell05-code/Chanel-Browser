(() => {
  'use strict';
  if(!['cc.exprescredito.com','cc.rapikredito.com','cc.cashimax.com'].includes(location.hostname)||location.protocol!=='https:'||window.top!==window)return;
  if(!document.body||!document.head)return;
  window.ChanelAutoFullscreen?.destroy?.();
  window.ChanelDock?.destroy?.();
  const $ = (s, p=document) => p.querySelector(s);
  const $$ = (s, p=document) => [...p.querySelectorAll(s)];
  const rect = e => e.getBoundingClientRect();
  const css = e => getComputedStyle(e);
  const num = v => parseFloat(v) || 0;
  const classes = new Map(), layout = new Map(), attributes = new Map();
  let header, group, toggle, frame=0, observer, signature=[], alive=true;
  let sidebarWidth=0, headerHeight=50, minimized=false, pink=false;
  let layoutKey=[], needsLayout=true;
  // Maximización NATIVA de contenido Vben (no pantalla completa del navegador).
  let autoMax=true, maxTimer=0, maxPoll=0, lastAttempt=0, attempts=0;
  let firstMode=null, previousMode=null, lastControl=null, changedByUs=false;
  const nativeSelector='div.flex-center.cursor-pointer.border-l.h-full';
  function nativeControls(){
    return [...document.querySelectorAll(nativeSelector)].filter(e=>
      !e.closest('.cd3-dock') && !e.closest('#__vben_main_content') &&
      [...e.children].some(c=>c.matches('svg.lucide-fullscreen,svg.lucide-minimize-2')));
  }
  function nativeState(){
    const controls=nativeControls();
    const visible=controls.filter(e=>e.getClientRects().length && getComputedStyle(e).visibility!=='hidden');
    const list=visible.length?visible:controls;
    // Ante controles ambiguos no pulsar ninguno.
    if(list.length!==1)return {mode:'unknown',control:null};
    const control=list[0];
    return {mode:control.querySelector('svg.lucide-minimize-2')?'max':'normal',control};
  }
  function checkMax(){
    if(!alive||!autoMax||document.hidden||!document.querySelector('#__vben_main_content'))return;
    const {mode,control}=nativeState();
    if(mode==='unknown')return;
    if(firstMode===null)firstMode=mode;
    if(mode!==previousMode){previousMode=mode;needsLayout=true;schedule()}
    if(mode==='max'){attempts=0;lastControl=control;return}
    if(control!==lastControl){lastControl=control;attempts=0}
    if(Date.now()-lastAttempt<1800||attempts>=3)return;
    if(control.closest('[inert]')||control.getAttribute('aria-disabled')==='true')return;
    lastAttempt=Date.now();attempts++;
    control.click();changedByUs=true;
    // Verificar el resultado, no alternar a ciegas.
    scheduleMax();
  }
  function scheduleMax(){
    if(!alive||!autoMax||maxTimer)return;
    maxTimer=setTimeout(()=>{maxTimer=0;checkMax()},300);
  }
  function stopMax(){autoMax=false;clearTimeout(maxTimer);clearInterval(maxPoll);maxTimer=0;maxPoll=0}
  function startMax(){autoMax=true;attempts=0;clearInterval(maxPoll);maxPoll=setInterval(checkMax,1500);checkMax()}

  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-dock{--cd-accent:#2879dc;--cd-tile:rgba(218,235,255,.72);--cd-glass:rgba(225,238,255,.56);
      position:fixed!important;inset:auto auto max(12px,env(safe-area-inset-bottom)) 50%!important;
      transform:translateX(-50%)!important;z-index:1000!important;
      display:flex!important;align-items:center!important;justify-content:center!important;flex-wrap:wrap!important;
      gap:7px!important;width:max-content!important;max-width:calc(100vw - 22px)!important;
      min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;
      padding:8px 12px!important;margin:0!important;flex:none!important;
      border:1px solid rgba(255,255,255,.85)!important;border-radius:25px!important;
      background:linear-gradient(145deg,rgba(255,255,255,.84),var(--cd-glass))!important;
      backdrop-filter:blur(30px) saturate(175%);-webkit-backdrop-filter:blur(30px) saturate(175%);
      box-shadow:0 12px 38px rgba(25,48,80,.20),inset 0 1px 2px #fff!important;
      overflow:visible!important;pointer-events:auto!important;transition:none!important;
      font-family:system-ui,-apple-system,'Segoe UI',sans-serif!important;
    }
    .cd3-dock.cd3-pink{--cd-accent:#d74685;--cd-tile:rgba(255,205,228,.76);--cd-glass:rgba(255,218,237,.65)}
    .cd3-dock .cd3-group,.cd3-dock .cd3-native-row{display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;flex-wrap:wrap!important;flex:0 1 auto!important;height:auto!important;min-width:0!important;margin:0!important;padding:0!important;overflow:visible!important}
    .cd3-dock .cd3-native-row>div{margin:0!important;padding:0!important;height:auto!important}
    .cd3-dock .cd3-btn,.cd3-dock .cd3-native{position:relative!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 auto!important;width:40px!important;height:40px!important;min-width:40px!important;padding:8px!important;margin:0!important;cursor:pointer!important;color:var(--cd-accent)!important;background:linear-gradient(150deg,rgba(255,255,255,.93),var(--cd-tile))!important;border:1px solid rgba(255,255,255,.85)!important;border-radius:13px!important;box-shadow:0 3px 8px #25446816,inset 0 1px 1px white!important;transform-origin:center bottom;transition:transform .23s cubic-bezier(.18,1.5,.4,1),box-shadow .2s!important;overflow:visible!important;outline-offset:3px}
    .cd3-dock .cd3-btn:hover,.cd3-dock .cd3-native:hover{transform:translateY(-5px) scale(1.09);box-shadow:0 7px 18px #25446836!important}
    .cd3-dock .cd3-btn:active,.cd3-dock .cd3-native:active{transform:scale(.94)}
    .cd3-dock .cd3-btn:disabled,.cd3-dock .cd3-native:disabled{opacity:.4;cursor:not-allowed!important;transform:none!important}
    .cd3-dock .cd3-btn>svg,.cd3-dock .cd3-native>svg{width:23px!important;height:23px!important;flex-shrink:0!important;color:inherit!important}
    .cd3-dock .cd3-btn>img{width:26px;height:26px;object-fit:contain}
    .cd3-dock .cd3-native:has(img){padding:3px!important}
    .cd3-dock .cd3-native:has(img)>div{padding:0!important;margin:0!important}
    .cd3-dock .cd3-active{outline:1px solid var(--cd-accent)!important;outline-offset:-2px!important}
    .cd3-dock .cd3-active:after{content:'';position:absolute;bottom:-5px;left:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:var(--cd-accent)}
    .cd3-dock .cd3-sep{height:27px;width:1px;background:#64748b35;flex:0 0 1px;margin:0 2px}
    .cd3-dock .cd3-clock{display:flex!important;align-items:center!important;white-space:nowrap!important;gap:4px!important;color:var(--cd-accent)!important;background:#ffffff70!important;border-radius:13px!important;padding:8px 10px!important;font-variant-numeric:tabular-nums;font-size:12px!important;font-weight:650!important}
    .cd3-dock .cd3-clock span{font-size:12px!important;color:inherit!important}
    .cd3-dock .cd3-clock svg{width:16px!important;height:16px!important;margin:0!important}
    .cd3-dock .cd3-toggle{width:28px!important;min-width:28px!important;height:32px!important;padding:5px!important}
    .cd3-dock.cd3-minimized>*:not(.cd3-toggle){display:none!important}
    .cd3-dock.cd3-minimized{padding:4px 9px!important;border-radius:18px!important}
    .cd3-dock.cd3-minimized .cd3-toggle svg{transform:rotate(180deg)}
    .cd3-dock .cd3-tip{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translate(-50%,4px);opacity:0;visibility:hidden;white-space:nowrap;background:#20314ae8;color:white;padding:6px 9px;border-radius:8px;font-size:11px;pointer-events:none;transition:.16s}
    .cd3-dock .cd3-btn:hover .cd3-tip,.cd3-dock .cd3-btn:focus-visible .cd3-tip{opacity:1;visibility:visible;transform:translate(-50%,0)}
    @media(max-width:650px){.cd3-dock{gap:4px!important;padding:6px!important}.cd3-dock .cd3-btn,.cd3-dock .cd3-native{width:34px!important;min-width:34px!important;height:34px!important;padding:6px!important}.cd3-dock .cd3-clock{padding:5px!important}}
    @media(prefers-reduced-motion:reduce){.cd3-dock *{transition:none!important}}
  `;
  document.head.append(style);
  function mark(e,c){if(!e)return; if(!classes.has(e))classes.set(e,new Set());if(!e.classList.contains(c)){classes.get(e).add(c);e.classList.add(c)}}
  function unmark(e,c){if(classes.get(e)?.has(c)){e.classList.remove(c);classes.get(e).delete(c)}}
  function set(e,p,v){if(!e)return;if(!layout.has(e))layout.set(e,new Map());const m=layout.get(e);if(!m.has(p))m.set(p,[e.style.getPropertyValue(p),e.style.getPropertyPriority(p)]);if(e.style.getPropertyValue(p)!==v||e.style.getPropertyPriority(p)!=='important')e.style.setProperty(p,v,'important')}
  function restoreLayout(){for(const [e,m] of layout)for(const [p,[v,q]] of m){if(v)e.style.setProperty(p,v,q);else e.style.removeProperty(p)}layout.clear()}
  function hide(e){mark(e,'cd3-hide')}
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);e.setAttribute('title',t);e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){const s=$('svg',source);if(!s)return document.createTextNode('•');const c=s.cloneNode(true);c.removeAttribute('class');return c}
  function button(label,node,action,active=false,disabled=false){const b=document.createElement('button');b.type='button';b.className='cd3-btn'+(active?' cd3-active':'');b.setAttribute('aria-label',label);b.disabled=disabled;b.append(node);const tip=document.createElement('span');tip.className='cd3-tip';tip.textContent=label;b.append(tip);b.onclick=()=>{action();schedule()};return b}
  function findSidebar(menu,logo,h){if(!menu)return null;const root=common(menu,h);let candidate=null;for(const e of ancestors(menu)){if(e===root||e.contains(h))break;const r=rect(e);if(r.width>0&&r.width<=360&&r.left<=110&&(r.height>=innerHeight*.4||sideName(e))&&(!logo||e.contains(logo)))candidate=e; if(r.width>360)break}return candidate||menu.closest('aside')||menu.closest('.vben-scrollbar')||menu}
  // Eliminar el ancho REAL del shell, no solo el contenido del menú.
  function fixLayout(h,menu,logo){
    // Quitar primero las correcciones de geometría de la versión previa.
    for(const e of layout.keys())unmark(e,'cd3-hide');
    restoreLayout();
    // Si Vben ya maximizó su contenido, no competir con su layout nativo.
    if(nativeState().mode==='max')return;
    // Restaurar temporalmente solo los elementos ocultos para medir el layout original.
    for(const [e,cs] of classes)if(cs.has('cd3-hide')&&e.isConnected)e.classList.remove('cd3-hide');
    const hr=rect(h);if(!h.classList.contains('cd3-dock'))headerHeight=hr.height||50;
    const side=findSidebar(menu,logo,h);const sr=side?rect(side):null;
    if(sr&&sr.width>=8&&sr.width<=360)sidebarWidth=sr.width;
    const w=sidebarWidth||Math.max(0,Math.min(320,hr.left))||48;
    const chain=ancestors(h.parentElement).reverse();
    // Ocultar la rama lateral y sus placeholders vacíos, manteniendo tabs y tablas.
    if(side){hide(side);set(side,'display','none');}
    for(const e of chain){const p=e.parentElement;if(!p)continue;
      const r=rect(e), pc=css(p);
      for(const sibling of p.children){if(sibling===e||sibling===h||sibling.contains(h))continue;
        const a=rect(sibling);
        const left=a.width>=5&&a.width<=Math.max(w+24,75)&&a.left<=Math.max(w,60)&&a.height>=innerHeight*.35;
        if(left&&(empty(sibling)||(sideName(sibling)&&menu&&sibling.contains(menu)))){hide(sibling);set(sibling,'display','none')}
      }
      if(pc.display.includes('flex')&&pc.flexDirection.startsWith('row')&&r.width>innerWidth*.5){set(e,'flex','1 1 0%');set(e,'min-width','0');set(e,'max-width','none')}
    }
    // Vben también puede reservar el ancho en márgenes, padding, grid o left.
    for(const e of [document.body,...chain]){
      const c=css(e),r=rect(e);if(r.width<innerWidth*.5)continue;
      const matches=n=>n>=7&&Math.abs(n-w)<=12;
      if(matches(num(c.marginLeft)))set(e,'margin-left','0px');
      if(matches(num(c.paddingLeft)))set(e,'padding-left','0px');
      if(['fixed','absolute','relative','sticky'].includes(c.position)&&matches(num(c.left)))set(e,'left','0px');
      if(c.display.includes('grid')){const cols=c.gridTemplateColumns.split(/\s+/);if(cols.length===2&&matches(num(cols[0]))&&num(cols[1])>innerWidth*.5)set(e,'grid-template-columns','0px minmax(0,1fr)')}
      // Solo variables de ancho lateral conocidas, si están declaradas.
      for(const v of ['--sidebar-width','--sidebar-collapse-width','--vben-sidebar-width','--vben-sidebar-collapse-width','--layout-sidebar-width'])if(matches(num(c.getPropertyValue(v))))set(e,v,'0px');
    }
    // El header pasa a fixed; si existe un wrapper exclusivo, quitar su altura.
    let branch=h;
    for(let p=h.parentElement;p&&p!==document.body;p=p.parentElement){
      const others=[...p.children].filter(x=>x!==branch);
      if(others.some(x=>!empty(x)))break;
      const r=rect(p);if(r.height>headerHeight+16||r.width<innerWidth*.5)break;
      set(p,'display','contents');branch=p;
    }
    for(const sibling of branch.parentElement?.children||[]){if(sibling===branch||sibling.contains(h)||!empty(sibling))continue;const r=rect(sibling);if(r.width>innerWidth*.5&&r.top<Math.max(110,headerHeight+16)&&r.height>=headerHeight-5&&r.height<=headerHeight+10){hide(sibling);set(sibling,'display','none')}}
    // Restaurar los ocultamientos y recalcular, incluyendo el wrapper del logo.
    for(const [e,cs] of classes)if(cs.has('cd3-hide')&&e.isConnected)e.classList.add('cd3-hide');
    // Si queda un hueco medible, expandir únicamente la rama exterior del contenido.
    const wide=chain.filter(e=>{const r=rect(e);return r.width>innerWidth*.5&&r.left>=8&&r.left<=360&&r.right>=innerWidth-35});
    const target=wide[0];
    if(target){const r=rect(target),c=css(target),gap=r.left;
      set(target,'margin-left',`${num(c.marginLeft)-gap}px`);set(target,'width',`${Math.round(r.width+gap)}px`);set(target,'max-width','none');set(target,'min-width','0');
      if(css(target.parentElement).display.includes('flex')&&css(target.parentElement).flexDirection.startsWith('row'))set(target,'flex',`1 1 ${Math.round(r.width+gap)}px`);
    }
    // Notificar a las tablas que cambió el tamaño disponible, sin refrescar datos.
    console.debug('[Chanel Dock] Ancho lateral detectado:',w,'px');
  }
  function sync(){
    if(!alive)return;const h=getHeader();if(!h)return;
    const menu=getMenu(),logo=getLogo();
    const switches=$$('.workbench-view-mode-switch');
    const modes=switches.flatMap(e=>$$('button.workbench-view-mode-switch__button',e));
    const items=menu?$$('li.vben-menu-item',menu):[];
    const nextKey=[h,menu,logo,h.parentElement,nativeState().mode,...switches];
    if(nextKey.length!==layoutKey.length||nextKey.some((e,i)=>e!==layoutKey[i]))needsLayout=true;
    if(header!==h){group?.remove();toggle?.remove();header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
    if(needsLayout){fixLayout(h,menu,logo);layoutKey=nextKey;needsLayout=false}
    mark(h,'cd3-dock');h.classList.toggle('cd3-pink',pink);h.classList.toggle('cd3-minimized',minimized);
    // Mantener los controles REALES del encabezado: los popovers conservan su ancla.
    for(const e of [...h.children]){if(e===group||e===toggle)continue;if(e.matches('button'))mark(e,'cd3-native');else if($('button',e)){mark(e,'cd3-native-row');$$('button',e).forEach(b=>mark(b,'cd3-native'));const clock=$('svg.iconify--ic',e)?.parentElement;if(clock&&clock.querySelector('span'))mark(clock,'cd3-clock')}else hide(e)}
    const refresh=$('button:has(svg.lucide-rotate-cw)',h);label(refresh,'Actualizar');
    const lang=$('button:has(svg.lucide-languages)',h);label(lang,'Idioma');
    const full=$('button:has(svg.lucide-maximize),button:has(svg.lucide-minimize)',h);label(full,'Pantalla completa');
    const profile=$('button:has(img[src*="defaultHeader"])',h)||$('button[aria-haspopup="menu"]:has(img)',h);label(profile,'Mi perfil');
    if(menu)hide(menu.closest('.vben-scrollbar')||menu);
    if(logo){const box=ancestors(logo).find(e=>e.style.height==='49px');hide(box||logo.closest('a')||logo)}
    switches.forEach(hide);
    const next=[logo,logo?.getAttribute('src'),...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo){const img=logo.cloneNode(true);img.removeAttribute('class');group.append(button('Sistema de cobros',img,()=>logo.closest('a')?.click()),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}
      if(items.length&&modes.length)group.append(sep());
      for(const m of modes){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',icon(m),()=>{if(!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
    }
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"]';
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','disabled','src','aria-disabled']});
  window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();