'use strict';
function popupAllowed(url,opener,allowed){return allowed(opener)&&(url===''||url==='about:blank'||allowed(url));}
function popupNavigation(url,isMain,allowed,allowedFrame,topURL){return url==='about:blank'||(isMain?allowed(url):allowedFrame(url,topURL));}
function httpsURL(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
function gmailPage(raw){const u=httpsURL(raw);return !!u&&u.hostname==='mail.google.com'&&/^\/mail(?:\/|$)/.test(u.pathname);}
function gmailAccountPage(raw){const u=httpsURL(raw);return gmailPage(raw)&&/^\/mail\/u\/\d+\/?$/.test(u.pathname)&&[...u.searchParams.entries()].every(([k,v])=>k==='ogbl'&&v===''||['authuser','pli'].includes(k)&&/^\d+$/.test(v));}
function accountFlow(raw){
 const u=httpsURL(raw);if(!u||u.hostname!=='accounts.google.com')return false;
 if(!/^\/(?:AccountChooser|AddSession|ServiceLogin|signin\/v2\/(?:identifier|challenge\/pwd)|v3\/signin\/identifier)\/?$/i.test(u.pathname))return false;
 if([...u.searchParams.keys()].some(k=>/^(?:client_id|redirect_uri|response_type|scope|state|code_challenge|oauth|gsiwebsdk)$/i.test(k)))return false;
 return gmailPage(u.searchParams.get('continue'))||u.searchParams.get('service')==='mail'&&!u.searchParams.has('continue');
}
function shouldUseGmailTab(url,opener,allowed,postBody){
 return !postBody&&allowed(opener)&&allowed(url)&&gmailPage(opener)&&(gmailAccountPage(url)||accountFlow(url));
}
function canReturnToGmailTab(url,opener,allowed){
 return allowed(opener)&&allowed(url)&&gmailPage(opener)&&gmailAccountPage(url);
}
module.exports={popupAllowed,popupNavigation,shouldUseGmailTab,canReturnToGmailTab,accountFlow};
