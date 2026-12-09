'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const f=require('../app/functions/registry');
assert.equal(f.cleanPrefs(null).dock,true);
assert.deepEqual(f.cleanPrefs({dock:false,never:['https://cc.cashimax.com','https://outside.invalid','https://cc.cashimax.com']}),{dock:false,references:false,never:['https://cc.cashimax.com']});
for(const host of f.hosts){assert.equal(f.supported('https://'+host+'/work'),true);assert.equal(f.supported('https://'+host+'.outside.invalid'),false);assert.equal(f.supported('http://'+host),false);}
assert.equal(f.supported('https://mail.google.com/'),false);
assert.equal(f.supported('https://cc.cashimax.com:444'),false);
const dock=fs.readFileSync(path.join(__dirname,'../app/functions/dock.js'),'utf8');assert.ok(dock.includes('window.ChanelDock'));assert.ok(dock.includes('destroy()'));assert.ok(dock.includes('cc.rapikredito.com'));assert.ok(!dock.includes('require('));console.log('Funciones: Dock original, dominios exactos y activación predeterminada OK');

assert.equal(f.cleanPrefs(null).references,false);assert.equal(f.cleanPrefs({references:true}).references,true);assert.equal(f.cleanPrefs({references:'true'}).references,false);
const {createReferenceCopy,matches}=require('../app/functions/references');let clip='original';const copy=createReferenceCopy({readText:()=>clip,writeText:v=>{clip=v;}}),owner={},other={};const rows=[{name:'Titular',mask:'555****123'},{name:'Primera referencia',mask:'666****456'}];
assert(copy.run(owner,'begin',{rows:[...rows,rows[1]]}).error);let {ticket}=copy.run(owner,'begin',{rows});assert(ticket);assert(copy.run(other,'prepare',{ticket,index:0}).error);assert(copy.run(owner,'prepare',{ticket,index:0}).ok);assert(!copy.run(owner,'poll',{ticket,index:0}).ok);clip='5550000123';assert(copy.run(owner,'poll',{ticket,index:0}).ok);assert(copy.run(owner,'prepare',{ticket,index:1}).ok);clip='6660000456';assert(copy.run(owner,'poll',{ticket,index:1}).ok);assert(copy.run(owner,'finish',{ticket}).ok);assert.equal(clip,'526660000456\tPrimera referencia\tTitular\t5550000123');assert(!matches('5550000123','**********'));({ticket}=copy.run(owner,'begin',{rows}));copy.run(owner,'prepare',{ticket,index:0});copy.cancelOwner(owner);assert.equal(clip,'526660000456\tPrimera referencia\tTitular\t5550000123');
const main=fs.readFileSync(path.join(__dirname,'../app/main.js'),'utf8'),pre=fs.readFileSync(path.join(__dirname,'../app/password-preload.js'),'utf8');assert(main.includes("value.pin!=='1973'"));assert(pre.includes('.slice(0,2)'));assert(pre.includes('!e.isTrusted'));assert(!pre.includes('navigator.clipboard.readText'));console.log('Copiar referencias: una fila, activación local, portapapeles aislado y cancelación OK');
