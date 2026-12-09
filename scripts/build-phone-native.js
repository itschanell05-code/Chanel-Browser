'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
if(process.platform!=='win32')throw Error('Native phone build requires Windows');
const bases=['Framework64','Framework'].map(x=>path.join(process.env.WINDIR||'C:\\Windows','Microsoft.NET',x,'v4.0.30319'));
const fx=bases.find(x=>fs.existsSync(path.join(x,'csc.exe'))&&['UIAutomationClient.dll','UIAutomationTypes.dll','WindowsBase.dll'].every(n=>fs.existsSync(path.join(x,'WPF',n))));
if(!fx)throw Error('Missing .NET Framework C# compiler or UI Automation');
const root=path.resolve(__dirname,'..'),dest=path.join(root,'app','native','ChanelPhoneNative.exe');
fs.mkdirSync(path.dirname(dest),{recursive:true});
const r=spawnSync(path.join(fx,'csc.exe'),['/nologo','/target:exe','/platform:anycpu','/out:'+dest,...['UIAutomationClient.dll','UIAutomationTypes.dll','WindowsBase.dll'].map(n=>'/reference:'+path.join(fx,'WPF',n)),'/reference:System.Web.Extensions.dll',path.join(root,'native','ChanelPhoneNative.cs')],{stdio:'inherit',shell:false});
if(r.error||r.status!==0||!fs.existsSync(dest))throw Error('Native phone compilation failed');

const regression=spawnSync(dest,['--self-test'],{stdio:'inherit',shell:false,windowsHide:true,timeout:10000});
if(regression.error||regression.status!==0)throw Error('Native phone selection regression failed');
