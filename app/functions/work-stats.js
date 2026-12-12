(function createWorkStats(env=globalThis){
 const KEY='chanel.work-plan.stats.v1',EVENT='chanel-work-plan-stats-changed';
 const statuses=Object.freeze([['Llamada contestada','#16a34a'],['Llamada ocupada','#ca8a04'],['Buzón de voz','#9333ea'],['Fuera de cobertura','#0891b2'],['No contestado','#ea580c'],['Número no existente','#dc2626'],['Llamada finalizada por el usuario','#64748b'],['Número incorrecto','#be123c'],['WhatsApp','#16a34a'],['Correo Electrónico','#2563eb']]);
 const valid=new Set(statuses.map(x=>x[0])),hex=/^[a-f0-9]{64}$/;
 const blank=()=>({version:1,groups:[],colors:{}});
 const clean=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
 function decode(raw){if(!raw)return blank();const data=JSON.parse(raw);if(data?.version!==1||!Array.isArray(data.groups)||!data.colors||typeof data.colors!=='object')throw Error('Almacenamiento de tipificaciones no válido.');return {version:1,groups:data.groups.filter(g=>Array.isArray(g?.ids)&&g.ids.length&&g.ids.every(id=>hex.test(id))&&Array.isArray(g.states)).map(g=>({ids:[...new Set(g.ids)],states:[...new Set(g.states.filter(s=>valid.has(s)))]})),colors:Object.fromEntries(Object.entries(data.colors).filter(([k,v])=>hex.test(k)&&valid.has(v)))};}
 let cached=null;const hashes=new Map();
 async function digest(raw){if(!hashes.has(raw)){if(hashes.size>=256)hashes.clear();const task=env.crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)).then(buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join(''));hashes.set(raw,task);task.catch(()=>hashes.delete(raw));}return hashes.get(raw);}
 function contactKey(c){return digest('contact:'+JSON.stringify([c.customer||c.scope||'',c.phone,c.type,c.relation,c.name].map(clean)));}
 function fresh(){return decode(env.localStorage.getItem(KEY));}
 function snapshot(){return cached||(cached=fresh());}
 function invalidate(){cached=null;}
 function customerIds(c,orders){const ids=[...(c.customer?['customer:'+clean(c.customer)]:[]),...orders.map(x=>'order:'+clean(x)).filter(x=>x!=='order:')];return Promise.all([...new Set(ids)].map(digest));}
 function merge(data,ids,status,key){
  if(!ids.length||!ids.every(id=>hex.test(id))||!hex.test(key)||!valid.has(status))throw Error('Tipificación sin identidad verificada.');
  const joined=new Set(ids),states=new Set([status]),remaining=[...data.groups];
  for(let changed=true;changed;){changed=false;for(let i=remaining.length-1;i>=0;i--){const g=remaining[i];if(!g.ids.some(id=>joined.has(id)))continue;g.ids.forEach(id=>joined.add(id));g.states.forEach(s=>states.add(s));remaining.splice(i,1);changed=true;}}
  remaining.push({ids:[...joined],states:[...states]});
  return {version:1,groups:remaining,colors:{...data.colors,[key]:status}};
 }
 async function record(c,orders,status){const [ids,key]=await Promise.all([customerIds(c,orders),contactKey(c)]);const write=()=>{const next=merge(fresh(),ids,status,key);env.localStorage.setItem(KEY,JSON.stringify(next));cached=next;env.document.dispatchEvent(new env.Event(EVENT));return next;};return env.navigator?.locks?.request?env.navigator.locks.request(KEY,write):write();}
 async function color(c){const key=await contactKey(c);return snapshot().colors[key]||null;}
 function totals(){const d=snapshot(),counts=Object.fromEntries(statuses.map(([s])=>[s,0]));for(const g of d.groups)for(const s of g.states)counts[s]++;return {unique:d.groups.length,counts};}
 function subscribe(fn){const same=()=>{invalidate();fn();},other=e=>{if(e.key===KEY||e.key===null)same();};env.document.addEventListener(EVENT,same);env.addEventListener('storage',other);return ()=>{env.document.removeEventListener(EVENT,same);env.removeEventListener('storage',other);};}
 return {statuses,record,color,totals,subscribe,invalidate,merge,decode,contactKey};
})
