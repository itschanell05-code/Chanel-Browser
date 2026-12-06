'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const f=require('../app/functions/registry');
assert.equal(f.cleanPrefs(null).dock,true);
assert.deepEqual(f.cleanPrefs({dock:false,never:['https://cc.cashimax.com','https://outside.invalid','https://cc.cashimax.com']}),{dock:false,never:['https://cc.cashimax.com']});
for(const host of f.hosts){assert.equal(f.supported('https://'+host+'/work'),true);assert.equal(f.supported('https://'+host+'.outside.invalid'),false);assert.equal(f.supported('http://'+host),false);}
assert.equal(f.supported('https://mail.google.com/'),false);
assert.equal(f.supported('https://cc.cashimax.com:444'),false);
const dock=fs.readFileSync(path.join(__dirname,'../app/functions/dock.js'),'utf8');assert.ok(dock.includes('window.ChanelDock'));assert.ok(dock.includes('destroy()'));assert.ok(dock.includes('cc.rapikredito.com'));assert.ok(!dock.includes('require('));console.log('Funciones: Dock original, dominios exactos y activación predeterminada OK');
