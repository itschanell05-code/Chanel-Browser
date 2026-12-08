const assert=require('node:assert/strict');const p=require('./app/policy');const {popupAllowed,popupNavigation}=require('./app/popup-policy');const opener='https://chanelproyecciones.space/';const good='https://accounts.google.com/gsi/transform';for(const u of ['', 'about:blank',good])assert(popupAllowed(u,opener,p.allowed));for(const u of ['https://evil.com','https://accounts.google.com.evil.com','javascript:alert(1)','file:///c:/','data:text/html,x'])assert(!popupAllowed(u,opener,p.allowed));assert(!popupAllowed(good,'https://evil.com',p.allowed));assert(popupNavigation(good,true,p.allowed,p.allowedFrame));assert(!popupNavigation('https://evil.com',true,p.allowed,p.allowedFrame));assert(popupNavigation('about:blank',true,p.allowed,p.allowedFrame));const {shouldUseGmailTab,canReturnToGmailTab}=require('./app/popup-policy');
const gmail='https://mail.google.com/mail/u/0/';
const next='https://mail.google.com/mail/u/1/';
const chooser='https://accounts.google.com/AccountChooser?continue='+encodeURIComponent(next);
assert(shouldUseGmailTab(next,gmail,p.allowed));assert(shouldUseGmailTab(chooser,gmail,p.allowed));
assert(!shouldUseGmailTab(next,gmail,p.allowed,{data:[]}));
assert(!shouldUseGmailTab(next,opener,p.allowed));
assert(!shouldUseGmailTab('https://accounts.google.com/o/oauth2/v2/auth?client_id=x',gmail,p.allowed));
assert(!shouldUseGmailTab(chooser+'&client_id=x',gmail,p.allowed));
assert(!shouldUseGmailTab('https://accounts.google.com/AccountChooser?continue=https://evil.com',gmail,p.allowed));
assert(canReturnToGmailTab(next,gmail,p.allowed));assert(!canReturnToGmailTab(next,opener,p.allowed));
assert(popupNavigation('https://lh3.googleusercontent.com/a',false,p.allowed,p.allowedFrame,gmail));assert(!popupNavigation('https://lh3.googleusercontent.com/a',true,p.allowed,p.allowedFrame,gmail));
// OAuth popups must retain the opener and never become ordinary Gmail account switching.
for(const url of ['https://accounts.google.com/gsi/transform','https://accounts.google.com/o/oauth2/v2/auth?client_id=x','https://accounts.google.com/v3/signin/challenge/pwd']){
 assert(popupAllowed(url,opener,p.allowed));
 assert(!shouldUseGmailTab(url,opener,p.allowed));
}
assert(popupNavigation('https://chanelproyecciones.space/auth/callback?code=test',true,p.allowed,p.allowedFrame,opener));
assert(!popupNavigation('https://evil.com/auth/callback?code=test',true,p.allowed,p.allowedFrame,opener));
p.apply({domains:['chanelproyecciones.space'],screenshots:true,downloads:true,media:false});assert(!popupNavigation(good,true,p.allowed,p.allowedFrame));console.log('Política de ventanas emergentes: OK');
