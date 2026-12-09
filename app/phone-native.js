'use strict';
const path=require('node:path'),fs=require('node:fs'),{execFile}=require('node:child_process');
const ACTIONS=new Set(['state','probe','show','background','hangup','mic','speaker','volumeUp','volumeDown','micUp','micDown']);
function normalize(v){if(v?.reason==='probe'&&Number.isSafeInteger(v.processCount)&&v.processCount>=0)return {available:false,reason:'probe',processCount:v.processCount,ownRunning:v.ownRunning===true};if(!v||v.available!==true)return {available:false,reason:['ambiguous','no-visible-panel','external-confirmation','helper-missing','engine-missing','helper-error','unlinked'].includes(v?.reason)?v.reason:'unavailable'};const level=x=>Number.isInteger(x)&&x>=0&&x<=100?x:null;const toggle=x=>typeof x==='boolean'?x:null;return {available:true,external:v.external===true,foregroundNative:v.foregroundNative===true,backgroundOk:v.backgroundOk===true,pid:Number.isSafeInteger(v.pid)&&v.pid>0?v.pid:null,status:['connected','calling','ringing','connecting','busy','registered','online','unregistered','offline','disconnected','ready'].includes(v.status)?v.status:'unknown',canHangup:v.canHangup===true,speakerLevel:level(v.speakerLevel),micLevel:level(v.micLevel),speakerMuted:toggle(v.speakerMuted),micMuted:toggle(v.micMuted),actionOk:v.actionOk===true};}
function createNative({getExe,helper,targetOnly=()=>false,platform=process.platform,run=execFile}){
 let busy=false,approvedPid=0;
 return async function invoke(action='state',approval=0){
  if(platform!=='win32'||!ACTIONS.has(action)||busy)return {available:false,reason:'unavailable'};
  let x;try{x=getExe();if(!x||!path.isAbsolute(x)||path.basename(x).toLowerCase()!=='infinitysip.exe')return {available:false,reason:'engine-missing'};if(!fs.existsSync(helper))return {available:false,reason:'helper-missing'};}catch{return {available:false,reason:'engine-missing'};}if(Number.isSafeInteger(approval)&&approval>0)approvedPid=approval;
  busy=true;try{return await new Promise(resolve=>{try{run(helper,[x,action,String(approvedPid),targetOnly()?'selected':'compatible'],{windowsHide:true,timeout:4500,maxBuffer:8192,shell:false},(err,stdout)=>{if(err)return resolve({available:false,reason:'helper-error'});try{resolve(normalize(JSON.parse(stdout)));}catch{resolve({available:false,reason:'unavailable'});}});}catch{resolve({available:false,reason:'unavailable'});}});}finally{busy=false;}
 };
}
module.exports={createNative,normalize,ACTIONS};
