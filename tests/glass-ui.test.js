'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {safeTint,editActions,cursorCSS,cursorEligible,linkPreview}=require('../app/glass-ui');
assert.equal(safeTint('#ABCDEF'),'#abcdef');assert.equal(safeTint('rgb(1, 2, 255)'),'#0102ff');for(const v of ['transparent','rgba(1,2,3,.5)','rgb(256,0,0)','#123456; color:red',null])assert.equal(safeTint(v),'');
const flags={canCopy:true,canCut:true,canPaste:true,canSelectAll:true,canUndo:true,canRedo:true,canDelete:true};
const methods=p=>editActions(p).map(x=>x[1]);
assert.deepEqual(methods({selectionText:'visible',editFlags:flags}),['copy','selectAll']);assert.deepEqual(methods({isEditable:true,selectionText:'visible',editFlags:flags}),['undo','redo','cut','copy','paste','delete','selectAll']);
assert(!methods({isEditable:true,formControlType:'input-password',selectionText:'secret',editFlags:flags}).includes('copy'));assert(!methods({selectionText:'hidden',editFlags:{canCopy:false}}).includes('copy'));
assert.deepEqual(methods({mediaType:'image',hasImageContents:true,mediaFlags:{canSave:true},x:2,y:3}),['copyImageAt']);assert.deepEqual(methods({mediaType:'image',hasImageContents:true,mediaFlags:{canSave:false},x:2,y:3}),['copyImageAt']);assert.deepEqual(methods({mediaType:'image',hasImageContents:false,mediaFlags:{canSave:true},x:2,y:3}),[]);
assert(cursorCSS().includes('data:image/svg+xml'));assert(cursorCSS().includes('%23151519'));assert(cursorCSS().includes('crosshair'));assert(!cursorCSS().includes('!important'));assert(cursorCSS(true).includes('data-custom-cursor="true"'));assert(cursorEligible('https://cc.exprescredito.com/'));assert(!cursorEligible('https://accounts.google.com/'));assert(!cursorEligible('https://accounts.youtube.com/accounts/SetSID'));assert(!cursorEligible('file:///a'));
assert.equal(linkPreview('https://example.com/a?token=private#secret'),'https://example.com/a?…#…');assert.equal(linkPreview('https://user:pass@example.com/'),'');assert.equal(linkPreview('javascript:alert(1)'),'');
const read=n=>fs.readFileSync(path.join(__dirname,'../app',n),'utf8');assert(read('main.js').includes("case 'tabContext':if(!fromMenu&&Number.isSafeInteger(value))"));assert(read('main.js').includes("did-change-theme-color"));assert(read('renderer.js').includes("send('tabContext',tab.id)"));assert(read('renderer.js').includes('favoriteMark(mark,x.url,x.title)'));assert(read('startup.css').includes('border:6px solid #ffb5f3'));console.log('Glass: sanitized tint, clipboard native actions, password restrictions, cursor and tab menu OK');

assert.deepEqual(methods({mediaType:'canvas',x:2,y:3}),['copyImageAt']);
