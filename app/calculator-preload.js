'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('calculatorPin',{set:value=>{if(typeof value==='boolean')ipcRenderer.send('ne:calculator-pin',value);},onChange:fn=>ipcRenderer.on('ne:calculator-pinned',(_e,value)=>fn(value===true))});
