'use strict';
const fs=require('node:fs'),path=require('node:path');
const zooms=[50,67,75,80,90,100,110,125,150,175,200];
function restorableURL(raw,allowed){try{if(typeof raw!=='string'||raw.length>16000||!allowed(raw))return '';const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password)return '';if(['accounts.google.com','account.google.com','oauth2.googleapis.com','consent.google.com'].includes(u.hostname))return '';if(/(?:oauth|callback|signin|sign-in|authorize|saml)/i.test(u.pathname)||[...u.searchParams.keys()].some(k=>/^(?:code|state|access_token|refresh_token|id_token|token|password|assertion|samlresponse)$/i.test(k))||/(?:access_token|refresh_token|id_token|password|code)=/i.test(u.hash))return '';return u.href;}catch{return '';}}
function sanitizeSession(value,allowed,groups=[]){const input=Array.isArray(value?.tabs)?value.tabs.slice(0,12):[];const tabs=input.map(t=>{const url=restorableURL(t?.url,allowed);return {url,pinned:!!t?.pinned&&!!url,group:groups.some(g=>g.id===t?.group)?t.group:'',zoom:zooms.includes(t?.zoom)?t.zoom:100};});return {tabs,active:Number.isInteger(value?.active)?Math.max(0,Math.min(tabs.length-1,value.active)):0};}
function encryptionAvailable(safeStorage){return safeStorage.isEncryptionAvailable()&&(process.platform!=='linux'||safeStorage.getSelectedStorageBackend?.()!=='basic_text');}
function atomicWrite(file,bytes){fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.tmp';fs.writeFileSync(tmp,bytes,{mode:0o600});fs.renameSync(tmp,file);}
// Async bulk I/O, atomic publication, and generation guard against stale writes.
function atomicWriter(file){
 let generation=0;
 return {
  async write(bytes){
   const id=++generation,tmp=file+'.async-'+require('node:crypto').randomUUID()+'.tmp';
   try{await fs.promises.mkdir(path.dirname(file),{recursive:true});await fs.promises.writeFile(tmp,bytes,{mode:0o600});if(id!==generation)return false;
    // A short atomic rename is synchronous so a shutdown flush cannot race a stale commit.
    fs.renameSync(tmp,file);return true;
   }finally{await fs.promises.unlink(tmp).catch(()=>{});}
  },
  flush(bytes){generation++;atomicWrite(file,bytes);},
  invalidate(){generation++;}
 };
}
function encodeSession(safeStorage,value,allowed,groups){return encryptionAvailable(safeStorage)?safeStorage.encryptString(JSON.stringify({version:1,...sanitizeSession(value,allowed,groups)})):null;}
function loadSession(file,safeStorage,allowed,groups){try{if(!encryptionAvailable(safeStorage)||!fs.existsSync(file))return null;const raw=JSON.parse(safeStorage.decryptString(fs.readFileSync(file)));if(raw.version!==1||!Array.isArray(raw.tabs))return null;return sanitizeSession(raw,allowed,groups);}catch{return null;}}
function saveSession(file,safeStorage,value,allowed,groups){if(!encryptionAvailable(safeStorage))return false;atomicWrite(file,safeStorage.encryptString(JSON.stringify({version:1,...sanitizeSession(value,allowed,groups)})));return true;}
function loadOpenProfiles(file,profiles){try{const ids=JSON.parse(fs.readFileSync(file,'utf8'));if(Array.isArray(ids)){const valid=[...new Set(ids.filter(id=>profiles.some(p=>p.id===id)))].slice(0,8);if(valid.length)return valid;}}catch{}return ['default'];}
function saveOpenProfiles(file,ids){if(ids.length)atomicWrite(file,JSON.stringify([...new Set(ids)].slice(0,8)));}
module.exports={restorableURL,sanitizeSession,loadSession,saveSession,loadOpenProfiles,saveOpenProfiles,atomicWrite,atomicWriter,encodeSession};
