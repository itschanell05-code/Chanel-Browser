'use strict';
const HOME='https://chatgpt.com/';const guardedSessions=new WeakSet();
const roots=['chatgpt.com','openai.com','oaistatic.com','oaiusercontent.com','oaistatsig.com','intercom.io','intercomcdn.com','workos.com','workoscdn.com'];
const exact=new Set(['challenges.cloudflare.com','cdn.openaimerge.com','js.stripe.com','o207216.ingest.sentry.io','o33249.ingest.sentry.io','rum.browser-intake-datadoghq.com','workos.imgix.net','humb.apple.com']);
function parse(raw){try{const u=new URL(raw);return !u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
function topAllowed(raw,allowed){const u=parse(raw);return !!u&&u.protocol==='https:'&&['chatgpt.com','auth.openai.com'].includes(u.hostname)&&allowed(raw);}
function requestAllowed(raw,type,allowed){
 if(!allowed(HOME))return false;
 if(type==='mainFrame')return topAllowed(raw,allowed);
 if(raw==='about:blank'||raw==='about:srcdoc')return true;
 if(typeof raw==='string'&&(raw.startsWith('data:')||raw.startsWith('blob:https://chatgpt.com/')))return type!=='subFrame';
 const u=parse(raw);if(!u||!['https:','wss:'].includes(u.protocol))return false;
 if(type==='subFrame')return u.protocol==='https:'&&(topAllowed(raw,allowed)||u.hostname==='challenges.cloudflare.com'||u.hostname==='js.stripe.com'||u.hostname==='setup.auth.openai.com');
 return roots.some(h=>u.hostname===h||u.hostname.endsWith('.'+h))||exact.has(u.hostname);
}
function createAIPanel({WebContentsView,session,owner,prefs,profileId,allowed,status=()=>{}}){
 let view=null,active=false,failed=false,loaded=false;
 function hide(){active=false;failed=false;loaded=false;const v=view;view=null;if(v){try{owner.contentView.removeChildView(v);}catch{}try{if(!v.webContents.isDestroyed())v.webContents.close({waitForBeforeUnload:false});}catch{}}}
 function fail(message){failed=true;if(view)view.setVisible(false);status(message);}
 function show(){
  hide();if(!allowed(HOME)){status('ChatGPT no está autorizado por administración.');return;}
  active=true;status('Cargando ChatGPT…');
  const ses=session.fromPartition('persist:chanel-ai-'+profileId,{cache:true});
  ses.setPermissionCheckHandler(()=>false);ses.setPermissionRequestHandler((_w,_p,cb)=>cb(false));
  ses.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!active||!requestAllowed(d.url,d.resourceType,allowed)}));
  // No automatic downloads or file transfers to the desktop from this surface.
  if(!guardedSessions.has(ses)){ses.on('will-download',e=>e.preventDefault());guardedSessions.add(ses);}
  const v=new WebContentsView({webPreferences:{...prefs,session:ses}});view=v;v.setBackgroundColor('#ffffff');v.setVisible(false);owner.contentView.addChildView(v);const w=v.webContents;
  const guard=(e,details,_inPlace,legacyMain)=>{const url=typeof details==='string'?details:details?.url||e?.url;const main=(typeof e?.isMainFrame==='boolean'?e.isMainFrame:typeof details?.isMainFrame==='boolean'?details.isMainFrame:typeof legacyMain==='boolean'?legacyMain:true);if(main&&!topAllowed(url,allowed)){e.preventDefault();fail('Esta autenticación requiere un navegador compatible. Usa Abrir fuera.');}};
  w.on('will-navigate',guard);w.on('will-frame-navigate',guard);w.on('will-redirect',guard);
  w.setWindowOpenHandler(()=>{fail('La ventana de autenticación no se pudo abrir aquí. Usa Abrir fuera.');return {action:'deny'};});
  w.on('will-attach-webview',e=>e.preventDefault());w.on('devtools-opened',()=>w.closeDevTools());
  w.on('did-fail-load',(_e,code,_desc,_url,main)=>{if(view===v&&main&&code!==-3)fail('No se pudo cargar ChatGPT. Reintenta o usa Abrir fuera.');});
  w.on('render-process-gone',()=>{if(view===v)fail('ChatGPT se cerró inesperadamente. Pulsa Reintentar.');});
  w.on('did-finish-load',()=>{if(view===v&&active&&!failed){loaded=true;v.setVisible(true);status('ChatGPT · sitio oficial');}});
  w.loadURL(HOME).catch(()=>{if(view===v&&!failed)fail('No se pudo conectar con ChatGPT.');});
 }
 function layout(width,height,top){if(!view)return;const panelW=Math.min(430,Math.max(1,width-18)),panelH=Math.min(620,Math.max(1,height-top-18));view.setBounds({x:Math.max(0,width-panelW-9+10),y:top+9+72,width:Math.max(1,panelW-20),height:Math.max(1,panelH-84)});view.setVisible(active&&loaded&&!failed);}
 function raise(){if(view&&active)owner.contentView.addChildView(view);}
 function enforce(){if(active&&(!allowed(HOME)||view&&!topAllowed(view.webContents.getURL()||HOME,allowed))){hide();status('ChatGPT bloqueado por administración.');}}
 return {show,hide,layout,raise,enforce};
}
module.exports={createAIPanel,requestAllowed,topAllowed,HOME};
