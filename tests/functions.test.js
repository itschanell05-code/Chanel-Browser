'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const f=require('../app/functions/registry');
assert.equal(f.cleanPrefs(null).dock,true);
assert.deepEqual(f.cleanPrefs({dock:false,never:['https://cc.cashimax.com','https://outside.invalid','https://cc.cashimax.com']}),{powerText:false,shortcuts:[{key:'nn',text:'no contesta'}],dock:false,references:false,workPlan:false,never:['https://cc.cashimax.com']});
for(const host of f.hosts){assert.equal(f.supported('https://'+host+'/work'),true);assert.equal(f.supported('https://'+host+'.outside.invalid'),false);assert.equal(f.supported('http://'+host),false);}
assert.equal(f.supported('https://mail.google.com/'),false);
assert.equal(f.supported('https://cc.cashimax.com:444'),false);
const dock=fs.readFileSync(path.join(__dirname,'../app/functions/dock.js'),'utf8');assert.ok(dock.includes('window.ChanelDock'));assert.ok(dock.includes('destroy()'));assert.ok(dock.includes('cc.rapikredito.com'));assert.ok(!dock.includes('require('));console.log('Funciones: Dock original, dominios exactos y activación predeterminada OK');

assert.equal(f.cleanPrefs(null).references,false);assert.equal(f.cleanPrefs({references:true}).references,true);assert.equal(f.cleanPrefs({references:'true'}).references,false);
const {createReferenceCopy,matches}=require('../app/functions/references');
async function verifyTransaction(){
 let clip='original';const copy=createReferenceCopy({readText:async()=>clip,writeText:async v=>{await Promise.resolve();clip=v;}}),owner={},other={};const rows=[{name:'Titular',mask:'555****23'},{name:'Primera referencia',mask:'666****56'}];
 assert((await copy.run(owner,'begin',{rows:[...rows,rows[1]]})).error);
 let {ticket}=await copy.run(owner,'begin',{rows});assert(ticket);
 assert((await copy.run(other,'prepare',{ticket,index:0})).error);
 assert((await copy.run(owner,'prepare',{ticket,index:0})).ok);
 assert.equal((await copy.run(owner,'poll',{ticket,index:0})).reason,'unchanged');
 clip='5550000123';assert((await copy.run(owner,'poll',{ticket,index:0})).ok);
 assert((await copy.run(owner,'prepare',{ticket,index:1})).ok);
 clip='6660000456';assert((await copy.run(owner,'poll',{ticket,index:1})).ok);
 assert((await copy.run(owner,'finish',{ticket})).ok);assert.equal(clip,'526660000456\tPrimera referencia\tTitular\t5550000123');
 assert(!matches('5550000123','**********'));
 ({ticket}=await copy.run(owner,'begin',{rows}));await copy.run(owner,'prepare',{ticket,index:0});await copy.cancelOwner(owner);assert.equal(clip,'526660000456\tPrimera referencia\tTitular\t5550000123');
 ({ticket}=await copy.run(owner,'begin',{rows}));assert((await copy.run(owner,'prepare',{ticket,index:0},()=>false)).disabled);
 console.log('Electron 44+: portapapeles asincrono, dos filas, TSV y cancelacion OK');
}
const main=fs.readFileSync(path.join(__dirname,'../app/main.js'),'utf8'),pre=fs.readFileSync(path.join(__dirname,'../app/password-preload.js'),'utf8');assert(main.includes("extensionPins.verifyPin('references',value.pin"));assert(pre.includes('.slice(0,2)'));assert(pre.includes('!e.isTrusted'));assert(!pre.includes('navigator.clipboard.readText'));console.log('Copiar referencias: una fila, activación local, portapapeles aislado y cancelación OK');

assert(pre.includes("ipcRenderer.on('ne:reference-state'"));assert(pre.includes("document.addEventListener('click',onReferenceClick)"));assert(pre.includes("document.removeEventListener('click',onReferenceClick)"));assert(!pre.includes('rows[0].cells[3]?.contains(e.target)'));assert(!pre.includes('document.hasFocus()'));assert(main.includes('applyDock(w);applyReferences(w,t===current())'));console.log('Referencias: ciclo de activación en páginas abiertas y navegación, restaurado clic original');

const vm=require('node:vm');
async function verifyPortal(host){
 const messages=[],listeners=new Map(),ipc=new Map(),clicks=[0,0,0];let clipboardText='previous';
 const engine=createReferenceCopy({readText:async()=>clipboardText,writeText:async v=>{await Promise.resolve();clipboardText=v;}}),localOwner={};
 const values=['5550000123','6660000456','7770000789'],names=['Titular','Primera referencia','Segunda referencia'];
 const makeRows=()=>values.map((value,i)=>({getAttribute:()=>String(i),cells:[{textContent:value.slice(0,3)+'****'+value.slice(-2),querySelector:()=>null},{textContent:'Contacto'},{textContent:'Relación'},{textContent:names[i]}],querySelector:()=>({isConnected:true,disabled:false,getAttribute:()=>null,click:()=>{clicks[i]++;clipboardText=value;currentRows=makeRows();}}),querySelectorAll:()=>[{isConnected:true,disabled:false,getAttribute:()=>null,click:()=>{clicks[i]++;clipboardText=value;currentRows=makeRows();}}]}));
 let currentRows=makeRows();
 const table={querySelectorAll:()=>currentRows};
 const wrapper={isConnected:true,querySelector:()=>table,querySelectorAll:()=>['Nombre','Tipo de teléfono','Relación con el contacto'].map(textContent=>({textContent}))};
 const target={closest:s=>s==='.vxe-table--render-wrapper'?wrapper:null};
 const doc={hidden:false,querySelectorAll:()=>[wrapper],body:{append(n){n.isConnected=true;}},createElement:()=>({style:{},set textContent(s){messages.push(s);},remove(){this.isConnected=false;}}),addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
 const renderer={on:(name,fn)=>ipc.set(name,fn),invoke:async(_channel,cmd,v)=>engine.run(localOwner,cmd,v)};
 const ctx={process:{isMainFrame:true},location:{origin:'https://'+host,href:'https://'+host+'/workbench'},document:doc,ipcRenderer:renderer,setTimeout:(fn,ms)=>{if(ms===120)queueMicrotask(fn);return 1;},clearTimeout:()=>{}};
 let gestures=0;ctx.webFrame={executeJavaScriptInIsolatedWorld:async(world,scripts,gesture)=>{assert.equal(world,1003);assert.equal(gesture,true);gestures++;return vm.runInNewContext(scripts[0].code,ctx);}};
 vm.runInNewContext(pre.slice(pre.indexOf('/* Local isolated preload')),ctx);
 const toggle=ipc.get('ne:reference-state');assert(toggle);assert(!listeners.has('click'));toggle(null,{enabled:true,announce:true});assert(listeners.has('click'));assert(messages.some(s=>s.includes('activado')));
 const event={target,isTrusted:true,button:0};await listeners.get('click')({...event,isTrusted:false});assert.deepEqual(clicks,[0,0,0]);
 await listeners.get('click')(event);assert.deepEqual(clicks,[1,1,0]);assert.equal(gestures,2);assert.equal(clipboardText,'526660000456\tPrimera referencia\tTitular\t5550000123');assert(messages.some(s=>s.includes('1 referencia copiada')));
 toggle(null,{enabled:false});assert(!listeners.has('click'));
}
(async()=>{await verifyTransaction();for(const host of f.hosts)await verifyPortal(host);console.log('Referencias: activación, clic de tabla, renderizado dinámico, copia única y desactivación en tres portales simulados OK');})().catch(e=>{console.error(e);process.exitCode=1;});

assert(matches('5550000123','555****23'));assert(matches('6660000456','666****56'));assert(!matches('6660000456','555****23'));assert(pre.includes('executeJavaScriptInIsolatedWorld(1003,[{code}],true)'));

assert.equal(f.cleanPrefs(null).powerText,false);assert.deepEqual(f.cleanShortcuts([{key:'NN',text:' no contesta '},{key:'nn',text:'duplicado'},{key:'bad key',text:'x'}]),[{key:'nn',text:'no contesta'}]);assert.deepEqual(f.cleanPrefs({shortcuts:[]}).shortcuts,[]);
assert(pre.includes("ipcRenderer.on('ne:power-text'"));assert(pre.includes("e.inputType!=='insertText'"));assert(pre.includes("field.setRangeText"));assert(pre.includes("input[type=\"password\"]"));assert(main.includes("lastShellSig!==sig"));assert(main.includes("visible&&t.lastBounds"));assert(dock.includes("clearTimeout(syncTimer)"));

function testPowerText(host){
 const listeners=new Map(),ipc=new Map();
 class TextField{
  constructor(value,type='text'){this.value=value;this.type=type;this.selectionStart=this.selectionEnd=value.length;this.maxLength=-1;this.events=0;}
  closest(){return null;}getAttribute(){return null;}
  setRangeText(text,start,end){this.value=this.value.slice(0,start)+text+this.value.slice(end);this.selectionStart=this.selectionEnd=start+text.length;}
  dispatchEvent(){this.events++;}
 }
 class Textarea extends TextField{}
 const doc={hidden:false,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
 vm.runInNewContext(pre.slice(pre.indexOf('/* Power Text:')),{process:{isMainFrame:true},location:{origin:'https://'+host},document:doc,ipcRenderer:{on:(n,fn)=>ipc.set(n,fn)},HTMLInputElement:TextField,HTMLTextAreaElement:Textarea,InputEvent:class{}});
 const toggle=ipc.get('ne:power-text');assert(toggle);assert(!listeners.has('input'));
 toggle(null,{enabled:true,shortcuts:[{key:'nn',text:'no contesta'},{key:'pp',text:'promesa de pago'}]});
 const handler=listeners.get('input');assert(handler);
 const fire=(field,extra={})=>handler({target:field,isTrusted:true,isComposing:false,inputType:'insertText',data:'n',...extra});
 let field=new Textarea('Resultado: n');fire(field);assert.equal(field.value,'Resultado: n');assert.equal(field.events,0);
 field.value+='n';field.selectionStart=field.selectionEnd=field.value.length;fire(field);assert.equal(field.value,'Resultado: no contesta');assert.equal(field.events,1);
 field=new TextField('NN');fire(field,{data:'N'});assert.equal(field.value,'no contesta');
 field=new Textarea('anterior nn final');field.selectionStart=field.selectionEnd=11;fire(field);assert.equal(field.value,'anterior no contesta final');
 field=new TextField('ann');fire(field);assert.equal(field.value,'ann');
 field=new TextField('x'.repeat(50)+'nn');fire(field);assert.equal(field.value,'x'.repeat(50)+'nn');
 field=new TextField('nn','password');fire(field);assert.equal(field.value,'nn');
 field=new TextField('nn');field.name='username';fire(field);assert.equal(field.value,'nn');
 field=new Textarea('nn');fire(field,{isComposing:true});assert.equal(field.value,'nn');
 fire(field,{isTrusted:false});assert.equal(field.value,'nn');
 fire(field,{inputType:'insertFromPaste'});assert.equal(field.value,'nn');
 fire(field,{data:' '});assert.equal(field.value,'nn');
 field.maxLength=4;fire(field);assert.equal(field.value,'nn');
 field=new Textarea('pp');fire(field,{data:'p'});assert.equal(field.value,'promesa de pago');
 toggle(null,{enabled:false});assert(!listeners.has('input'));
 toggle(null,{enabled:true,shortcuts:[{key:'nn',text:'nuevo texto'}]});field=new Textarea('nn');listeners.get('input')({target:field,isTrusted:true,inputType:'insertText',data:'n'});assert.equal(field.value,'nuevo texto');
}
for(const host of f.hosts)testPowerText(host);
console.log('Power Text: expansión local, edición, protección de campos, sin expansión al pegar y tres portales simulados OK');
