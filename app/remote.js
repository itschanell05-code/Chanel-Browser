'use strict';
const {validate}=require('./policy');
const URL='https://ejljjmzdbwaczhauuktt.supabase.co';
const KEY='sb_publishable_fBOvwDX4m2Sdw08iXGVsQQ_XexdYY5l';
const POLICY='https://raw.githubusercontent.com/itschanell05-code/Chanel-Browser/main/config/policy.json';
let auth=null, revision=0, running=null, timer=null, notify=()=>{}, apply=()=>{};
function envelope(x){if(!x||!Number.isSafeInteger(x.revision)||x.revision<1)throw Error('Revisión inválida');return {revision:x.revision,config:validate(x.config)};}
async function req(path,{method='GET',body,token}={}){const headers={apikey:KEY,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;const r=await fetch(URL+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});let data;try{data=await r.json()}catch{}if(!r.ok)throw Error(data?.message||data?.msg||data?.error_description||'HTTP '+r.status);return data;}
async function token(){if(!auth)throw Error('Inicia sesión.');if(Date.now()/1000>auth.until-60){try{const a=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:auth.refresh_token}});auth={...a,until:Date.now()/1000+a.expires_in};}catch{auth=null;throw Error('Sesión vencida.');}}return auth.access_token;}
async function check(){const t=await token();const rows=await req('/rest/v1/browser_admins?select=user_id',{token:t});if(!rows?.length){auth=null;throw Error('Cuenta no autorizada.');}return t;}
async function login(email,password){auth=null;const a=await req('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(!a?.access_token)throw Error('No se obtuvo una sesión.');auth={...a,until:Date.now()/1000+a.expires_in};try{await check();}catch(e){auth=null;throw e;}return true;}
function logout(){auth=null;}
function accept(x){const p=envelope(x);if(p.revision>revision){apply(p.config,p.revision);revision=p.revision;}return p;}
async function read(){if(running)return running;running=(async()=>{try{const r=await fetch(POLICY,{signal:AbortSignal.timeout(15000),redirect:'error'});if(!r.ok)throw Error('GitHub HTTP '+r.status);accept(await r.json());notify('Política GitHub · revisión '+revision);return true;}catch{notify('GitHub no disponible · política local conservada');return false;}})();try{return await running;}finally{running=null;}}
function start(onPolicy,onStatus,initialRevision=0){apply=onPolicy;notify=onStatus;revision=initialRevision;read();timer=setInterval(read,60000+Math.floor(Math.random()*15000));return read;}
function stop(){clearInterval(timer);}
async function write(config,expected){if(!Number.isSafeInteger(expected)||expected<1)throw Error('Primero sincroniza la política de GitHub.');const t=await check();const p=envelope(await req('/functions/v1/browser-publish',{method:'POST',token:t,body:{config:validate(config),revision:expected}}));accept(p);notify('Política GitHub · revisión '+revision);return p;}
module.exports={start,stop,read,login,logout,write,isAdmin:()=>!!auth,envelope};
