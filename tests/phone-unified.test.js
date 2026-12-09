'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {manifest,roseManifest,verifyClean}=require('../app/phone-bundle'),{hasAccount}=require('../app/phone-bridge'),{normalize}=require('../app/phone-native');
assert.equal(Object.keys(roseManifest).length,19);assert.notEqual(roseManifest['InfinitySip.exe'],manifest['InfinitySip.exe']);
for(const key of Object.keys(manifest).filter(k=>k.endsWith('.dll')))assert.equal(manifest[key],roseManifest[key]);
assert(!verifyClean('does-not-exist'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sip-account-'));try{const ini=path.join(dir,'InfinitySip.ini');fs.writeFileSync(ini,'[Settings]\r\naccountId=0\r\n[Calls]\r\n');assert(!hasAccount(ini));fs.writeFileSync(ini,Buffer.concat([Buffer.from([255,254]),Buffer.from('[Settings]\r\naccountId=1\r\n[Account1]\r\nserver=test\r\n','utf16le')]));assert(hasAccount(ini));fs.writeFileSync(ini,'[Settings]\naccountId=1\n[Calls]\n');assert(!hasAccount(ini));}finally{fs.rmSync(dir,{force:true,recursive:true});}
assert.deepEqual(normalize({available:false,reason:'probe',processCount:2,ownRunning:false}),{available:false,reason:'probe',processCount:2,ownRunning:false});
const release=fs.readFileSync(path.join(__dirname,'../.github/workflows/release.yml'),'utf8');assert(release.includes('CHANEL_SIP_BUNDLE_URL'));assert(release.includes('CHANEL_PHONE_RELEASE_APPROVED'));assert(release.includes('dist:phone'));console.log('Unified installer: engine hashes, clean template, account guard, release gate OK');
assert.equal(normalize({available:false,reason:'unlinked'}).reason,'unlinked');
const bridgeSource=fs.readFileSync(path.join(__dirname,'../app/phone-bridge.js'),'utf8');assert(bridgeSource.includes("saveSelection({mode:'unlinked'})"));assert(bridgeSource.includes("selection().mode==='bundled'"));assert(bridgeSource.includes('probe.processCount!==0'));assert(bridgeSource.includes("stageEngine(bundledDir,roseDest,roseManifest)"));
