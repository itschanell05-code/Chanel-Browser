'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const manifest=Object.freeze({
  "InfinitySip.exe": "0bbc4704194af6126318844115916f9236a2f22ea12e79ee2b692b7882e4c93a",
  "Res/logo.ico": "f91f182a5ae30afc2d424d214492a51e7b0a2452daa53a7fd85a258d103631f8",
  "Res/logo.png": "b809e90b3930c042e55f068f60c7d5b8caef2ddc5239944e238d1a5d801040e4",
  "Res/logo1.ico": "c4ea8725e3eebf71d170fc7a4d0522ce25411634a8479f214f48b5639cd31c53",
  "Res/logo1.png": "5d9e5f5c58d4b231a0a2bbdb51aef0c63024a2da10cbe70ab380b6320b30c446",
  "Res/logo2.png": "b72d05e0bb9cbea7c646fb7e1a418a3402d3d1de41042303e2dd6a3f7ea08b50",
  "Res/logo3.png": "a020eec355d3a45b0e25ad8044e0210a7b8795e037ad2769ba275c97abec0e8d",
  "SDL2.dll": "ce15334fe253ff38b887214f57bc76a7d4286a346ad09e909f21c4a640003f86",
  "avcodec-58.dll": "bd6f58dd014c20a8a58e9f35d205c682d5834caa0b73c526a0b52716114d32f7",
  "avformat-58.dll": "992975922804ed13ba8b195fd3e4e18aa63022ed356a81b4ca1e3f9da07da6ae",
  "avutil-56.dll": "5d8ccc5e006859e733df946b023131b5721d5e12c26a898b5c35186f0616ba1b",
  "bcg729.dll": "bdd13ac6748a14a92f01e710bb7c5fca5f98e25765f28078f82c66b32010a129",
  "hangup.wav": "ffedf097db2fd2873e9bc99e8244f2e84cda7ad9586ccd0e33d025dca3bd0bdd",
  "ringing.wav": "a2efa78855ed15dd4e882e4adde00764d3ec59936ecad9fb953f0963a83ab740",
  "ringtone.wav": "a2efa78855ed15dd4e882e4adde00764d3ec59936ecad9fb953f0963a83ab740",
  "swresample-3.dll": "2ba957a313d4da527575cf29b379d400548f53ce57561a2116f37f7db96ce4c8",
  "swscale-5.dll": "1269ec7dd3a38fc1bd8b8fceed1b5880ecc40bf6d7b2a9ad1a39d052017dbb24",
  "InfinitySip.ini": "c0183c2d828b8cb083f8488120a110ba21bb68e436f3c447550d3d3b141328b1",
  "Contacts.xml": "4537f9da2517090bd3807030122e62115987ae65d3eb86270ec87d7e07406c14"
});
const roseManifest=Object.freeze({...manifest,
 "InfinitySip.exe":"397af3bf4797716e2a74269ac846d5b1472bb42b1732398342af8f69e41230f8",
 "Res/logo.ico":"ace147fb2c96e27f1d601c887287abc61f136726b9cecf937a5a2665e6d33f5c",
 "Res/logo1.ico":"ace147fb2c96e27f1d601c887287abc61f136726b9cecf937a5a2665e6d33f5c",
 ...Object.fromEntries(["Res/logo.png","Res/logo1.png","Res/logo2.png","Res/logo3.png"].map(x=>[x,"1a332897bfa4a7215bd5f22b15c2e14aa184956d7fd16d6b4b1ab9abbb623021"])),
 "InfinitySip.ini":"ef64ab6e9445c9401d0273ffc9efecf44e23f2cc4b990eeda32089dcc58a83cf"
});
function digest(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function selectManifest(dir){const h=digest(path.join(dir,'InfinitySip.exe'));if(h===roseManifest['InfinitySip.exe'])return roseManifest;if(h===manifest['InfinitySip.exe'])return manifest;throw Error('Motor no reconocido');}
function stageEngine(source,dest,expected=selectManifest(source)){
 if(!source||!dest||fs.existsSync(dest))throw Error('El destino debe ser nuevo.');
 const root=fs.realpathSync(source),files=[];
 // Only the exact clean INI and empty contacts template pass the pinned hashes; no personal data or uninstaller is copied.
 for(const [rel,hash] of Object.entries(expected)){
  const file=path.join(root,rel),real=fs.realpathSync(file);
  if(path.relative(root,real)!==path.normalize(rel)||!fs.statSync(real).isFile())throw Error('Archivo no válido: '+rel);
  const data=fs.readFileSync(real);
  if(crypto.createHash('sha256').update(data).digest('hex')!==hash)throw Error('Archivo distinto del motor auditado: '+rel);
  files.push([rel,data]);
 }
 fs.mkdirSync(path.dirname(dest),{recursive:true});const temp=fs.mkdtempSync(path.join(path.dirname(dest),'.phone-stage-'));
 try{for(const [rel,data] of files){const out=path.join(temp,rel);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,data,{flag:'wx'});}fs.renameSync(temp,dest);}finally{fs.rmSync(temp,{recursive:true,force:true});}
 return path.join(dest,'InfinitySip.exe');
}
// A profile setting is not permission to run arbitrary executables renamed InfinitySip.exe.
function verifyRuntime(dir,expected){
 try{expected=expected||selectManifest(dir);const root=fs.realpathSync(dir);for(const [rel,hash] of Object.entries(expected)){
 if(!/\.(exe|dll)$/i.test(rel))continue;
 const file=path.join(root,rel),real=fs.realpathSync(file);
 if(path.relative(root,real)!==path.normalize(rel)||!fs.statSync(real).isFile()||crypto.createHash('sha256').update(fs.readFileSync(real)).digest('hex')!==hash)return false;
 }return true;}catch{return false;}
}
// Same pinned runtime hashes as verifyRuntime; streams bound memory and yield to the UI.
async function digestAsync(file){const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(file,{highWaterMark:128*1024}))h.update(chunk);return h.digest('hex');}
async function verifyRuntimeAsync(dir,expected){
 try{
  const root=await fs.promises.realpath(dir),exe=await fs.promises.realpath(path.join(root,'InfinitySip.exe'));
  if(path.relative(root,exe)!=='InfinitySip.exe'||!(await fs.promises.stat(exe)).isFile())return false;
  const h=await digestAsync(exe);
  expected=expected||(h===roseManifest['InfinitySip.exe']?roseManifest:h===manifest['InfinitySip.exe']?manifest:null);
  if(!expected||expected['InfinitySip.exe']!==h)return false;
  for(const [rel,hash] of Object.entries(expected)){
   if(rel==='InfinitySip.exe'||!/\.(exe|dll)$/i.test(rel))continue;
   const real=await fs.promises.realpath(path.join(root,rel));
   if(path.relative(root,real)!==path.normalize(rel)||!(await fs.promises.stat(real)).isFile()||await digestAsync(real)!==hash)return false;
  }return true;
 }catch{return false;}
}
function verifyClean(dir,expected=roseManifest){try{const root=fs.realpathSync(dir);return Object.entries(expected).every(([rel,hash])=>{const file=fs.realpathSync(path.join(root,rel));return path.relative(root,file)===path.normalize(rel)&&fs.statSync(file).isFile()&&digest(file)===hash;});}catch{return false;}}
module.exports={manifest,roseManifest,stageEngine,verifyRuntime,verifyRuntimeAsync,verifyClean};
