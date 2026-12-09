'use strict';
// Handle Electron's event-object and older positional navigation signatures.
// Unknown frame metadata is always treated as a top-level navigation.
function navigationInfo(event,details,legacyMain){
 const d=details&&typeof details==='object'?details:null;
 const url=typeof event?.url==='string'?event.url:typeof d?.url==='string'?d.url:typeof details==='string'?details:'';
 const main=typeof event?.isMainFrame==='boolean'?event.isMainFrame:typeof d?.isMainFrame==='boolean'?d.isMainFrame:typeof legacyMain==='boolean'?legacyMain:true;
 return {url,main};
}
function safeDomain(raw){
 try{const h=new URL(raw).hostname.toLowerCase();
 if(!h||h.length>253||!/^[a-z0-9.-]+$/.test(h))return 'sin dominio';
 // Dynamic attachment names may contain identifiers; omit their subdomains.
 for(const suffix of ['googleusercontent.com','usercontent.google.com','usercontent.goog'])if(h.endsWith('.'+suffix))return '*.'+suffix;
 return h;
 }catch{return 'sin dominio';}
}
// Only fixed diagnostic categories are kept; never retain console messages or URL paths.
function oauthProject(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['chanelproyecciones.space','www.chanelproyecciones.space'].includes(u.hostname);}catch{return false;}}
function oauthGoogle(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['accounts.google.com','accounts.google.com.co','accounts.youtube.com','gsi.google.com','consent.google.com','account.google.com','myaccount.google.com'].includes(u.hostname);}catch{return false;}}
function oauthRejection(raw){try{const u=new URL(raw);return oauthGoogle(raw)&&/^\/(?:v[0-9]+\/)?signin\/(?:rejected|unsupportedbrowser|unsupported_browser)(?:\/|$)/i.test(u.pathname);}catch{return false;}}
function oauthConsole(message){if(typeof message!=='string')return null;
 if(/\bdisallowed_useragent\b/i.test(message))return 'OAUTH_DISALLOWED_USERAGENT';
 if(/\b(?:origin_mismatch|redirect_uri_mismatch)\b/i.test(message))return 'OAUTH_ORIGIN_MISMATCH';
 if(/Cross-Origin-Opener-Policy/i.test(message)&&/window\.(?:closed|opener|close)|postMessage|block/i.test(message))return 'OAUTH_COOP_WARNING';
 if(/\bpopup_failed_to_open\b/i.test(message))return 'OAUTH_POPUP_FAILED';
 if(/\bpopup_closed\b/i.test(message))return 'OAUTH_POPUP_CLOSED_EARLY';
 return null;
}
function oauthCoop(headers){const entries=Object.entries(headers||{}).filter(([key])=>key.toLowerCase()==='cross-origin-opener-policy');if(!entries.length)return 'OAUTH_COOP_ABSENT';
 const values=entries.flatMap(([,value])=>Array.isArray(value)?value:[value]).map(value=>String(value).split(';')[0].trim().toLowerCase());
 if(values.length!==1)return 'OAUTH_COOP_OTHER';
 return ({'same-origin':'OAUTH_COOP_SAME_ORIGIN','same-origin-allow-popups':'OAUTH_COOP_ALLOW_POPUPS','unsafe-none':'OAUTH_COOP_UNSAFE_NONE'})[values[0]]||'OAUTH_COOP_OTHER';
}
function createDiagnostics({limit=40,clock=Date.now}={}){
 const rows=new Map();
 return {record(kind,top,target,code){
  if(!['frame','main','image','xhr','media','object','popup','permission','script','stylesheet','font','webSocket','other','oauth'].includes(kind))return;
  const reason=typeof code==='number'&&Number.isInteger(code)?String(code):typeof code==='string'&&/^(?:net::ERR_[A-Z0-9_]+|POLICY|DENIED|STORAGE_ACCESS_DENIED|TOP_LEVEL_STORAGE_ACCESS_DENIED|CLIPBOARD_WRITE_DENIED|OAUTH_(?:BROWSER_REJECTED|POPUP_OPENED|POPUP_CLOSED|POPUP_DENIED|NAVIGATION|REDIRECT|RENDERER_GONE|DISALLOWED_USERAGENT|ORIGIN_MISMATCH|COOP_WARNING|POPUP_FAILED|POPUP_CLOSED_EARLY|COOP_ABSENT|COOP_SAME_ORIGIN|COOP_ALLOW_POPUPS|COOP_UNSAFE_NONE|COOP_OTHER)|ERROR)$/.test(code)?code:'ERROR';
  const source=safeDomain(top),destination=safeDomain(target);
  const key=[kind,source,destination,reason].join(' | ');
  const row=rows.get(key);rows.delete(key);rows.set(key,{kind,source,destination,reason,count:(row?.count||0)+1,time:clock()});
  while(rows.size>limit)rows.delete(rows.keys().next().value);
 },snapshot(){return [...rows.values()].reverse().map(x=>({...x}));},clear(){rows.clear();}};
}
module.exports={navigationInfo,safeDomain,createDiagnostics,oauthProject,oauthGoogle,oauthConsole,oauthCoop,oauthRejection};
