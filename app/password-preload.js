'use strict';
// Isolated, sandboxed preload. No page-facing API, no network or logging.
// A password is read only after an explicit consent dialog in the browser.
const {ipcRenderer,contextBridge}=require('electron');
if(process.isMainFrame&&location.protocol==='https:'&&['cc.exprescredito.com','cc.rapikredito.com','cc.cashimax.com'].includes(location.hostname)){
 let last=0;
 const visible=e=>e instanceof HTMLInputElement&&!e.disabled&&!e.readOnly&&e.getClientRects().length>0;
 function fields(scope){const inputs=[...scope.querySelectorAll('input')].filter(visible);const passwords=inputs.filter(e=>e.type==='password'&&e.autocomplete!=='new-password');if(passwords.length!==1)return null;const p=passwords[0];const users=inputs.filter(e=>['text','email','tel'].includes(e.type)&&!/captcha|otp|verification|verify|code|verificaci/i.test([e.name,e.id,e.autocomplete,e.placeholder].join(' ')));const u=users.find(e=>e.autocomplete==='username')||users.find(e=>/user|login|account|usuario|correo|email/i.test([e.name,e.id,e.placeholder].join(' ')))||users.filter(e=>e.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING).at(-1);return u?{u,p}:null;}
 function scopeFor(target){const form=target.closest?.('form');if(form)return form;let node=target;for(let i=0;i<7&&node&&node!==document.body;i++,node=node.parentElement)if(fields(node))return node;return null;}
 function offer(event,scope){if(!event.isTrusted||!scope||Date.now()-last<2500)return;const f=fields(scope);if(!f||!f.u.value.trim())return;last=Date.now();const ticket=ipcRenderer.sendSync('ne:password-consent');if(typeof ticket!=='string'||!ticket)return;const password=f.p.value;if(!password)return;ipcRenderer.send('ne:password-save',{ticket,username:f.u.value,password});}
 document.addEventListener('submit',e=>{if(e.target instanceof HTMLFormElement)offer(e,e.target);},true);
 document.addEventListener('click',e=>{const b=e.target.closest?.('button,input[type=submit],[role=button]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;const label=(b.textContent||b.value||b.getAttribute('aria-label')||'').trim();if(!/^(iniciar sesión|iniciar sesion|ingresar|acceder|entrar|login|log in|sign in)$/i.test(label))return;offer(e,scopeFor(b));},true);
 ipcRenderer.on('ne:password-fill',(_e,data)=>{if(data?.origin!==location.origin||typeof data.username!=='string'||typeof data.password!=='string')return;const forms=[...document.forms].map(fields).filter(Boolean);const f=forms.length===1?forms[0]:forms.length===0?fields(document):null;if(!f)return;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;for(const [input,value] of [[f.u,data.username],[f.p,data.password]]){setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}});
}

// Read only the result of the already-issued exact same-origin callInfinity request.
// No header/cookie/storage access, request replay or native command is exposed.
if(process.isMainFrame&&['https://cc.exprescredito.com','https://cc.rapikredito.com','https://cc.cashimax.com'].includes(location.origin)){
 try{
  window.addEventListener('chanel-cc-result',e=>{try{const v=JSON.parse(e.detail);if(typeof v.phone==='string'&&/^\+?[0-9]{6,15}$/.test(v.phone)&&typeof v.ok==='boolean')ipcRenderer.send('ne:phone-cc-result',{phone:v.phone,ok:v.ok});}catch{}});
  contextBridge.executeInMainWorld({func:function(){
   const endpoint=location.origin+'/api/cc/workstation/callInfinity';
   function target(method,url){try{return String(method).toUpperCase()==='POST'&&new URL(url,location.href).href===endpoint;}catch{return false;}}
   function phone(body){try{if(typeof body!=='string'||body.length>4096)return '';const p=JSON.parse(body)?.phone;return typeof p==='string'&&/^\+?[0-9]{6,15}$/.test(p)?p:'';}catch{return '';}}
   function report(p,status,url,data){try{if(!p)return;let ok=false;if(status===200&&url===endpoint){if(typeof data==='string'&&data.length<=4096)data=JSON.parse(data);ok=data?.code===0;}window.dispatchEvent(new CustomEvent('chanel-cc-result',{detail:JSON.stringify({phone:p,ok})}));}catch{try{window.dispatchEvent(new CustomEvent('chanel-cc-result',{detail:JSON.stringify({phone:p,ok:false})}));}catch{}}}
   const X=XMLHttpRequest.prototype,open=X.open,send=X.send,requests=new WeakMap();
   X.open=function(method,url,...args){const ret=Reflect.apply(open,this,[method,url,...args]);requests.set(this,target(method,url));return ret;};
   X.send=function(body){const p=requests.get(this)?phone(body):'';if(p){this.addEventListener('loadend',()=>{try{const data=this.responseType==='json'?this.response:this.responseType===''||this.responseType==='text'?this.responseText:null;report(p,this.status,this.responseURL,data);}catch{report(p,0,'',null);}},{once:true});}return Reflect.apply(send,this,arguments);};
   const originalFetch=window.fetch;
   if(typeof originalFetch==='function')window.fetch=function(input,init){let p='';try{const url=typeof input==='string'||input instanceof URL?String(input):input.url;const method=init?.method||(typeof input==='object'&&input?.method)||'GET';if(target(method,url))p=phone(init?.body);}catch{}
    const ret=Reflect.apply(originalFetch,this,arguments);if(p)ret.then(res=>{try{const len=Number(res.headers.get('content-length'));if(res.status!==200||res.url!==endpoint||!len||len>4096){report(p,0,'',null);return;}res.clone().text().then(text=>report(p,res.status,res.url,text),()=>report(p,0,'',null));}catch{report(p,0,'',null);}},()=>report(p,0,'',null));return ret;};
  }});
 }catch{} // If observation is unavailable, fail closed: never infer acceptance from HTTP alone.
}
