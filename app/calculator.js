'use strict';
// Recursive-descent calculator: arithmetic only, no eval or executable input.
function calculate(raw){
 if(typeof raw!=='string'||raw.length>160)throw Error('Expresión inválida');
 const s=raw.replace(/\s/g,'').replace(/×/g,'*').replace(/÷/g,'/').replace(/,/g,'.').replace(/−/g,'-');
 let i=0,depth=0;
 function primary(){if(++depth>32)throw Error('Demasiados paréntesis');let n;if(s[i]==='('){i++;n=expr();if(s[i++]!==')')throw Error('Falta cerrar paréntesis');}else{const m=s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);if(!m)throw Error('Número esperado');i+=m[0].length;n=Number(m[0]);}depth--;while(s[i]==='%'){i++;n/=100;}return n;}
 function unary(){if(s[i]==='+'||s[i]==='-'){const sign=s[i++];const x=unary();return sign==='-'?-x:x;}return primary();}
 function term(){let n=unary();while(s[i]==='*'||s[i]==='/'){const op=s[i++],x=unary();n=op==='*'?n*x:n/x;}return n;}
 function expr(){let n=term();while(s[i]==='+'||s[i]==='-'){const op=s[i++],x=term();n=op==='+'?n+x:n-x;}return n;}
 const result=expr();if(i!==s.length||!Number.isFinite(result))throw Error('Operación no válida');return String(Number(result.toPrecision(12)));
}
if(typeof module!=='undefined')module.exports={calculate};
