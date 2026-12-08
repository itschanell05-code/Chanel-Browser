'use strict';
const main=document.getElementById('items');let stack=[];
function draw(rows){main.replaceChildren();if(stack.length>1){const back=document.createElement('button');back.textContent='‹  Volver';back.className='back';back.onclick=()=>{stack.pop();draw(stack.at(-1));};main.append(back);}
 for(const item of rows){if(item.separator){main.append(document.createElement('hr'));continue;}const b=document.createElement('button');b.type='button';b.role='menuitem';b.disabled=!item.enabled;const text=document.createElement('span');text.textContent=item.label;b.append(text);if(item.children){const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent='›';b.append(arrow);}b.onclick=()=>{if(item.children){stack.push(item.children);draw(item.children);}else window.macMenu.choose(item.id);};main.append(b);}
 main.scrollTop=0;main.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
window.macMenu.onData(data=>{document.body.classList.toggle('dark',!!data.dark);stack=[data.rows];draw(data.rows);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(stack.length>1){stack.pop();draw(stack.at(-1));}else window.macMenu.choose(0);}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const buttons=[...main.querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;const index=buttons.indexOf(document.activeElement);buttons[(index+(e.key==='ArrowDown'?1:buttons.length-1))%buttons.length].focus();}});
