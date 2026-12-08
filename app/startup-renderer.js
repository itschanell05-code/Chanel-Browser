'use strict';
// Original short sonic identity. Local synthesis: no media downloads, recordings or external libraries.
let started=false;
function startupSound(){
 if(new URLSearchParams(location.search).get('mute')==='1')return;
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 let ctx;
 try{
  ctx=new Audio();const master=ctx.createGain();master.gain.value=.18;master.connect(ctx.destination);
  const play=()=>{const t=ctx.currentTime+.035;
   function tone(freq,offset,duration,volume,type='sine',slide=freq){
    const o=ctx.createOscillator(),g=ctx.createGain(),a=t+offset,b=a+duration;
    o.type=type;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(slide,b);
    g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(volume,a+.065);g.gain.exponentialRampToValueAtTime(.0001,b);
    o.connect(g);g.connect(master);o.start(a);o.stop(b+.02);
   }
   tone(110,0,.78,.30,'sine',165);tone(220,.15,.8,.13,'triangle',330);
   tone(493.88,.43,.95,.27);tone(739.99,.84,1.05,.22);tone(987.77,1.22,1.28,.20);
   tone(1479.98,1.24,.96,.05);tone(659.25,1.34,1.02,.13);
   setTimeout(()=>ctx.close().catch(()=>{}),2650);
  };
  ctx.resume().then(play).catch(()=>ctx.close().catch(()=>{}));
 }catch{if(ctx)ctx.close().catch(()=>{});}
}
window.startChanelIntro=()=>{if(started)return false;started=true;document.body.classList.add('play');startupSound();return true;};
