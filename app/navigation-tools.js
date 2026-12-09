'use strict';
// UI navigation helpers. No OAuth identity spoofing, no untrusted code execution.
function httpsURL(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
function omnibox(raw){
 if(typeof raw!=='string'||!raw.trim()||raw.length>8192)return null;
 const q=raw.trim();
 // Explicit schemes and host-like input are navigation, never leaked to search.
 if(/^[a-z][a-z0-9+.-]*:/i.test(q)||/^[^\s/]+\.[^\s/]+(?:[/?#][\s\S]*)?$/u.test(q)){
  const u=httpsURL(/^[a-z][a-z0-9+.-]*:/i.test(q)?q:'https://'+q);
  return u?{url:u.href,query:''}:null;
 }
 if(/[\u0000-\u001f\u007f]/.test(q))return null;
 return {url:'https://www.google.com/search?q='+encodeURIComponent(q),query:q};
}
function reorderTabs(tabs,id,target,after=false){
 const from=tabs.findIndex(t=>t.id===id),to=tabs.findIndex(t=>t.id===target);
 if(from<0||to<0||from===to)return false;
 const tab=tabs[from],dest=tabs[to];
 // Keep the pinned section separate; moving between normal groups adopts the destination group.
 if(!!tab.pinned!==!!dest.pinned)return false;
 if(!tab.pinned)tab.group=dest.group||'';
 tabs.splice(from,1);tabs.splice(tabs.indexOf(dest)+(after?1:0),0,tab);return true;
}
const docHosts=new Set(['docs.google.com','drive.google.com','sheets.google.com','slides.google.com']);
function isDocumentURL(raw){const u=httpsURL(raw);return !!u&&docHosts.has(u.hostname);}
const viewTypes=new Set(['application/pdf','image/png','image/jpeg','image/gif','image/webp','image/avif','image/bmp','text/plain','audio/mpeg','audio/ogg','audio/wav','video/mp4','video/webm']);
function inlineHeaders(headers){
 if(!headers||typeof headers!=='object')return null;
 const entries=Object.entries(headers),type=entries.find(([k])=>k.toLowerCase()==='content-type'),disposition=entries.find(([k])=>k.toLowerCase()==='content-disposition');
 if(!type||!disposition||type[1]?.length!==1||disposition[1]?.length!==1)return null;
 const mime=String(type[1][0]).split(';')[0].trim().toLowerCase(),value=String(disposition[1][0]);
 if(!viewTypes.has(mime)||!/^attachment(?:\s*;|$)/i.test(value))return null;
 // Preserve filename and ALL security headers. Never reinterpret HTML, SVG or executable content.
 return {...headers,[disposition[0]]:[value.replace(/^attachment/i,'inline')]};
}
function safeDownloadName(raw){return typeof raw==='string'&&raw.length<=240&&/^[^<>:"/\\|?*\u0000-\u001f]+$/u.test(raw)&&/\.(?:pdf|docx?|xlsx?|pptx?|odt|ods|odp|csv|txt|rtf|png|jpe?g|gif|webp|avif|bmp|mp3|wav|ogg|mp4|webm|zip|xml)$/i.test(raw)&&!/\.(?:exe|msi|bat|cmd|ps1|js|vbs|scr|lnk|com|hta|html?)\./i.test(raw);}
function suggestionQuery(raw){const parsed=omnibox(raw);return parsed?.query&&parsed.query.length>=2&&parsed.query.length<=120&&!/[@:/\\]|\b\d{5,}\b/.test(parsed.query)?parsed.query:'';}
function parseSuggestions(body){if(!Array.isArray(body)||!Array.isArray(body[1]))return [];return [...new Set(body[1].filter(s=>typeof s==='string'&&s.length<=150&&!/[\u0000-\u001f]/.test(s)))].slice(0,8);}
module.exports={httpsURL,omnibox,reorderTabs,isDocumentURL,inlineHeaders,safeDownloadName,suggestionQuery,parseSuggestions};
