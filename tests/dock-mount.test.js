'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app/functions/dock.js'),'utf8');
function scenario(host,count,low){
 class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.parentElement=null;this.isConnected=true;this.attrs=new Map();this.textContent='';this.style={getPropertyValue:()=>'',getPropertyPriority:()=>'',setProperty(){},removeProperty(){}};const set=new Set();this.classList={contains:c=>set.has(c),add:(...cs)=>cs.forEach(c=>set.add(c)),remove:(...cs)=>cs.forEach(c=>set.delete(c)),toggle:(c,on)=>on?set.add(c):set.delete(c)};}
  get childElementCount(){return this.children.length;}
  append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n);}}
  prepend(n){n.parentElement=this;this.children.unshift(n);}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  remove(){this.isConnected=false;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
  setAttribute(k,v){this.attrs.set(k,String(v));}getAttribute(k){return this.attrs.get(k)??null;}removeAttribute(k){this.attrs.delete(k);}
  querySelector(){return null;}querySelectorAll(){return [];}matches(s){return s==='button'&&this.tagName==='BUTTON';}
  closest(){return null;}contains(n){return this===n||this.children.some(c=>c.contains?.(n));}getClientRects(){return [{}];}
 }
 const body=new Element('body'),head=new Element('head'),header=new Element('header'),control=new Element(),svg=new Element('svg'),switches=Array.from({length:count},()=>new Element());
 body.append(header,control,...switches);control.append(svg);svg.matches=()=>true;control.querySelector=s=>s==='svg.lucide-minimize-2'?svg:null;
 header.querySelector=s=>['.vben-breadcrumb','button.theme-toggle'].includes(s)?new Element():null;
 const observed=[],events=new Map(),timers=new Map();let timer=0;
 const document={body,head,hidden:false,querySelector:s=>s==='#__vben_main_content'?body:null,querySelectorAll:s=>s==='header.bg-header,header'?[header]:s==='div.flex-center.cursor-pointer.border-l.h-full'?[control]:s==='.workbench-view-mode-switch'?switches:[],createElement:t=>new Element(t),createElementNS:(_ns,t)=>new Element(t),createTextNode:()=>new Element('text'),addEventListener:(n,f)=>events.set(n,f),removeEventListener:n=>events.delete(n),dispatchEvent(){}};
 const window={addEventListener(){},removeEventListener(){}};window.top=window;
 const ctx={chanelWorkStats:()=>({}),window,document,location:{hostname:host,protocol:'https:',pathname:'/workbench',search:''},chanelLow:low,URLSearchParams,Date,Event:class{},MutationObserver:class{observe(n){assert(n instanceof Element);observed.push(n);}disconnect(){}},getComputedStyle:()=>({visibility:'visible'}),setTimeout:fn=>{timers.set(++timer,fn);return timer;},clearTimeout:id=>timers.delete(id),setInterval:fn=>{timers.set(++timer,fn);return timer;},clearInterval:id=>timers.delete(id),requestAnimationFrame:fn=>{timers.set(++timer,fn);return timer;},cancelAnimationFrame:id=>timers.delete(id),console:{info(){},warn(){},debug(){}}};
 vm.runInNewContext(code,ctx);
 assert(window.ChanelDock);assert(header.classList.contains('cd3-dock'),'Dock must actually mount');assert(header.children.some(x=>x.className==='cd3-group'&&x.childElementCount>0),'Dock controls must render');const group=header.children.find(x=>x.className==='cd3-group');assert(group.children.some(x=>x.getAttribute('aria-label')==='Tipificaciones'),'Stats button must mount');assert(group.children.some(x=>x.getAttribute('aria-label')==='Notificaciones'),'Notifications must remain');assert(observed.includes(header));for(const s of switches)assert(observed.includes(s));assert(events.has('chanel-notice-ready'));
 window.ChanelDock.destroy();assert(!header.classList.contains('cd3-dock'));assert(!window.ChanelDock);assert.equal(timers.size,0);
}
for(const host of ['cc.cashimax.com','cc.exprescredito.com','cc.rapikredito.com'])for(const n of [0,1,2])for(const low of [false,true])scenario(host,n,low);
console.log('Dock: full script initialization, 0/1/2 switches, three portals, low and normal profiles, cleanup OK');
