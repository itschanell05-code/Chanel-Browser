(() => {
  'use strict';
  if(!['cc.exprescredito.com','cc.rapikredito.com','cc.cashimax.com'].includes(location.hostname)||location.protocol!=='https:'||location.port||window.top!==window)return;
  if(window.ChanelNoticePage)return;
  let alive=true,bellPending=false,noticeInstance=null,noticeEpoch=0,noticeRoute='';
  let statusTimer=0;
  const emit=(name,value)=>document.dispatchEvent(new CustomEvent('chanel-notice-'+name,{detail:String(value??'')}));
  const noticeBell=message=>{emit('status',message);};
  function isWorkbench(){return /^\/workbench(?:\/|$)/.test(location.pathname);}
  const bell=null;
  const noticeModules=Object.freeze({bootstrap:'/js/bootstrap-TargmOM7.js',vue:'/jse/index-index-PG-fiLF6.js',modal:'/js/notices-modal.vue_vue_type_script_setup_true_lang-BFdAd64c.js'});
  const noticeDataModules=Object.freeze({list:'/js/list-DbNCe_cg.js',dict:'/js/dictHook-8WcqTP4Z.js'});
  function disposeNotice(instance){if(!instance)return;try{instance.api?.close?.();}catch{}try{instance.render(null,instance.host);}catch{}instance.host?.remove();}
  function clearBellIntent(){noticeEpoch++;bellPending=false;disposeNotice(noticeInstance);noticeInstance=null;noticeRoute='';}
  function currentNoticeRoute(){return location.pathname+location.search;}
  function noticeBuildAvailable(){
    const loaded=new Set(performance.getEntriesByType('resource').map(r=>{try{const u=new URL(r.name);return u.origin===location.origin?u.pathname:'';}catch{return '';}}));
    return Object.values(noticeModules).every(p=>loaded.has(p));
  }
  const loadNoticeModule=path=>import(new URL(path,location.origin).href);
  async function openIndependentNotice(){
    if(bellPending)return;
    const original=document.querySelector('#app')?.__vue_app__;
    if(!original?._context){noticeBell('El portal aún está cargando. Intenta nuevamente.');return;}
    if(noticeInstance&&noticeInstance.original===original&&noticeRoute===currentNoticeRoute()){try{noticeInstance.api.open();noticeBell('');}catch{clearBellIntent();noticeBell('No se pudo abrir Notificaciones.');}return;}
    clearBellIntent();
    const epoch=noticeEpoch,route=currentNoticeRoute();bellPending=true;noticeBell('Abriendo notificaciones…');
    let instance=null;
    try{
      const [B,V,N]=await Promise.all([loadNoticeModule(noticeModules.bootstrap),loadNoticeModule(noticeModules.vue),loadNoticeModule(noticeModules.modal)]);
      if(!alive||epoch!==noticeEpoch||route!==currentNoticeRoute()||document.querySelector('#app')?.__vue_app__!==original)return;
      const render=B["b$"],createVNode=V.l;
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
    emit('ring',phrase);
  }
  function loadedPath(path){return performance.getEntriesByType('resource').some(r=>{try{const u=new URL(r.name);return u.origin===location.origin&&u.pathname===path;}catch{return false;}});}
  async function getVoiceReader(){
    if(voiceReader&&voiceReader.app===document.querySelector('#app')?.__vue_app__)return voiceReader;
    if(voiceReader)resetVoiceBaseline();
    if(voiceReaderPromise)return voiceReaderPromise;
    const app=document.querySelector('#app')?.__vue_app__;
    if(!app?._context)return null;
    const generation=voiceGeneration;
    voiceReaderPromise=(async()=>{
      const [B,V,L,D]=await Promise.all([loadNoticeModule(noticeModules.bootstrap),loadNoticeModule(noticeModules.vue),loadNoticeModule(noticeDataModules.list),loadNoticeModule(noticeDataModules.dict)]);
      if(!alive||generation!==voiceGeneration||document.querySelector('#app')?.__vue_app__!==app)return null;
      if(typeof L.b!=='function'||typeof D.u!=='function'||typeof B["b$"]!=='function'||typeof V.l!=='function')return null;
      let translate;
      const host=document.createElement('div');host.hidden=true;document.body.appendChild(host);
      const render=B["b$"];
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
    if(!alive||voiceBusy||document.hidden||!document.hasFocus()||!isWorkbench()||Date.now()-lastVoiceQuery<10000)return;
    voiceBusy=true;lastVoiceQuery=Date.now();const generation=voiceGeneration;
    try{
      const reader=await getVoiceReader();if(!reader||generation!==voiceGeneration||!alive||!document.hasFocus())return;
      const response=await reader.query();if(!alive||generation!==voiceGeneration||document.hidden||!document.hasFocus()||!isWorkbench())return;
      const data=actualRows(response);if(!data)return;
      if(Number.isSafeInteger(data.total))portalCount=data.total>99?'99+':String(data.total);
      emit('count',portalCount);
      for(const phrase of collectNewNotices(data.rows,reader.translate))playNoticeVoice(phrase);
    }catch{}
    finally{voiceBusy=false;}
  }
  function voiceFocus(){if(!document.hidden&&document.hasFocus()&&Date.now()-lastVoiceQuery>=15000)refreshNoticeVoice();}
  function startNoticeVoice(){
    document.addEventListener('pointerdown',unlockNoticeAudio,{passive:true});
    window.addEventListener('focus',voiceFocus);window.addEventListener('blur',voiceFocus);
    document.addEventListener('visibilitychange',voiceFocus);
    voiceTimer=setInterval(refreshNoticeVoice,60000+Math.floor(Math.random()*15001));
    refreshNoticeVoice();
  }
  function stopNoticeVoice(){clearInterval(voiceTimer);resetVoiceBaseline();document.removeEventListener('pointerdown',unlockNoticeAudio);window.removeEventListener('focus',voiceFocus);window.removeEventListener('blur',voiceFocus);document.removeEventListener('visibilitychange',voiceFocus);try{audioContext?.close?.().catch(()=>{});}catch{}}


  function onOpen(){if(isWorkbench())openIndependentNotice();}
  function onClose(){clearBellIntent();}
  function onMute(){voiceEnabled=!voiceEnabled;noticeBell(voiceEnabled?'Sonido activado':'Sonido desactivado');}
  function onRequestCount(){emit('count',portalCount);if(Date.now()-lastVoiceQuery>=15000)refreshNoticeVoice();}
  const events=[['open',onOpen],['close',onClose],['mute',onMute],['request-count',onRequestCount]];
  for(const [name,fn] of events)document.addEventListener('chanel-notice-'+name,fn);
  const routeTimer=setInterval(()=>{if(noticeRoute&&noticeRoute!==currentNoticeRoute())clearBellIntent();if(!isWorkbench()&&voiceReader)resetVoiceBaseline();},1500);
  window.ChanelNoticePage={destroy(){if(!alive)return;alive=false;clearInterval(routeTimer);stopNoticeVoice();clearBellIntent();for(const [name,fn] of events)document.removeEventListener('chanel-notice-'+name,fn);delete window.ChanelNoticePage;}};
  startNoticeVoice();
  emit('ready','');
})();
