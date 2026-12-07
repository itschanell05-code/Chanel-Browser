'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'../app/style.css'),'utf8');
const midnight=css.slice(css.indexOf('/* 0.4.9 — Midnight'));
assert.ok(midnight.startsWith('/* 0.4.9'));
assert.match(css,/body\{[^}]*color:var\(--ink\)/);
assert.match(midnight,/body\[data-theme=dark\]\{[^}]*color-scheme:dark;[^}]*color:var\(--ink\)/);
assert.match(midnight,/\.toolbar svg\{stroke:currentColor\}/);
assert.match(midnight,/\.shortcut \.mark\{color:var\(--midnight-accent\)/);
assert.match(midnight,/input::placeholder\{color:var\(--muted\);opacity:1\}/);
assert.match(midnight,/\.primary\{background:var\(--midnight-accent\)!important;color:var\(--midnight-on-accent\)!important\}/);
assert.match(midnight,/#updateBadge\{background:#20704e!important;color:#fff!important\}/);
const rgb=h=>h.match(/\w\w/g).map(c=>parseInt(c,16)/255);
function luminance(rgb){return rgb.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const ink=rgb('f1f3f7'),muted=rgb('bfc6d2'),accentMin=[.7,.7,.7];
for(const surface of ['24262d','1c1e24','323640','434955','474f5e','242730','414652']){
 assert.ok(ratio(ink,rgb(surface))>=4.5,surface);
 assert.ok(ratio(muted,rgb(surface))>=4.5,surface);
 assert.ok(ratio(accentMin,rgb(surface))>=3,surface);
}
assert.ok(ratio(accentMin,rgb('171a20'))>=4.5);
assert.ok(ratio([1,1,1],rgb('20704e'))>=4.5);
console.log('Medianoche: herencia de color, SVG, campos, controles y contraste de paleta OK');
