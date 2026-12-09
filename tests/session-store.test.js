'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const s=require('../app/session-store');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-session-'));
const allowed=u=>{try{return ['example.com','accounts.google.com'].includes(new URL(u).hostname);}catch{return false;}};
const adapter={isEncryptionAvailable:()=>true,getSelectedStorageBackend:()=> 'test',encryptString:x=>Buffer.from(x).map(v=>v^123),decryptString:b=>Buffer.from(b).map(v=>v^123).toString()};
try{
 const a=path.join(root,'a','session.dat'),b=path.join(root,'b','session.dat'),windows=path.join(root,'open.json'),groups=[{id:'g1'}];
 const snap={active:1,tabs:[{url:'https://example.com/one',pinned:true,group:'g1',zoom:125},{url:'https://example.com/two',zoom:90},{url:'https://accounts.google.com/signin?code=secret'},{url:'https://blocked.invalid/'},{url:'https://example.com/?access_token=secret'}]};
 assert.equal(s.saveSession(a,adapter,snap,allowed,groups),true);
 assert.ok(!fs.readFileSync(a).includes(Buffer.from('https://example.com')));
 const restored=s.loadSession(a,adapter,allowed,groups);assert.equal(restored.active,1);assert.deepEqual(restored.tabs[0],{url:'https://example.com/one',pinned:true,group:'g1',zoom:125});assert.equal(restored.tabs[1].url,'https://example.com/two');assert.ok(restored.tabs.slice(2).every(x=>x.url===''));
 assert.equal(s.loadSession(a,adapter,()=>false,groups).tabs[0].url,'');
 assert.equal(s.loadSession(b,adapter,allowed,groups),null);
 s.saveSession(b,adapter,{active:0,tabs:[{url:'https://example.com/other'}]},allowed,[]);assert.equal(s.loadSession(b,adapter,allowed,[]).tabs[0].url,'https://example.com/other');
 s.saveSession(a,adapter,{active:0,tabs:[{url:''}]},allowed,[]);assert.equal(s.loadSession(a,adapter,allowed,[]).tabs.length,1);assert.equal(s.loadSession(a,adapter,allowed,[]).tabs[0].url,'');
 assert.equal(s.saveSession(path.join(root,'disabled'),{isEncryptionAvailable:()=>false},snap,allowed,groups),false);assert.equal(fs.existsSync(path.join(root,'disabled')),false);
 const profiles=[{id:'default'},{id:'other'}];s.saveOpenProfiles(windows,['other','default','other','unknown']);assert.deepEqual(s.loadOpenProfiles(windows,profiles),['other','default']);s.saveOpenProfiles(windows,[]);assert.deepEqual(s.loadOpenProfiles(windows,profiles),['other','default']);
 console.log('Restauración: orden, pestaña activa, perfiles, política y datos temporales OK (cifrado simulado)');
}finally{fs.rmSync(root,{recursive:true,force:true});}

(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-async-session-'));try{const file=path.join(dir,'session.dat'),writer=s.atomicWriter(file);const stale=writer.write(Buffer.from('old'));writer.flush(Buffer.from('latest'));await stale;assert.equal(fs.readFileSync(file,'utf8'),'latest');const a=writer.write(Buffer.from('one')),b=writer.write(Buffer.from('two'));await Promise.all([a,b]);assert.equal(fs.readFileSync(file,'utf8'),'two');assert.deepEqual(fs.readdirSync(dir),['session.dat']);}finally{fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
