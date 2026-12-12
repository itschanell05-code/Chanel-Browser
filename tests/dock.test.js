'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app/functions/dock.js'),'utf8');
const page=fs.readFileSync(path.join(__dirname,'../app/functions/notice-page.js'),'utf8');
const start=src.indexOf('const notificationSelector='),end=src.indexOf("const style=document.createElement('style');",start);
assert.ok(start>=0&&end>start);
let sources=[],clicks=0,opens=0,closes=0,mounts=0,navigations=0;
const loc={origin:'https://cc.exprescredito.com',pathname:'/workbench',search:'',href:'https://cc.exprescredito.com/workbench',assign(){navigations++;}};
function node(label,count,click){const attrs=new Map([['aria-label',label]]);return {isConnected:true,disabled:false,getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),querySelector:s=>s==='.el-badge__content'?{textContent:count}:null,getClientRects:()=>[{}],closest:()=>null,style:{setProperty(){}},click};}
const app={_context:{}};
const paths=['/js/bootstrap-TargmOM7.js','/jse/index-index-PG-fiLF6.js','/js/notices-modal.vue_vue_type_script_setup_true_lang-BFdAd64c.js','/js/list-DbNCe_cg.js','/js/dictHook-8WcqTP4Z.js'];
const modules={
 [paths[0]]:{'b$':(v,h)=>{if(v){mounts++;v.component.setup();}else closes++;},u:()=>[{}, {open(){opens++;},close(){}}]},
 [paths[1]]:{l:component=>({component,__v_isVNode:true})},
 [paths[2]]:{_:{__name:'notices-modal'}},
 [paths[3]]:{b:async()=>({records:[],total:0})},
 [paths[4]]:{u:()=>({dictTextFunc:x=>x})}
};
const emitted=[];const ctx={URL,URLSearchParams,Date,location:loc,Event:class{constructor(type){this.type=type;}},document:{dispatchEvent:e=>emitted.push(e.type),querySelectorAll:s=>s.includes('Notificaciones')?sources:[],querySelector:s=>s==='#app'?{__vue_app__:app}:null,createElement:()=>({remove(){}}),body:{appendChild(){}},hasFocus:()=>true,hidden:false},performance:{getEntriesByType:()=>[]},getComputedStyle:()=>({visibility:'visible'}),rect:()=>({left:20,top:30}),mark(){},schedule(){},setTimeout:()=>123,clearTimeout(){},console,loadModule:async p=>modules[p]};
vm.createContext(ctx);
const fragment=page.slice(page.indexOf('  const noticeModules='),page.indexOf('  function onOpen()')).replace('const loadNoticeModule=path=>import(new URL(path,location.origin).href);','const loadNoticeModule=loadModule;');
vm.runInContext("(()=>{let bellPending=false,noticeInstance=null,noticeEpoch=0,noticeRoute='',alive=true;function noticeBell(){} function emit(){} function isWorkbench(){return true;}"+fragment+";globalThis.test={openIndependentNotice,clearBellIntent,phraseForStatus,actualRows,collectNewNotices,resetVoiceBaseline};})();",ctx);
vm.runInContext("(()=>{let bell={setAttribute(){},getAttribute(){return ''}},bellBadge={textContent:'',hidden:true},bellStatus={hidden:true},bellPending=false,bellNoticeTimer=0,noticeRoute='',portalCount='',noticeReady=true,alive=true,notificationSources=new Map();"+src.slice(start,end)+";globalThis.dock={isList,openNotifications,updateBell,liveNotification,onNoticeCount,badge:bellBadge};})();",ctx);
(async()=>{
const t=ctx.test;
assert.equal(ctx.dock.isList(),false);
ctx.dock.openNotifications();assert.ok(emitted.includes('chanel-notice-open'));
await t.openIndependentNotice();assert.equal(opens,1);assert.equal(mounts,1);assert.equal(navigations,0);
await t.openIndependentNotice();assert.equal(opens,2);assert.equal(mounts,1);
sources=[node('Notificaciones','99+',()=>clicks++)];
ctx.dock.updateBell();assert.equal(ctx.dock.badge.textContent,'99+');assert.equal(ctx.dock.badge.hidden,false);
ctx.dock.openNotifications();assert.equal(clicks,1);assert.ok(emitted.includes('chanel-notice-close'));t.clearBellIntent();assert.equal(closes,1);
sources.push(node('Notificaciones','6',()=>clicks++));assert.equal(ctx.dock.liveNotification(),null);sources=[];ctx.dock.onNoticeCount({detail:'12'});assert.equal(ctx.dock.badge.textContent,'12');
assert.equal(t.phraseForStatus('Cobranza exitosa'),'Pago Recibido');
assert.equal(t.phraseForStatus('Pendiente de cobranza'),'Pago Recibido');
assert.equal(t.phraseForStatus('Compromiso de pago'),'Recuerda tu compromiso de pago');
assert.equal(t.phraseForStatus('Desconocido'),'');
const r=(id,status,time)=>({noticeId:id,status,noticeTime:time});
const old=r(1,'Cobranza exitosa','2026-12-06T12:00:00Z');
const fresh=r(2,'Pendiente de cobranza','2026-12-06T12:01:00Z');
const pledge=r(3,'Compromiso de pago','2026-12-06T12:02:00Z');
assert.equal(t.actualRows({data:{records:[old],total:1}}).total,1);
assert.equal(t.actualRows({data:{records:[{name:'invalid'}]}}),null);
assert.equal(t.collectNewNotices([old],x=>x).length,0);
assert.equal(JSON.stringify(t.collectNewNotices([fresh,old],x=>x)),JSON.stringify(['Pago Recibido']));
assert.equal(t.collectNewNotices([fresh,old],x=>x).length,0);
assert.equal(JSON.stringify(t.collectNewNotices([pledge,fresh,old],x=>x)),JSON.stringify(['Recuerda tu compromiso de pago']));
assert.equal(t.collectNewNotices([r(4,'Cobranza exitosa','2026-12-06T11:00:00Z')],x=>x).length,0);
assert.ok(src.includes("bell.classList.add('cd3-bell')"));assert.ok(src.includes("group.append(bell)"));assert.ok(src.includes("button('Tipificaciones',glyph('stats'),toggleStats)"));
assert.ok(!page.includes('getEntriesByType'));console.log('Dock: contexto de página independiente, contador, voces y deduplicación OK (DOM simulado)');
})().catch(e=>{console.error(e);process.exitCode=1;});

assert(!src.includes('observer.observe(document.body'));assert(src.includes('observeScopes(h,menu,logo,switches)'));assert(src.includes('recentlyInteracted()'));assert(src.includes('observer.disconnect();clearTimeout(syncTimer)'));assert(src.includes('classes.delete(e)'));
