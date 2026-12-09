'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {stageEngine,roseManifest,verifyClean}=require('../app/phone-bundle');
(async()=>{
 if(process.platform!=='win32')throw Error('La compilación privada se realiza en Windows.');
 if(process.argv.length!==3)throw Error('Uso: npm run dist:phone -- "C:\\ruta\\InfinitySip"');
 if(process.env.CHANEL_PHONE_DISTRIBUTION_APPROVED!=='1'&&process.env.CHANEL_PHONE_LOCAL_TEST!=='1')throw Error('Se requiere autorización de distribución o modo de prueba local.');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'chanel-phone-build-'));
 try{const source=path.join(tmp,'engine');stageEngine(process.argv[2],source,roseManifest);
 const pkg=require('../package.json');const {build,Platform}=require('electron-builder');
 await build({targets:Platform.WINDOWS.createTarget(['nsis'],require('electron-builder').Arch.x64),publish:'never',config:{...pkg.build,directories:{...pkg.build.directories,output:'dist-private-phone'},extraResources:[...(pkg.build.extraResources||[]),{from:source,to:'InfinitySip'}],afterPack:async ctx=>{const resources=path.join(ctx.appOutDir,'resources');if(!verifyClean(path.join(resources,'InfinitySip'),roseManifest)||!fs.existsSync(path.join(resources,'app.asar.unpacked','app','native','ChanelPhoneNative.exe')))throw Error('Falta motor o puente verificado');}}});
 const output=path.resolve('dist-private-phone'),name='Chanel-Browser-Setup-'+pkg.version+'-x64.exe',installer=path.join(output,name),resources=path.join(output,'win-unpacked','resources');
 if(!fs.existsSync(installer)||!verifyClean(path.join(resources,'InfinitySip'),roseManifest)||!fs.existsSync(path.join(resources,'app.asar.unpacked','app','native','ChanelPhoneNative.exe'))||!fs.existsSync(path.join(resources,'app-update.yml')))throw Error('Instalador conjunto o canal de actualizaciones incompleto');
 const buf=fs.readFileSync(installer),sha512=crypto.createHash('sha512').update(buf).digest('base64');
 // JSON is valid YAML; metadata is computed from the exact installer, not a different build.
 const metadata={version:pkg.version,files:[{url:name,sha512,size:buf.length}],path:name,sha512,releaseDate:new Date().toISOString()};
 fs.writeFileSync(path.join(output,'latest.yml'),JSON.stringify(metadata,null,2)+'\n');
 console.log('Instalador conjunto verificado: '+name);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
