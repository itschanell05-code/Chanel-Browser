'use strict';
const VERSION_URL='https://raw.githubusercontent.com/itschanell05-code/Chanel-Browser/main/config/release-version.json';
function parseVersion(v){if(typeof v!=='string'||!/^\d{1,7}\.\d{1,7}\.\d{1,7}$/.test(v))return null;return v.split('.').map(Number);}
function newer(a,b){const x=parseVersion(a),y=parseVersion(b);if(!x||!y)return false;for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i];}return false;}
function createVersionReader({fetcher=globalThis.fetch,now=Date.now,fast=false}={}){
 let etag='',last=null;
 return async function readVersion({fresh=false}={}){
 // All devices share a bounded cache key, never one unique key per device.
 const bucket=Math.floor(now()/(fresh?5000:fast?15000:30000));
 const url=VERSION_URL+'?'+(fresh?'manual=':'slot=')+bucket;
 const headers={'Accept':'application/json','Cache-Control':'no-cache'};if(etag&&!fresh)headers['If-None-Match']=etag;
 const r=await fetcher(url,{headers,cache:'no-store',signal:AbortSignal.timeout(10000),redirect:'error'});
 if(r.status===304&&last)return last;
 if(!r.ok){const e=Error('No se pudo consultar la versión');const retry=r.headers?.get?.('retry-after');if(retry){const seconds=Number(retry);e.retryAfter=Number.isFinite(seconds)?Math.max(0,seconds*1000):Math.max(0,Date.parse(retry)-now());}if(r.status===429||r.status===403)e.retryAfter=Math.max(60000,e.retryAfter||0);throw e;}
 const raw=await r.text();if(raw.length>1024)throw Error('Indicador inválido');
 const data=JSON.parse(raw);if(data?.schema!==1||!parseVersion(data.version))throw Error('Indicador inválido');
 last=data.version;etag=r.headers?.get?.('etag')||'';return last;
 };
}
module.exports={createVersionReader,newer,parseVersion,VERSION_URL};
