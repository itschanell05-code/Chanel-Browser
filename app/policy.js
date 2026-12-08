'use strict';
const sites=[{name:'OkDinero',host:'cc.exprescredito.com',tag:'OD'},{name:'CashMax',host:'cc.cashimax.com',tag:'CM'},{name:'Rapikredito',host:'cc.rapikredito.com',tag:'RK'},{name:'Proyecciones',host:'chanelproyecciones.space',tag:'CP'},{name:'Gmail',host:'mail.google.com',tag:'M'},{name:'Google Meet',host:'meet.google.com',tag:'GM'},{name:'CEP',host:'www.banxico.org.mx',url:'https://www.banxico.org.mx/cep/',tag:'$'},{name:'CURP',host:'www.gob.mx',url:'https://www.gob.mx/curp/',tag:'ID'}];
const initial=[...sites.map(s=>s.url?new URL(s.url).hostname+new URL(s.url).pathname:s.host),'chanel-ne.netlify.app','www.chanelproyecciones.space','accounts.google.com','account.google.com','myaccount.google.com','oauth2.googleapis.com','gmail.googleapis.com','apis.google.com','consent.google.com','www.gmail.com','gmail.com','banxico.org.mx/cep/','gob.mx/curp/','consultas.curp.gob.mx','www.curp.gob.mx','curp.gob.mx','www.renapo.gob.mx'];
function normalize(raw){if(typeof raw!=='string'||!raw.trim())return '';let s=raw.trim();if(!/^[a-z][a-z0-9+.-]*:/i.test(s))s='https://'+s;try{return new URL(s).href;}catch{return '';}}
function parseRule(raw){try{if(typeof raw!=='string'||raw.length>500||/[?#*]/.test(raw))return null;const u=new URL(normalize(raw));if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||! /^[a-z0-9.-]+$/.test(u.hostname))return null;return u.hostname+(u.pathname==='/'?'':u.pathname.replace(/\/+$/,'')+'/');}catch{return null;}}
const defaultConfig={domains:initial.map(parseRule),screenshots:true,downloads:true,media:false};let config=defaultConfig;
function validate(x){if(!x||!Array.isArray(x.domains)||x.domains.length>300||x.domains.some(d=>!parseRule(d)))throw Error('Lista de dominios inválida.');return {domains:[...new Set(x.domains.map(parseRule))],screenshots:x.screenshots===true,downloads:x.downloads===true,media:x.media===true};}
function apply(x){config=validate(x);return config;}
function allowed(raw){try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return false;return config.domains.some(d=>{const i=d.indexOf('/');if(i<0)return u.hostname===d;const p=d.slice(i);return u.hostname===d.slice(0,i)&&(u.pathname===p.slice(0,-1)||u.pathname.startsWith(p));});}catch{return false;}}
// Additional Google resources are frame-only, scoped to an already authorized Google page.
const googleRoots=new Set(['mail.google.com','chat.google.com','meet.google.com','accounts.google.com','account.google.com','myaccount.google.com','ogs.google.com']);
function secureURL(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
function googleContext(raw){const u=secureURL(raw);return !!u&&googleRoots.has(u.hostname)&&allowed(raw);}
function googleChatContext(raw){const u=secureURL(raw);return !!u&&['chat.google.com','mail.google.com'].includes(u.hostname)&&allowed(raw);}
function googleViewerHost(h){return h==='googleusercontent.com'||h.endsWith('.googleusercontent.com')||['scf.usercontent.goog','drive.usercontent.google.com','mail-attachment.google.com','drive.google.com','docs.google.com','www.gstatic.com','ssl.gstatic.com'].includes(h);}
// Auxiliary login endpoints, never general Google or YouTube navigation.
function googleAuthAux(raw){
 const u=secureURL(raw);if(!u)return false;
 if(u.hostname==='accounts.youtube.com')return /^\/accounts\/(?:CheckConnection|CheckCookie)\/?$/i.test(u.pathname);
 return u.hostname==='www.google.com'&&/^\/(?:accounts|signin)\/[A-Za-z0-9_\/-]+$/i.test(u.pathname);
}
function googleAuthEnabled(){return allowed('https://accounts.google.com/');}
function googleAuthTop(raw){const u=secureURL(raw);return !!u&&((['accounts.google.com','account.google.com','myaccount.google.com','consent.google.com'].includes(u.hostname)&&allowed(raw))||googleAuthAux(raw));}
function allowedAuthPopup(raw,top,opener){return googleAuthEnabled()&&allowed(opener)&&googleAuthTop(top)&&googleAuthAux(raw);}
// Only the identified Google frame gets Storage Access; no global cookie bypass.
function allowedStorageAccess(permission,requester,top,isMainFrame,embedding){
 if(permission!=='storage-access'||isMainFrame!==false||!allowed(top))return false;
 const u=secureURL(requester),e=embedding?secureURL(embedding):null;
 if(!u||(embedding&&!e))return false;
 const identity=['accounts.google.com','account.google.com','myaccount.google.com','consent.google.com'];
 if(e&&!allowed(embedding)&&!identity.includes(e.hostname)&&!(googleChatContext(top)&&googleViewerHost(e.hostname)))return false;
 if(googleAuthEnabled()&&identity.includes(u.hostname))return true;
 return googleChatContext(top)&&['drive.google.com','docs.google.com','drive.usercontent.google.com','mail-attachment.google.com','scf.usercontent.goog'].includes(u.hostname);
}
function allowedFrame(raw,topURL){
  if(allowed(raw))return true;
  if((raw==='about:blank'||raw==='about:srcdoc')&&allowed(topURL))return true;
  if(googleChatContext(topURL)&&typeof raw==='string'&&raw.startsWith('blob:')){const inner=secureURL(raw.slice(5));return !!inner&&(googleChatContext(inner.origin)||googleViewerHost(inner.hostname));}
  const u=secureURL(raw);if(!u)return false;
  if(['www.google.com','www.recaptcha.net','recaptcha.google.com'].includes(u.hostname)&&u.pathname.startsWith('/recaptcha/'))return true;
  if(googleAuthEnabled()&&allowed(topURL)&&googleAuthAux(raw))return true;
  if(!googleContext(topURL))return false;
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
  if(['ogs.google.com','mail-attachment.google.com','chat.googleusercontent.com','drive.usercontent.google.com','ssl.gstatic.com','www.gstatic.com','contacts.google.com','oauthaccountmanager.googleapis.com'].includes(h))return true;
  if(/^(?:lh[0-9]|ci[0-9]|mail-attachment|[a-z0-9-]+-googleusercontent)\.googleusercontent\.com$/.test(h))return true;
  if(/^(?:[a-z0-9-]+\.)?clients[0-9]?\.google\.com$/.test(h))return true;
  if(h==='www.google.com'&&/^\/(?:accounts|recaptcha|signin|a)\//.test(u.pathname))return true;
  if(h==='drive.google.com'&&/^\/(?:file\/d\/[^/]+\/preview|uc)\/?$/.test(u.pathname))return true;
  return false;
}
module.exports={sites,allowed,allowedFrame,googleContext,googleChatContext,allowedAuthPopup,allowedStorageAccess,normalize,parseRule,validate,apply,defaultConfig,getConfig:()=>config};
