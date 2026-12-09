'use strict';
document.body.dataset.theme=new URLSearchParams(location.search).get('theme')==='dark'?'dark':'light';
window.drawQuickTool('calculator',document.getElementById('calculator'));
const pin=document.getElementById('pin'),label=document.getElementById('pinLabel');let pinned=false;
pin.onclick=()=>window.calculatorPin.set(!pinned);
window.calculatorPin.onChange(value=>{pinned=value;pin.setAttribute('aria-pressed',String(pinned));label.textContent=pinned?'Fijada':'Fijar';pin.title=pinned?'Dejar de mantener encima':'Mantener encima';});

document.getElementById('calcClose').onclick=()=>window.calculatorPin.close();
