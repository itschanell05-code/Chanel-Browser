'use strict';
const path=require('node:path'),fs=require('node:fs'),{execFile}=require('node:child_process');
const ACTIONS=new Set(['state','hangup','mic','speaker','volumeUp','volumeDown','micUp','micDown']);
function normalize(v){if(!v||v.available!==true)return {available:false,reason:v?.reason==='ambiguous'?'ambiguous':'unavailable'};const level=x=>Number.isInteger(x)&&x>=0&&x<=100?x:null;const toggle=x=>typeof x==='boolean'?x:null;return {available:true,status:['connected','calling','ringing','connecting','busy','registered','online','unregistered','offline','disconnected','ready'].includes(v.status)?v.status:'unknown',canHangup:v.canHangup===true,speakerLevel:level(v.speakerLevel),micLevel:level(v.micLevel),speakerMuted:toggle(v.speakerMuted),micMuted:toggle(v.micMuted),actionOk:v.actionOk===true};}
function createNative({getExe,helper,platform=process.platform,run=execFile}){
 let busy=false;
 return async function invoke(action='state'){
  if(platform!=='win32'||!ACTIONS.has(action)||busy)return {available:false,reason:'unavailable'};
  let x;try{x=getExe();if(!x||!path.isAbsolute(x)||path.basename(x).toLowerCase()!=='infinitysip.exe'||!fs.existsSync(helper))return {available:false,reason:'unavailable'};}catch{return {available:false,reason:'unavailable'};}
  busy=true;try{return await new Promise(resolve=>{try{run(helper,[x,action],{windowsHide:true,timeout:4500,maxBuffer:8192,shell:false},(err,stdout)=>{if(err)return resolve({available:false,reason:'unavailable'});try{resolve(normalize(JSON.parse(stdout)));}catch{resolve({available:false,reason:'unavailable'});}});}catch{resolve({available:false,reason:'unavailable'});}});}finally{busy=false;}
 };
}
module.exports={createNative,normalize,ACTIONS};
