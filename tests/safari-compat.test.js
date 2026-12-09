'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {isWhatsApp,whatsappUA,bindUA}=require('../app/whatsapp-compat');
const native='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chanel/0.5.8 Chrome/156.0.8078.129 Electron/45.6.1 Safari/537.36';
const clean=whatsappUA(native,'156.0.8078.129');assert.equal(clean,'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.129 Safari/537.36');assert.equal(whatsappUA(native,'bad'),native);
assert(isWhatsApp('https://web.whatsapp.com/'));for(const url of ['https://web.whatsapp.com.evil.test/','https://web.whatsapp.com:444/','http://web.whatsapp.com/','https://user@web.whatsapp.com/','https://accounts.google.com/'])assert(!isWhatsApp(url));
let current=native;const route=bindUA({getUserAgent:()=>current,setUserAgent:v=>current=v},native,'156.0.8078.129');route('https://web.whatsapp.com/');assert.equal(current,clean);route('https://accounts.google.com/');assert.equal(current,native);route('https://web.whatsapp.com/');route('https://mail.google.com/');assert.equal(current,native);
const read=n=>fs.readFileSync(path.join(__dirname,'../app',n),'utf8'),html=read('index.html'),js=read('renderer.js'),css=read('style.css');
for(const id of ['widgets','widgetCalendar','widgetProfile','widgetTabs','widgetFavorites','widgetUpdates'])assert(html.includes('id="'+id+'"'));
assert(js.includes('siteKind(tab.url)'));assert(!js.includes("tab.pinned?'◆':'◈'"));assert(css.includes('.widget-grid'));assert(css.includes('.tab-icon'));assert(read('main.js').includes('a.showWidgets=x.showWidgets!==false'));console.log('Safari widgets, tab icons and WhatsApp-only user agent: OK');

assert(html.indexOf('class="mac-menubar"')<html.indexOf('class="toolbar"'));assert.equal((html.match(/id="functions"/g)||[]).length,1);assert(js.includes("['functions','functions']"));assert(js.includes("functions:'M4 4"));assert(!css.includes('#functions,.toolbar .action-capsule #admin'));assert(css.includes('.toolbar .action-capsule #functions{display:grid'));assert(css.includes('header{height:100px;display:flex'));assert(css.includes('.finding header{height:142px}'));console.log('Toolbar: separate menu, restored Functions SVG, stable native geometry');
