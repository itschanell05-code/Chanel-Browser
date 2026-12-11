'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const script=fs.readFileSync(path.join(__dirname,'../app/functions/work-plan.js'),'utf8');
const code=script.slice(script.indexOf('  const ROW='),script.indexOf('  function menu(b)'));
const REG='button[data-tracking-name="agregar registro de cobro"]',MAIN='.vxe-table--main-wrapper table.vxe-table--body',HEAD='.vxe-table--main-wrapper table.vxe-table--header th',WRAPPER='.vxe-table--render-wrapper',ROW='tr,[role=row]';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const api=vm.runInNewContext(code+';({contactFrom,phoneMatches,sameContact})',{REG,norm,phone:x=>String(x).replace(/[^\d*]/g,''),visible:x=>x.visible!==false});
function cell(text,colid){return {textContent:text,matches:()=>true,getAttribute:k=>k==='colid'?colid:null,querySelector:()=>null};}
const headers=['Número de teléfono','Tipo de teléfono','Relación con el contacto','Nombre','Operación','Registros'].map((x,i)=>cell(x,'c'+i));
function fixture(){
 const all=[],mainRows=[],table={querySelectorAll:()=>mainRows};const wrapper={querySelector:s=>s===MAIN?table:null,querySelectorAll:s=>s===HEAD?headers:all};
 function make(id,main,data,register){const row={isConnected:true,children:data,getAttribute:k=>k==='rowid'?id:null,closest:s=>s===WRAPPER?wrapper:s===MAIN&&main?table:null,querySelectorAll:s=>s===REG&&register?[register]:[]};all.push(row);if(main)mainRows.push(row);return row;}
 const reg1={visible:true,getAttribute:()=>null},reg2={visible:true,getAttribute:()=>null};
 const data=(num,name)=>[cell(num,'c0'),cell('Contacto','c1'),cell('Familiar','c2'),cell(name,'c3'),cell('','c4'),cell('','c5')];
 const m1=make('r1',true,data('663****92','ANA PRUEBA'),null),m2=make('r2',true,data('461****52','BEA PRUEBA'),null);
 const right2=make('r2',false,[cell('','c4'),cell('','c5')],reg2),right1=make('r1',false,[cell('','c4'),cell('','c5')],reg1);
 return {all,mainRows,make,data,m1,m2,right1,right2,reg1,reg2,button:r=>({closest:s=>s===ROW?r:null})};
}
const f=fixture(),a=api.contactFrom(f.button(f.right1)),b=api.contactFrom(f.button(f.right2));assert.equal(a.name,'ANA PRUEBA');assert.equal(a.phone,'663****92');assert.equal(a.register,f.reg1);assert.equal(a.row,f.m1);assert.equal(b.register,f.reg2);assert.equal(b.name,'BEA PRUEBA');
const other=fixture();assert(!api.sameContact(a,api.contactFrom(other.button(other.right1))));assert(api.sameContact(a,api.contactFrom(f.button(f.right1))));assert(!api.sameContact(a,b));assert.equal(api.contactFrom(f.button(f.m1)).register,f.reg1);
const missing=f.make(null,false,[cell('','c4')],f.reg1);assert.throws(()=>api.contactFrom(f.button(missing)),/identificador/);
const orphan=f.make('unknown',false,[cell('','c4')],f.reg1);assert.throws(()=>api.contactFrom(f.button(orphan)),/única/);
const original=f.m1.children;f.m1.children=[original[3],original[1],original[2],original[0],original[4],original[5]];assert.equal(api.contactFrom(f.button(f.right1)).name,'ANA PRUEBA');f.m1.children=original;f.m1.children[3].textContent='CAMBIO';assert(!api.sameContact(a,api.contactFrom(f.button(f.right1))));
f.mainRows.push(f.m1);assert.throws(()=>api.contactFrom(f.button(f.right1)),/única/);
assert(api.phoneMatches('663****92','663123492'));assert(api.phoneMatches('663****92','663****92'));assert(!api.phoneMatches('663****92','663123493'));assert(!api.phoneMatches('6*******2','663123492'));assert(!api.phoneMatches('663****92','66*****92'));
console.log('Plan de trabajo: tablas fijas, filas reordenadas, contactos ambiguos, máscaras y reciclaje DOM OK');
