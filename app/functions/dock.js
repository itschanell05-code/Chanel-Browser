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
  const classes = new Map(), layout = new Map(), attributes = new Map(), notificationSources=new Map();
  let header, group, toggle, bell, bellBadge, bellStatus, bellPending=false, bellNoticeTimer=0, noticeInstance=null, noticeEpoch=0, noticeRoute='', frame=0, observer, signature=[], alive=true;
  let sidebarWidth=0, headerHeight=50, minimized=false, pink=false;
  let layoutKey=[], needsLayout=true,lastRoute=location.pathname+location.search;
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
  function startMax(){autoMax=true;attempts=0;clearInterval(maxPoll);maxPoll=setInterval(()=>{if(document.hidden)return;const route=location.pathname+location.search;if(route!==lastRoute){lastRoute=route;schedule();}checkMax();},1500);checkMax()}

  const notificationSelector='button[data-tracking-name="Notificaciones"]';
  const noticeModules=Object.freeze({bootstrap:'/js/bootstrap-TargmOM7.js',vue:'/jse/index-index-PG-fiLF6.js',modal:'/js/notices-modal.vue_vue_type_script_setup_true_lang-BFdAd64c.js'});
  const noticeDataModules=Object.freeze({list:'/js/list-DbNCe_cg.js',dict:'/js/dictHook-8WcqTP4Z.js'});
  const svgPaths={
    brand:'M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 0v18M4 7.5l8 4.5 8-4.5',
    work:'M3 14v-3a9 9 0 0 1 18 0v3M3 13h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H4a1 1 0 0 1-1-1v-5Zm18 0h-2a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h1a1 1 0 0 0 1-1v-5ZM19 19c0 2-3 2-6 2',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    list:'M9 5h12M9 12h12M9 19h12M3 5h2M3 12h2M3 19h2',
    bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4'
  };
  function glyph(kind){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
    for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.9','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
    p.setAttribute('d',svgPaths[kind]||svgPaths.work);svg.append(p);return svg;
  }
  function isWorkbench(){return /^\/workbench(?:\/|$)/.test(location.pathname);}
  function isList(){return isWorkbench()&&new URLSearchParams(location.search).get('mode')==='list';}
  function modeKind(node,index,total){
    const meta=[node.getAttribute('aria-label'),node.getAttribute('title'),node.getAttribute('data-tracking-name'),node.querySelector('svg')?.getAttribute('class')].filter(Boolean).join(' ').toLowerCase();
    if(/list|lista|table|tabla|列表/.test(meta))return 'list';
    if(/grid|cuadr[ií]cula|card|tarjeta|detail|detalle|workbench|layout|详情/.test(meta))return 'grid';
    return total===2?(index===0?'grid':'list'):null;
  }
  function modeControl(kind){const all=Array.from(document.querySelectorAll('.workbench-view-mode-switch button.workbench-view-mode-switch__button'));const candidates=all.filter((b,i)=>modeKind(b,i,all.length)===kind&&b.isConnected&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');return candidates.length===1?candidates[0]:null;}
  function goMode(kind){
    if(!isWorkbench())return false;
    if((kind==='list')===isList())return true;
    const native=modeControl(kind);
    if(native){native.click();return true;}
    const u=new URL(location.href);if(kind==='list')u.searchParams.set('mode','list');else u.searchParams.delete('mode');location.assign(u.href);return true;
  }
  function nativeNotifications(){return Array.from(document.querySelectorAll(notificationSelector)).filter(b=>!b.closest('.cd3-dock'));}
  function liveNotification(){
    const live=nativeNotifications().filter(b=>b.isConnected&&b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&!b.closest('[inert]'));
    return live.length===1?live[0]:null;
  }
  function noticeBell(message){if(!bellStatus)return;clearTimeout(bellNoticeTimer);bellStatus.textContent=message;bellStatus.hidden=!message;if(message)bellNoticeTimer=setTimeout(()=>{if(bellStatus)bellStatus.hidden=true;},3500);}
  function disposeNotice(instance){if(!instance)return;try{instance.api?.close?.();}catch{}try{instance.render(null,instance.host);}catch{}instance.host?.remove();}
  function clearBellIntent(){noticeEpoch++;bellPending=false;disposeNotice(noticeInstance);noticeInstance=null;noticeRoute='';}
  function currentNoticeRoute(){return location.pathname+location.search;}
  function noticeBuildAvailable(){
    const loaded=new Set(performance.getEntriesByType('resource').map(r=>{try{const u=new URL(r.name);return u.origin===location.origin?u.pathname:'';}catch{return '';}}));
    return Object.values(noticeModules).every(p=>loaded.has(p));
  }
  const loadNoticeModule=url=>import(url);
  async function openIndependentNotice(){
    if(bellPending)return;
    const original=document.querySelector('#app')?.__vue_app__;
    if(!original?._context||!noticeBuildAvailable()){noticeBell('Notificaciones no disponibles en esta versión del portal.');return;}
    if(noticeInstance&&noticeInstance.original===original&&noticeRoute===currentNoticeRoute()){noticeInstance.api.open();return;}
    clearBellIntent();
    const epoch=noticeEpoch,route=currentNoticeRoute();bellPending=true;noticeBell('Abriendo notificaciones…');
    let instance=null;
    try{
      const [B,V,N]=await Promise.all([loadNoticeModule(noticeModules.bootstrap),loadNoticeModule(noticeModules.vue),loadNoticeModule(noticeModules.modal)]);
      if(!alive||epoch!==noticeEpoch||route!==currentNoticeRoute()||document.querySelector('#app')?.__vue_app__!==original)return;
      const render=B['b
  // Read only the notification list through the portal's original client, never credentials
  // or customer details in logs/storage. This is limited to the focused workbench.
  let voiceReader=null,voiceReaderPromise=null,voiceTimer=0,voiceBusy=false,voiceGeneration=0,voiceBaseline=null,voiceSeen=new Set(),voiceWatermark=0,portalCount='',audioContext=null,lastVoiceQuery=0,lastNativeCount='',voiceEnabled=true;
  function normalizeStatus(value){return typeof value==='string'?value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase():'';}
  function phraseForStatus(value){
    const status=normalizeStatus(value);
    if(status==='cobranza exitosa'||status==='pendiente de cobranza')return 'Pago Recibido';
    if(status==='compromiso de pago')return 'Recuerda tu compromiso de pago';
    return '';
  }
  function actualRows(response){
    const values=[response,response?.data,response?.result,response?.data?.data,response?.data?.result];
    for(const v of values){
      if(!v||typeof v!=='object')continue;
      const list=Array.isArray(v)?v:[v.records,v.rows,v.list,v.items,v.data].find(Array.isArray);
      if(!list||!list.every(r=>r&&typeof r==='object'&&'noticeTime' in r&&'status' in r))continue;
      const total=[v.total,v.totalCount,v.totalElements,v.page?.total].find(x=>Number.isSafeInteger(x)&&x>=list.length);
      return {rows:list,total};
    }
    return null;
  }
  function noticeMeta(row,translate){
    const time=typeof row.noticeTime==='number'?(row.noticeTime<1e12?row.noticeTime*1000:row.noticeTime):Date.parse(row.noticeTime);
    const id=row.noticeId??row.id??row.loanId;
    if(id==null||!Number.isFinite(time)||time<=0)return null;
    // Keep a short-lived in-memory key only. No names, phone numbers or balances.
    const identity=JSON.stringify([String(id),time,row.type??null,row.status]);
    let hash=2166136261;for(let i=0;i<identity.length;i++){hash^=identity.charCodeAt(i);hash=Math.imul(hash,16777619);}
    let label=row.statusDesc;
    if(!phraseForStatus(label)){try{label=translate(row.status);}catch{label='';}}
    if(!phraseForStatus(label))label=row.status;
    return {key:String(hash>>>0),time,phrase:phraseForStatus(label)};
  }
  function collectNewNotices(rows,translate){
    const incoming=rows.map(r=>noticeMeta(r,translate)).filter(Boolean).sort((a,b)=>a.time-b.time);
    if(voiceBaseline===null){voiceBaseline=true;for(const n of incoming){voiceSeen.add(n.key);voiceWatermark=Math.max(voiceWatermark,n.time);}return [];}
    const watermark=voiceWatermark,phrases=[];
    for(const n of incoming){if(n.time>=watermark&&!voiceSeen.has(n.key)&&n.phrase)phrases.push(n.phrase);voiceSeen.add(n.key);voiceWatermark=Math.max(voiceWatermark,n.time);}
    while(voiceSeen.size>500)voiceSeen.delete(voiceSeen.values().next().value);
    return [...new Set(phrases)];
  }
  function unlockNoticeAudio(){if(!alive)return;try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){audioContext??=new Audio();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});}}catch{}}
  function playNoticeVoice(phrase){
    if(!alive||!voiceEnabled||document.hidden||!document.hasFocus())return;
    try{if(audioContext?.state==='running'){const t=audioContext.currentTime;for(const [i,hz] of [660,880].entries()){const o=audioContext.createOscillator(),g=audioContext.createGain(),at=t+i*.12;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.12,at+.025);g.gain.exponentialRampToValueAtTime(.001,at+.17);o.connect(g);g.connect(audioContext.destination);o.start(at);o.stop(at+.18);}}}catch{}
    try{const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>v.localService&&/^es[-_]/i.test(v.lang));if(voice){const u=new SpeechSynthesisUtterance(phrase);u.voice=voice;u.lang=voice.lang;u.rate=1;u.volume=.9;synth.speak(u);}}catch{}
    noticeBell(phrase);
    if(bell){bell.classList.remove('cd3-bell-ring');requestAnimationFrame(()=>{if(alive)bell?.classList.add('cd3-bell-ring');});}
  }
  function loadedPath(path){return performance.getEntriesByType('resource').some(r=>{try{const u=new URL(r.name);return u.origin===location.origin&&u.pathname===path;}catch{return false;}});}
  async function getVoiceReader(){
    if(voiceReader&&voiceReader.app===document.querySelector('#app')?.__vue_app__)return voiceReader;
    if(voiceReader)resetVoiceBaseline();
    if(voiceReaderPromise)return voiceReaderPromise;
    const app=document.querySelector('#app')?.__vue_app__;
    if(!app?._context||!noticeBuildAvailable()||!Object.values(noticeDataModules).every(loadedPath))return null;
    const generation=voiceGeneration;
    voiceReaderPromise=(async()=>{
      const [B,V,L,D]=await Promise.all([loadNoticeModule(noticeModules.bootstrap),loadNoticeModule(noticeModules.vue),loadNoticeModule(noticeDataModules.list),loadNoticeModule(noticeDataModules.dict)]);
      if(!alive||generation!==voiceGeneration||document.querySelector('#app')?.__vue_app__!==app)return null;
      if(typeof L.b!=='function'||typeof D.u!=='function'||typeof B['b
    if(!bell)return;
    const natives=nativeNotifications();
    for(const b of natives){if(!notificationSources.has(b)){notificationSources.set(b,[b.getAttribute('tabindex'),b.getAttribute('aria-hidden')]);b.setAttribute('tabindex','-1');b.setAttribute('aria-hidden','true');}mark(b,'cd3-notification-source');}for(const [b] of notificationSources)if(!b.isConnected)notificationSources.delete(b);
    const source=liveNotification();
    const count=source?source.querySelector('.el-badge__content')?.textContent?.trim()||'':portalCount;
    if(source&&count!==lastNativeCount){const hadCount=!!lastNativeCount;lastNativeCount=count;if(hadCount&&Date.now()-lastVoiceQuery>=10000)refreshNoticeVoice();}
    const valid=/^\d{1,4}\+?$/.test(count)&&count!=='0';
    if(bellBadge.textContent!==(valid?count:''))bellBadge.textContent=valid?count:'';
    bellBadge.hidden=!valid;
    const label=valid?'Notificaciones ('+count+(source?'':', total')+')':'Notificaciones';if(bell.getAttribute('aria-label')!==label)bell.setAttribute('aria-label',label);
  }
  function activateBellSource(source){
    if(!source||!bell)return false;
    const r=rect(bell);
    // Leave the real Vue button in its original DOM parent; keep its popup anchor near the proxy.
    source.style.setProperty('--cd3-bell-x',Math.round(r.left)+'px');
    source.style.setProperty('--cd3-bell-y',Math.round(r.top)+'px');
    mark(source,'cd3-notification-anchor');
    clearBellIntent();noticeBell('');source.click();schedule();return true;
  }
  function openNotifications(){
    if(bellPending)return;
    if(!isWorkbench()){noticeBell('Abre el área de trabajo para consultar notificaciones.');return;}
    const native=liveNotification();
    if(native){activateBellSource(native);return;}
    return openIndependentNotice();
  }
  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-notification-source{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;}
    .cd3-notification-source.cd3-notification-anchor{position:fixed!important;left:var(--cd3-bell-x,50%)!important;top:var(--cd3-bell-y,90%)!important;width:40px!important;height:40px!important;}
    .cd3-dock .cd3-bell-badge{position:absolute;right:-6px;top:-6px;min-width:16px;padding:2px 4px;border-radius:10px;background:#d93652;color:#fff;font-size:10px;font-weight:700;line-height:13px;pointer-events:none}
    .cd3-dock .cd3-bell-ring>svg{animation:cd3Ring .55s ease-in-out 2;transform-origin:50% 15%}@keyframes cd3Ring{0%,100%{transform:rotate(0)}25%{transform:rotate(14deg)}75%{transform:rotate(-14deg)}}@media(prefers-reduced-motion:reduce){.cd3-dock .cd3-bell-ring>svg{animation:none}}
    .cd3-dock .cd3-bell-badge[hidden],.cd3-dock .cd3-bell-status[hidden]{display:none!important}
    .cd3-dock .cd3-bell-status{position:absolute;bottom:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#20314a;color:white;padding:8px 12px;border-radius:9px;font-size:12px;pointer-events:none;}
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
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);if(e.getAttribute('title')!==t)e.setAttribute('title',t);if(e.getAttribute('aria-label')!==t)e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){if(/área de trabajo de cobros|area de trabajo de cobros/i.test(source.textContent))return glyph('work');const svg=source.querySelector('svg');if(!svg||svg.querySelector('use')||!svg.querySelector('path,circle,rect,line,polyline,polygon'))return glyph('grid');const copy=svg.cloneNode(true);copy.removeAttribute('class');if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 24 24');if(!copy.hasAttribute('fill')&&!copy.hasAttribute('stroke'))copy.setAttribute('fill','currentColor');return copy;}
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
    if(header!==h){group?.remove();toggle?.remove();if(header){unmark(header,'cd3-dock');header.classList.remove('cd3-pink','cd3-minimized');}bell=null;header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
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
    const next=[isWorkbench(),isList(),logo,logo?.getAttribute('src'),!!logo?.naturalWidth,...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo||isWorkbench()){const logoIcon=logo?.naturalWidth?logo.cloneNode(false):glyph('brand');logoIcon.removeAttribute('class');group.append(button('Sistema de cobros',logoIcon,()=>{const link=getLogo()?.closest('a');if(link)link.click();else if(isWorkbench())goMode('grid');}),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{if(item.isConnected)($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}if(!items.length&&isWorkbench())group.append(button('Área de trabajo de cobros',glyph('work'),()=>goMode('grid'),true));
      if(isWorkbench()){group.append(sep());for(const kind of ['grid','list']){const active=kind==='list'?isList():!isList();const b=button(kind==='list'?'Modo lista':'Modo normal',glyph(kind),()=>{clearBellIntent();goMode(kind);},active);b.setAttribute('aria-pressed',String(active));group.append(b);}}else for(const [i,m] of modes.entries()){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',glyph(modeKind(m,i,modes.length)||'grid'),()=>{if(m.isConnected&&!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
      if(!bell){bell=button('Notificaciones',glyph('bell'),openNotifications);bell.classList.add('cd3-bell');bell.title='Notificaciones · clic derecho: activar o silenciar voz';bell.oncontextmenu=e=>{e.preventDefault();voiceEnabled=!voiceEnabled;noticeBell(voiceEnabled?'Sonido activado':'Sonido desactivado');};bellBadge=document.createElement('span');bellBadge.className='cd3-bell-badge';bellBadge.hidden=true;bellBadge.setAttribute('aria-hidden','true');bellStatus=document.createElement('span');bellStatus.className='cd3-bell-status';bellStatus.hidden=true;bellStatus.setAttribute('role','status');bell.append(bellBadge,bellStatus);}
      group.append(bell,sep());
    }
    if(noticeRoute&&noticeRoute!==currentNoticeRoute())clearBellIntent();
    updateBell();
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function onLogoLoad(e){if(e.target?.matches?.('img[alt="Sistema de cobros"]'))schedule();}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"],'+notificationSelector;
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','disabled','src','aria-disabled','aria-label','title']});
  window.addEventListener('resize',resize);window.addEventListener('popstate',schedule);document.addEventListener('load',onLogoLoad,true);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;stopNoticeVoice();clearBellIntent();clearTimeout(bellNoticeTimer);for(const [b,values] of notificationSources){b.style.removeProperty('--cd3-bell-x');b.style.removeProperty('--cd3-bell-y');for(const [i,a] of ['tabindex','aria-hidden'].entries()){if(values[i]===null)b.removeAttribute(a);else b.setAttribute(a,values[i]);}}notificationSources.clear();stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('popstate',schedule);document.removeEventListener('load',onLogoLoad,true);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();startNoticeVoice();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();],createVNode=V.l;
      if(typeof render!=='function'||typeof createVNode!=='function'||typeof B.u!=='function'||N._?.__name!=='notices-modal')throw Error('Versión incompatible');
      const host=document.createElement('div');host.id='chanel-dock-notifications-host';document.body.appendChild(host);
      instance={host,render,api:null,original};
      const Wrapper={name:'ChanelDockNotifications',setup(){const [Modal,controller]=B.u({connectedComponent:N._});instance.api=controller;return ()=>createVNode(Modal);}};
      const vnode=createVNode(Wrapper);if(!vnode?.__v_isVNode)throw Error('Componente incompatible');vnode.appContext=original._context;
      render(vnode,host);
      if(typeof instance.api?.open!=='function')throw Error('Controlador no disponible');
      noticeInstance=instance;noticeRoute=route;instance.api.open();noticeBell('');
    }catch{disposeNotice(instance);if(noticeInstance===instance)noticeInstance=null;noticeBell('No se pudo abrir Notificaciones.');}
    finally{if(epoch===noticeEpoch)bellPending=false;}
  }
  function updateBell(){
    if(!bell)return;
    const natives=nativeNotifications();
    for(const b of natives){if(!notificationSources.has(b)){notificationSources.set(b,[b.getAttribute('tabindex'),b.getAttribute('aria-hidden')]);b.setAttribute('tabindex','-1');b.setAttribute('aria-hidden','true');}mark(b,'cd3-notification-source');}for(const [b] of notificationSources)if(!b.isConnected)notificationSources.delete(b);
    const source=liveNotification();
    const count=source?.querySelector('.el-badge__content')?.textContent?.trim()||'';
    const valid=/^\d{1,4}\+?$/.test(count)&&count!=='0';
    if(bellBadge.textContent!==(valid?count:''))bellBadge.textContent=valid?count:'';
    bellBadge.hidden=!valid;
    const label=valid?'Notificaciones ('+count+')':'Notificaciones';if(bell.getAttribute('aria-label')!==label)bell.setAttribute('aria-label',label);
  }
  function activateBellSource(source){
    if(!source||!bell)return false;
    const r=rect(bell);
    // Leave the real Vue button in its original DOM parent; keep its popup anchor near the proxy.
    source.style.setProperty('--cd3-bell-x',Math.round(r.left)+'px');
    source.style.setProperty('--cd3-bell-y',Math.round(r.top)+'px');
    mark(source,'cd3-notification-anchor');
    clearBellIntent();noticeBell('');source.click();schedule();return true;
  }
  function waitForBell(){
    if(!alive||!bellPending)return;
    if(activateBellSource(liveNotification()))return;
    if(Date.now()>=bellDeadline){clearBellIntent();noticeBell('Notificaciones no disponibles. Inténtalo de nuevo.');return;}
    if(!bellTimer)bellTimer=setTimeout(()=>{bellTimer=0;waitForBell();},200);
  }
  function openNotifications(){
    if(bellPending)return;
    if(activateBellSource(liveNotification()))return;
    if(!isWorkbench()){noticeBell('Abre el área de trabajo para consultar notificaciones.');return;}
    bellPending=true;bellDeadline=Date.now()+12000;
    noticeBell('Abriendo notificaciones…');
    try{sessionStorage.setItem(notificationIntent,String(bellDeadline));}catch{}
    if(!isList())goMode('list');
    waitForBell();
  }
  function resumeBell(){try{const end=Number(sessionStorage.getItem(notificationIntent));if(isList()&&end>Date.now()&&end-Date.now()<=12000){bellPending=true;bellDeadline=end;waitForBell();}else sessionStorage.removeItem(notificationIntent);}catch{}}
  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-notification-source{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;}
    .cd3-notification-source.cd3-notification-anchor{position:fixed!important;left:var(--cd3-bell-x,50%)!important;top:var(--cd3-bell-y,90%)!important;width:40px!important;height:40px!important;}
    .cd3-dock .cd3-bell-badge{position:absolute;right:-6px;top:-6px;min-width:16px;padding:2px 4px;border-radius:10px;background:#d93652;color:#fff;font-size:10px;font-weight:700;line-height:13px;pointer-events:none}
    .cd3-dock .cd3-bell-badge[hidden],.cd3-dock .cd3-bell-status[hidden]{display:none!important}
    .cd3-dock .cd3-bell-status{position:absolute;bottom:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#20314a;color:white;padding:8px 12px;border-radius:9px;font-size:12px;pointer-events:none;}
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
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);if(e.getAttribute('title')!==t)e.setAttribute('title',t);if(e.getAttribute('aria-label')!==t)e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){if(/área de trabajo de cobros|area de trabajo de cobros/i.test(source.textContent))return glyph('work');const svg=source.querySelector('svg');if(!svg||svg.querySelector('use')||!svg.querySelector('path,circle,rect,line,polyline,polygon'))return glyph('grid');const copy=svg.cloneNode(true);copy.removeAttribute('class');if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 24 24');if(!copy.hasAttribute('fill')&&!copy.hasAttribute('stroke'))copy.setAttribute('fill','currentColor');return copy;}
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
    if(header!==h){group?.remove();toggle?.remove();if(header){unmark(header,'cd3-dock');header.classList.remove('cd3-pink','cd3-minimized');}bell=null;header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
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
    const next=[isWorkbench(),isList(),logo,logo?.getAttribute('src'),!!logo?.naturalWidth,...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo||isWorkbench()){const logoIcon=logo?.naturalWidth?logo.cloneNode(false):glyph('brand');logoIcon.removeAttribute('class');group.append(button('Sistema de cobros',logoIcon,()=>{const link=getLogo()?.closest('a');if(link)link.click();else if(isWorkbench())goMode('grid');}),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{if(item.isConnected)($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}if(!items.length&&isWorkbench())group.append(button('Área de trabajo de cobros',glyph('work'),()=>goMode('grid'),true));
      if(isWorkbench()){group.append(sep());for(const kind of ['grid','list']){const active=kind==='list'?isList():!isList();const b=button(kind==='list'?'Modo lista':'Modo normal',glyph(kind),()=>{clearBellIntent();goMode(kind);},active);b.setAttribute('aria-pressed',String(active));group.append(b);}}else for(const [i,m] of modes.entries()){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',glyph(modeKind(m,i,modes.length)||'grid'),()=>{if(m.isConnected&&!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
      if(!bell){bell=button('Notificaciones',glyph('bell'),openNotifications);bell.classList.add('cd3-bell');bellBadge=document.createElement('span');bellBadge.className='cd3-bell-badge';bellBadge.hidden=true;bellBadge.setAttribute('aria-hidden','true');bellStatus=document.createElement('span');bellStatus.className='cd3-bell-status';bellStatus.hidden=true;bellStatus.setAttribute('role','status');bell.append(bellBadge,bellStatus);}
      group.append(bell,sep());
    }
    updateBell();if(bellPending)waitForBell();
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function onLogoLoad(e){if(e.target?.matches?.('img[alt="Sistema de cobros"]'))schedule();}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"],'+notificationSelector;
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','disabled','src','aria-disabled','aria-label','title']});
  window.addEventListener('resize',resize);window.addEventListener('popstate',schedule);document.addEventListener('load',onLogoLoad,true);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;clearBellIntent();clearTimeout(bellNoticeTimer);for(const [b,values] of notificationSources){b.style.removeProperty('--cd3-bell-x');b.style.removeProperty('--cd3-bell-y');for(const [i,a] of ['tabindex','aria-hidden'].entries()){if(values[i]===null)b.removeAttribute(a);else b.setAttribute(a,values[i]);}}notificationSources.clear();stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('popstate',schedule);document.removeEventListener('load',onLogoLoad,true);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();resumeBell();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();]!=='function'||typeof V.l!=='function')return null;
      let translate;
      const host=document.createElement('div');host.hidden=true;document.body.appendChild(host);
      const render=B['b
    if(!bell)return;
    const natives=nativeNotifications();
    for(const b of natives){if(!notificationSources.has(b)){notificationSources.set(b,[b.getAttribute('tabindex'),b.getAttribute('aria-hidden')]);b.setAttribute('tabindex','-1');b.setAttribute('aria-hidden','true');}mark(b,'cd3-notification-source');}for(const [b] of notificationSources)if(!b.isConnected)notificationSources.delete(b);
    const source=liveNotification();
    const count=source?.querySelector('.el-badge__content')?.textContent?.trim()||'';
    const valid=/^\d{1,4}\+?$/.test(count)&&count!=='0';
    if(bellBadge.textContent!==(valid?count:''))bellBadge.textContent=valid?count:'';
    bellBadge.hidden=!valid;
    const label=valid?'Notificaciones ('+count+')':'Notificaciones';if(bell.getAttribute('aria-label')!==label)bell.setAttribute('aria-label',label);
  }
  function activateBellSource(source){
    if(!source||!bell)return false;
    const r=rect(bell);
    // Leave the real Vue button in its original DOM parent; keep its popup anchor near the proxy.
    source.style.setProperty('--cd3-bell-x',Math.round(r.left)+'px');
    source.style.setProperty('--cd3-bell-y',Math.round(r.top)+'px');
    mark(source,'cd3-notification-anchor');
    clearBellIntent();noticeBell('');source.click();schedule();return true;
  }
  function openNotifications(){
    if(bellPending)return;
    if(!isWorkbench()){noticeBell('Abre el área de trabajo para consultar notificaciones.');return;}
    const native=liveNotification();
    if(native){activateBellSource(native);return;}
    return openIndependentNotice();
  }
  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-notification-source{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;}
    .cd3-notification-source.cd3-notification-anchor{position:fixed!important;left:var(--cd3-bell-x,50%)!important;top:var(--cd3-bell-y,90%)!important;width:40px!important;height:40px!important;}
    .cd3-dock .cd3-bell-badge{position:absolute;right:-6px;top:-6px;min-width:16px;padding:2px 4px;border-radius:10px;background:#d93652;color:#fff;font-size:10px;font-weight:700;line-height:13px;pointer-events:none}
    .cd3-dock .cd3-bell-badge[hidden],.cd3-dock .cd3-bell-status[hidden]{display:none!important}
    .cd3-dock .cd3-bell-status{position:absolute;bottom:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#20314a;color:white;padding:8px 12px;border-radius:9px;font-size:12px;pointer-events:none;}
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
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);if(e.getAttribute('title')!==t)e.setAttribute('title',t);if(e.getAttribute('aria-label')!==t)e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){if(/área de trabajo de cobros|area de trabajo de cobros/i.test(source.textContent))return glyph('work');const svg=source.querySelector('svg');if(!svg||svg.querySelector('use')||!svg.querySelector('path,circle,rect,line,polyline,polygon'))return glyph('grid');const copy=svg.cloneNode(true);copy.removeAttribute('class');if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 24 24');if(!copy.hasAttribute('fill')&&!copy.hasAttribute('stroke'))copy.setAttribute('fill','currentColor');return copy;}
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
    if(header!==h){group?.remove();toggle?.remove();if(header){unmark(header,'cd3-dock');header.classList.remove('cd3-pink','cd3-minimized');}bell=null;header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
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
    const next=[isWorkbench(),isList(),logo,logo?.getAttribute('src'),!!logo?.naturalWidth,...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo||isWorkbench()){const logoIcon=logo?.naturalWidth?logo.cloneNode(false):glyph('brand');logoIcon.removeAttribute('class');group.append(button('Sistema de cobros',logoIcon,()=>{const link=getLogo()?.closest('a');if(link)link.click();else if(isWorkbench())goMode('grid');}),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{if(item.isConnected)($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}if(!items.length&&isWorkbench())group.append(button('Área de trabajo de cobros',glyph('work'),()=>goMode('grid'),true));
      if(isWorkbench()){group.append(sep());for(const kind of ['grid','list']){const active=kind==='list'?isList():!isList();const b=button(kind==='list'?'Modo lista':'Modo normal',glyph(kind),()=>{clearBellIntent();goMode(kind);},active);b.setAttribute('aria-pressed',String(active));group.append(b);}}else for(const [i,m] of modes.entries()){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',glyph(modeKind(m,i,modes.length)||'grid'),()=>{if(m.isConnected&&!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
      if(!bell){bell=button('Notificaciones',glyph('bell'),openNotifications);bell.classList.add('cd3-bell');bellBadge=document.createElement('span');bellBadge.className='cd3-bell-badge';bellBadge.hidden=true;bellBadge.setAttribute('aria-hidden','true');bellStatus=document.createElement('span');bellStatus.className='cd3-bell-status';bellStatus.hidden=true;bellStatus.setAttribute('role','status');bell.append(bellBadge,bellStatus);}
      group.append(bell,sep());
    }
    if(noticeRoute&&noticeRoute!==currentNoticeRoute())clearBellIntent();
    updateBell();
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function onLogoLoad(e){if(e.target?.matches?.('img[alt="Sistema de cobros"]'))schedule();}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"],'+notificationSelector;
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','disabled','src','aria-disabled','aria-label','title']});
  window.addEventListener('resize',resize);window.addEventListener('popstate',schedule);document.addEventListener('load',onLogoLoad,true);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;clearBellIntent();clearTimeout(bellNoticeTimer);for(const [b,values] of notificationSources){b.style.removeProperty('--cd3-bell-x');b.style.removeProperty('--cd3-bell-y');for(const [i,a] of ['tabindex','aria-hidden'].entries()){if(values[i]===null)b.removeAttribute(a);else b.setAttribute(a,values[i]);}}notificationSources.clear();stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('popstate',schedule);document.removeEventListener('load',onLogoLoad,true);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();],createVNode=V.l;
      if(typeof render!=='function'||typeof createVNode!=='function'||typeof B.u!=='function'||N._?.__name!=='notices-modal')throw Error('Versión incompatible');
      const host=document.createElement('div');host.id='chanel-dock-notifications-host';document.body.appendChild(host);
      instance={host,render,api:null,original};
      const Wrapper={name:'ChanelDockNotifications',setup(){const [Modal,controller]=B.u({connectedComponent:N._});instance.api=controller;return ()=>createVNode(Modal);}};
      const vnode=createVNode(Wrapper);if(!vnode?.__v_isVNode)throw Error('Componente incompatible');vnode.appContext=original._context;
      render(vnode,host);
      if(typeof instance.api?.open!=='function')throw Error('Controlador no disponible');
      noticeInstance=instance;noticeRoute=route;instance.api.open();noticeBell('');
    }catch{disposeNotice(instance);if(noticeInstance===instance)noticeInstance=null;noticeBell('No se pudo abrir Notificaciones.');}
    finally{if(epoch===noticeEpoch)bellPending=false;}
  }
  function updateBell(){
    if(!bell)return;
    const natives=nativeNotifications();
    for(const b of natives){if(!notificationSources.has(b)){notificationSources.set(b,[b.getAttribute('tabindex'),b.getAttribute('aria-hidden')]);b.setAttribute('tabindex','-1');b.setAttribute('aria-hidden','true');}mark(b,'cd3-notification-source');}for(const [b] of notificationSources)if(!b.isConnected)notificationSources.delete(b);
    const source=liveNotification();
    const count=source?.querySelector('.el-badge__content')?.textContent?.trim()||'';
    const valid=/^\d{1,4}\+?$/.test(count)&&count!=='0';
    if(bellBadge.textContent!==(valid?count:''))bellBadge.textContent=valid?count:'';
    bellBadge.hidden=!valid;
    const label=valid?'Notificaciones ('+count+')':'Notificaciones';if(bell.getAttribute('aria-label')!==label)bell.setAttribute('aria-label',label);
  }
  function activateBellSource(source){
    if(!source||!bell)return false;
    const r=rect(bell);
    // Leave the real Vue button in its original DOM parent; keep its popup anchor near the proxy.
    source.style.setProperty('--cd3-bell-x',Math.round(r.left)+'px');
    source.style.setProperty('--cd3-bell-y',Math.round(r.top)+'px');
    mark(source,'cd3-notification-anchor');
    clearBellIntent();noticeBell('');source.click();schedule();return true;
  }
  function waitForBell(){
    if(!alive||!bellPending)return;
    if(activateBellSource(liveNotification()))return;
    if(Date.now()>=bellDeadline){clearBellIntent();noticeBell('Notificaciones no disponibles. Inténtalo de nuevo.');return;}
    if(!bellTimer)bellTimer=setTimeout(()=>{bellTimer=0;waitForBell();},200);
  }
  function openNotifications(){
    if(bellPending)return;
    if(activateBellSource(liveNotification()))return;
    if(!isWorkbench()){noticeBell('Abre el área de trabajo para consultar notificaciones.');return;}
    bellPending=true;bellDeadline=Date.now()+12000;
    noticeBell('Abriendo notificaciones…');
    try{sessionStorage.setItem(notificationIntent,String(bellDeadline));}catch{}
    if(!isList())goMode('list');
    waitForBell();
  }
  function resumeBell(){try{const end=Number(sessionStorage.getItem(notificationIntent));if(isList()&&end>Date.now()&&end-Date.now()<=12000){bellPending=true;bellDeadline=end;waitForBell();}else sessionStorage.removeItem(notificationIntent);}catch{}}
  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-notification-source{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;}
    .cd3-notification-source.cd3-notification-anchor{position:fixed!important;left:var(--cd3-bell-x,50%)!important;top:var(--cd3-bell-y,90%)!important;width:40px!important;height:40px!important;}
    .cd3-dock .cd3-bell-badge{position:absolute;right:-6px;top:-6px;min-width:16px;padding:2px 4px;border-radius:10px;background:#d93652;color:#fff;font-size:10px;font-weight:700;line-height:13px;pointer-events:none}
    .cd3-dock .cd3-bell-badge[hidden],.cd3-dock .cd3-bell-status[hidden]{display:none!important}
    .cd3-dock .cd3-bell-status{position:absolute;bottom:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#20314a;color:white;padding:8px 12px;border-radius:9px;font-size:12px;pointer-events:none;}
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
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);if(e.getAttribute('title')!==t)e.setAttribute('title',t);if(e.getAttribute('aria-label')!==t)e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){if(/área de trabajo de cobros|area de trabajo de cobros/i.test(source.textContent))return glyph('work');const svg=source.querySelector('svg');if(!svg||svg.querySelector('use')||!svg.querySelector('path,circle,rect,line,polyline,polygon'))return glyph('grid');const copy=svg.cloneNode(true);copy.removeAttribute('class');if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 24 24');if(!copy.hasAttribute('fill')&&!copy.hasAttribute('stroke'))copy.setAttribute('fill','currentColor');return copy;}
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
    if(header!==h){group?.remove();toggle?.remove();if(header){unmark(header,'cd3-dock');header.classList.remove('cd3-pink','cd3-minimized');}bell=null;header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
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
    const next=[isWorkbench(),isList(),logo,logo?.getAttribute('src'),!!logo?.naturalWidth,...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo||isWorkbench()){const logoIcon=logo?.naturalWidth?logo.cloneNode(false):glyph('brand');logoIcon.removeAttribute('class');group.append(button('Sistema de cobros',logoIcon,()=>{const link=getLogo()?.closest('a');if(link)link.click();else if(isWorkbench())goMode('grid');}),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{if(item.isConnected)($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}if(!items.length&&isWorkbench())group.append(button('Área de trabajo de cobros',glyph('work'),()=>goMode('grid'),true));
      if(isWorkbench()){group.append(sep());for(const kind of ['grid','list']){const active=kind==='list'?isList():!isList();const b=button(kind==='list'?'Modo lista':'Modo normal',glyph(kind),()=>{clearBellIntent();goMode(kind);},active);b.setAttribute('aria-pressed',String(active));group.append(b);}}else for(const [i,m] of modes.entries()){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',glyph(modeKind(m,i,modes.length)||'grid'),()=>{if(m.isConnected&&!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
      if(!bell){bell=button('Notificaciones',glyph('bell'),openNotifications);bell.classList.add('cd3-bell');bellBadge=document.createElement('span');bellBadge.className='cd3-bell-badge';bellBadge.hidden=true;bellBadge.setAttribute('aria-hidden','true');bellStatus=document.createElement('span');bellStatus.className='cd3-bell-status';bellStatus.hidden=true;bellStatus.setAttribute('role','status');bell.append(bellBadge,bellStatus);}
      group.append(bell,sep());
    }
    updateBell();if(bellPending)waitForBell();
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function onLogoLoad(e){if(e.target?.matches?.('img[alt="Sistema de cobros"]'))schedule();}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"],'+notificationSelector;
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','disabled','src','aria-disabled','aria-label','title']});
  window.addEventListener('resize',resize);window.addEventListener('popstate',schedule);document.addEventListener('load',onLogoLoad,true);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;clearBellIntent();clearTimeout(bellNoticeTimer);for(const [b,values] of notificationSources){b.style.removeProperty('--cd3-bell-x');b.style.removeProperty('--cd3-bell-y');for(const [i,a] of ['tabindex','aria-hidden'].entries()){if(values[i]===null)b.removeAttribute(a);else b.setAttribute(a,values[i]);}}notificationSources.clear();stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('popstate',schedule);document.removeEventListener('load',onLogoLoad,true);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();resumeBell();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();];
      try{
        const Wrapper={name:'ChanelNoticeStatus',setup(){const dict=D.u('4');translate=dict?.dictTextFunc;return ()=>null;}};
        const vnode=V.l(Wrapper);vnode.appContext=app._context;render(vnode,host);
        if(typeof translate!=='function')throw Error('Diccionario no disponible');
        voiceReader={query:()=>L.b({pageSize:20,pageNum:1,userPhone:''}),translate,host,render,app};
        return voiceReader;
      }catch{try{render(null,host);}catch{}host.remove();return null;}
    })();
    try{return await voiceReaderPromise;}catch{return null;}finally{voiceReaderPromise=null;}
  }
  function resetVoiceBaseline(){voiceGeneration++;voiceBaseline=null;voiceSeen.clear();voiceWatermark=0;portalCount='';if(voiceReader){try{voiceReader.render(null,voiceReader.host);}catch{}voiceReader.host.remove();voiceReader=null;}}
  async function refreshNoticeVoice(){
    if(!alive||voiceBusy||document.hidden||!document.hasFocus()||!isWorkbench())return;
    voiceBusy=true;lastVoiceQuery=Date.now();const generation=voiceGeneration;
    try{
      const reader=await getVoiceReader();if(!reader||generation!==voiceGeneration||!alive||!document.hasFocus())return;
      const response=await reader.query();if(!alive||generation!==voiceGeneration||document.hidden||!document.hasFocus()||!isWorkbench())return;
      const data=actualRows(response);if(!data)return;
      if(Number.isSafeInteger(data.total))portalCount=data.total>99?'99+':String(data.total);
      updateBell();
      for(const phrase of collectNewNotices(data.rows,reader.translate))playNoticeVoice(phrase);
    }catch{/* Native notification errors remain in the portal; do not retry aggressively. */}
    finally{voiceBusy=false;}
  }
  function voiceFocus(){resetVoiceBaseline();if(!document.hidden&&document.hasFocus())refreshNoticeVoice();}
  function startNoticeVoice(){
    document.addEventListener('pointerdown',unlockNoticeAudio,{passive:true});
    window.addEventListener('focus',voiceFocus);window.addEventListener('blur',voiceFocus);
    document.addEventListener('visibilitychange',voiceFocus);
    voiceTimer=setInterval(refreshNoticeVoice,60000+Math.floor(Math.random()*15001));
    refreshNoticeVoice();
  }
  function stopNoticeVoice(){clearInterval(voiceTimer);resetVoiceBaseline();document.removeEventListener('pointerdown',unlockNoticeAudio);window.removeEventListener('focus',voiceFocus);window.removeEventListener('blur',voiceFocus);document.removeEventListener('visibilitychange',voiceFocus);try{audioContext?.close?.().catch(()=>{});}catch{}}
  function updateBell(){
    if(!bell)return;
    const natives=nativeNotifications();
    for(const b of natives){if(!notificationSources.has(b)){notificationSources.set(b,[b.getAttribute('tabindex'),b.getAttribute('aria-hidden')]);b.setAttribute('tabindex','-1');b.setAttribute('aria-hidden','true');}mark(b,'cd3-notification-source');}for(const [b] of notificationSources)if(!b.isConnected)notificationSources.delete(b);
    const source=liveNotification();
    const count=source?.querySelector('.el-badge__content')?.textContent?.trim()||'';
    const valid=/^\d{1,4}\+?$/.test(count)&&count!=='0';
    if(bellBadge.textContent!==(valid?count:''))bellBadge.textContent=valid?count:'';
    bellBadge.hidden=!valid;
    const label=valid?'Notificaciones ('+count+')':'Notificaciones';if(bell.getAttribute('aria-label')!==label)bell.setAttribute('aria-label',label);
  }
  function activateBellSource(source){
    if(!source||!bell)return false;
    const r=rect(bell);
    // Leave the real Vue button in its original DOM parent; keep its popup anchor near the proxy.
    source.style.setProperty('--cd3-bell-x',Math.round(r.left)+'px');
    source.style.setProperty('--cd3-bell-y',Math.round(r.top)+'px');
    mark(source,'cd3-notification-anchor');
    clearBellIntent();noticeBell('');source.click();schedule();return true;
  }
  function openNotifications(){
    if(bellPending)return;
    if(!isWorkbench()){noticeBell('Abre el área de trabajo para consultar notificaciones.');return;}
    const native=liveNotification();
    if(native){activateBellSource(native);return;}
    return openIndependentNotice();
  }
  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-notification-source{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;}
    .cd3-notification-source.cd3-notification-anchor{position:fixed!important;left:var(--cd3-bell-x,50%)!important;top:var(--cd3-bell-y,90%)!important;width:40px!important;height:40px!important;}
    .cd3-dock .cd3-bell-badge{position:absolute;right:-6px;top:-6px;min-width:16px;padding:2px 4px;border-radius:10px;background:#d93652;color:#fff;font-size:10px;font-weight:700;line-height:13px;pointer-events:none}
    .cd3-dock .cd3-bell-badge[hidden],.cd3-dock .cd3-bell-status[hidden]{display:none!important}
    .cd3-dock .cd3-bell-status{position:absolute;bottom:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#20314a;color:white;padding:8px 12px;border-radius:9px;font-size:12px;pointer-events:none;}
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
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);if(e.getAttribute('title')!==t)e.setAttribute('title',t);if(e.getAttribute('aria-label')!==t)e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){if(/área de trabajo de cobros|area de trabajo de cobros/i.test(source.textContent))return glyph('work');const svg=source.querySelector('svg');if(!svg||svg.querySelector('use')||!svg.querySelector('path,circle,rect,line,polyline,polygon'))return glyph('grid');const copy=svg.cloneNode(true);copy.removeAttribute('class');if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 24 24');if(!copy.hasAttribute('fill')&&!copy.hasAttribute('stroke'))copy.setAttribute('fill','currentColor');return copy;}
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
    if(header!==h){group?.remove();toggle?.remove();if(header){unmark(header,'cd3-dock');header.classList.remove('cd3-pink','cd3-minimized');}bell=null;header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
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
    const next=[isWorkbench(),isList(),logo,logo?.getAttribute('src'),!!logo?.naturalWidth,...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo||isWorkbench()){const logoIcon=logo?.naturalWidth?logo.cloneNode(false):glyph('brand');logoIcon.removeAttribute('class');group.append(button('Sistema de cobros',logoIcon,()=>{const link=getLogo()?.closest('a');if(link)link.click();else if(isWorkbench())goMode('grid');}),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{if(item.isConnected)($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}if(!items.length&&isWorkbench())group.append(button('Área de trabajo de cobros',glyph('work'),()=>goMode('grid'),true));
      if(isWorkbench()){group.append(sep());for(const kind of ['grid','list']){const active=kind==='list'?isList():!isList();const b=button(kind==='list'?'Modo lista':'Modo normal',glyph(kind),()=>{clearBellIntent();goMode(kind);},active);b.setAttribute('aria-pressed',String(active));group.append(b);}}else for(const [i,m] of modes.entries()){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',glyph(modeKind(m,i,modes.length)||'grid'),()=>{if(m.isConnected&&!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
      if(!bell){bell=button('Notificaciones',glyph('bell'),openNotifications);bell.classList.add('cd3-bell');bellBadge=document.createElement('span');bellBadge.className='cd3-bell-badge';bellBadge.hidden=true;bellBadge.setAttribute('aria-hidden','true');bellStatus=document.createElement('span');bellStatus.className='cd3-bell-status';bellStatus.hidden=true;bellStatus.setAttribute('role','status');bell.append(bellBadge,bellStatus);}
      group.append(bell,sep());
    }
    if(noticeRoute&&noticeRoute!==currentNoticeRoute())clearBellIntent();
    updateBell();
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function onLogoLoad(e){if(e.target?.matches?.('img[alt="Sistema de cobros"]'))schedule();}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"],'+notificationSelector;
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','disabled','src','aria-disabled','aria-label','title']});
  window.addEventListener('resize',resize);window.addEventListener('popstate',schedule);document.addEventListener('load',onLogoLoad,true);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;clearBellIntent();clearTimeout(bellNoticeTimer);for(const [b,values] of notificationSources){b.style.removeProperty('--cd3-bell-x');b.style.removeProperty('--cd3-bell-y');for(const [i,a] of ['tabindex','aria-hidden'].entries()){if(values[i]===null)b.removeAttribute(a);else b.setAttribute(a,values[i]);}}notificationSources.clear();stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('popstate',schedule);document.removeEventListener('load',onLogoLoad,true);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();],createVNode=V.l;
      if(typeof render!=='function'||typeof createVNode!=='function'||typeof B.u!=='function'||N._?.__name!=='notices-modal')throw Error('Versión incompatible');
      const host=document.createElement('div');host.id='chanel-dock-notifications-host';document.body.appendChild(host);
      instance={host,render,api:null,original};
      const Wrapper={name:'ChanelDockNotifications',setup(){const [Modal,controller]=B.u({connectedComponent:N._});instance.api=controller;return ()=>createVNode(Modal);}};
      const vnode=createVNode(Wrapper);if(!vnode?.__v_isVNode)throw Error('Componente incompatible');vnode.appContext=original._context;
      render(vnode,host);
      if(typeof instance.api?.open!=='function')throw Error('Controlador no disponible');
      noticeInstance=instance;noticeRoute=route;instance.api.open();noticeBell('');
    }catch{disposeNotice(instance);if(noticeInstance===instance)noticeInstance=null;noticeBell('No se pudo abrir Notificaciones.');}
    finally{if(epoch===noticeEpoch)bellPending=false;}
  }
  function updateBell(){
    if(!bell)return;
    const natives=nativeNotifications();
    for(const b of natives){if(!notificationSources.has(b)){notificationSources.set(b,[b.getAttribute('tabindex'),b.getAttribute('aria-hidden')]);b.setAttribute('tabindex','-1');b.setAttribute('aria-hidden','true');}mark(b,'cd3-notification-source');}for(const [b] of notificationSources)if(!b.isConnected)notificationSources.delete(b);
    const source=liveNotification();
    const count=source?.querySelector('.el-badge__content')?.textContent?.trim()||'';
    const valid=/^\d{1,4}\+?$/.test(count)&&count!=='0';
    if(bellBadge.textContent!==(valid?count:''))bellBadge.textContent=valid?count:'';
    bellBadge.hidden=!valid;
    const label=valid?'Notificaciones ('+count+')':'Notificaciones';if(bell.getAttribute('aria-label')!==label)bell.setAttribute('aria-label',label);
  }
  function activateBellSource(source){
    if(!source||!bell)return false;
    const r=rect(bell);
    // Leave the real Vue button in its original DOM parent; keep its popup anchor near the proxy.
    source.style.setProperty('--cd3-bell-x',Math.round(r.left)+'px');
    source.style.setProperty('--cd3-bell-y',Math.round(r.top)+'px');
    mark(source,'cd3-notification-anchor');
    clearBellIntent();noticeBell('');source.click();schedule();return true;
  }
  function waitForBell(){
    if(!alive||!bellPending)return;
    if(activateBellSource(liveNotification()))return;
    if(Date.now()>=bellDeadline){clearBellIntent();noticeBell('Notificaciones no disponibles. Inténtalo de nuevo.');return;}
    if(!bellTimer)bellTimer=setTimeout(()=>{bellTimer=0;waitForBell();},200);
  }
  function openNotifications(){
    if(bellPending)return;
    if(activateBellSource(liveNotification()))return;
    if(!isWorkbench()){noticeBell('Abre el área de trabajo para consultar notificaciones.');return;}
    bellPending=true;bellDeadline=Date.now()+12000;
    noticeBell('Abriendo notificaciones…');
    try{sessionStorage.setItem(notificationIntent,String(bellDeadline));}catch{}
    if(!isList())goMode('list');
    waitForBell();
  }
  function resumeBell(){try{const end=Number(sessionStorage.getItem(notificationIntent));if(isList()&&end>Date.now()&&end-Date.now()<=12000){bellPending=true;bellDeadline=end;waitForBell();}else sessionStorage.removeItem(notificationIntent);}catch{}}
  const style=document.createElement('style');
  style.id='chanel-dock-v3-style';
  style.textContent=`
    .cd3-hide{display:none!important}
    .cd3-notification-source{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;padding:0!important;margin:0!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;}
    .cd3-notification-source.cd3-notification-anchor{position:fixed!important;left:var(--cd3-bell-x,50%)!important;top:var(--cd3-bell-y,90%)!important;width:40px!important;height:40px!important;}
    .cd3-dock .cd3-bell-badge{position:absolute;right:-6px;top:-6px;min-width:16px;padding:2px 4px;border-radius:10px;background:#d93652;color:#fff;font-size:10px;font-weight:700;line-height:13px;pointer-events:none}
    .cd3-dock .cd3-bell-badge[hidden],.cd3-dock .cd3-bell-status[hidden]{display:none!important}
    .cd3-dock .cd3-bell-status{position:absolute;bottom:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#20314a;color:white;padding:8px 12px;border-radius:9px;font-size:12px;pointer-events:none;}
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
  function label(e,t){if(!e)return;if(!attributes.has(e))attributes.set(e,[e.getAttribute('title'),e.getAttribute('aria-label')]);if(e.getAttribute('title')!==t)e.setAttribute('title',t);if(e.getAttribute('aria-label')!==t)e.setAttribute('aria-label',t)}
  function ancestors(e){const a=[];while(e&&e!==document.body&&e!==document.documentElement){a.push(e);e=e.parentElement}return a}
  function getHeader(){return $$('header.bg-header,header').find(e=>$('.vben-breadcrumb',e)&&($('button.theme-toggle',e)||$('svg.lucide-languages',e)))}
  function getMenu(){return $$('ul.vben-menu.is-vertical').find(e=>e.textContent.includes('Área de trabajo de cobros'))}
  function getLogo(){return $$('img[alt="Sistema de cobros"][src*="logo.png"]').find(e=>!e.closest('.cd3-dock'))}
  function common(a,b){return ancestors(a).find(e=>e.contains(b))||document.body}
  function empty(e){return !e.textContent.trim()&&!$('button,a,input,select,textarea,img,svg,canvas,iframe,[role="tab"],[role="menuitem"]',e)}
  function sideName(e){return /sidebar|side-bar|aside|placeholder|spacer/i.test(String(e.className||'')+' '+e.id)}
  function sep(){const e=document.createElement('span');e.className='cd3-sep';e.setAttribute('aria-hidden','true');return e}
  function icon(source){if(/área de trabajo de cobros|area de trabajo de cobros/i.test(source.textContent))return glyph('work');const svg=source.querySelector('svg');if(!svg||svg.querySelector('use')||!svg.querySelector('path,circle,rect,line,polyline,polygon'))return glyph('grid');const copy=svg.cloneNode(true);copy.removeAttribute('class');if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 24 24');if(!copy.hasAttribute('fill')&&!copy.hasAttribute('stroke'))copy.setAttribute('fill','currentColor');return copy;}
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
    if(header!==h){group?.remove();toggle?.remove();if(header){unmark(header,'cd3-dock');header.classList.remove('cd3-pink','cd3-minimized');}bell=null;header=h;group=document.createElement('div');group.className='cd3-group';toggle=button('Minimizar o mostrar Dock',document.createTextNode(''),()=>{minimized=!minimized;h.classList.toggle('cd3-minimized',minimized);toggle.setAttribute('aria-expanded',String(!minimized))});toggle.classList.add('cd3-toggle');toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';h.prepend(group);h.append(toggle);signature=[]}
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
    const next=[isWorkbench(),isList(),logo,logo?.getAttribute('src'),!!logo?.naturalWidth,...items.flatMap(e=>[e,e.textContent.trim(),e.classList.contains('is-active')]),...modes.flatMap(e=>[e,e.getAttribute('aria-label'),e.classList.contains('is-active'),e.disabled])];
    if(next.length!==signature.length||next.some((v,i)=>v!==signature[i])){
      signature=next;group.replaceChildren();
      if(logo||isWorkbench()){const logoIcon=logo?.naturalWidth?logo.cloneNode(false):glyph('brand');logoIcon.removeAttribute('class');group.append(button('Sistema de cobros',logoIcon,()=>{const link=getLogo()?.closest('a');if(link)link.click();else if(isWorkbench())goMode('grid');}),sep())}
      for(const item of items){const label=$('.vben-menu-item__content span',item)?.textContent.trim()||item.textContent.trim()||'Cobros';group.append(button(label,icon(item),()=>{if(item.isConnected)($('.vben-menu-tooltip__trigger',item)||item).click()},item.classList.contains('is-active')))}if(!items.length&&isWorkbench())group.append(button('Área de trabajo de cobros',glyph('work'),()=>goMode('grid'),true));
      if(isWorkbench()){group.append(sep());for(const kind of ['grid','list']){const active=kind==='list'?isList():!isList();const b=button(kind==='list'?'Modo lista':'Modo normal',glyph(kind),()=>{clearBellIntent();goMode(kind);},active);b.setAttribute('aria-pressed',String(active));group.append(b);}}else for(const [i,m] of modes.entries()){const active=m.classList.contains('is-active');const b=button(m.getAttribute('aria-label')||'Cambiar vista',glyph(modeKind(m,i,modes.length)||'grid'),()=>{if(m.isConnected&&!m.disabled)m.click()},active,m.disabled);b.setAttribute('aria-pressed',String(active));group.append(b)}
      if(group.childElementCount)group.append(sep());
      if(!bell){bell=button('Notificaciones',glyph('bell'),openNotifications);bell.classList.add('cd3-bell');bellBadge=document.createElement('span');bellBadge.className='cd3-bell-badge';bellBadge.hidden=true;bellBadge.setAttribute('aria-hidden','true');bellStatus=document.createElement('span');bellStatus.className='cd3-bell-status';bellStatus.hidden=true;bellStatus.setAttribute('role','status');bell.append(bellBadge,bellStatus);}
      group.append(bell,sep());
    }
    updateBell();if(bellPending)waitForBell();
  }
  function schedule(){if(!alive||frame)return;frame=requestAnimationFrame(()=>{frame=0;sync()})}
  function onLogoLoad(e){if(e.target?.matches?.('img[alt="Sistema de cobros"]'))schedule();}
  function resize(){needsLayout=true;schedule();scheduleMax()}
  // Ignore work-table updates that cannot change the dock controls.
  const dockRelevant='header,ul.vben-menu.is-vertical,.workbench-view-mode-switch,.vben-scrollbar,aside,svg.lucide-fullscreen,svg.lucide-minimize-2,img[alt="Sistema de cobros"],'+notificationSelector;
  function relevantMutation(m){const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||group?.contains(e)||toggle?.contains(e))return false;if(e.closest(dockRelevant))return true;if(m.type==='childList')return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(dockRelevant)||n.querySelector(dockRelevant)));return false;}
  observer=new MutationObserver(ms=>{if(document.hidden)return;if(ms.some(relevantMutation)){schedule();scheduleMax()}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','disabled','src','aria-disabled','aria-label','title']});
  window.addEventListener('resize',resize);window.addEventListener('popstate',schedule);document.addEventListener('load',onLogoLoad,true);document.addEventListener('fullscreenchange',resize);document.addEventListener('visibilitychange',resize);
  window.ChanelAutoFullscreen={activate(){attempts=0;checkMax()},estado(){const m=nativeState().mode;return m==='max'?'Contenido maximizado':m==='normal'?'Contenido normal':'Control no localizado o ambiguo'},destroy:stopMax};
  window.ChanelDock={maximizar:startMax,pausarMaximizacion:stopMax,estadoMaximizacion:window.ChanelAutoFullscreen.estado,pink(){pink=true;header?.classList.add('cd3-pink')},blue(){pink=false;header?.classList.remove('cd3-pink')},refresh(){needsLayout=true;signature=[];attempts=0;schedule();scheduleMax()},
    diagnostico(){return ancestors(header?.parentElement).map(e=>{const r=rect(e),c=css(e);return {tag:e.tagName,clase:String(e.className),x:Math.round(r.left),ancho:Math.round(r.width),margin:c.marginLeft,padding:c.paddingLeft,left:c.left,display:c.display}})},
    destroy(){alive=false;clearBellIntent();clearTimeout(bellNoticeTimer);for(const [b,values] of notificationSources){b.style.removeProperty('--cd3-bell-x');b.style.removeProperty('--cd3-bell-y');for(const [i,a] of ['tabindex','aria-hidden'].entries()){if(values[i]===null)b.removeAttribute(a);else b.setAttribute(a,values[i]);}}notificationSources.clear();stopMax();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('popstate',schedule);document.removeEventListener('load',onLogoLoad,true);document.removeEventListener('fullscreenchange',resize);document.removeEventListener('visibilitychange',resize);restoreLayout();for(const [e,cs] of classes)for(const c of cs)e.classList.remove(c);header?.classList.remove('cd3-pink','cd3-minimized');for(const [e,values] of attributes)for(const [i,a] of ['title','aria-label'].entries()){if(values[i]===null)e.removeAttribute(a);else e.setAttribute(a,values[i])}group?.remove();toggle?.remove();style.remove();delete window.ChanelDock;delete window.ChanelAutoFullscreen;const n=nativeState();if(changedByUs&&firstMode==='normal'&&n.mode==='max')n.control.click();console.info('Chanel Dock: diseño original restaurado.')}};
  startMax();
  sync();resumeBell();
  if(!header)console.warn('Chanel Dock: esperando a que aparezca la cabecera original.');
  else console.info('Chanel Dock V4 listo. Maximización nativa automática. ChanelDock.pink() / ChanelDock.blue() / ChanelDock.destroy()');
})();