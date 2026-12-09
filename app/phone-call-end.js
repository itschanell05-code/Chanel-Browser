'use strict';
// A button dispatch is not a SIP completion. Require two consecutive observations
// of the same panel returning to idle, never infer success from a missing panel.
const IDLE=new Set(['online','registered','ready','disconnected','offline','unregistered']);
function observeEnd(previous,state,now=Date.now()){
 if(!previous)return {pending:null,outcome:'none'};
 if(now>=previous.deadline)return {pending:null,outcome:'timeout'};
 const same=state?.available===true&&state.panelKey===previous.key;
 const idle=same&&state.callPresent===false&&state.canHangup===false&&IDLE.has(state.status);
 const samples=idle?previous.samples+1:0;
 return samples>=2?{pending:null,outcome:'ended'}:{pending:{...previous,samples},outcome:'waiting'};
}
module.exports={observeEnd};