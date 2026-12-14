const assert=require('node:assert/strict'),p=require('./app/policy');
for(const host of ['https://cc.exprescredito.com','https://cc.cashimax.com','https://cc.rapikredito.com','https://accounts.google.com','https://www.gob.mx/curp/','https://www.banxico.org.mx/cep/'])assert(p.allowed(host),host);
for(const host of ['http://cc.exprescredito.com','https://cc.exprescredito.com.evil.com','https://evil.com/?cc.exprescredito.com','https://www.gob.mx/otro','https://www.banxico.org.mx/otro','https://user@cc.exprescredito.com','javascript:alert(1)','file:///c:/','https://cc.exprescredito.com:444'])assert(!p.allowed(host),host);
assert(p.allowedFrame('https://www.google.com/recaptcha/api2/anchor'));assert(!p.allowed('https://www.google.com/recaptcha/api2/anchor'));
p.apply({domains:[...p.defaultConfig.domains,'chat.google.com'],screenshots:true,downloads:true,media:false});
for(const u of ['https://lh3.googleusercontent.com/a','https://chat.googleusercontent.com/attachment','https://mail-attachment.google.com/a','https://drive.google.com/file/d/abc/preview','https://ogs.google.com/widget']){assert(p.allowedFrame(u,'https://chat.google.com/app'),u);assert(!p.allowed(u),u);assert(!p.allowedFrame(u,'https://cc.exprescredito.com/workbench'),u);}
assert(p.allowedFrame('about:srcdoc','https://chat.google.com/app'));assert(!p.allowed('about:srcdoc'));assert(!p.allowedFrame('about:srcdoc','https://evil.com'));
for(const u of ['https://chat.googleusercontent.com.evil.com/a','http://lh3.googleusercontent.com/a','https://lh3.googleusercontent.com:444/a','https://www.google.com/search?q=test'])assert(!p.allowedFrame(u,'https://chat.google.com/app'),u);
for(const u of ['https://abc-123-atari-xyz.googleusercontent.com/view','https://lh3.googleusercontent.com/chat_attachment/sample','https://drive.google.com/file/d/abc/view','https://docs.google.com/viewerng/viewer','blob:https://chat.google.com/123','blob:https://lh3.googleusercontent.com/123']){assert(p.allowedFrame(u,'https://chat.google.com/app'),u);assert(!p.allowed(u),u);assert(!p.allowedFrame(u,'https://cc.exprescredito.com/workbench'),u);}
for(const u of ['blob:https://evil.com/123','blob:null/123','blob:https://chat.google.com.evil.com/123','https://googleusercontent.com.evil.com/a'])assert(!p.allowedFrame(u,'https://chat.google.com/app'),u);
for(const u of ['https://scf.usercontent.goog/view','blob:https://scf.usercontent.goog/123']){assert(p.allowedFrame(u,'https://chat.google.com/app'),u);assert(!p.allowed(u),u);assert(!p.allowedFrame(u,'https://cc.exprescredito.com/workbench'),u);}
assert(!p.allowedFrame('https://scf.usercontent.goog.evil.com/view','https://chat.google.com/app'));
// Account-specific attachment viewers must never authorize top-level Drive navigation.
for(const path of ['/file/u/0/d/abc_123/preview','/u/1/file/d/abc-123/view','/u/2/uc?id=abc','/u/0/thumbnail?id=abc','/viewerng/','/viewerng/embed','/u/0/viewerng/viewer']){
 const url='https://drive.google.com'+path;
 for(const top of ['https://chat.google.com/app','https://mail.google.com/mail/u/0/'])assert(p.allowedFrame(url,top),url+' '+top);
 assert(!p.allowed(url),url);
 assert(!p.allowedFrame(url,'https://cc.exprescredito.com/workbench'),url);
 assert(!p.allowedFrame(url,'https://meet.google.com/'),url);
}
for(const path of ['/','/drive/u/0/my-drive','/drive/folders/abc','/u/0/drive/my-drive','/file/u/0/d/abc/edit','/viewerng/other','/u/0/uc/extra','/u/0/file/d/abc%2Fxyz/preview']){
 const url='https://drive.google.com'+path;assert(p.allowedFrame(url,'https://chat.google.com/app'),path);assert(!p.allowed(url),path);assert(!p.allowedFrame(url,'https://cc.exprescredito.com/workbench'),path);
}
for(const url of ['https://drive.google.com.evil.com/u/0/uc','http://drive.google.com/u/0/uc','https://drive.google.com:444/u/0/uc','https://user@drive.google.com/u/0/uc'])assert(!p.allowedFrame(url,'https://chat.google.com/app'),url);
// Google login auxiliary frames and storage permissions remain scoped.
const portal='https://cc.exprescredito.com/workbench';
const account='https://accounts.google.com/v3/signin/challenge/pwd';
const aux='https://accounts.youtube.com/accounts/CheckConnection';
for(const u of [aux,'https://www.google.com/accounts/CheckCookie']){
 assert(p.allowedFrame(u,portal));assert(!p.allowed(u));assert(!p.allowedFrame(u,'https://evil.com'));
 assert(p.allowedAuthPopup(u,account,portal));assert(!p.allowedAuthPopup(u,portal,portal));assert(!p.allowedAuthPopup(u,account,'https://evil.com'));
}
for(const u of ['https://www.youtube.com/watch?v=x','https://accounts.youtube.com/','https://www.google.com/search?q=x','https://accounts.youtube.com.evil.com/accounts/CheckConnection','http://accounts.youtube.com/accounts/CheckConnection']){
 assert(!p.allowedAuthPopup(u,account,portal));assert(!p.allowedFrame(u,portal));
}
assert(p.allowedStorageAccess('storage-access',account,portal,false));
assert(p.allowedStorageAccess('storage-access','https://drive.google.com','https://chat.google.com/app',false));
assert(!p.allowedStorageAccess('storage-access','https://drive.google.com',portal,false));
assert(!p.allowedStorageAccess('storage-access',account,'https://evil.com',false));
assert(!p.allowedStorageAccess('storage-access',account,portal,true));
assert(!p.allowedStorageAccess('storage-access',account,portal,undefined));
assert(!p.allowedStorageAccess('storage-access','https://accounts.google.com.evil.com',portal,false));
assert(!p.allowedStorageAccess('storage-access',account,portal,false,'https://evil.com'));
assert(!p.allowedStorageAccess('media',account,portal,false));
// Catalog families are supported inside authorized Chat/Gmail only.
const chat='https://chat.google.com/app',mail='https://mail.google.com/mail/u/0/';
const catalog=['https://mail-attachment.googleusercontent.com/a','https://drive.usercontent.google.com/a','https://drive-data-export-eu.usercontent.google.com/a','https://abc.c.docs.google.com/a','https://docs.google.com/gview','https://signaler-pa.clients6.google.com/a','https://9.client-channel.google.com/a','https://lh9.google.com/a','https://foo.googleapis.com/a','https://foo.gstatic.com/a','https://foo.gvt1.com/a','https://foo.gvt2.com/a','https://foo.googledrive.com/a','https://foo.usercontent.goog/a','https://slides.google.com/a','https://sheets.google.com/a','https://www.google.com/_/viewer/a','https://accounts.youtube.com/accounts/CheckConnection'];
for(const url of catalog){assert(p.workspaceURL(url),url);assert(p.allowedFrame(url,chat),url);assert(p.allowedFrame(url,mail),url);assert(!p.allowed(url),url);}
for(const url of ['https://googleusercontent.com.evil.com/a','https://evilgoogleapis.com/a','https://www.youtube.com/watch?v=x','https://www.google.com/search?q=x','http://drive.google.com/a','https://foo.gstatic.com:444/a','https://user@drive.google.com/a','file:///etc/passwd','data:text/html,abc'])assert(!p.allowedFrame(url,chat),url);
const pdf='chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/index.html';
assert(p.allowedFrame(pdf,chat));assert(!p.allowed(pdf));assert(!p.allowedFrame(pdf,portal));assert(!p.allowedFrame('chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/index.html',chat));
assert(p.pdfResource('chrome://resources/js/a.js',chat,pdf));assert(!p.pdfResource('chrome://resources/js/a.js',chat,chat));assert(!p.pdfResource('chrome://settings/',chat,pdf));assert(!p.pdfResource(pdf,portal,pdf));
assert(p.allowedFrame('data:image/png;base64,AAAA',chat));assert(!p.allowedFrame('data:image/svg+xml,<svg/>',chat));
assert(p.allowedStorageAccess('top-level-storage-access',mail,mail,true));
assert(!p.allowedStorageAccess('top-level-storage-access',portal,portal,true));
assert(!p.allowedStorageAccess('top-level-storage-access','https://evil.com',mail,true));
assert(p.allowedStorageAccess('storage-access','https://drive.usercontent.google.com',mail,false));
const preview='https://drive.google.com/file/d/abc/view';
assert(p.workspacePopup(preview,chat));assert(p.workspacePopup('https://drive.usercontent.google.com/a',chat,preview));
assert(!p.workspacePopup('https://drive.google.com/drive/my-drive',chat,preview));assert(!p.workspacePopup(preview,portal));assert(!p.workspacePopup('https://evil.com/a',chat,preview));
assert.equal(p.popupFrameContext(preview,chat),chat);
// Regional OAuth redirect, scoped to an existing authorized Google popup.
const regional='https://accounts.google.com.co/signin/continue';
const projection='https://chanelproyecciones.space/';
assert(!p.allowed(regional));
assert(p.allowedAuthPopup(regional,account,projection));
assert(p.allowedAuthPopup(regional,regional,projection));
assert(p.allowedAuthPopup(aux,regional,projection));
assert(!p.allowedAuthPopup(regional,projection,projection));
assert(!p.allowedAuthPopup(regional,account,'https://evil.com/'));
assert(!p.allowedFrame(regional,projection));
assert(p.allowedFrame(regional,account));
assert(p.allowedFrame('about:blank',regional));
assert(p.allowedFrame('https://ssl.gstatic.com/a',regional));
assert(!p.allowedFrame('https://evil.com/',regional));
for(const u of ['http://accounts.google.com.co/','https://accounts.google.com.co:444/','https://user@accounts.google.com.co/','https://accounts.google.com.co.evil.com/','https://www.google.com.co/','https://accounts.google.com.mx/']){
 assert(!p.allowedAuthPopup(u,account,projection),u);assert(!p.allowedFrame(u,regional),u);
}
const previousPolicy=p.getConfig();
p.apply({...previousPolicy,domains:previousPolicy.domains.filter(d=>d!=='accounts.google.com')});
assert(!p.allowedAuthPopup(regional,account,projection));assert(!p.allowedAuthPopup(regional,regional,projection));assert(!p.allowedFrame(regional,regional));
p.apply(previousPolicy);
// Account session propagation, without allowing general YouTube navigation.
const setsid='https://accounts.youtube.com/accounts/SetSID';
assert(p.allowedAuthPopup(setsid,account,projection));assert(p.allowedAuthPopup(setsid,setsid,projection));assert(p.allowedFrame(setsid,account));assert(!p.allowed(setsid));assert(!p.allowedFrame(setsid,projection));assert(!p.allowedAuthPopup(setsid,projection,projection));assert(!p.allowedAuthPopup(setsid,account,'https://evil.com/'));
for(const url of ['https://www.youtube.com/watch?v=x','https://accounts.youtube.com/','https://accounts.youtube.com.evil.com/accounts/SetSID','https://accounts.youtube.com:444/accounts/SetSID','http://accounts.youtube.com/accounts/SetSID'])assert(!p.allowedAuthPopup(url,account,projection),url);
// The same exact account-only transitions work in the primary Gmail tab.
for(const url of [regional,setsid,aux]){
 assert(p.allowedAuthTransition(url,account),url);
 assert(!p.allowed(url),url);
 assert(!p.allowedAuthTransition(url,projection),url);
 assert(!p.allowedAuthTransition(url,'https://evil.com/'),url);
}
for(const url of ['https://youtube.com/','https://www.youtube.com/watch?v=x','https://youtu.be/x','https://m.youtube.com/','https://accounts.youtube.com/','https://www.google.com/search?q=x','https://accounts.youtube.com.evil.com/accounts/SetSID'])assert(!p.allowedAuthTransition(url,account),url);
p.apply({...previousPolicy,domains:previousPolicy.domains.filter(d=>d!=='accounts.google.com')});
assert(!p.allowedAuthTransition(setsid,account));p.apply(previousPolicy);
assert(p.allowedFrame('https://ssl.gstatic.com/a','https://www.google.com/accounts/CheckCookie'));
assert(p.allowedStorageAccess('storage-access','https://accounts.google.com','https://accounts.youtube.com/accounts/SetSID',false,'https://accounts.youtube.com'));
assert(p.allowedStorageAccess('storage-access','https://accounts.youtube.com',account,false));
assert(!p.allowedStorageAccess('storage-access','https://www.youtube.com',account,false));
assert(!p.allowedStorageAccess('storage-access','https://accounts.youtube.com',portal,false));
assert(!p.allowedStorageAccess('storage-access','https://accounts.youtube.com',account,true));
assert(!p.allowedStorageAccess('storage-access','https://accounts.youtube.com',account,false,'https://evil.com'));
// Workspace permissions do not relax OAuth, third-party frames or clipboard reads.
const wsOrigin='https://mail.google.com', wsPage=wsOrigin+'/mail/u/0/';
for(const permission of ['notifications','persistent-storage','clipboard-sanitized-write']){
 assert(p.workspacePermission(permission,wsOrigin,wsPage,{isMainFrame:true}));
 assert(!p.workspacePermission(permission,wsOrigin,wsPage,{isMainFrame:false}));
 assert(!p.workspacePermission(permission,'https://evil.com',wsPage,{isMainFrame:true}));
 assert(!p.workspacePermission(permission,wsOrigin,portal,{isMainFrame:true}));
 assert(!p.workspacePermission(permission,wsOrigin,wsPage,{isMainFrame:true,embeddingOrigin:'https://evil.com'}));
}
assert(!p.workspacePermission('clipboard-read',wsOrigin,wsPage,{isMainFrame:true}));
assert(!p.workspacePermission('media',wsOrigin,wsPage,{isMainFrame:true}));
p.apply({...previousPolicy,media:true});
assert(p.workspacePermission('media',wsOrigin,wsPage,{isMainFrame:true,mediaTypes:['audio','video']}));
assert(!p.workspacePermission('media',wsOrigin,wsPage,{isMainFrame:true,mediaTypes:['unknown']}));
assert(!p.workspacePermission('media',portal,portal,{isMainFrame:true}));p.apply(previousPolicy);
// Clipboard writes are scoped to same-origin authorized work pages.
for(const host of ['cc.exprescredito.com','cc.cashimax.com','cc.rapikredito.com']){
 const origin='https://'+host, page=origin+'/workbench/detail';
 assert(p.allowedClipboardWrite('clipboard-sanitized-write',origin,page,{isMainFrame:true}));
 assert(p.allowedClipboardWrite('clipboard-sanitized-write',page,page,{isMainFrame:false,embeddingOrigin:origin}));
 for(const permission of ['clipboard-read','deprecated-sync-clipboard-read','clipboard-write','media'])assert(!p.allowedClipboardWrite(permission,origin,page));
 for(const bad of ['https://evil.com','https://'+host+'.evil.com','http://'+host,'https://'+host+':444','https://user@'+host,''])assert(!p.allowedClipboardWrite('clipboard-sanitized-write',bad,page));
 assert(!p.allowedClipboardWrite('clipboard-sanitized-write',origin,'https://mail.google.com/'));
 assert(!p.allowedClipboardWrite('clipboard-sanitized-write',origin,page,{embeddingOrigin:'https://evil.com'}));
 assert(!p.allowedClipboardWrite('clipboard-sanitized-write',origin,page,{requestingUrl:'https://evil.com'}));
}
assert(!p.allowedClipboardWrite('clipboard-sanitized-write','https://mail.google.com','https://mail.google.com/'));
p.apply({domains:['cc.exprescredito.com/workbench/'],screenshots:true,downloads:false,media:false});
assert(p.allowedClipboardWrite('clipboard-sanitized-write','https://cc.exprescredito.com','https://cc.exprescredito.com/workbench/detail'));
assert(!p.allowedClipboardWrite('clipboard-sanitized-write','https://cc.exprescredito.com','https://cc.exprescredito.com/other'));
assert(!p.allowedClipboardWrite('clipboard-sanitized-write','https://cc.cashimax.com','https://cc.cashimax.com/workbench/'));
p.apply({domains:['example.com/path/'],screenshots:true,downloads:false,media:false});assert(p.allowed('https://example.com/path/a'));assert(!p.allowed('https://example.com/pathology'));assert(!p.allowed('https://cc.cashimax.com'));assert.throws(()=>p.validate({domains:['*.example.com']}));console.log('Pruebas de política correctas');

assert(p.workspaceDownload('https://chat.google.com/u/1/api/get_attachment_url?url_type=DOWNLOAD_URL&attachment_token=test'));assert(p.workspaceDownload('https://drive.usercontent.google.com/download?id=test'));assert(!p.workspaceDownload('https://chat.google.com.evil.test/u/1/api/get_attachment_url?url_type=DOWNLOAD_URL'));assert(!p.workspaceDownload('https://chat.google.com/u/1/api/get_attachment_url?url_type=THUMBNAIL_URL'));

p.apply(p.defaultConfig);assert(p.allowed('https://chatgpt.com/'));assert(p.allowed('https://auth.openai.com/'));assert(p.allowedFrame('https://challenges.cloudflare.com/turnstile/v0/','https://chatgpt.com/'));assert(!p.allowed('https://challenges.cloudflare.com/'));assert(!p.allowedFrame('https://challenges.cloudflare.com/turnstile/v0/','https://cc.cashimax.com/'));assert(!p.allowed('https://chatgpt.com.evil.test/'));assert(!p.allowed('https://www.youtube.com/'));

 // Meet resource frames stay scoped to an authorized Meet page.
 {
 const previous=p.getConfig(), meet='https://meet.google.com/abc-defg-hij';
 p.apply({...p.defaultConfig,media:true,domains:[...p.defaultConfig.domains,'stream.meet.google.com']});
 const resources=['https://meetings.googleapis.com/a','https://hangouts.googleapis.com/a','https://apps.google.com/a','https://clients6.google.com/a','https://signaler-pa.clients6.google.com/a','https://fonts.gstatic.com/a','https://lh3.googleusercontent.com/a','https://www.google.com/tools/feedback','https://feedback.googleusercontent.com/resources/a','https://play.google.com/log','https://www.googleapis.com/a'];
 for(const url of resources){assert(p.allowedFrame(url,meet),url);assert(!p.allowed(url),url);assert(!p.allowedFrame(url,'https://cc.exprescredito.com/'),url);}
 for(const url of ['https://evil.com/','https://meetings.googleapis.com.evil.com/','https://www.google.com/search?q=x','https://www.youtube.com/','http://meetings.googleapis.com/a','https://meetings.googleapis.com:444/a'])assert(!p.allowedFrame(url,meet),url);
 assert(p.allowed('https://stream.meet.google.com/'));
 assert(p.workspacePermission('media','https://meet.google.com',meet,{isMainFrame:true,mediaTypes:['audio']}));
 assert(!p.workspacePermission('media','https://evil.com',meet,{isMainFrame:true,mediaTypes:['audio']}));
 assert(!p.workspacePermission('media','https://meet.google.com',meet,{isMainFrame:false,mediaTypes:['audio']}));
 p.apply({...p.getConfig(),media:false});assert(!p.workspacePermission('media','https://meet.google.com',meet,{isMainFrame:true,mediaTypes:['audio']}));
 p.apply(previous);
 }

 // Chanel Proyecciones may copy text, never read the clipboard.
 {
 const previous=p.getConfig();
 p.apply({...p.defaultConfig,domains:[...p.defaultConfig.domains,'www.chanelproyecciones.space']});
 for(const host of ['chanelproyecciones.space','www.chanelproyecciones.space']){
  const origin='https://'+host, page=origin+'/';
  assert(p.allowedClipboardWrite('clipboard-sanitized-write',origin,page,{isMainFrame:true}));
  assert(p.allowedClipboardWrite('clipboard-sanitized-write',page,page,{requestingUrl:page,embeddingOrigin:origin}));
  for(const permission of ['clipboard-read','clipboard-write','deprecated-sync-clipboard-read'])assert(!p.allowedClipboardWrite(permission,origin,page));
  for(const requester of ['https://evil.com','https://'+host+'.evil.com','http://'+host,'https://'+host+':444'])assert(!p.allowedClipboardWrite('clipboard-sanitized-write',requester,page));
  assert(!p.allowedClipboardWrite('clipboard-sanitized-write',origin,page,{embeddingOrigin:'https://evil.com'}));
 }
 p.apply({...p.getConfig(),domains:p.getConfig().domains.filter(d=>d!=='chanelproyecciones.space')});
 assert(!p.allowedClipboardWrite('clipboard-sanitized-write','https://chanelproyecciones.space','https://chanelproyecciones.space/'));
 p.apply(previous);
 }
