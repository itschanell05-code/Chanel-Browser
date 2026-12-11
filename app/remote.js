'use strict';
const {validate}=require('./policy');
const URL='https://ejljjmzdbwaczhauuktt.supabase.co';
const KEY='sb_publishable_fBOvwDX4m2Sdw08iXGVsQQ_XexdYY5l';
const POLICY='https://raw.githubusercontent.com/itschanell05-code/Chanel-Browser/main/config/policy.json';
function createRemote(){
let auth=null, authorized=false, generation=0, transport=(url,options)=>fetch(url,options), revision=0, running=null, timer=null, etag='', notify=()=>{}, apply=()=>{};
function envelope(x){if(!x||!Number.isSafeInteger(x.revision)||x.revision<1)throw Error('Revisión inválida');return {revision:x.revision,config:validate(x.config)};}
function setTransport(fn){if(typeof fn==='function')transport=fn;}
function stage(path){return path.includes('/functions/')?'Publicación en GitHub':path.includes('/rest/')?'Permisos de administrador':path.includes('/health')?'Conexión a Supabase':'Autenticación Supabase';}
async function req(path,{method='GET',body,token}={}){const headers={apikey:KEY,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;let r;try{r=await transport(URL+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000),redirect:'error'});}catch(e){const code=String(e?.cause?.code||e?.code||e?.message||'').match(/(?:ERR_[A-Z0-9_]+|EAI_AGAIN|ENOTFOUND|ETIMEDOUT|ECONNRESET|ECONNREFUSED)/)?.[0];throw Error(stage(path)+': '+(e?.name==='TimeoutError'||e?.name==='AbortError'?'tiempo de espera agotado':'no se pudo conectar')+(code?' ('+code+')':'')+'. Revisa la red o el proxy.');}let data;try{data=await r.json()}catch{}if(!r.ok)throw Error(stage(path)+' · HTTP '+r.status+': '+String(data?.message||data?.msg||data?.error_description||data?.error||'Solicitud rechazada').slice(0,180));return data;}
async function probe(){await req('/auth/v1/health');return true;}
async function token(){if(!auth)throw Error('Inicia sesión.');if(Date.now()/1000>auth.until-60){try{const a=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:auth.refresh_token}});auth={...a,until:Date.now()/1000+a.expires_in};}catch{logout();throw Error('Sesión vencida. Inicia sesión nuevamente.');}}return auth.access_token;}
async function check(){const t=await token();const rows=await req('/rest/v1/browser_admins?select=user_id',{token:t});if(!Array.isArray(rows)||!rows.length){logout();throw Error('Cuenta no autorizada.');}return t;}
async function login(email,password){logout();const epoch=generation;try{const a=await req('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(epoch!==generation)throw Error('Inicio de sesión cancelado.');if(!a?.access_token)throw Error('No se obtuvo una sesión.');auth={...a,until:Date.now()/1000+a.expires_in};await check();if(epoch!==generation)throw Error('Inicio de sesión cancelado.');authorized=true;return true;}catch(e){if(epoch===generation)logout();throw e;}}
function logout(){generation++;auth=null;authorized=false;}
function accept(x){const p=envelope(x);if(p.revision>revision){apply(p.config,p.revision);revision=p.revision;}return p;}
async function read(){if(running)return running;running=(async()=>{try{const headers=etag?{'If-None-Match':etag}:{};const r=await fetch(POLICY,{headers,signal:AbortSignal.timeout(15000),redirect:'error'});if(r.status!==304){if(!r.ok)throw Error('GitHub HTTP '+r.status);accept(await r.json());etag=r.headers?.get?.('etag')||'';}notify('Política GitHub · revisión '+revision);return true;}catch{notify('GitHub no disponible · política local conservada');return false;}})();try{return await running;}finally{running=null;}}
function start(onPolicy,onStatus,initialRevision=0){clearInterval(timer);etag='';apply=onPolicy;notify=onStatus;revision=initialRevision;read();timer=setInterval(read,60000+Math.floor(Math.random()*15000));return read;}
function stop(){clearInterval(timer);}
async function write(config,expected){if(!Number.isSafeInteger(expected)||expected<1)throw Error('Primero sincroniza la política de GitHub.');if(!authorized)throw Error('Inicia sesión.');const t=await check();const wanted=validate(config);const p=envelope(await req('/functions/v1/browser-publish',{method:'POST',token:t,body:{config:wanted,revision:expected}}));if(JSON.stringify(p.config.extensionPins)!==JSON.stringify(wanted.extensionPins))throw Error('Actualiza el servicio de publicación para guardar las claves de extensiones.');accept(p);notify('Política GitHub · revisión '+revision);return p;}
return {start,stop,read,login,logout,write,isAdmin:()=>authorized,envelope,setTransport,probe,accept};
}
module.exports={...createRemote(),createRemote};
