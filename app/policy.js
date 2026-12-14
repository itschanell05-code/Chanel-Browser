'use strict';
const {validatePins}=require('./functions/extension-pins');
const sites=[{name:'OkDinero',host:'cc.exprescredito.com',tag:'OD'},{name:'CashMax',host:'cc.cashimax.com',tag:'CM'},{name:'Rapikredito',host:'cc.rapikredito.com',tag:'RK'},{name:'Proyecciones',host:'chanelproyecciones.space',tag:'CP'},{name:'Gmail',host:'mail.google.com',tag:'M'},{name:'Google Meet',host:'meet.google.com',tag:'GM'},{name:'CEP',host:'www.banxico.org.mx',url:'https://www.banxico.org.mx/cep/',tag:'$'},{name:'CURP',host:'www.gob.mx',url:'https://www.gob.mx/curp/',tag:'ID'}];
const initial=[...sites.map(s=>s.url?new URL(s.url).hostname+new URL(s.url).pathname:s.host),'chanel-ne.netlify.app','www.chanelproyecciones.space','accounts.google.com','account.google.com','myaccount.google.com','oauth2.googleapis.com','gmail.googleapis.com','apis.google.com','consent.google.com','www.gmail.com','gmail.com','banxico.org.mx/cep/','gob.mx/curp/','consultas.curp.gob.mx','www.curp.gob.mx','curp.gob.mx','www.renapo.gob.mx','chatgpt.com','auth.openai.com'];
function normalize(raw){if(typeof raw!=='string'||!raw.trim())return '';let s=raw.trim();if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s='https://'+s;try{return new URL(s).href;}catch{return '';}}
function parseRule(raw){try{if(typeof raw!=='string'||raw.length>500||/[?#*]/.test(raw))return null;const u=new URL(normalize(raw));if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||! /^[a-z0-9.-]+$/.test(u.hostname))return null;return u.hostname+(u.pathname==='/'?'':u.pathname.replace(/\/+$/,'')+'/');}catch{return null;}}
const defaultConfig={domains:initial.map(parseRule),screenshots:true,downloads:true,media:false,extensionPins:validatePins()};let config=defaultConfig;
function validate(x){if(!x||!Array.isArray(x.domains)||x.domains.length>300||x.domains.some(d=>!parseRule(d)))throw Error('Lista de dominios inválida.');return {domains:[...new Set(x.domains.map(parseRule))],screenshots:x.screenshots===true,downloads:x.downloads===true,media:x.media===true,extensionPins:validatePins(x.extensionPins)};}
function apply(x){config=validate(x);return config;}
function allowed(raw){try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return false;return config.domains.some(d=>{const i=d.indexOf('/');if(i<0)return u.hostname===d;const p=d.slice(i);return u.hostname===d.slice(0,i)&&(u.pathname===p.slice(0,-1)||u.pathname.startsWith(p));});}catch{return false;}}
// Additional Google resources are frame-only, scoped to an already authorized Google page.
const googleRoots=new Set(['mail.google.com','chat.google.com','meet.google.com','accounts.google.com','account.google.com','myaccount.google.com','ogs.google.com','docs.google.com','drive.google.com','sheets.google.com','slides.google.com']);
function secureURL(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
// Native Copy buttons: sanitized writes from authorized work portals and Chanel Proyecciones.
// Never grant clipboard reads or cross-origin frame access.
const clipboardWorkHosts=new Set(['cc.exprescredito.com','cc.cashimax.com','cc.rapikredito.com','chanelproyecciones.space','www.chanelproyecciones.space']);
function allowedClipboardWrite(permission,requester,top,details={}){
 if(permission!=='clipboard-sanitized-write'||!allowed(top))return false;
 const u=secureURL(requester),t=secureURL(top);
 if(!u||!t||!clipboardWorkHosts.has(t.hostname)||u.origin!==t.origin)return false;
 if(details.requestingUrl){const r=secureURL(details.requestingUrl);if(!r||r.origin!==t.origin||!allowed(details.requestingUrl))return false;}
 if(details.embeddingOrigin){const e=secureURL(details.embeddingOrigin);if(!e||e.origin!==t.origin)return false;}
 return true;
}
// Browser permissions, not OAuth identity overrides. Only the exact Workspace top-level origin.
function workspacePermission(permission,requester,top,details={}){
 if(!['notifications','media','persistent-storage','clipboard-sanitized-write'].includes(permission)||details.isMainFrame!==true||!allowed(top))return false;
 const u=secureURL(requester),t=secureURL(top);if(!u||!t||u.origin!==t.origin||!['mail.google.com','chat.google.com','meet.google.com'].includes(t.hostname))return false;
 for(const raw of [details.requestingUrl,details.securityOrigin,details.embeddingOrigin])if(raw&&secureURL(raw)?.origin!==t.origin)return false;
 if(permission==='media')return config.media===true&&(!details.mediaTypes||Array.isArray(details.mediaTypes)&&details.mediaTypes.every(x=>x==='audio'||x==='video'));
 return true;
}
function googleContext(raw){const u=secureURL(raw);return !!u&&googleRoots.has(u.hostname)&&allowed(raw);}
function workspaceContentContext(raw){const u=secureURL(raw);return !!u&&allowed(raw)&&['mail.google.com','chat.google.com','docs.google.com','drive.google.com','sheets.google.com','slides.google.com'].includes(u.hostname);}
// Meet dependencies are frame-only; never enable unrelated top-level navigation.
function meetContext(raw){const u=secureURL(raw);return !!u&&allowed(raw)&&['meet.google.com','stream.meet.google.com'].includes(u.hostname);}
function meetFrameURL(raw){const u=secureURL(raw);if(!u)return false;const h=u.hostname;
 if(h==='www.google.com')return /^\/(?:tools\/feedback|accounts|signin|recaptcha|gsi|oauth|_)(?:\/|$)/.test(u.pathname);
 if(h==='play.google.com')return /^\/log(?:\/|$)/.test(u.pathname);
 if(h==='feedback.googleusercontent.com')return /^\/resources(?:\/|$)/.test(u.pathname);
 return ['meet.google.com','stream.meet.google.com','accounts.google.com','apis.google.com','apps.google.com','chat.google.com','docs.google.com'].includes(h)||
 ['googleapis.com','gstatic.com','googleusercontent.com'].some(d=>h===d||h.endsWith('.'+d))||
 /^(?:[a-z0-9-]+\.)?clients[0-9]?\.google\.com$/.test(h);
}
function googleChatContext(raw){const u=secureURL(raw);return !!u&&['chat.google.com','mail.google.com'].includes(u.hostname)&&allowed(raw);}
// Workspace network catalog: Google's documented Gmail/Drive/Meet dependencies
// plus Chat attachment sandboxes. These are NOT address-bar allowlist entries.
// Suffix matches require a DNS-label boundary; no arbitrary *.google.com.
const workspaceExact=new Set([
 'accounts.google.com','account.google.com','myaccount.google.com','consent.google.com',
 'stream.meet.google.com','apps.google.com','mail.google.com','mail-attachment.google.com','chat.google.com','meet.google.com',
 'drive.google.com','docs.google.com','sheets.google.com','slides.google.com','googledrive.com',
 'apis.google.com','contacts.google.com','ogs.google.com','play.google.com',
 'gg.google.com','video.google.com','inputtools.google.com','script.google.com',
 'sites.google.com','takeout.google.com','ipv4.google.com','ssl.google-analytics.com',
 'www.google-analytics.com','s.ytimg.com','i.ytimg.com','yt3.ggpht.com',
 'www.google.com','google.com','accounts.youtube.com','workspace.google.com','gmail.com','www.gmail.com','gsi.google.com','notifications.google.com',
 'calendar.google.com','tasks.google.com','keep.google.com','people.google.com',
 'photos.google.com','admin.google.com','g.co','fonts.googleapis.com','fonts.gstatic.com','scf.usercontent.goog'
]);
const workspaceSuffixes=['googleusercontent.com','usercontent.google.com','usercontent.goog','googleapis.com','gstatic.com','gvt1.com','gvt2.com','googledrive.com','drive.google.com','docs.google.com','sites.google.com','googlegroups.com','client-channel.google.com','googlevideo.com','ggpht.com','ytimg.com','withgoogle.com'];
function workspaceHost(h){
 return workspaceExact.has(h)||workspaceSuffixes.some(s=>h===s||h.endsWith('.'+s))||
 /^(?:[a-z0-9-]+\.)?clients[0-9]?\.google\.com$/.test(h)||/^lh[0-9]\.google\.com$/.test(h);
}
function workspaceURL(raw){const u=secureURL(raw);return !!u&&workspaceHost(u.hostname);}
function workspaceFrameURL(raw){
 const u=secureURL(raw);if(!u||!workspaceHost(u.hostname))return false;
 // Search, YouTube and account checks are not opened as general browsers.
 if(u.hostname==='www.google.com')return /^\/(?:accounts|signin|recaptcha|a|url|gsi|oauth|_|complete)(?:\/|$)/.test(u.pathname);
 if(u.hostname==='accounts.youtube.com')return /^\/accounts\//.test(u.pathname);
 return true;
}
const pdfExtension='mhjfbmdgcfjbbpaeojofohoefgiehjai';
function pdfFrame(raw,top){try{const u=new URL(raw);return workspaceContentContext(top)&&u.protocol==='chrome-extension:'&&u.hostname===pdfExtension&&!u.username&&!u.password&&!u.port;}catch{return false;}}
function pdfResource(raw,top,frameURL){
 if(pdfFrame(raw,top))return true;
 if(!pdfFrame(frameURL,top))return false;
 try{const u=new URL(raw);return u.protocol==='chrome:'&&['resources','theme'].includes(u.hostname);}catch{return false;}
}
// A viewer popup may navigate to related viewer endpoints, not the general Drive UI.
// Chat's human-facing attachment endpoint and explicit Drive/Gmail download URLs.
function workspaceDownload(raw){
 const u=secureURL(raw);if(!u)return false;
 if(u.hostname==='chat.google.com'||u.hostname==='mail.google.com'){
  if(/^\/(?:u\/\d+\/)?api\/get_attachment_url$/.test(u.pathname)||/^\/chat\/(?:u\/\d+\/)?api\/get_attachment_url$/.test(u.pathname))return u.searchParams.get('url_type')==='DOWNLOAD_URL';
  return u.hostname==='mail.google.com'&&/^\/mail(?:\/|$)/.test(u.pathname)&&['att','attachment'].includes(u.searchParams.get('view'))&&(['safe','1','true'].includes(u.searchParams.get('disp'))||['1','true'].includes(u.searchParams.get('download')));
 }
 if(u.hostname==='drive.usercontent.google.com')return /^\/download\/?$/.test(u.pathname);
 if(u.hostname==='drive.google.com')return /^\/(?:u\/\d+\/)?uc\/?$/.test(u.pathname)&&u.searchParams.get('export')==='download';
 return false;
}
function workspaceAttachment(raw){
 const u=secureURL(raw);return !!u&&u.hostname==='mail.google.com'&&/^\/mail(?:\/|$)/.test(u.pathname)&&['att','attachment'].includes(u.searchParams.get('view'));
}
function workspaceViewer(raw){
 if(typeof raw==='string'&&raw.startsWith('blob:'))return workspaceURL(raw.slice(5));
 const u=secureURL(raw);if(!u)return false;
 if(workspaceAttachment(raw)||workspaceDownload(raw))return true;
 const h=u.hostname,path=u.pathname.replace(/^\/u\/\d+(?=\/)/,'').replace(/^\/file\/u\/\d+(?=\/d\/)/,'/file');
 if(['drive.google.com','docs.google.com','sheets.google.com','slides.google.com'].includes(h))
  return /^\/(?:file\/d\/|viewer(?:ng)?(?:\/|$)|uc(?:\/|$)|thumbnail(?:\/|$)|open(?:\/|$)|document\/|spreadsheets\/|presentation\/|drawings\/|embeddedfolderview(?:\/|$)|gview(?:\/|$)|embed(?:\/|$))/.test(path);
 return (h==='googleusercontent.com'||h.endsWith('.googleusercontent.com')||h==='usercontent.google.com'||h.endsWith('.usercontent.google.com')||h==='usercontent.goog'||h.endsWith('.usercontent.goog')||h==='mail-attachment.google.com');
}
function workspacePopup(raw,opener,top=opener){return workspaceContentContext(opener)&&(workspaceContentContext(top)||workspaceViewer(top)||top==='about:blank'||top==='')&&(workspaceViewer(raw)||(typeof raw==='string'&&raw.startsWith('blob:')&&workspaceURL(raw.slice(5))));}
function popupFrameContext(top,opener){return workspaceContentContext(opener)&&workspaceViewer(top)?opener:top==='about:blank'||!top?opener:top;}
function googleViewerHost(h){return h==='googleusercontent.com'||h.endsWith('.googleusercontent.com')||['scf.usercontent.goog','drive.usercontent.google.com','mail-attachment.google.com','drive.google.com','docs.google.com','www.gstatic.com','ssl.gstatic.com'].includes(h);}
// Auxiliary login endpoints, never general Google or YouTube navigation.
function googleAuthAux(raw){
 const u=secureURL(raw);if(!u)return false;
 if(u.hostname==='accounts.youtube.com')return /^\/accounts\/(?:CheckConnection|CheckCookie)\/?$/i.test(u.pathname);
 return u.hostname==='www.google.com'&&/^\/(?:accounts|signin)\/[A-Za-z0-9_\/-]+$/i.test(u.pathname);
}
// Regional account endpoint observed in the OAuth redirect diagnostics.
 // Exact host only; never grant direct address-bar navigation or wildcard country domains.
function regionalGoogleAccount(raw){return secureURL(raw)?.hostname==='accounts.google.com.co';}
// Google session propagation may redirect to this exact account service (e.g. SetSID).
// Keep these broader account paths confined to an already active auth flow.
function youtubeAccountFlow(raw){const u=secureURL(raw);return !!u&&u.hostname==='accounts.youtube.com'&&/^\/accounts\/[A-Za-z0-9_/-]+\/?$/i.test(u.pathname);}
function googleAuthEnabled(){return allowed('https://accounts.google.com/');}
function googleAuthTop(raw){const u=secureURL(raw);return !!u&&((['accounts.google.com','account.google.com','myaccount.google.com','consent.google.com'].includes(u.hostname)&&allowed(raw))||googleAuthAux(raw)||regionalGoogleAccount(raw)||youtubeAccountFlow(raw));}
function allowedAuthTransition(raw,top){return googleAuthEnabled()&&googleAuthTop(top)&&(googleAuthAux(raw)||regionalGoogleAccount(raw)||youtubeAccountFlow(raw));}
function allowedAuthPopup(raw,top,opener){return allowed(opener)&&allowedAuthTransition(raw,top);}
// Only the identified Google frame gets Storage Access; no global cookie bypass.
function allowedStorageAccess(permission,requester,top,isMainFrame,embedding){
 const authContext=googleAuthEnabled()&&googleAuthTop(top);
 if(!['storage-access','top-level-storage-access'].includes(permission)||(!allowed(top)&&!authContext))return false;
 if(permission==='top-level-storage-access')return isMainFrame===true&&googleChatContext(top)&&workspaceURL(requester)&&(!embedding||workspaceURL(embedding));
 if(isMainFrame!==false)return false;
 const u=secureURL(requester),e=embedding?secureURL(embedding):null;
 if(!u||(embedding&&!e))return false;
 const identity=['accounts.google.com','account.google.com','myaccount.google.com','consent.google.com'];
 const authIdentity=h=>identity.includes(h)||h==='accounts.google.com.co'||h==='accounts.youtube.com';
 if(e&&!allowed(embedding)&&!identity.includes(e.hostname)&&!(authContext&&authIdentity(e.hostname))&&!(googleChatContext(top)&&workspaceHost(e.hostname)))return false;
 if(authContext&&authIdentity(u.hostname))return true;
 if(googleAuthEnabled()&&identity.includes(u.hostname))return true;
 return workspaceContentContext(top)&&workspaceHost(u.hostname);
}
function allowedFrame(raw,topURL){
  if(allowed(raw))return true;
  const regionalContext=googleAuthEnabled()&&googleAuthTop(topURL);
  if((raw==='about:blank'||raw==='about:srcdoc')&&(allowed(topURL)||regionalContext))return true;
  if(workspaceContentContext(topURL)&&typeof raw==='string'){
    if(raw.startsWith('blob:'))return workspaceURL(raw.slice(5));
    if(/^data:(?:image\/(?:png|jpeg|gif|webp|avif|bmp)|application\/pdf)(?:;[^,]*)?,/i.test(raw))return true;
    if(pdfFrame(raw,topURL)||workspaceFrameURL(raw))return true;
  }
  if(meetContext(topURL)&&(meetFrameURL(raw)||typeof raw==='string'&&raw.startsWith('blob:')&&meetFrameURL(raw.slice(5))))return true;
  const u=secureURL(raw);if(!u)return false;
  if(allowed(topURL)&&['chatgpt.com','auth.openai.com'].includes(secureURL(topURL)?.hostname)&&u.hostname==='challenges.cloudflare.com')return true;
  if(['www.google.com','www.recaptcha.net','recaptcha.google.com'].includes(u.hostname)&&u.pathname.startsWith('/recaptcha/'))return true;
  if(googleAuthEnabled()&&((allowed(topURL)||regionalContext)&&googleAuthAux(raw)||googleAuthTop(topURL)&&(regionalGoogleAccount(raw)||youtubeAccountFlow(raw))))return true;
  if(!googleContext(topURL)&&!regionalContext)return false;
  const h=u.hostname;
  // Google Chat uses changing sandbox hosts for its attachment renderer. These
  // are never added to the address-bar allowlist or the download policy.
  if(googleChatContext(topURL)&&(h==='scf.usercontent.goog'||h==='googleusercontent.com'||h.endsWith('.googleusercontent.com')))return true;
  // The attachment viewer can include an account selector in its path.
  // Permit only viewer endpoints inside authorized Chat/Gmail, never the Drive UI.
  if(googleChatContext(topURL)&&['drive.google.com','docs.google.com'].includes(h)){
    const viewerPath=u.pathname.replace(/^\/u\/\d+(?=\/)/,'').replace(/^\/file\/u\/\d+(?=\/d\/)/,'/file');
    if(/^\/(?:file\/d\/[A-Za-z0-9_-]+\/(?:preview|view)|viewer(?:ng)?(?:\/(?:view(?:er)?|preview|embed))?|embeddedfolderview)\/?$/.test(viewerPath))return true;
    if(h==='drive.google.com'&&/^\/(?:uc|thumbnail)\/?$/.test(viewerPath))return true;
  }
  if(['ogs.google.com','mail-attachment.google.com','chat.googleusercontent.com','drive.usercontent.google.com','ssl.gstatic.com','www.gstatic.com','contacts.google.com','oauthaccountmanager.googleapis.com','gsi.google.com','apis.google.com'].includes(h))return true;
  if(/^(?:lh[0-9]|ci[0-9]|mail-attachment|[a-z0-9-]+-googleusercontent)\.googleusercontent\.com$/.test(h))return true;
  if(/^(?:[a-z0-9-]+\.)?clients[0-9]?\.google\.com$/.test(h))return true;
  if(h==='www.google.com'&&/^\/(?:accounts|recaptcha|signin|a|gsi|oauth|_)\//.test(u.pathname))return true;
  // Only Google identity contexts may load these documented auxiliary identity frames.
  if(googleAuthTop(topURL)&&googleAuthEnabled()&&(
   h==='oauth2.googleapis.com'||h==='identitytoolkit.googleapis.com'||h==='securetoken.googleapis.com'||
   h==='www.recaptcha.net'&&u.pathname.startsWith('/recaptcha/')||
   h==='accounts.youtube.com'&&youtubeAccountFlow(raw)))return true;
  if(h==='drive.google.com'&&/^\/(?:file\/d\/[^/]+\/preview|uc)\/?$/.test(u.pathname))return true;
  return false;
}
module.exports={sites,allowed,allowedFrame,googleContext,googleChatContext,allowedAuthPopup,allowedAuthTransition,allowedStorageAccess,allowedClipboardWrite,workspacePermission,workspaceURL,workspaceContentContext,workspaceViewer,workspaceDownload,workspacePopup,popupFrameContext,pdfResource,normalize,parseRule,validate,apply,defaultConfig,getConfig:()=>config};
