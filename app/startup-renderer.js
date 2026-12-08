'use strict';
// Original kawaii sonic logo: bubble, soft music-box bells, and a tiny sparkling cadence.
let started=false;
function startupSound(){
 if(new URLSearchParams(location.search).get('mute')==='1')return;
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 let ctx;
 try{
  ctx=new Audio();const master=ctx.createGain();master.gain.value=.21;master.connect(ctx.destination);
  const play=()=>{const t=ctx.currentTime+.025;
   function voice(freq,offset,duration,volume,type='sine',end=freq,attack=.024){
    const o=ctx.createOscillator(),g=ctx.createGain(),a=t+offset,b=a+duration;
    o.type=type;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(end,b);
    g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(volume,a+attack);
    g.gain.exponentialRampToValueAtTime(.0001,b);o.connect(g);g.connect(master);o.start(a);o.stop(b+.005);
   }
   function bell(freq,offset,volume=.25,duration=.65){
    voice(freq,offset,duration,volume,'sine');
    voice(freq*2,offset,.26,volume*.14,'sine');
    voice(freq*3.01,offset,.14,volume*.05,'sine');
   }
   // Gentle bubble-pop accompanies the monogram entering.
   voice(310,0,.20,.22,'sine',650,.035);voice(550,.12,.19,.12,'sine',875,.022);
   bell(587.33,.22,.24,.55);bell(739.99,.39,.22,.62);bell(880,.58,.24,.68);
   // A light, ascending melody follows the orbit and the title reveal.
   bell(987.77,.90,.20,.60);bell(1174.66,1.12,.23,.74);bell(1479.98,1.33,.16,.72);
   bell(880,1.45,.11,.84);bell(1174.66,1.65,.17,.88);bell(1760,1.84,.11,.67);
   bell(2349.32,2.02,.06,.46);voice(440,1.40,1.12,.035,'triangle');
   setTimeout(()=>ctx.close().catch(()=>{}),2650);
  };
  ctx.resume().then(play).catch(()=>ctx.close().catch(()=>{}));
 }catch{if(ctx)ctx.close().catch(()=>{});}
}
window.startChanelIntro=()=>{if(started)return false;started=true;document.body.classList.add('play');startupSound();return true;};
