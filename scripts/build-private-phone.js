'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {stageEngine,roseManifest,verifyClean}=require('../app/phone-bundle');
(async()=>{
 if(process.platform!=='win32')throw Error('La compilación privada se realiza en Windows.');
 if(process.argv.length!==3)throw Error('Uso: npm run dist:phone -- "C:\\ruta\\InfinitySip"');
 if(process.env.CHANEL_PHONE_DISTRIBUTION_APPROVED!=='1')throw Error('Confirma previamente las condiciones de distribución del motor y sus dependencias.');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-phone-build-'));
 try{const source=path.join(tmp,'engine');stageEngine(process.argv[2],source,roseManifest);
 const pkg=require('../package.json');const {build,Platform}=require('electron-builder');
 await build({targets:Platform.WINDOWS.createTarget(['nsis'],require('electron-builder').Arch.x64),publish:'never',config:{...pkg.build,directories:{...pkg.build.directories,output:'dist-private-phone'},extraResources:[...(pkg.build.extraResources||[]),{from:source,to:'InfinitySip'}],afterPack:async ctx=>{const resources=path.join(ctx.appOutDir,'resources');if(!verifyClean(path.join(resources,'InfinitySip'),roseManifest)||!fs.existsSync(path.join(resources,'app.asar.unpacked','app','native','ChanelPhoneNative.exe')))throw Error('Falta motor o puente verificado');}}});
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
