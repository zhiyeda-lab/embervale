// EMBERVALE — cross a cooling crater on foot or stag-back.
// Third-person open world: Pilgrim Road route, five-task story, seven
// landmarks, a rideable stag, live minimap and a full parchment map.
import * as THREE from 'three';
import {buildWorld,animateWorld,groundHeight,surfaceHeight,isOnRoad,colliders,LANDMARKS,WORLD_R,makeGlow,getGlowTex} from './world.js';
import {buildPilgrim,animatePilgrim,buildStag,animateStag,buildVillager} from './character.js';
import {QUESTS,DIALOG} from './quests.js';
import {drawMap} from './minimap.js';
import {startAudio,sfx,toggleMute,updateAudio} from './audio.js';

const $=id=>document.getElementById(id);
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(58,1,.1,900);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

const refs=buildWorld(scene);
const pilgrim=buildPilgrim();pilgrim.group.scale.setScalar(1.18);scene.add(pilgrim.group);
// Hero marker: gold ground ring + soft glow so the pilgrim reads at a glance.
const heroRing=new THREE.Mesh(new THREE.TorusGeometry(1.55,.09,10,40),
  new THREE.MeshBasicMaterial({color:0xffc95e,transparent:true,opacity:.9}));
heroRing.rotation.x=Math.PI/2;scene.add(heroRing);
const heroGlow=makeGlow(0xffb84d,6.5,.4);scene.add(heroGlow);
const stag=buildStag();scene.add(stag.group);

// Villagers with home spots and gentle wandering.
const villagers=[
  {name:'Elder Mara',x:-98,z:54,home:[-98,54],dialog:'elderStart',fixed:true},
  {name:'Tam the Fisher',x:16,z:95,home:[16,95],dialog:'fisher'},
  {name:'Wren, Grove Keeper',x:-66,z:-44,home:[-66,-44],dialog:'keeper'},
  {name:'Old Boro',x:24,z:-64,home:[24,-64],dialog:'miller'},
  {name:'Pip',x:-90,z:66,home:[-90,66],dialog:'elderLater'},
].map((v,i)=>{const mesh=buildVillager(i);scene.add(mesh);return {...v,mesh,phase:i*1.7}});

// Objective beacon: a pillar of light plus floating marker.
const pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.1,2.2,70,14,1,true),
  new THREE.MeshBasicMaterial({color:0xffb84d,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false}));
scene.add(pillar);
const marker=new THREE.Mesh(new THREE.OctahedronGeometry(1),
  new THREE.MeshStandardMaterial({color:0xffca6a,emissive:0xff8c1a,emissiveIntensity:2}));
marker.scale.y=1.7;scene.add(marker);
const markerGlow=makeGlow(0xffa63d,9,.65);scene.add(markerGlow);
// Dotted route markers from player to objective.
const routeDots=[];
for(let i=0;i<26;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.34,8,8),
  new THREE.MeshBasicMaterial({color:0xffca6a,transparent:true,opacity:.85}));
  scene.add(d);routeDots.push(d)}
// Finale fireworks.
const fireworks=[];
function launchFireworks(x,z){
  for(let burst=0;burst<7;burst++){
    const n=130,pos=new Float32Array(n*3),vel=[];
    const cx=x+(Math.random()-.5)*70,cy=groundHeight(x,z)+42+Math.random()*22,cz=z+(Math.random()-.5)*70;
    for(let i=0;i<n;i++){pos.set([cx,cy,cz],i*3);
      const a=Math.random()*6.28,b=Math.acos(2*Math.random()-1),s=9+Math.random()*10;
      vel.push([Math.sin(b)*Math.cos(a)*s,Math.cos(b)*s,Math.sin(b)*Math.sin(a)*s])}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({
      color:[0xffca6a,0xff8fab,0x9be7ff,0xb6f09c][burst%4],size:1.15,transparent:true,opacity:1}));
    scene.add(pts);fireworks.push({pts,vel,life:-burst*.55});
  }
}

// Ambient embers drifting around the player (visual warmth, cheap).
const EMBER_N=220,emberPos=new Float32Array(EMBER_N*3),emberSeed=new Float32Array(EMBER_N*3);
for(let i=0;i<EMBER_N;i++){const j=i*3;
  emberPos[j]=-98+(Math.random()-.5)*52;emberPos[j+1]=Math.random()*20;emberPos[j+2]=72+(Math.random()-.5)*52;
  emberSeed[j]=Math.random()*6.28;emberSeed[j+1]=.5+Math.random()*1.2;emberSeed[j+2]=.5+Math.random()*1.4;}
const emberGeo=new THREE.BufferGeometry();
emberGeo.setAttribute('position',new THREE.BufferAttribute(emberPos,3));
const emberPts=new THREE.Points(emberGeo,new THREE.PointsMaterial({color:0xffb84d,size:.34,map:getGlowTex(),
  transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));
emberPts.frustumCulled=false;scene.add(emberPts);
function updateEmbers(dt,t){
  for(let i=0;i<EMBER_N;i++){const j=i*3,ph=emberSeed[j];
    emberPos[j]+=Math.cos(t*emberSeed[j+2]+ph)*.55*dt;
    emberPos[j+1]+=emberSeed[j+1]*dt;
    emberPos[j+2]+=Math.sin(t*emberSeed[j+2]*.9+ph*1.7)*.55*dt;
    const gy=groundHeight(player.x,player.z);
    if(emberPos[j+1]>gy+22)emberPos[j+1]=gy+.5;
    if(emberPos[j+1]<gy+.3)emberPos[j+1]=gy+.3;
    for(const ax of[0,2]){const c=ax?player.z:player.x;
      emberPos[j+ax]=c+(((emberPos[j+ax]-c+26)%52+52)%52)-26;}
  }
  emberGeo.attributes.position.needsUpdate=true;
}
// Pickup / landing bursts.
const bursts=[];
function burst(x,y,z,color,n=42,spread=5.5){
  const pos=new Float32Array(n*3),vel=new Float32Array(n*3);
  for(let i=0;i<n;i++){const j=i*3,u=Math.random()*2-1,a=Math.random()*6.28,sp=spread*(.4+Math.random()*.8);
    pos[j]=x;pos[j+1]=y;pos[j+2]=z;
    vel[j]=Math.sqrt(1-u*u)*Math.cos(a)*sp;vel[j+1]=(u*.6+.75)*sp;vel[j+2]=Math.sqrt(1-u*u)*Math.sin(a)*sp;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const material=new THREE.PointsMaterial({color,size:.5,map:getGlowTex(),transparent:true,opacity:1,
    depthWrite:false,blending:THREE.AdditiveBlending});
  const pts=new THREE.Points(geo,material);pts.frustumCulled=false;scene.add(pts);
  bursts.push({pts,geo,material,pos,vel,life:0,dur:.95});
}
function updateBursts(dt){
  for(let b=bursts.length-1;b>=0;b--){const B=bursts[b];B.life+=dt;
    if(B.life>=B.dur){scene.remove(B.pts);B.geo.dispose();B.material.dispose();bursts.splice(b,1);continue}
    for(let i=0;i<B.vel.length;i+=3){B.vel[i+1]-=9*dt;
      B.pos[i]+=B.vel[i]*dt;B.pos[i+1]+=B.vel[i+1]*dt;B.pos[i+2]+=B.vel[i+2]*dt;}
    B.geo.attributes.position.needsUpdate=true;
    B.material.opacity=1-B.life/B.dur;
  }
}
// Center quest banner (queue-safe).
const bannerQueue=[];let bannerBusy=false;
function showBanner(title,sub=''){bannerQueue.push([title,sub]);pumpBanner()}
function pumpBanner(){
  if(bannerBusy||!bannerQueue.length)return;bannerBusy=true;
  const [title,sub]=bannerQueue.shift(),el=$('banner');
  $('banner-title').textContent=title;$('banner-sub').textContent=sub;
  el.classList.remove('hidden','banner-out');el.classList.add('banner-in');
  setTimeout(()=>{el.classList.add('banner-out');
    setTimeout(()=>{el.classList.add('hidden');el.classList.remove('banner-in','banner-out');
      bannerBusy=false;pumpBanner()},450)},2400);
}

const state={
  started:false,quest:0,shards:0,stones:0,discovered:new Set(['village']),
  riding:false,mapOpen:false,dialogOpen:false,helpOpen:false,won:false,time:0,
};
const player={x:-98,z:72,y:0,vy:0,heading:Math.PI,speed:0,grounded:true};
const stagPos={x:-92,z:70,heading:Math.PI-.4};
let camYaw=Math.PI,camPitch=.15,camDist=8;
let jumpBuffer=0,coyote=0,camBlend=0,landDip=0,frameAcc=0,frameN=0,qualityChecked=false;
const keys={};
addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(e.code==='Space')e.preventDefault();
  if(e.code==='Space')jumpBuffer=.13;
  if(e.code==='KeyH'){toggleHelp();return}
  if(e.code==='Escape'&&state.helpOpen){toggleHelp();return}
  if(!state.started){if(e.code==='Enter')start();return}
  if(e.code==='KeyM'&&!state.helpOpen)toggleMap();
  if(e.code==='Escape'&&state.mapOpen)toggleMap();
  if(e.code==='KeyE')interact();
  if(e.code==='KeyF')toggleRide();
});
addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{
  if(!dragging)return;
  camYaw-=(e.clientX-lastX)*.005;camPitch=Math.max(.06,Math.min(1.15,camPitch+(e.clientY-lastY)*.004));
  lastX=e.clientX;lastY=e.clientY;
});
canvas.addEventListener('wheel',e=>{camDist=Math.max(5.5,Math.min(24,camDist+e.deltaY*.02))});

function objective(){
  if(state.quest===1){const s=refs.shards.find(s=>!s.taken);return s?{x:s.x,z:s.z}:QUESTS[1]}
  if(state.quest===2){const b=refs.beacons.find(b=>!b.lit);return b?{x:b.x,z:b.z}:QUESTS[2]}
  return QUESTS[state.quest];
}
function refreshQuest(){
  const q=QUESTS[state.quest];
  $('quest-title').textContent=q.title;$('quest-body').textContent=q.body;
  $('quest-chain').innerHTML=QUESTS.slice(0,4).map((s,i)=>
    `<li class="${i<state.quest?'done':i===state.quest?'now':''}">${s.title}</li>`).join('');
  $('chip-shards').textContent=`◆ Ember shards ${state.shards}/3`;
  $('chip-places').textContent=`⌖ Places ${state.discovered.size}/7`;
  $('chip-stones').textContent=`✦ Waystones ${state.stones}/12`;
}
let toastTimer=0;
function toast(html,ms=3400){const t=$('toast');t.innerHTML=html;t.classList.remove('hidden');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),ms)}
function showDialog(key){
  const d=DIALOG[key];$('dialog-name').textContent=d.name;$('dialog-text').textContent=d.text;
  $('dialog').classList.remove('hidden');state.dialogOpen=true;
}
$('dialog-btn').onclick=()=>{$('dialog').classList.add('hidden');state.dialogOpen=false};
function toggleHelp(){
  state.helpOpen=!state.helpOpen;$('help').classList.toggle('hidden',!state.helpOpen);
}
function toggleMap(){
  state.mapOpen=!state.mapOpen;$('map').classList.toggle('hidden',!state.mapOpen);
  if(state.mapOpen)drawMap($('bigmap'),player,objective(),state.discovered,true);
}
function nearestInteract(){
  const spots=[];
  villagers.forEach(v=>spots.push({kind:'npc',x:v.x,z:v.z,label:`E — Talk to ${v.name}`,v}));
  if(state.quest===2)refs.beacons.filter(b=>!b.lit).forEach(b=>
    spots.push({kind:'beacon',x:b.x,z:b.z,label:`E — Light the ${b.name}`,b}));
  if(state.quest===3)spots.push({kind:'bell',x:58,z:-120,label:'E — Ring the Sunken Bell'});
  let best=null,bd=9.5;
  for(const s of spots){const d=Math.hypot(player.x-s.x,player.z-s.z);if(d<bd){bd=d;best=s}}
  return best;
}
function interact(){
  if(state.dialogOpen){$('dialog-btn').click();return}
  const hit=nearestInteract();if(!hit)return;
  if(hit.kind==='npc'){
    if(hit.v.name==='Elder Mara'&&state.quest===0){
      showDialog('elderStart');state.quest=1;refreshQuest();sfx.quest();
      showBanner('Gather 3 Ember Shards','Mirror Lake · Lantern Grove · Pilgrim Arch');
    }else showDialog(hit.v.dialog==='elderStart'?'elderLater':hit.v.dialog);
  }
  if(hit.kind==='beacon'){
    hit.b.lit=true;hit.b.flame.material=new THREE.MeshStandardMaterial({
      color:0xffa63d,emissive:0xff6b1a,emissiveIntensity:2.4,transparent:true,opacity:.95});
    hit.b.beam.material.opacity=.3;sfx.beacon();
    const lit=refs.beacons.filter(b=>b.lit).length;
    burst(hit.b.x,groundHeight(hit.b.x,hit.b.z)+7.5,hit.b.z,0xffa63d,70,7);
    toast(`🔥 ${hit.b.name} lit (${lit}/2)`);
    if(lit===2){state.quest=3;refreshQuest();sfx.quest();
      showBanner('Ring the Sunken Bell','Climb north to the bell tower')}
    else refreshQuest();
  }
  if(hit.kind==='bell'){
    state.quest=4;state.won=true;refreshQuest();sfx.bell();launchFireworks(58,-128);
    showBanner('EMBERVALE WAKES','The Sunken Bell answers');
    toast('🔔 The Sunken Bell answers across Embervale!',5200);
    setTimeout(()=>{$('win-stats').textContent=
      `You crossed the crater, lit both beacons and woke the bell. Places discovered ${state.discovered.size}/7 · Waystones ${state.stones}/12 · Time ${Math.floor(state.time/60)}:${String(Math.floor(state.time%60)).padStart(2,'0')}`;
      $('win').classList.remove('hidden')},2600);
  }
}
function toggleRide(){
  if(state.riding){state.riding=false;player.x=stagPos.x+3;player.z=stagPos.z;
    toast('You dismount. The stag waits here.');return}
  if(Math.hypot(player.x-stagPos.x,player.z-stagPos.z)<8){
    state.riding=true;sfx.mount();toast('🦌 Riding the ember stag — Shift to gallop, F to dismount');
  }else toast('The stag is not nearby. Look for 🦌 on your route.');
}
function start(){
  if(state.started)return;state.started=true;camBlend=0;startAudio();
  $('title').classList.add('hidden');
  for(const id of['hud','quest','minimap-wrap','controls','objective-pill'])$(id).classList.remove('hidden');
  refreshQuest();showBanner('Speak with Elder Mara','Follow the ◆ pillar and amber route — she waits by the village well');
  const steps=[[3500,'WASD move · drag mouse to look · Shift run · Space jump'],
    [9000,'E talk / interact · F ride the stag · M map · H help']];
  steps.forEach(([ms,msg])=>setTimeout(()=>{if(state.started&&state.quest===0)toast(msg,4200)},ms));
}
$('start').onclick=start;
$('roam').onclick=()=>$('win').classList.add('hidden');

// Screenshot staging: ?shot=1..4 places the pilgrim at real viewpoints
// with the matching quest state, for honest in-game captures.
const shot=new URLSearchParams(location.search).get('shot');
if(shot){
  const spots={
    '1':{x:-98,z:84,yaw:Math.PI,pitch:.3,dist:22,quest:0},
    '2':{x:-20,z:80,yaw:2.0,pitch:.3,dist:20,quest:1,shards:1,ride:true},
    '3':{x:112,z:-54,yaw:Math.PI,pitch:.28,dist:16,quest:2,shards:3},
    '4':{x:42,z:-100,yaw:2.62,pitch:.24,dist:23,quest:3,shards:3,beacons:true},
  }[shot];
  if(spots){
    player.x=spots.x;player.z=spots.z;player.heading=spots.yaw;
    camYaw=spots.yaw;camPitch=spots.pitch;camDist=spots.dist;
    state.quest=spots.quest;state.shards=spots.shards||0;
    if(spots.beacons)refs.beacons.forEach(b=>{b.lit=true;
      b.flame.material=new THREE.MeshStandardMaterial({color:0xffa63d,emissive:0xff6b1a,emissiveIntensity:2.4});
      b.beam.material.opacity=.3});
    if(spots.ride){state.riding=true;stagPos.x=player.x;stagPos.z=player.z;stagPos.heading=player.heading}
    else{stagPos.x=player.x+5;stagPos.z=player.z+3}
    LANDMARKS.forEach(l=>{if(Math.hypot(player.x-l.x,player.z-l.z)<95)state.discovered.add(l.id)});
    start();camBlend=1;
  }
}

const clock=new THREE.Clock();
let stepTimer=0,mapTimer=0;
function frame(){
  requestAnimationFrame(frame);
  const rawDt=clock.getDelta(),dt=Math.min(rawDt,.05),t=clock.elapsedTime;
  // Adaptive quality: weak GPUs drop pixel ratio once, early.
  if(state.started&&!qualityChecked){frameAcc+=rawDt;frameN++;
    if(frameN>=90){qualityChecked=true;
      if(frameAcc/frameN>.04&&renderer.getPixelRatio()>1){renderer.setPixelRatio(1);resize()}}}
  if(state.started&&!state.mapOpen&&!state.dialogOpen&&!state.helpOpen)state.time+=dt;

  // Movement relative to camera.
  let ix=0,iz=0;
  if(state.started&&!state.mapOpen&&!state.dialogOpen&&!state.helpOpen){
    if(keys.KeyW||keys.ArrowUp)iz+=1;if(keys.KeyS||keys.ArrowDown)iz-=1;
    if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
  }
  const moving=ix||iz;
  // Wading slowdown only in actual lake water: the old height-only test
  // (<.8 anywhere) misfired on ~25% of the Pilgrim Road, which dips
  // through the lake basin. On the road (or bridge deck) never wade;
  // the road is the fast way, +18%.
  const surf=surfaceHeight(player.x,player.z,player.y);
  const onRoad=isOnRoad(player.x,player.z);
  const inWater=!onRoad&&surf<.8&&surf<=groundHeight(player.x,player.z)+.01&&
    Math.hypot(player.x-48,player.z-42)<60;
  const run=keys.ShiftLeft||keys.ShiftRight;
  const topSpeed=(state.riding?(run?27:16):(run?13.5:8.2))*(inWater?.45:onRoad?1.18:1);
  player.speed+= ((moving?topSpeed:0)-player.speed)*Math.min(1,dt*5);
  if(moving){
    const moveYaw=camYaw-Math.atan2(ix,iz);
    let diff=moveYaw-player.heading;
    while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
    player.heading+=diff*Math.min(1,dt*9);
    player.x+=Math.sin(player.heading)*player.speed*dt;
    player.z+=Math.cos(player.heading)*player.speed*dt;
    stepTimer-=dt*player.speed;
    if(stepTimer<0&&player.grounded){sfx.step(run);stepTimer=state.riding?7:4.6}
  }
  // World edge and building colliders.
  const dc=Math.hypot(player.x,player.z);
  if(dc>WORLD_R-8){player.x*=(WORLD_R-8)/dc;player.z*=(WORLD_R-8)/dc;
    if(state.started)toast('The crater rim is too steep here. The road is the way.')}
  for(const c of colliders){
    if(c.yMax!==undefined&&player.y>c.yMax)continue;
    if(c.yMin!==undefined&&player.y<c.yMin)continue;
    const dx=player.x-c.x,dz=player.z-c.z,d=Math.hypot(dx,dz);
    if(d<c.r&&d>.01){player.x=c.x+dx/d*c.r;player.z=c.z+dz/d*c.r}
  }
  // Villagers and the (unridden) stag are solid too.
  for(const v of villagers){
    const dx=player.x-v.x,dz=player.z-v.z,d=Math.hypot(dx,dz);
    if(d<1.05&&d>.01){player.x=v.x+dx/d*1.05;player.z=v.z+dz/d*1.05}
  }
  if(!state.riding){
    const dx=player.x-stagPos.x,dz=player.z-stagPos.z,d=Math.hypot(dx,dz);
    if(d<1.7&&d>.01){player.x=stagPos.x+dx/d*1.7;player.z=stagPos.z+dz/d*1.7}
  }
  // The objective pillar of light is solid: no walking through it.
  // Radius 2.3 stays inside shard pickup (4) and talk/interact (9.5).
  {const o=objective(),dx=player.x-o.x,dz=player.z-o.z,d=Math.hypot(dx,dz);
   if(d<2.3&&d>.01){player.x=o.x+dx/d*2.3;player.z=o.z+dz/d*2.3}}
  const ground=surfaceHeight(player.x,player.z,player.y);
  jumpBuffer=Math.max(0,jumpBuffer-dt);
  coyote=player.grounded?.13:Math.max(0,coyote-dt);
  if(jumpBuffer>0&&coyote>0&&state.started&&!state.riding){
    player.vy=8.8;player.grounded=false;jumpBuffer=0;coyote=0;
    burst(player.x,ground+.4,player.z,0xd8bd8a,16,2.6);}
  if(!player.grounded){player.vy-=24*dt;player.y+=player.vy*dt;
    if(player.y<=ground){const fall=-player.vy;player.y=ground;player.grounded=true;player.vy=0;
      if(fall>6){landDip=Math.min(.5,fall*.03);
        burst(player.x,ground+.4,player.z,0xd8bd8a,22,3.2)}}}
  else player.y=ground;
  landDip=Math.max(0,landDip-dt*1.8);

  if(state.riding){stagPos.x=player.x;stagPos.z=player.z;stagPos.heading=player.heading}
  const stagGround=surfaceHeight(stagPos.x,stagPos.z,state.riding?player.y:stag.group.position.y);
  stag.group.position.set(stagPos.x,stagGround,stagPos.z);
  stag.group.rotation.y=stagPos.heading;
  animateStag(stag,state.riding?player.speed:0,t);
  pilgrim.group.position.set(player.x,state.riding?stagGround+3.35:player.y,player.z);
  pilgrim.group.rotation.y=player.heading;
  heroRing.position.set(player.x,(state.riding?stagGround:player.y)+.18,player.z);
  heroRing.scale.setScalar(1+Math.sin(t*3.2)*.06);
  heroGlow.position.set(player.x,player.y+2.6,player.z);
  animatePilgrim(pilgrim,player.speed,t,state.riding,player.vy,player.grounded,dt);

  // Villagers wander around home.
  villagers.forEach(v=>{
    if(!v.fixed){v.x=v.home[0]+Math.sin(t*.22+v.phase)*4.5;v.z=v.home[1]+Math.cos(t*.17+v.phase)*4}
    v.mesh.position.set(v.x,groundHeight(v.x,v.z)+Math.abs(Math.sin(t*2.4+v.phase))*.06,v.z);
    v.mesh.rotation.y=v.fixed?2.8:t*.22+v.phase+Math.PI/2;
  });

  // Pickups and discoveries.
  if(state.started){
    for(const s of refs.shards)if(!s.taken&&Math.hypot(player.x-s.x,player.z-s.z)<4){
      s.taken=true;s.mesh.visible=false;state.shards++;sfx.pickup();refreshQuest();
      burst(s.x,groundHeight(s.x,s.z)+2.4,s.z,0xffa63d,60,6);
      toast(`◆ Ember shard ${state.shards}/3 — ${s.where}`);
      if(state.shards===3&&state.quest===1){state.quest=2;refreshQuest();sfx.quest();
        showBanner('Light the Two Beacons','West and East braziers await the shards')}
    }
    for(const s of refs.stones)if(!s.taken&&Math.hypot(player.x-s.x,player.z-s.z)<3.6){
      s.taken=true;s.mesh.visible=false;state.stones++;sfx.pickup();refreshQuest();
      burst(s.x,groundHeight(s.x,s.z)+1.9,s.z,0x9be7ff,36,4.5);
      toast(`✦ Waystone ${state.stones}/12`);
    }
    for(const l of LANDMARKS)if(!state.discovered.has(l.id)&&
        Math.hypot(player.x-l.x,player.z-l.z)<26){
      state.discovered.add(l.id);sfx.discover();refreshQuest();
      showBanner(l.name,`⌖ Landmark discovered · ${state.discovered.size}/7`);
    }
  }

  // Objective pillar, marker and dotted route.
  const obj=objective();
  pillar.position.set(obj.x,groundHeight(obj.x,obj.z)+35,obj.z);
  marker.position.set(obj.x,groundHeight(obj.x,obj.z)+7+Math.sin(t*2.4)*.8,obj.z);
  marker.rotation.y+=dt*2.4;markerGlow.position.copy(marker.position);
  updateEmbers(dt,t);updateBursts(dt);
  routeDots.forEach((d,i)=>{
    const f=(i+1)/(routeDots.length+1);
    const x=player.x+(obj.x-player.x)*f,z=player.z+(obj.z-player.z)*f;
    d.position.set(x,groundHeight(x,z)+1.1+Math.sin(t*4-i*.7)*.28,z);
    d.visible=state.started&&Math.hypot(obj.x-player.x,obj.z-player.z)>18;
  });
  const dist=Math.round(Math.hypot(obj.x-player.x,obj.z-player.z));
  const distText=state.quest===4?'✦ Free roam':`◆ ${dist} m — follow the amber route`;
  if(distText!==frame.lastDist){frame.lastDist=distText;$('quest-dist').textContent=distText;
    $('objective-pill').textContent=state.quest===4?'✦ Free roam — explore Embervale'
      :`◆ Next: ${QUESTS[state.quest].title} · ${dist} m`}
  const hit=state.started&&!state.helpOpen?nearestInteract():null;
  const promptText=hit&&!state.dialogOpen?hit.label
    :(state.started&&!state.helpOpen&&!state.riding&&Math.hypot(player.x-stagPos.x,player.z-stagPos.z)<8
      ?'F — Ride the ember stag':'');
  if(promptText!==frame.lastPrompt){frame.lastPrompt=promptText;
    const prompt=$('prompt');prompt.textContent=promptText;
    prompt.classList.toggle('hidden',!promptText)}

  // Compass strip.
  const dirs=['N','NE','E','SE','S','SW','W','NW'];
  const strip=dirs.concat(dirs,dirs).map(d=>`<span style="display:inline-block;width:74px;text-align:center">${d}</span>`).join('');
  if(!$('compass-strip').innerHTML)$('compass-strip').innerHTML=strip;
  const headingDeg=(180-camYaw*180/Math.PI%360+360)%360;
  const compassLeft=Math.round(150-74*8-headingDeg/45*74);
  if(compassLeft!==frame.lastCompass){frame.lastCompass=compassLeft;
    $('compass-strip').style.left=compassLeft+'px'}

  mapTimer-=dt;
  if(state.started&&mapTimer<0){drawMap($('minimap'),player,obj,state.discovered);mapTimer=.16}

  // Fireworks.
  for(const f of fireworks){
    f.life+=dt;if(f.life<0){f.pts.visible=false;continue}f.pts.visible=true;
    const p=f.pts.geometry.attributes.position;
    for(let i=0;i<f.vel.length;i++){
      f.vel[i][1]-=7*dt;
      p.setXYZ(i,p.getX(i)+f.vel[i][0]*dt,p.getY(i)+f.vel[i][1]*dt,p.getZ(i)+f.vel[i][2]*dt);
    }
    p.needsUpdate=true;f.pts.material.opacity=Math.max(0,1-f.life/2.6);
  }
  if(refs.animated.bell)refs.animated.bell.rotation.z=state.won?Math.sin(t*2.2)*.42:Math.sin(t*.8)*.05;
  animateWorld(refs,t,dt);
  if(state.started)updateAudio(player.x,player.z);

  // Sprint / gallop FOV kick.
  const targetFov=58+Math.min(9,Math.max(0,player.speed-8)*.55);
  if(Math.abs(camera.fov-targetFov)>.02){
    camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix();}
  // Camera: third-person orbit; cinematic postcard orbit on title screen,
  // blending into gameplay framing over ~1.8s after start.
  const focus=new THREE.Vector3(player.x,(state.riding?stagGround+4.6:player.y+2.35-landDip),player.z);
  const camPos=new THREE.Vector3(
    focus.x-Math.sin(camYaw)*Math.cos(camPitch)*camDist,
    focus.y+Math.sin(camPitch)*camDist,
    focus.z-Math.cos(camYaw)*Math.cos(camPitch)*camDist);
  camPos.y=Math.max(camPos.y,surfaceHeight(camPos.x,camPos.z)+2.2);
  const lookTarget=new THREE.Vector3(
    focus.x+Math.sin(camYaw)*2.2,focus.y+.35,focus.z+Math.cos(camYaw)*2.2);
  if(!state.started||camBlend<1){
    const a=t*.045+2.35;
    const cinePos=new THREE.Vector3(-98+Math.sin(a)*58,30+Math.sin(t*.11)*4,58+Math.cos(a)*58);
    const cineLook=new THREE.Vector3(-30,9,-16);
    if(state.started)camBlend=Math.min(1,camBlend+rawDt/1.8);
    const k=state.started?(camBlend*camBlend*(3-2*camBlend)):0;
    camera.position.lerpVectors(cinePos,camPos,k);
    camera.lookAt(cineLook.lerp(lookTarget,k));
  }else{
    camera.position.lerp(camPos,Math.min(1,dt*7));
    camera.lookAt(lookTarget);
  }
  // Off-screen objective edge arrow.
  const arrow=$('edge-arrow');
  if(state.started&&state.quest<4){
    const v=new THREE.Vector3(obj.x,groundHeight(obj.x,obj.z)+7,obj.z).project(camera);
    const behind=v.z>1,off=behind||Math.abs(v.x)>.88||Math.abs(v.y)>.82;
    if(off){
      let ex=v.x,ey=v.y;if(behind){ex=-ex;ey=-1}
      const m=Math.max(Math.abs(ex)/.88,Math.abs(ey)/.82,1);ex/=m;ey/=m;
      arrow.style.left=((ex*.5+.5)*innerWidth)+'px';
      arrow.style.top=((-ey*.5+.5)*innerHeight)+'px';
      arrow.style.transform=`translate(-50%,-50%) rotate(${Math.atan2(-ey,ex)}rad)`;
      arrow.textContent=`◆➤ ${dist}m`;arrow.classList.remove('hidden');
    }else arrow.classList.add('hidden');
  }else arrow.classList.add('hidden');
  renderer.render(scene,camera);
}
refreshQuest();
frame();
