'use strict';
const assert=require('node:assert/strict'),{normalize,createNative,ACTIONS}=require('../app/phone-native');
assert(!normalize(null).available);
assert.deepEqual(normalize({available:false,reason:'ambiguous'}),{available:false,reason:'ambiguous'});
assert.equal(normalize({available:true,status:'connected',canHangup:true,speakerLevel:55,micMuted:false}).status,'connected');
assert.equal(normalize({available:true,status:'connected',canHangup:true,speakerLevel:55,micMuted:false}).speakerLevel,55);
assert.equal(normalize({available:true,status:'private text',speakerLevel:101,micMuted:'yes'}).status,'unknown');
assert.equal(normalize({available:true,speakerLevel:-1}).speakerLevel,null);
assert(ACTIONS.has('dial'));assert(ACTIONS.has('identify'));assert(!ACTIONS.has('exec'));assert(!ACTIONS.has('hide'));
assert(!JSON.stringify(normalize({available:true,phone:'PRIVATE',password:'PRIVATE',status:'PRIVATE'})).includes('PRIVATE'));
(async()=>{const disabled=createNative({getExe:()=>{throw Error('must not execute')},helper:'none',platform:'linux'});assert(!(await disabled('hangup')).available);console.log('Native phone: allowlist, safe output and platform isolation OK');})().catch(e=>{console.error(e);process.exitCode=1});

assert(ACTIONS.has('background'));assert.equal(normalize({available:true,foregroundNative:true,backgroundOk:true}).backgroundOk,true);assert.equal(normalize({available:true,foregroundNative:true}).foregroundNative,true);

assert.equal(normalize({available:true,panelKey:'123:456:789:10'}).panelKey,'123:456:789:10');assert.equal(normalize({available:true,panelKey:'invalid'}).panelKey,'');assert.equal(normalize({available:false,reason:'identify-panel'}).reason,'identify-panel');assert.equal(normalize({available:false,reason:'panel-changed'}).reason,'panel-changed');

assert.equal(normalize({available:true,canDial:true}).canDial,true);assert.equal(normalize({available:true,canDial:'true'}).canDial,false);

const nativeSource=require('node:fs').readFileSync(require('node:path').join(__dirname,'../native/ChanelPhoneNative.cs'),'utf8');assert(nativeSource.includes('SelectBackground(all,remembered'));assert(nativeSource.includes('SendMessageTimeout(parent,0x0111'));assert(nativeSource.includes('NotifyButton(p,h,1055)'));assert(nativeSource.includes('NotifyButton(p,btn,1022)'));assert(nativeSource.includes('ShowWindowAsync(p.Root,0)'));assert(!nativeSource.includes('SetForegroundWindow'));assert(!nativeSource.includes('WakeForHangup'));assert.equal((nativeSource.match(/ShowWindowAsync\(p.Root,9\)/g)||[]).length,1);assert.equal(normalize({available:true,windowVisible:true}).windowVisible,true);console.log('Tray mode: hidden commands, no foreground activation, explicit show only');

assert(nativeSource.includes('SendHangupCommand(p,all,target,out hangupDiagnostic)'));assert(nativeSource.includes('SendMessageTimeout(roots[0],0x004A'));assert(nativeSource.includes('Kind=new IntPtr(1)'));assert(nativeSource.includes('HangupPayload()'));assert(nativeSource.includes('ConfigurationOpen(p)'));assert.equal(normalize({available:true,configurationOpen:true}).configurationOpen,true);

assert(nativeSource.includes('ClassName(h)=="SIP"&&GetWindow(h,4)==IntPtr.Zero'));assert.equal(normalize({available:true,hangupDiagnostic:'SIP-SIN-CONFIRMAR'}).hangupDiagnostic,'SIP-SIN-CONFIRMAR');assert.equal(normalize({available:true,hangupDiagnostic:'PRIVATE'}).hangupDiagnostic,'');

assert(nativeSource.includes('RecoverIdleControls(p,target)'));assert(nativeSource.includes('FinishedEvents(events)'));assert(nativeSource.includes('!EmptyDialer(p)'));assert(nativeSource.includes('ShowWindowAsync(end,0);ShowWindowAsync(call,8)'));assert.equal(normalize({available:true,eventKind:'end',eventIdle:true,eventAt:123}).eventIdle,true);

(async()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sip-native-async-'));try{
 const helper=path.join(dir,'helper.exe'),exe=path.join(dir,'InfinitySip.exe');fs.writeFileSync(helper,'mock');
 let resolveExe,launches=0;const gate=new Promise(r=>{resolveExe=r;});
 const native=createNative({platform:'win32',helper,getExe:()=>gate,run:(_h,args,_opts,cb)=>{launches++;assert.equal(args[1],'state');queueMicrotask(()=>cb(null,JSON.stringify({available:true,status:'online',panelKey:'1:2:3:4'})));return {};}});
 const first=native('state');assert(!(await native('state')).available);assert.equal(launches,0);resolveExe(exe);assert((await first).available);assert.equal(launches,1);assert((await native('state')).available);assert.equal(launches,2);
 const broken=createNative({platform:'win32',helper,getExe:async()=>{throw Error('read failure');}});assert.equal((await broken('state')).reason,'engine-missing');assert.equal((await broken('state')).reason,'engine-missing');
 console.log('SIP async target validation and native operation exclusivity OK');
}finally{fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
