const assert=require('node:assert/strict'),p=require('./app/policy');
for(const host of ['https://cc.exprescredito.com','https://cc.cashimax.com','https://cc.rapikredito.com','https://accounts.google.com','https://www.gob.mx/curp/','https://www.banxico.org.mx/cep/'])assert(p.allowed(host),host);
for(const host of ['http://cc.exprescredito.com','https://cc.exprescredito.com.evil.com','https://evil.com/?cc.exprescredito.com','https://www.gob.mx/otro','https://www.banxico.org.mx/otro','https://user@cc.exprescredito.com','javascript:alert(1)','file:///c:/','https://cc.exprescredito.com:444'])assert(!p.allowed(host),host);
assert(p.allowedFrame('https://www.google.com/recaptcha/api2/anchor'));assert(!p.allowed('https://www.google.com/recaptcha/api2/anchor'));
p.apply({domains:[...p.defaultConfig.domains,'chat.google.com'],screenshots:true,downloads:true,media:false});
for(const u of ['https://lh3.googleusercontent.com/a','https://chat.googleusercontent.com/attachment','https://mail-attachment.google.com/a','https://drive.google.com/file/d/abc/preview','https://ogs.google.com/widget']){assert(p.allowedFrame(u,'https://chat.google.com/app'),u);assert(!p.allowed(u),u);assert(!p.allowedFrame(u,'https://cc.exprescredito.com/workbench'),u);}
assert(p.allowedFrame('about:srcdoc','https://chat.google.com/app'));assert(!p.allowed('about:srcdoc'));assert(!p.allowedFrame('about:srcdoc','https://evil.com'));
for(const u of ['https://chat.googleusercontent.com.evil.com/a','http://lh3.googleusercontent.com/a','https://lh3.googleusercontent.com:444/a','https://drive.google.com/drive/my-drive','https://www.google.com/search?q=test'])assert(!p.allowedFrame(u,'https://chat.google.com/app'),u);
for(const u of ['https://abc-123-atari-xyz.googleusercontent.com/view','https://lh3.googleusercontent.com/chat_attachment/sample','https://drive.google.com/file/d/abc/view','https://docs.google.com/viewerng/viewer','blob:https://chat.google.com/123','blob:https://lh3.googleusercontent.com/123']){assert(p.allowedFrame(u,'https://chat.google.com/app'),u);assert(!p.allowed(u),u);assert(!p.allowedFrame(u,'https://cc.exprescredito.com/workbench'),u);}
for(const u of ['blob:https://evil.com/123','blob:null/123','blob:https://chat.google.com.evil.com/123','https://googleusercontent.com.evil.com/a','https://drive.google.com/drive/my-drive'])assert(!p.allowedFrame(u,'https://chat.google.com/app'),u);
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
 assert(!p.allowedFrame('https://drive.google.com'+path,'https://chat.google.com/app'),path);
}
for(const url of ['https://drive.google.com.evil.com/u/0/uc','http://drive.google.com/u/0/uc','https://drive.google.com:444/u/0/uc','https://user@drive.google.com/u/0/uc'])assert(!p.allowedFrame(url,'https://chat.google.com/app'),url);
p.apply({domains:['example.com/path/'],screenshots:true,downloads:false,media:false});assert(p.allowed('https://example.com/path/a'));assert(!p.allowed('https://example.com/pathology'));assert(!p.allowed('https://cc.cashimax.com'));assert.throws(()=>p.validate({domains:['*.example.com']}));console.log('Pruebas de política correctas');
