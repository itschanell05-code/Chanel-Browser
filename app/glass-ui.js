'use strict';
// Browser chrome helpers. No network access, permission grants, or clipboard reads.
function safeTint(value){
 if(typeof value!=='string')return '';
 if(/^#[0-9a-f]{6}$/i.test(value))return value.toLowerCase();
 const m=value.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
 if(!m||m.slice(1).some(x=>Number(x)>255))return '';
 return '#'+m.slice(1).map(x=>Number(x).toString(16).padStart(2,'0')).join('');
}
function editActions(p={}){
 const f=p.editFlags||{},editable=p.isEditable===true,password=p.formControlType==='input-password',out=[];
 if(editable&&f.canUndo===true)out.push(['Deshacer','undo']);
 if(editable&&f.canRedo===true)out.push(['Rehacer','redo']);
 if(editable&&!password&&f.canCut===true)out.push(['Cortar','cut']);
 if(!password&&f.canCopy===true&&typeof p.selectionText==='string'&&p.selectionText.length)out.push(['Copiar texto','copy']);
 if(editable&&f.canPaste===true)out.push(['Pegar','paste']);
 if(editable&&f.canDelete===true)out.push(['Eliminar','delete']);
 if(f.canSelectAll===true)out.push(['Seleccionar todo','selectAll']);
 // Only the actual loaded image in the native context, never a network fetch or hidden data.
 if(!password&&p.mediaType==='image'&&p.hasImageContents===true&&p.mediaFlags?.canSave===true&&Number.isInteger(p.x)&&Number.isInteger(p.y))out.push(['Copiar imagen','copyImageAt']);
 return out;
}
const CURSORS={
 arrow:['M5 3 5 25 11 19 16 29 20 27 15 17 24 17Z',5,3,'default'],
 hand:['M12 15V5a2 2 0 0 1 4 0v9-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v4-1a2 2 0 0 1 4 0v4c0 6-4 9-9 9h-2c-3 0-5-2-7-5l-5-7a2 2 0 0 1 3-2l4 4Z',14,5,'pointer'],
 text:['M10 4h12v3h-4v18h4v3H10v-3h4V7h-4Z',16,16,'text'],
 grab:['M8 16V8a2 2 0 0 1 4 0v6-2V5a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v6-3a2 2 0 0 1 4 0v11c0 6-4 9-8 9-4 0-7-3-9-7l-3-5a2 2 0 0 1 4-2Z',16,16,'grab'],
 cross:['M15 3h2v12h12v2H17v12h-2V17H3v-2h12Z',16,16,'crosshair'],
 forbidden:['M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm-8 5 15 15',16,16,'not-allowed']
};
function cursorValue(kind){const [d,x,y,fallback]=CURSORS[kind];const svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="'+d+'" fill="'+(kind==='forbidden'?'none':'#151519')+'" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") '+x+' '+y+', '+fallback;}
function cursorCSS(shell=false){const root=shell?'body[data-custom-cursor="true"] ':'';return [
 root+':where('+ (shell?'header,main,#panel':'html') +'){cursor:'+cursorValue('arrow')+'}',
 root+':where(a[href],button,[role="button"],label[for],summary,select'+(shell?',.tab,.shortcut':'')+'){cursor:'+cursorValue('hand')+'}',
 root+':where(input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="password"],input[type="url"],input[type="tel"],textarea,[contenteditable="true"]){cursor:'+cursorValue('text')+'}',
 root+':where(button:disabled,input:disabled,select:disabled,[aria-disabled="true"]){cursor:'+cursorValue('forbidden')+'}',
 root+':where([draggable="true"],[style*="cursor: grab"],[style*="cursor:grab"]){cursor:'+cursorValue('grab')+'}',
 root+':where([style*="cursor: crosshair"],[style*="cursor:crosshair"]){cursor:'+cursorValue('cross')+'}'
 ].join('\n');}
function cursorEligible(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!/^(?:accounts\.|account\.|myaccount\.|consent\.|gsi\.)/i.test(u.hostname);}catch{return false;}}
function linkPreview(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.origin+u.pathname.slice(0,300)+(u.search?'?…':'')+(u.hash?'#…':''):'';}catch{return '';}}
module.exports={safeTint,editActions,cursorCSS,cursorEligible,linkPreview};
