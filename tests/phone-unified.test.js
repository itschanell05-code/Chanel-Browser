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

const {withoutAccounts}=require('../app/phone-bridge');
const input='[Settings]\r\naccountId=2\r\nvolumeInput=70\r\nlastCallNumber=5550101234\r\n[Account1]\r\npassword=PRIVATE1\r\n[Account2]\r\nserver=PRIVATE2\r\n[Calls]\r\n1=history\r\n[Dialed]\r\n1=old\r\n';
for(const b of [Buffer.from(input),Buffer.concat([Buffer.from([255,254]),Buffer.from(input,'utf16le')]),Buffer.concat([Buffer.from([239,187,191]),Buffer.from(input)])]){
 const result=withoutAccounts(b),t=result[0]===255?result.subarray(2).toString('utf16le'):result.toString('utf8');
 assert(t.includes('accountId=0'));assert(t.includes('volumeInput=70'));assert(t.includes('lastCallNumber=\r\n'));assert(t.includes('[Calls]\r\n1=history'));assert(t.includes('[Dialed]\r\n1=old'));assert(!/PRIVATE|Account[12]/.test(t));
}
assert.throws(()=>withoutAccounts(Buffer.from('[Calls]\n1=history')));
assert.throws(()=>withoutAccounts(Buffer.from('[Settings]\naccountId=1\n[Settings]\naccountId=2')));
console.log('Account reset: credential sections removed, history/audio retained, BOM preserved and invalid INI rejected');

assert(bridgeSource.includes("spawn(x,minimized?['/minimized']:[]"));assert(bridgeSource.includes('backgroundWanted&&accountReady&&n.windowVisible&&!n.configurationOpen'));assert(bridgeSource.includes('backgroundWanted=false;configurationSeen=false;const ok=await launch(false)'));assert(bridgeSource.includes('else if(configurationSeen)'));assert(!bridgeSource.includes('if(!backgroundWanted&&!n.windowVisible)'));assert(release.includes('branches: [main]')&&release.includes('vars.CHANEL_PHONE_RELEASE_APPROVED')&&release.includes("$version -notin @('0.7.6','0.7.7','0.7.8','0.7.9','0.7.10','0.7.11','0.7.12','0.7.13','0.7.14','0.7.15','0.7.16','0.7.17','0.7.18','0.7.19','0.7.20','0.7.21','0.7.22','0.7.23','0.7.24','0.7.25','0.7.26','0.7.27','0.7.28','0.7.29','0.7.30','0.7.31','0.7.32','0.7.33','0.7.34')")&&release.includes('9261ea5e373a7b21205da822c3dc9738b8a7e7f1841d09e271b8eaab2964bc1a'));

const {configureHookIni,sipHooks}=require('../app/phone-bridge');
const hooksIni='[Settings]\r\n'+Object.keys(sipHooks).map(k=>k+'=').join('\r\n')+'\r\nAA=1\r\n[Account1]\r\npassword=PRIVATE\r\n';
const hooked=configureHookIni(Buffer.from(hooksIni),'C:\\local\\sip');assert(hooked);assert(hooked.toString().includes('cmdCallEnd='));assert(hooked.toString().includes('AA=1\r\n[Account1]\r\npassword=PRIVATE'));assert(configureHookIni(hooked,'C:\\local\\sip').equals(hooked));assert.equal(configureHookIni(Buffer.from(hooksIni.replace('cmdCallEnd=','cmdCallEnd=custom.exe')),'C:\\local\\sip'),null);

const partialHooks=configureHookIni(Buffer.from('[Settings]\r\nAA=1\r\n[Account1]\r\npassword=PRIVATE\r\n'),'C:\\local\\sip');assert(partialHooks);for(const k of Object.keys(sipHooks))assert(partialHooks.toString().includes(k+'='));assert(partialHooks.toString().includes('AA=1\r\n[Account1]\r\npassword=PRIVATE'));assert(configureHookIni(partialHooks,'C:\\local\\sip').equals(partialHooks));
