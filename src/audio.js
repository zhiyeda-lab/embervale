import {zzfx,setZzfxContext} from './zzfx.js';
// Tiny WebAudio synth: wind, birdsong, a slow pentatonic pad with harp
// arpeggios, lake water, landmark motifs, chimes and the great bell.
// All procedural and original — no audio files, fully offline.
let ctx=null,master=null,echo=null,muted=false;
let waterGain=null,padTimer=null,arpTimer=null,lastPosCheck=0;
const motifCooldown={};

// Landmark spots (mirrors world.js LANDMARKS) with a signature motif each:
// [root Hz, motif as semitone offsets from root].
const SPOTS=[
  {id:'village',x:-98,z:58,root:220,notes:[0,4,7]},      // warm home chord
  {id:'arch',x:-38,z:18,root:261.6,notes:[0,7,12]},      // open gate
  {id:'lake',x:48,z:42,root:293.7,notes:[12,7,4]},       // falling ripple
  {id:'grove',x:-72,z:-52,root:329.6,notes:[0,3,7,10]},  // lantern shimmer
  {id:'windmill',x:18,z:-72,root:196,notes:[0,7,0,7]},   // turning sails
  {id:'shrine',x:112,z:-72,root:392,notes:[0,12,19]},    // crystal sparkle
  {id:'tower',x:58,z:-128,root:164.8,notes:[0,7,12]},    // bell foreshadow
];
const LAKE={x:48,z:42};
// A-minor pentatonic pool for pads/arpeggios (A C D E G).
const PENTA=[110,130.81,146.83,164.81,196,220,261.63,293.66,329.63,392,440];
// Slow chord drift: Am – C(add9) – G – Em, all inside the pentatonic pool.
const CHORDS=[[110,164.81,261.63],[130.81,196,293.66],[98,146.83,246.94],[82.41,123.47,164.81]];
let chordIdx=0;

export function startAudio(){
  if(ctx)return;
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  const comp=ctx.createDynamicsCompressor();
  comp.threshold.value=-18;comp.ratio.value=6;comp.connect(ctx.destination);
  master=ctx.createGain();master.gain.value=.5;master.connect(comp);setZzfxContext(ctx,master);
  // Echo send: dotted delay + soft feedback, a cheap hall for plucks/pads.
  echo=ctx.createGain();echo.gain.value=.5;
  const delay=ctx.createDelay(1);delay.delayTime.value=.38;
  const fb=ctx.createGain();fb.gain.value=.34;
  const damp=ctx.createBiquadFilter();damp.type='lowpass';damp.frequency.value=1800;
  const wet=ctx.createGain();wet.gain.value=.33;
  echo.connect(delay);delay.connect(damp).connect(fb).connect(delay);
  delay.connect(wet).connect(master);

  // Shared looping noise buffer for wind + water.
  const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const noise=()=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;return s};

  // Lake water: band-passed noise, gain driven by distance in updateAudio().
  const waterFilter=ctx.createBiquadFilter();waterFilter.type='bandpass';
  waterFilter.frequency.value=760;waterFilter.Q.value=.55;
  waterGain=ctx.createGain();waterGain.gain.value=0;
  const waterSrc=noise();waterSrc.connect(waterFilter).connect(waterGain).connect(master);waterSrc.start();
  const lap=ctx.createOscillator(),lapGain=ctx.createGain();
  lap.frequency.value=.23;lapGain.gain.value=.35; // gentle lapping swell (scaled by waterGain)
  const lapScale=ctx.createGain();lapScale.gain.value=.012;
  lap.connect(lapGain).connect(lapScale).connect(waterGain.gain);lap.start();

  startWind(buf);
  padChord();padTimer=setInterval(padChord,8000);
  arpTimer=setInterval(()=>{if(!muted&&Math.random()<.8)harp()},2900);
  setInterval(()=>{if(!muted&&Math.random()<.55)chirp()},4200);
}
function startWind(buf){
  const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;
  const g=ctx.createGain();g.gain.value=.035;
  src.connect(filter).connect(g).connect(master);src.start();
  const lfo=ctx.createOscillator(),lg=ctx.createGain();
  lfo.frequency.value=.07;lg.gain.value=.016;lfo.connect(lg).connect(g.gain);lfo.start();
}
// One slow pad chord: detuned triangle+sine pair per note, long crossfade.
function padChord(){
  if(!ctx||muted)return;
  const notes=CHORDS[chordIdx++%CHORDS.length],t=ctx.currentTime;
  for(const f of notes)for(const det of[-4,4]){
    const o=ctx.createOscillator(),g=ctx.createGain(),fl=ctx.createBiquadFilter();
    o.type=det<0?'triangle':'sine';o.frequency.value=f;o.detune.value=det;
    fl.type='lowpass';fl.frequency.value=950;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(.021,t+3.2);
    g.gain.setValueAtTime(.021,t+6.4);
    g.gain.linearRampToValueAtTime(0,t+10.5);
    o.connect(fl).connect(g);g.connect(master);g.connect(echo);
    o.start(t);o.stop(t+10.6);
  }
}
// Sparse harp pluck from the pentatonic pool, sent to the echo hall.
function harp(){
  if(!ctx||muted)return;
  const f=PENTA[4+Math.floor(Math.random()*(PENTA.length-4))];
  pluck(f,.05,0);
  if(Math.random()<.35)pluck(f*1.5,.028,.42); // answering fifth, sometimes
}
function pluck(freq,vol,when){
  const t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();
  o.type='triangle';o.frequency.value=freq;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);
  g.gain.exponentialRampToValueAtTime(.0001,t+2.6);
  o.connect(g);g.connect(master);g.connect(echo);o.start(t);o.stop(t+2.7);
}
function tone(freq,dur,type='sine',vol=.16,when=0,slide=0,sendEcho=false){
  if(!ctx||muted)return;
  const t=ctx.currentTime+when,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(master);if(sendEcho)g.connect(echo);
  o.start(t);o.stop(t+dur+.05);
}
function chirp(){const f=2100+Math.random()*900;tone(f,.16,'sine',.035,0,f*1.35);tone(f*1.2,.13,'sine',.03,.19,f*.9)}

// Called from the game loop with the player position: lake water swells
// near Mirror Lake, and each landmark plays its motif on approach.
export function updateAudio(x,z){
  if(!ctx)return;
  const now=performance.now();
  if(now-lastPosCheck<250)return;
  lastPosCheck=now;
  if(waterGain){
    const dist=Math.hypot(x-LAKE.x,z-LAKE.z);
    const target=Math.max(0,1-dist/75)*.05;
    waterGain.gain.setTargetAtTime(muted?0:target,ctx.currentTime,.6);
  }
  if(muted)return;
  for(const s of SPOTS){
    if(Math.hypot(x-s.x,z-s.z)<30&&now-(motifCooldown[s.id]||0)>45000){
      motifCooldown[s.id]=now;
      s.notes.forEach((semi,i)=>
        pluck(s.root*Math.pow(2,semi/12),.055,i*.34));
    }
  }
}

export const sfx={
  pickup(){if(!muted)zzfx(.5,.02,1175,.01,.08,.22,1,1.6,2);tone(880,.35,'sine',.14,0,0,true);tone(1320,.45,'sine',.11,.09,0,true);tone(1760,.5,'sine',.05,.16,0,true)},
  quest(){[523,659,784,1047].forEach((f,i)=>tone(f,.6,'triangle',.13,i*.11,0,true));
    [262,392].forEach((f,i)=>tone(f,1.1,'sine',.06,i*.11,0,true))},
  beacon(){tone(196,1.6,'triangle',.2,0,0,true);tone(392,1.4,'sine',.12,.08,0,true);
    tone(587,1.1,'sine',.08,.16,0,true);tone(784,1.3,'sine',.06,.24,0,true);
    pluck(392,.05,.5);pluck(587,.04,.84)},
  bell(){[110,164.8,220,277,330].forEach((f,i)=>tone(f,3.8,'sine',.2-i*.03,i*.02,0,true));
    [523,659,784].forEach((f,i)=>pluck(f,.05,1.1+i*.38))},
  step(run){tone((run?95:80)*(0.92+Math.random()*.16),.09,'triangle',.025)},
  mount(){if(!muted)zzfx(.35,.05,392,.02,.1,.25,0,1.2,1);tone(330,.25,'triangle',.1,0,0,true);tone(440,.3,'triangle',.09,.1,0,true);tone(660,.35,'sine',.05,.2,0,true)},
  jump(){if(!muted)zzfx(.22,.08,330,.03,.06,.14,0,1.4,3)},
  land(){if(!muted)zzfx(.3,.1,140,.01,.05,.12,0,1,-2)},
  discover(){tone(659,.45,'sine',.1,0,0,true);tone(988,.6,'sine',.09,.1,0,true);tone(1319,.7,'sine',.05,.2,0,true)},
};
export function toggleMute(){muted=!muted;if(master)master.gain.value=muted?0:.5;return muted}
