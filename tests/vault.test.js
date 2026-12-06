'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createVault}=require('../app/vault');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-vault-'));let file=path.join(root,'principal.dat'),clip='';
const safeStorage={isEncryptionAvailable:()=>true,encryptString:x=>Buffer.from(x),decryptString:x=>x.toString()};
const clipboard={readText:()=>clip,writeText:v=>clip=v,clear:()=>clip=''};
const v=createVault({safeStorage,clipboard,file:()=>file,allowOrigin:u=>new URL(u).hostname==='example.com'});
try{v.unlock('clave-maestra-de-prueba');v.add({url:'https://example.com/',username:'test@example.invalid',password:'solo-prueba-123'});assert.equal(v.state().items.length,1);assert.ok(!fs.readFileSync(file).includes(Buffer.from('solo-prueba-123')));assert.throws(()=>v.add({url:'https://other.invalid',username:'x',password:'x'}));const id=v.state().items[0].id;assert.equal(v.forOrigin(id,'https://example.com').password,'solo-prueba-123');assert.throws(()=>v.forOrigin(id,'https://other.invalid'));v.copy(id);assert.equal(clip,'solo-prueba-123');v.lock();assert.equal(clip,'');assert.throws(()=>v.unlock('clave-equivocada'));v.unlock('clave-maestra-de-prueba');assert.equal(v.state().items.length,1);file=path.join(root,'otro.dat');v.unlock('otra-clave-maestra');assert.equal(v.state().items.length,0);v.erase();assert.equal(fs.existsSync(file),false);console.log('Bóveda: cifrado, clave, aislamiento y borrado OK (adaptador Windows simulado)');}finally{v.lock();fs.rmSync(root,{recursive:true,force:true});}
