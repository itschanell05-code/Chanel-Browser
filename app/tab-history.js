'use strict';
function liveContents(tab){try{const w=tab?.view?.webContents;return w&&!(typeof w.isDestroyed==='function'&&w.isDestroyed())?w:null;}catch{return null;}}
function historyMethod(tab,method){try{const w=liveContents(tab);if(!w)return null;const h=w.navigationHistory;if(h&&typeof h[method]==='function')return ()=>h[method]();if(typeof w[method]==='function')return ()=>w[method]();return null;}catch{return null;}}
function canNavigate(tab,dir){try{return !!historyMethod(tab,dir==='back'?'canGoBack':'canGoForward')?.();}catch{return false;}}
function moveHistory(tab,dir){try{if(!canNavigate(tab,dir))return false;const fn=historyMethod(tab,dir==='back'?'goBack':'goForward');if(!fn)return false;fn();return true;}catch{return false;}}
module.exports={liveContents,canNavigate,moveHistory};
