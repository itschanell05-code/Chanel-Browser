'use strict';
// Per-WebContents compatibility; never modify the shared session or Google OAuth.
function isWhatsApp(raw){try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='web.whatsapp.com'&&!u.port&&!u.username&&!u.password;}catch{return false;}}
function whatsappUA(native,chrome){
 if(typeof native!=='string'||!/^\d+\.\d+\.\d+\.\d+$/.test(chrome||'')||!native.includes('Chrome/'))return native;
 const prefix=native.match(/^Mozilla\/5\.0 \([^)]*\) AppleWebKit\/537\.36 \(KHTML, like Gecko\)/)?.[0];
 return prefix?prefix+' Chrome/'+chrome+' Safari/537.36':native;
}
function bindUA(w,native,chrome){
 if(typeof native!=='string'||!native||typeof w.setUserAgent!=='function')return ()=>{};
 const compatible=whatsappUA(native,chrome);
 return url=>{const ua=isWhatsApp(url)?compatible:native;if(w.getUserAgent?.()!==ua)w.setUserAgent(ua);};
}
module.exports={isWhatsApp,whatsappUA,bindUA};
