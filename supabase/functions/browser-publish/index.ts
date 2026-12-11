// Deploy ONLY as browser-publish. No secrets in source or browser.
const project='https://ejljjmzdbwaczhauuktt.supabase.co';
const key='sb_publishable_fBOvwDX4m2Sdw08iXGVsQQ_XexdYY5l';
const endpoint='https://api.github.com/repos/itschanell05-code/Chanel-Browser/contents/config/policy.json';
const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
function rule(raw:unknown){if(typeof raw!=='string'||raw.length>500||/[?#*]/.test(raw))throw Error('Dominio inválido');const u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw)?raw:'https://'+raw);if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||! /^[a-z0-9.-]+$/.test(u.hostname))throw Error('Dominio inválido');return u.hostname+(u.pathname==='/'?'':u.pathname.replace(/\/+$/,'')+'/');}
function validateExtensionPins(raw:any){if(raw===undefined)return undefined;const ids=['references','workPlan'];if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!ids.includes(k))||ids.some(k=>typeof raw[k]!=='string'||!/^[a-f0-9]{64}$/.test(raw[k])))throw Error('Claves de extensiones inválidas');return {references:raw.references,workPlan:raw.workPlan};}
function validate(x:any){if(!x||!Array.isArray(x.domains)||x.domains.length>300||['screenshots','downloads','media'].some(k=>typeof x[k]!=='boolean'))throw Error('Política inválida');return {domains:[...new Set(x.domains.map(rule))],screenshots:x.screenshots,downloads:x.downloads,media:x.media,extensionPins:validateExtensionPins(x.extensionPins)};}
const decode=(s:string)=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const encode=(s:string)=>{let b='';for(const n of new TextEncoder().encode(s))b+=String.fromCharCode(n);return btoa(b);};
Deno.serve(async req=>{
 if(req.method!=='POST')return reply(405,{message:'Método no permitido'});
 const authorization=req.headers.get('Authorization');if(!authorization?.startsWith('Bearer '))return reply(401,{message:'Autenticación necesaria'});
 try{
  const headers={apikey:key,Authorization:authorization};
  const userRes=await fetch(project+'/auth/v1/user',{headers,signal:AbortSignal.timeout(10000)});if(!userRes.ok)return reply(401,{message:'Sesión inválida'});
  const user=await userRes.json();if(!user?.id)return reply(401,{message:'Sesión inválida'});
  const adminRes=await fetch(project+'/rest/v1/browser_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id),{headers,signal:AbortSignal.timeout(10000)});if(!adminRes.ok)return reply(403,{message:'No se pudo verificar permiso'});
  const admins=await adminRes.json();if(!Array.isArray(admins)||!admins.some(a=>a.user_id===user.id))return reply(403,{message:'Cuenta no autorizada'});
  let body:any,config:any;try{const s=await req.text();if(s.length>180000)throw Error();body=JSON.parse(s);if(!Number.isSafeInteger(body.revision)||body.revision<1)throw Error();config=validate(body.config);}catch{return reply(400,{message:'Política inválida'});}
  const pat=Deno.env.get('BROWSER_GITHUB_TOKEN');if(!pat)return reply(503,{message:'Falta configurar el secreto BROWSER_GITHUB_TOKEN'});
  const ghHeaders={Authorization:'Bearer '+pat,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'};
  const get=await fetch(endpoint+'?ref=main',{headers:ghHeaders,signal:AbortSignal.timeout(15000)});if(!get.ok)return reply(502,{message:'No se pudo leer la política de GitHub'});
  const file=await get.json();const prior=JSON.parse(decode(file.content));if(!Number.isSafeInteger(prior.revision)||prior.revision<1)return reply(502,{message:'Revisión de GitHub inválida'});
  if(prior.revision!==body.revision)return reply(409,{message:'La política cambió. Sincroniza y recarga antes de guardar.'});
  if(config.extensionPins===undefined&&prior.config?.extensionPins!==undefined)config.extensionPins=validateExtensionPins(prior.config.extensionPins);
  const next={revision:prior.revision+1,config};
  const put=await fetch(endpoint,{method:'PUT',headers:ghHeaders,body:JSON.stringify({message:'Actualizar política del navegador · r'+next.revision,content:encode(JSON.stringify(next,null,2)+'\n'),sha:file.sha,branch:'main'}),signal:AbortSignal.timeout(15000)});
  if(put.status===409||put.status===422)return reply(409,{message:'Cambio concurrente o rama protegida. Revisa GitHub y vuelve a intentar.'});
  if(!put.ok)return reply(502,{message:'No se pudo publicar en GitHub. Verifica los permisos del token.'});
  return reply(200,next);
 }catch{return reply(502,{message:'No fue posible completar la solicitud. Intenta de nuevo.'});}
});
