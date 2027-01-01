// EMBERVALE — cross a cooling crater on foot or stag-back.
// Third-person open world: Pilgrim Road route, five-task story, seven
// landmarks, a rideable stag, live minimap and a full parchment map.
import * as THREE from 'three';
import {buildWorld,animateWorld,groundHeight,surfaceHeight,isOnRoad,colliders,LANDMARKS,WORLD_R,WATER_LEVEL,bridgeHeight,makeGlow,getGlowTex} from './world.js';
import {buildPilgrim,animatePilgrim,buildStag,animateStag,buildVillager} from './character.js';
import {QUESTS,DIALOG} from './quests.js';
import {drawMap} from './minimap.js';
import {startAudio,sfx,toggleMute,updateAudio} from './audio.js';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,VignetteEffect,HueSaturationEffect,BrightnessContrastEffect} from 'postprocessing';
import nipplejs from 'nipplejs';

const $=id=>document.getElementById(id);
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(58,1,.1,900);
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  if(window.__composer)window.__composer.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);resize();
// Postprocessing (pmndrs, Zlib): bloom for embers/beacons/halo, gentle
// saturation/contrast grade and vignette. ?fx=0 disables; weak GPUs fall
// back to plain rendering in the adaptive-quality check below.
const fxParam=new URLSearchParams(location.search).get('fx');
const fxOff=fxParam==='0',fxForce=fxParam==='force';
let composer=null,bloomPass=null;
if(!fxOff){
  composer=new EffectComposer(renderer,{multisampling:4});
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new BloomEffect({mipmapBlur:true,luminanceThreshold:.68,luminanceSmoothing:.22,intensity:.55,radius:.72});
  const grade=new HueSaturationEffect({saturation:.08});
  const contrast=new BrightnessContrastEffect({brightness:.01,contrast:.04});
  const vignette=new VignetteEffect({offset:.24,darkness:.52});
  bloomPass=new EffectPass(camera,bloom,grade,contrast,vignette);
  composer.addPass(bloomPass);
  window.__composer=composer;resize();
}

const refs=buildWorld(scene);
const pilgrim=buildPilgrim();pilgrim.group.scale.setScalar(1.18);scene.add(pilgrim.group);
// Hero marker: gold ground ring + soft glow so the pilgrim reads at a glance.
// Round 3: soft sprite and facet maps so markers, route dots and fireworks
// are not flat colour fills.
function dotTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,2,32,32,31);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.55,'rgba(255,238,205,.85)');gr.addColorStop(1,'rgba(255,196,110,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function facetTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,128,128);
  gr.addColorStop(0,'#fff6dc');gr.addColorStop(.45,'#f2c777');gr.addColorStop(1,'#b9762e');
  g.fillStyle=gr;g.fillRect(0,0,128,128);
  for(let i=0;i<9;i++){g.strokeStyle=i%2?'rgba(255,255,255,.5)':'rgba(120,70,20,.35)';g.lineWidth=2+i%3;
    g.beginPath();g.moveTo(i*16-20,128);g.lineTo(i*16+40,0);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// Round 3: soft contact shadows under the pilgrim, the stag and the villagers.
const blobTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,3,32,32,31);
  gr.addColorStop(0,'rgba(22,17,12,.8)');gr.addColorStop(.55,'rgba(22,17,12,.42)');gr.addColorStop(1,'rgba(22,17,12,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  const id=g.getImageData(0,0,64,64);for(let i=0;i<id.data.length;i+=4){id.data[i+3]=Math.max(0,Math.min(255,id.data[i+3]+(Math.random()-.5)*30))}
  g.putImageData(id,0,0);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
function makeBlob(r){const m=new THREE.Mesh(new THREE.CircleGeometry(r,20),
  new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,fog:false,opacity:.52}));
  m.rotation.x=-Math.PI/2;m.renderOrder=1;scene.add(m);return m}
const playerBlob=makeBlob(2.0),stagBlob=makeBlob(3.5);
const heroRing=new THREE.Mesh(new THREE.TorusGeometry(1.55,.09,10,40),
  new THREE.MeshBasicMaterial({color:0xffc95e,map:facetTex(),transparent:true,opacity:.9}));
heroRing.rotation.x=Math.PI/2;scene.add(heroRing);
const heroGlow=makeGlow(0xffb84d,6.5,.4);scene.add(heroGlow);
const stag=buildStag();scene.add(stag.group);

// Villagers with home spots and gentle wandering.
const villagers=[
  {name:'Elder Mara',x:-98,z:54,home:[-98,54],dialog:'elderStart',fixed:true},
  // Homes sit on dry, gentle ground and each wander radius stays clear of
  // the lake, buildings and props (audited against groundHeight + colliders).
  {name:'Tam the Fisher',x:0,z:99,home:[0,99],wander:[1.8,1.5],dialog:'fisher'},
  {name:'Wren, Grove Keeper',x:-66,z:-44,home:[-66,-44],wander:[2.2,2],dialog:'keeper'},
  {name:'Old Boro',x:26,z:-62,home:[26,-62],wander:[1.2,1.1],dialog:'miller'},
  {name:'Pip',x:-83,z:62,home:[-83,62],wander:[1.5,1.3],dialog:'elderLater'},
].map((v,i)=>{const mesh=buildVillager(i);scene.add(mesh);return {...v,mesh,phase:i*1.7,heading:v.fixed?2.8:0,walkPhase:0,blob:makeBlob(1.7)}});
// Prompts must not appear through walls. Targets standing inside their own
// collider (a beacon brazier or the tower door) are exempt for that collider.
function sightBlocked(px,pz,py,tx,tz){
  const dx=tx-px,dz=tz-pz,len2=dx*dx+dz*dz;if(len2<1e-6)return false;
  for(const c of colliders){
    if(c.camera===false||c.solid===false)continue;
    if(Math.hypot(tx-c.x,tz-c.z)<c.r+.9)continue;
    const u=Math.max(0,Math.min(1,((c.x-px)*dx+(c.z-pz)*dz)/len2));
    const x=px+dx*u,z=pz+dz*u;
    if(Math.hypot(x-c.x,z-c.z)>c.r-.12)continue;
    const top=c.yMax!==undefined?c.yMax:(c.h!==undefined?groundHeight(c.x,c.z)+c.h:1e9);
    const bottom=c.yMin!==undefined?c.yMin:-1e9;
    if(py+1.4<bottom||py+1.4>top)continue;
    return true;
  }
  return false;
}
// The stag is a long animal, not a fat circle. These dimensions describe
// the collision hull from tail to antlers (metres in stag-local space).
const STAG_RADIUS=1.15,STAG_BACK=-2.35,STAG_FRONT=3.25,STAG_SEAT_Y=2.62;
const STAG_SAMPLES=[-2.35,-1.2,0,1.2,2.4,3.25];
function closestOnSegment(px,pz,sx,sz,heading,back,front){
  const fx=Math.sin(heading),fz=Math.cos(heading);
  const along=Math.max(back,Math.min(front,(px-sx)*fx+(pz-sz)*fz));
  return [sx+fx*along,sz+fz*along];
}
// Push the moving centre out of a capsule-like obstacle.
function pushOutOfCapsule(mover,ox,oz,obstacleRadius,sx,sz,heading,back,front,radius){
  // Closest point of the stag's long axis to the obstacle centre.
  const q=closestOnSegment(ox,oz,sx,sz,heading,back,front);
  let dx=q[0]-ox,dz=q[1]-oz,d=Math.hypot(dx,dz),need=radius+obstacleRadius;
  if(d>=need)return;
  if(d<1e-5){dx=Math.cos(heading);dz=-Math.sin(heading);d=1}
  const push=(need-Math.hypot(q[0]-ox,q[1]-oz))/d;
  mover.x+=dx/d*push;mover.z+=dz/d*push;
}
// Push a circle out of the stag's own body capsule.
function pushOutOfStag(c,cr,sx,sz,heading,radius){
  const q=closestOnSegment(c.x,c.z,sx,sz,heading,STAG_BACK,STAG_FRONT);
  let dx=c.x-q[0],dz=c.z-q[1],d=Math.hypot(dx,dz),need=radius+cr;
  if(d>=need)return;
  if(d<1e-5){dx=Math.cos(heading);dz=-Math.sin(heading);d=1}
  c.x=q[0]+dx/d*need;c.z=q[1]+dz/d*need;
}

// Objective beacon: a pillar of light plus floating marker.
function pillarTex(){const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');
  // Halo falloff: bright core, feathered edges, fading with height.
  const img=g.createImageData(128,256);
  for(let y=0;y<256;y++)for(let x=0;x<128;x++){
    const u=Math.abs(x/127-.5)*2,v=y/255;
    const core=Math.pow(Math.max(0,1-u),2.6);
    const vert=Math.pow(1-v,1.6)*(.35+.65*Math.min(1,v*6));
    const a=Math.min(1,core*vert*1.25),j=(y*128+x)*4;
    img.data[j]=255;img.data[j+1]=226;img.data[j+2]=170;img.data[j+3]=a*255;
  }
  g.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const pillar=new THREE.Mesh(new THREE.CylinderGeometry(3.4,5.2,70,20,1,true),
  new THREE.MeshBasicMaterial({color:0xffc978,map:pillarTex(),transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(pillar);
const pillarGlow=makeGlow(0xffb84d,17,.34);scene.add(pillarGlow);
const pillarGlow2=makeGlow(0xffd98a,30,.16);scene.add(pillarGlow2);
const marker=new THREE.Mesh(new THREE.OctahedronGeometry(1),
  new THREE.MeshStandardMaterial({color:0xffca6a,map:facetTex(),emissive:0xff8c1a,emissiveMap:facetTex(),emissiveIntensity:2}));
marker.scale.y=1.7;scene.add(marker);
const markerGlow=makeGlow(0xffa63d,9,.65);scene.add(markerGlow);
// Dotted route markers from player to objective.
const routeDots=[];
for(let i=0;i<17;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.21,8,8),
  new THREE.MeshBasicMaterial({color:0xffca6a,map:dotTex(),transparent:true,opacity:.55}));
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
      color:[0xffca6a,0xff8fab,0x9be7ff,0xb6f09c][burst%4],size:1.5,map:dotTex(),transparent:true,opacity:1,depthWrite:false}));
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
    for(let ax=0;ax<=2;ax+=2){const c=ax?player.z:player.x;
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
  rideBlend:1,mountFromX:0,mountFromZ:0,mountFromY:0,dismountBlend:1,dismountFromX:0,dismountFromY:0,dismountFromZ:0,guideUntil:0,inWater:false,waterToastAt:-99,
};
const player={x:-98,z:72,y:0,vy:0,heading:Math.PI,speed:0,grounded:true};
const stagPos={x:-92,z:70,heading:Math.PI-.4};
let camYaw=Math.PI,camPitch=.15,camDist=10.5;
// Camera feel state: smoothed focus height, speed pull-back, occlusion pull-in.
let camFocusY=null,camZoom=1,camOcclusion=1;
const vFocus=new THREE.Vector3(),vCamPos=new THREE.Vector3(),vLook=new THREE.Vector3(),
  vCinePos=new THREE.Vector3(),vCineLook=new THREE.Vector3(),vProject=new THREE.Vector3();
let jumpBuffer=0,coyote=0,snapCam=false,camBlend=0,landDip=0,frameAcc=0,frameN=0,qualityChecked=false,stagPitch=0,stagRoll=0;
const vSeat=new THREE.Vector3();
function poseStag(refY,dt){
  const fx=Math.sin(stagPos.heading),fz=Math.cos(stagPos.heading),rx=Math.cos(stagPos.heading),rz=-Math.sin(stagPos.heading);
  const yF=surfaceHeight(stagPos.x+fx*1.3,stagPos.z+fz*1.3,refY),yB=surfaceHeight(stagPos.x-fx*1.3,stagPos.z-fz*1.3,refY);
  const yR=surfaceHeight(stagPos.x+rx*.62,stagPos.z+rz*.62,refY),yL=surfaceHeight(stagPos.x-rx*.62,stagPos.z-rz*.62,refY);
  stagPitch=damp(stagPitch,Math.max(-.32,Math.min(.32,-Math.atan2(yF-yB,2.6))),10,dt);
  stagRoll=damp(stagRoll,Math.max(-.22,Math.min(.22,Math.atan2(yR-yL,1.24))),10,dt);
  stag.group.rotation.order='YXZ';stag.group.rotation.set(stagPitch,stagPos.heading,stagRoll);
}
const damp=(cur,target,rate,dt)=>cur+(target-cur)*(1-Math.exp(-rate*dt));
const smooth01=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
// How far the camera can sit behind the focus before terrain or a solid
// object (hut, tower, tree trunk, boulder) gets between it and the pilgrim.
// Thin props, bridge rails and lanterns are ignored so the view stays calm.
function cameraClearance(fx,fy,fz,dx,dy,dz,maxDist){
  let safe=maxDist;
  for(let i=1;i<=16;i++){
    const d=maxDist*i/16,x=fx+dx*d,y=fy+dy*d,z=fz+dz*d;
    if(y<surfaceHeight(x,z,y+2)+.5){safe=Math.min(safe,Math.max(.8,d-.8));break}
  }
  const a=dx*dx+dz*dz;
  if(a<1e-5)return safe;
  for(const c of colliders){
    if(c.camera===false)continue; // canopy discs (solid:false) use a shrunken radius below
    const top=c.yMax!==undefined?c.yMax:(c.h!==undefined?groundHeight(c.x,c.z)+c.h:1e9);
    const bottom=c.yMin!==undefined?c.yMin:-1e9;
    const ox=fx-c.x,oz=fz-c.z,r=(c.solid===false?c.r*.45:c.r)+.4,cc=ox*ox+oz*oz-r*r;
    if(cc<=0)continue; // focus already inside: do not yank the camera
    const b=2*(ox*dx+oz*dz),disc=b*b-4*a*cc;
    if(disc<0)continue;
    const hit=(-b-Math.sqrt(disc))/(2*a);
    if(hit<0||hit>safe)continue;
    const y=fy+dy*hit;
    if(y>bottom-.4&&y<top+.5)safe=Math.min(safe,Math.max(.6,hit-.25));
  }
  return safe;
}
const keys={};
window.__ember={player,state,keys,stagPos,stag,pilgrim,villagers,colliders,camera,scene,refs,
  height:{ground:groundHeight,surface:surfaceHeight,bridge:bridgeHeight},
  view:{get yaw(){return camYaw},set yaw(v){camYaw=v},get pitch(){return camPitch},set pitch(v){camPitch=v},
    get dist(){return camDist},set dist(v){camDist=v}},
  snapCamera(){snapCam=true;camOcclusion=1;camFocusY=null}}; // acceptance/debug hook
addEventListener('keydown',e=>{
  if(e.repeat)return; // a late repeat after keyup must not re-stick a key
  keys[e.code]=true;
  if(e.code==='Space')e.preventDefault();
  if(e.code==='Space')jumpBuffer=.13;
  if(e.code==='KeyH'){toggleHelp();return}
  if(e.code==='Escape'&&state.helpOpen){toggleHelp();return}
  if(!state.started){if(e.code==='Enter')start();return}
  if(e.code==='KeyM'&&!state.helpOpen)toggleMap();
  if(e.code==='Escape'&&state.mapOpen)toggleMap();
  if(e.code==='KeyE')interact();
  if(e.code==='KeyF'&&!state.dialogOpen&&!state.mapOpen&&!state.helpOpen)toggleRide();
  if(e.code==='KeyN'){const muted=toggleMute();toast(muted?'Sound off':'Sound on')}
});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false}); // never leave a stuck key driving the pilgrim
let dragging=false,lastX=0,lastY=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{
  if(!dragging)return;
  camYaw-=(e.clientX-lastX)*.005;camPitch=Math.max(.06,Math.min(1.15,camPitch+(e.clientY-lastY)*.004));
  lastX=e.clientX;lastY=e.clientY;
});
canvas.addEventListener('wheel',e=>{camDist=Math.max(5.5,Math.min(24,camDist+e.deltaY*.02))});
// Touch controls (nipplejs, MIT): left-thumb dynamic joystick feeds the
// same analog input as WASD; right side keeps drag-look. Buttons mirror
// E / F / Space. Only shown on coarse pointers (CSS media query).
const joy={x:0,y:0,active:false};
if(matchMedia('(pointer:coarse)').matches){
  const stick=nipplejs.create({zone:$('stick-zone'),mode:'dynamic',color:'rgba(255,202,106,.9)',size:118,threshold:.08});
  stick.on('move',(e,d)=>{if(d&&d.vector){joy.x=d.vector.x;joy.y=d.vector.y;joy.active=true}});
  stick.on('end',()=>{joy.x=0;joy.y=0;joy.active=false});
  const bind=(id,fn)=>{const el=$(id);el.addEventListener('touchstart',e=>{e.preventDefault();fn()},{passive:false})};
  bind('btn-interact',()=>{if(state.started)interact()});
  bind('btn-ride',()=>{if(state.started&&!state.dialogOpen)toggleRide()});
  bind('btn-jump',()=>{jumpBuffer=.13});
}

// One source of truth for the objective. The pill, quest card, light pillar,
// dotted route, edge arrow and minimap all read this same point.
function objective(){
  if(state.quest===1){const s=refs.shards.find(s=>!s.taken);
    return s?{x:s.x,z:s.z,title:`Ember shard ${state.shards+1}/3`,body:`Next shard: ${s.where}. Touch it to collect.`,where:s.where}:QUESTS[1]}
  if(state.quest===2){const b=refs.beacons.find(b=>!b.lit),lit=refs.beacons.filter(b=>b.lit).length;
    return b?{x:b.x,z:b.z,title:`Light the beacons ${lit}/2`,body:`Next beacon: ${b.name}. Press E at its brazier.`,where:b.name}:QUESTS[2]}
  if(state.quest===3)return {x:58,z:-118,title:QUESTS[3].title,body:'Climb to the Sunken Bell door and press E.',where:'Sunken Bell'};
  return QUESTS[state.quest];
}
function refreshQuest(){
  const o=objective(),q=QUESTS[state.quest];
  $('quest-title').textContent=o.title;$('quest-body').textContent=o.body;
  $('quest-chain').innerHTML=QUESTS.slice(0,4).map((s,i)=>
    `<li class="${i<state.quest?'done':i===state.quest?'now':''}">${s.title}</li>`).join('');
  $('chip-shards').textContent=`◆ Ember shards ${state.shards}/3`;
  $('chip-places').textContent=`⌖ Places ${state.discovered.size}/7`;
  $('chip-stones').textContent=`✦ Waystones ${state.stones}/12`;
}
let toastTimer=0;
function toast(html,ms=3400){const t=$('toast');t.innerHTML=html;t.classList.remove('hidden');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),ms)}
// Compact first-minutes guide: who you are, where to go, which key to press.
function guide(go,keysText,seconds=0){
  $('guide-go').textContent=go;$('guide-keys').textContent=keysText;
  $('guide').classList.remove('hidden');state.guideUntil=seconds?state.time+seconds:0;
}
function guideForQuest(){
  // One guidance voice at a time: the guide card shows for 14 s per task,
  // then the quest card + distance pill carry it alone.
  if(state.quest===0)guide('Go to Elder Mara by the village well.','WASD move · E talk when close',14);
  else if(state.quest===1)guide(`Touch the glowing shard at ${objective().where}.`,'Follow the amber halo · walk into the shard',14);
  else if(state.quest===2)guide(`Light the ${objective().where} beacon.`,'Follow the amber halo · E at the brazier',14);
  else if(state.quest===3)guide('Ring the Sunken Bell at the tower door.','Follow the amber halo · E at the door',14);
  else $('guide').classList.add('hidden');
}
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
  if(state.mapOpen)drawMap($('bigmap'),player,objective(),state.discovered,true,stagPos);
}
// Reused result object: this runs every frame, so it allocates nothing.
const hitSpot={kind:'',x:0,z:0,label:'',v:null,b:null};
function nearestInteract(){
  let bd=7,found=false; // the prompt and the E action share one exact range
  for(const v of villagers){const d=Math.hypot(player.x-v.x,player.z-v.z);
    if(d<bd&&!sightBlocked(player.x,player.z,player.y,v.x,v.z)){bd=d;found=true;hitSpot.kind='npc';hitSpot.x=v.x;hitSpot.z=v.z;
      hitSpot.label=`E — Talk to ${v.name}`;hitSpot.v=v;hitSpot.b=null}}
  if(state.quest===2)for(const b of refs.beacons){if(b.lit)continue;
    const d=Math.hypot(player.x-b.x,player.z-b.z);
    if(d<bd&&!sightBlocked(player.x,player.z,player.y,b.x,b.z)){bd=d;found=true;hitSpot.kind='beacon';hitSpot.x=b.x;hitSpot.z=b.z;
      hitSpot.label=`E — Light the ${b.name}`;hitSpot.v=null;hitSpot.b=b}}
  if(state.quest===3){const d=Math.hypot(player.x-58,player.z+120);
    if(d<bd&&!sightBlocked(player.x,player.z,player.y,58,-120)){found=true;hitSpot.kind='bell';hitSpot.x=58;hitSpot.z=-120;
      hitSpot.label='E — Ring the Sunken Bell';hitSpot.v=null;hitSpot.b=null}}
  return found?hitSpot:null;
}
function interact(){
  if(state.dialogOpen){$('dialog-btn').click();return}
  const hit=nearestInteract();if(!hit)return;
  if(hit.kind==='npc'){
    if(hit.v.name==='Elder Mara'&&state.quest===0){
      showDialog('elderStart');state.quest=1;refreshQuest();sfx.quest();guideForQuest();
      showBanner('Gather 3 Ember Shards','Mirror Lake · Lantern Grove · Pilgrim Arch');
    }else showDialog(hit.v.dialog==='elderStart'?'elderLater':hit.v.dialog);
  }
  if(hit.kind==='beacon'){
    hit.b.lit=true;hit.b.flame.material=new THREE.MeshStandardMaterial({
      color:0xffa63d,map:getGlowTex(),emissive:0xff6b1a,emissiveMap:getGlowTex(),emissiveIntensity:2.4,transparent:true,opacity:.95});
    hit.b.beam.material.opacity=.13;sfx.beacon();
    const lit=refs.beacons.filter(b=>b.lit).length;
    burst(hit.b.x,groundHeight(hit.b.x,hit.b.z)+7.5,hit.b.z,0xffa63d,70,7);
    toast(`🔥 ${hit.b.name} lit (${lit}/2)`);
    if(lit===2){state.quest=3;refreshQuest();sfx.quest();guideForQuest();
      showBanner('Ring the Sunken Bell','Climb north to the bell tower')}
    else{refreshQuest();guideForQuest()}
  }
  if(hit.kind==='bell'){
    state.quest=4;state.won=true;refreshQuest();guideForQuest();sfx.bell();launchFireworks(58,-128);
    showBanner('EMBERVALE WAKES','The Sunken Bell answers');
    toast('🔔 The Sunken Bell answers across Embervale!',5200);
    setTimeout(()=>{$('win-stats').textContent=
      `You crossed the crater, lit both beacons and woke the bell. Places discovered ${state.discovered.size}/7 · Waystones ${state.stones}/12 · Time ${Math.floor(state.time/60)}:${String(Math.floor(state.time%60)).padStart(2,'0')}`;
      $('win').classList.remove('hidden')},2600);
  }
}
function blockedAt(x,z,y){
  if(groundHeight(x,z)<WATER_LEVEL-.2)return true;
  for(const c of colliders){
    if(c.solid===false||(c.yMax!==undefined&&y>c.yMax)||(c.yMin!==undefined&&y<c.yMin))continue;
    if(Math.hypot(x-c.x,z-c.z)<c.r+.9)return true;
  }
  for(const v of villagers)if(Math.hypot(x-v.x,z-v.z)<2)return true;
  return false;
}
// [side, forward] candidates relative to the stag heading.
const DISMOUNT_OFFSETS=[[2.3,0],[-2.3,0],[0,4.4],[0,-3.6],[1.8,3.2],[-1.8,3.2],[1.8,-2.9],[-1.8,-2.9]];
function toggleRide(){
  if(state.riding){
    // Step down beside the stag, never into a wall, a villager or the lake.
    const y=stag.group.position.y;
    const fx=Math.sin(stagPos.heading),fz=Math.cos(stagPos.heading),rx=Math.cos(stagPos.heading),rz=-Math.sin(stagPos.heading);
    const spot=DISMOUNT_OFFSETS.map(o=>[rx*o[0]+fx*o[1],rz*o[0]+fz*o[1]])
      .find(o=>!blockedAt(stagPos.x+o[0],stagPos.z+o[1],y));
    if(!spot){toast('No room to dismount here. Move into the open first.');return}
    // Glide down from the saddle over ~0.5 s instead of teleporting to
    // the ground and dropping the last seat-height in a snap.
    state.riding=false;state.rideBlend=1;state.dismountBlend=0;
    state.dismountFromX=pilgrim.group.position.x;
    state.dismountFromY=pilgrim.group.position.y;
    state.dismountFromZ=pilgrim.group.position.z;
    player.x=stagPos.x+spot[0];player.z=stagPos.z+spot[1];
    player.y=surfaceHeight(player.x,player.z,y);player.vy=0;player.grounded=true;player.speed=0;
    toast('You dismount. The stag waits here.');return}
  if(Math.hypot(player.x-stagPos.x,player.z-stagPos.z)<8){
    // Blend the pilgrim up into the saddle instead of teleporting.
    state.riding=true;state.rideBlend=0;state.mountFromX=player.x;state.mountFromZ=player.z;state.mountFromY=player.y;
    player.heading=stagPos.heading;sfx.mount();
    toast('🦌 Riding the ember stag — Shift to gallop, F to dismount');
  }else toast('The stag is not nearby. Look for 🦌 on your route.');
}
function start(){
  if(state.started)return;state.started=true;camBlend=0;startAudio();
  $('title').classList.add('hidden');
  for(const id of['hud','quest','minimap-wrap','controls','objective-pill'])$(id).classList.remove('hidden');
  refreshQuest();guideForQuest();
  showBanner('Speak with Elder Mara','Follow the ◆ halo and amber route — she waits by the village well');
  setTimeout(()=>{if(state.started&&state.quest===0)toast('Shift run · Space jump · drag mouse to look · F ride · M map · H help',4200)},9000);
}
$('start').onclick=start;
$('roam').onclick=()=>$('win').classList.add('hidden');

// Screenshot staging: ?shot=1..4 places the pilgrim at real viewpoints
// with the matching quest state, for honest in-game captures.
const _q=new URLSearchParams(location.search),_v=_q.get('view');
if(_v){window.__view=_v.split(',').map(Number);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');}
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
      b.flame.material=new THREE.MeshStandardMaterial({color:0xffa63d,map:getGlowTex(),emissive:0xff6b1a,emissiveMap:getGlowTex(),emissiveIntensity:2.4});
      b.beam.material.opacity=.13});
    if(spots.ride){state.riding=true;stagPos.x=player.x;stagPos.z=player.z;stagPos.heading=player.heading}
    else{stagPos.x=player.x+5;stagPos.z=player.z+3}
    LANDMARKS.forEach(l=>{if(Math.hypot(player.x-l.x,player.z-l.z)<95)state.discovered.add(l.id)});
    start();camBlend=1;
  }
}

// VSM soft shadows need casters to also receive, or light leaks through.
scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return; // instanced grass/flowers must not cast
  const mat=o.material;
  if(!mat||Array.isArray(mat)||mat.isMeshBasicMaterial||mat.isShaderMaterial||mat.transparent)return;
  o.castShadow=true;o.receiveShadow=true;
});
const clock=new THREE.Clock();
let stepTimer=0,mapTimer=0;
function frame(){
  requestAnimationFrame(frame);
  const rawDt=clock.getDelta(),dt=Math.min(rawDt,.05),t=clock.elapsedTime;
  // Adaptive quality: weak GPUs drop pixel ratio once, early.
  if(state.started&&!qualityChecked){frameAcc+=rawDt;frameN++;
    if(frameAcc>=3){qualityChecked=true;
      const avg=frameAcc/frameN;
      if(avg>.04&&renderer.getPixelRatio()>1){renderer.setPixelRatio(1);resize()}
      if(avg>.085&&composer&&!fxForce){composer=null;window.__composer=null}}} // weak GPU: plain render beats a slideshow
  if(state.started&&!state.mapOpen&&!state.dialogOpen&&!state.helpOpen)state.time+=dt;

  // Movement relative to camera.
  let ix=0,iz=0;
  if(state.started&&!state.mapOpen&&!state.dialogOpen&&!state.helpOpen){
    if(keys.KeyW||keys.ArrowUp)iz+=1;if(keys.KeyS||keys.ArrowDown)iz-=1;
    if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
    if(joy.active){ix+=joy.x;iz+=joy.y}
  }
  const mounting=(state.riding&&state.rideBlend<1)||state.dismountBlend<1;
  const moving=(ix||iz)&&!mounting;
  // Wading applies only to real lake water, never to the road, the bridge
  // deck or the ramps. Water is slow AND says so; the road is the fast way.
  const onRoad=isOnRoad(player.x,player.z);
  const deck=bridgeHeight(player.x,player.z);
  const onBridge=deck!==null&&player.y>deck-1.6;
  const inWater=!onRoad&&!onBridge&&groundHeight(player.x,player.z)<WATER_LEVEL-.05&&
    Math.hypot(player.x-48,player.z-42)<60;
  if(inWater!==state.inWater){
    state.inWater=inWater;
    if(inWater&&state.started)state.waterToastAt=state.time; // status pill alone carries this; no duplicate toast
  }
  if(inWater!==frame.lastWater){frame.lastWater=inWater;
    $('status-pill').classList.toggle('hidden',!inWater||!state.started)}
  const run=keys.ShiftLeft||keys.ShiftRight;
  const joyMag=joy.active?Math.min(1,Math.hypot(joy.x,joy.y)):1;
  const topSpeed=(state.riding?(run?27:16):(run?13.5:8.2))*(inWater?.45:onRoad?1.22:1)*joyMag;
  player.speed+= ((moving?topSpeed:0)-player.speed)*Math.min(1,dt*5);
  if(moving){
    const moveYaw=camYaw-Math.atan2(ix,iz);
    let diff=moveYaw-player.heading;
    while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
    // Body turns first, steps follow: speed is scaled by how well the body
    // already faces the input, so a sharp turn never slides sideways.
    const align=Math.max(.16,Math.cos(diff));
    player.heading+=diff*Math.min(1,dt*9);
    player.x+=Math.sin(player.heading)*player.speed*dt*align;
    player.z+=Math.cos(player.heading)*player.speed*dt*align;
    stepTimer-=dt*player.speed;
    if(stepTimer<0&&player.grounded){sfx.step(run);stepTimer=state.riding?7:4.6}
  }
  // World edge and building colliders.
  const dc=Math.hypot(player.x,player.z);
  if(dc>WORLD_R-8){player.x*=(WORLD_R-8)/dc;player.z*=(WORLD_R-8)/dc;
    if(state.started)toast('The crater rim is too steep here. The road is the way.')}
  // Two passes, objective pillar first: a push out of one collider can never
  // leave the pilgrim inside another one.
  const objNow=objective();
  for(let pass=0;pass<2;pass++){
    {const dx=player.x-objNow.x,dz=player.z-objNow.z,d=Math.hypot(dx,dz);
     if(d<2.3&&d>.01){player.x=objNow.x+dx/d*2.3;player.z=objNow.z+dz/d*2.3}}
    for(const c of colliders){
      if(c.solid===false||(c.yMax!==undefined&&player.y>c.yMax))continue;
      if(c.yMin!==undefined&&player.y<c.yMin)continue;
      const dx=player.x-c.x,dz=player.z-c.z,d=Math.hypot(dx,dz);
      if(state.riding){
        // Resolve the whole stag hull, so antlers, chest and tail cannot
        // sweep through trees, walls, lamps or the tower while turning.
        const beforeX=player.x,beforeZ=player.z;
        pushOutOfCapsule(player,c.x,c.z,c.r,player.x,player.z,player.heading,STAG_BACK,STAG_FRONT,STAG_RADIUS);
        if(player.x!==beforeX||player.z!==beforeZ){
          const moved=Math.hypot(player.x-beforeX,player.z-beforeZ);
          player.speed*=Math.max(0,1-moved/Math.max(.001,player.speed*dt))}
      }else if(d<c.r+.9&&d>.01){player.x=c.x+dx/d*(c.r+.9);player.z=c.z+dz/d*(c.r+.9)}
    }
    // Bridge guard rails: the rail colliders are circles centred on the deck
    // edge, so a walker on the very edge could be pushed outward and dropped
    // into the lake. On the deck, clamp to the rail line instead.
    if(state.riding?player.x>=-34.3&&player.x<=87.3:player.x>=-32&&player.x<=86){
      // Keep every part of the animal inside the rail line. The old clamp
      // used only the stag centre and a formula, so a turned head or tail
      // could still pass through the rails on the curved deck.
      const samples=state.riding?STAG_SAMPLES:[0],fx=Math.sin(player.heading),fz=Math.cos(player.heading);
      const cx=Math.max(-32,Math.min(86,player.x)),cy=bridgeHeight(cx,58);
      if(onBridge&&player.grounded&&cy!==null&&Math.abs(player.z-58)<8&&player.y>cy-1.2){
        let over=0,side=0;
        for(const off of samples){
          const x=player.x+fx*off;if(x<-32||x>86)continue;
          const bf=Math.max(0,Math.min(1,(x-16)/54));
          const zc=(x>=16&&x<=70)?58-Math.sin(bf*Math.PI)*3.5:58,dz=player.z+fz*off-zc;
          const lim=state.riding?2.55:2.95;
          if(Math.abs(dz)-lim>over){over=Math.abs(dz)-lim;side=dz>0?1:-1}
        }
        if(over>0)player.z-=side*over;
      }
    }
  }
  // Villagers are solid for both the pilgrim and the full stag hull.
  for(const v of villagers){
    const dx=player.x-v.x,dz=player.z-v.z,d=Math.hypot(dx,dz);
    if(state.riding)pushOutOfCapsule(player,v.x,v.z,.9,player.x,player.z,player.heading,STAG_BACK,STAG_FRONT,STAG_RADIUS);
    else if(d<1.45&&d>.01){player.x=v.x+dx/d*1.45;player.z=v.z+dz/d*1.45}
  }
  // An unmounted stag is a long solid body, not a point with a 1.7 m disc.
  if(!state.riding)pushOutOfStag(player,.55,stagPos.x,stagPos.z,stagPos.heading,STAG_RADIUS);
  if(state.riding){
    const fx=Math.sin(player.heading),fz=Math.cos(player.heading),rim=WORLD_R-8;
    for(const off of STAG_SAMPLES){const x=player.x+fx*off,z=player.z+fz*off,d=Math.hypot(x,z);
      if(d>rim){player.x-=x/d*(d-rim);player.z-=z/d*(d-rim)}}
  }
  const ground=surfaceHeight(player.x,player.z,player.y);
  const wasGrounded=player.grounded;
  jumpBuffer=Math.max(0,jumpBuffer-dt);
  coyote=player.grounded?.13:Math.max(0,coyote-dt);
  if(jumpBuffer>0&&coyote>0&&state.started&&!state.riding){
    player.vy=8.8;player.grounded=false;jumpBuffer=0;coyote=0;sfx.jump();
    burst(player.x,ground+.4,player.z,0xd8bd8a,16,2.6);}
  if(!player.grounded){player.vy-=24*dt;player.y+=player.vy*dt;
    if(player.y<=ground){const fall=-player.vy;player.y=ground;player.grounded=true;player.vy=0;
      if(fall>3&&!wasGrounded){sfx.land();landDip=Math.min(.55,.12+fall*.03); // knees absorb the landing
        if(fall>6)burst(player.x,ground+.4,player.z,0xd8bd8a,22,3.2)}}}
  else player.y=ground;
  landDip=Math.max(0,landDip-dt*1.6);

  // Mounting blends the pilgrim from the ground up into the saddle.
  if(state.riding&&state.rideBlend<1){
    state.rideBlend=Math.min(1,state.rideBlend+dt/.55);
    const e=smooth01(state.rideBlend);
    player.x=state.mountFromX+(stagPos.x-state.mountFromX)*e;
    player.z=state.mountFromZ+(stagPos.z-state.mountFromZ)*e;
    player.y=stag.group.position.y;player.vy=0;player.grounded=true;player.speed=0;
  }else if(state.riding){stagPos.x=player.x;stagPos.z=player.z;stagPos.heading=player.heading}
  const stagGround=surfaceHeight(stagPos.x,stagPos.z,state.riding?player.y:stag.group.position.y);
  stag.group.position.set(stagPos.x,stagGround,stagPos.z);
  poseStag(state.riding?player.y:stag.group.position.y,dt);
  const seated=state.riding&&state.rideBlend>=1;
  animateStag(stag,seated?player.speed:0,t,dt);
  if(state.dismountBlend<1)state.dismountBlend=Math.min(1,state.dismountBlend+dt/.5);
  pilgrim.group.rotation.order='YXZ';
  if(state.riding){
    vSeat.set(0,STAG_SEAT_Y,0).applyEuler(stag.group.rotation).add(stag.group.position);
    const e=smooth01(state.rideBlend);
    pilgrim.group.position.set(state.mountFromX+(vSeat.x-state.mountFromX)*e,
      state.mountFromY+(vSeat.y-state.mountFromY)*e+Math.sin(e*Math.PI)*.32,state.mountFromZ+(vSeat.z-state.mountFromZ)*e);
    pilgrim.group.rotation.set(stagPitch*e,player.heading,stagRoll*e);
  }else if(state.dismountBlend<1){
    const e=smooth01(state.dismountBlend);
    pilgrim.group.position.set(state.dismountFromX+(player.x-state.dismountFromX)*e,
      state.dismountFromY+(player.y-state.dismountFromY)*e+Math.sin(e*Math.PI)*.22,
      state.dismountFromZ+(player.z-state.dismountFromZ)*e);
    pilgrim.group.rotation.set(0,player.heading,0);
  }else{
    pilgrim.group.position.set(player.x,player.y,player.z);
    pilgrim.group.rotation.set(0,player.heading,0);
  }
  heroRing.position.set(player.x,(state.riding?stagGround:player.y)+.18,player.z);
  heroRing.scale.setScalar(1+Math.sin(t*3.2)*.06);
  heroRing.visible=!state.riding;heroGlow.position.set(player.x,(state.riding?stagGround+4.7:player.y+2.6),player.z);
  {const gy=surfaceHeight(player.x,player.z,player.y),lift=Math.max(0,player.y-gy);
   playerBlob.visible=!state.riding;playerBlob.position.set(player.x,gy+.07,player.z);
   playerBlob.material.opacity=.52*Math.max(0,1-lift/4);
   playerBlob.scale.setScalar(1+lift*.12);
   stagBlob.position.set(stagPos.x,stagGround+.07,stagPos.z);}
  animatePilgrim(pilgrim,player.speed,t,seated,player.vy,player.grounded,dt,landDip,stag.phase||0);

  // Villagers wander around home.
  villagers.forEach(v=>{
    let pace=0;
    if(!v.fixed){const w=v.wander||[2,2],a=t*.22+v.phase,b=t*.17+v.phase;
      v.x=v.home[0]+Math.sin(a)*w[0];v.z=v.home[1]+Math.cos(b)*w[1];
      const vx=Math.cos(a)*w[0]*.22,vz=-Math.sin(b)*w[1]*.17;pace=Math.hypot(vx,vz);
      if(pace>.0005){let turn=Math.atan2(vx,vz)-v.heading;
        while(turn>Math.PI)turn-=Math.PI*2;while(turn<-Math.PI)turn+=Math.PI*2;
        v.heading+=turn*Math.min(1,dt*7)}
      v.walkPhase+=dt*(2.2+pace*9);const stride=Math.min(1,pace/.28);
      v.mesh.position.set(v.x,groundHeight(v.x,v.z)+Math.abs(Math.sin(v.walkPhase))*.045*stride,v.z);
      const arms=v.mesh.userData.arms||[];
      if(arms.length===2){arms[0].rotation.x=Math.sin(v.walkPhase)*.42*stride;arms[1].rotation.x=-arms[0].rotation.x}
    }else v.mesh.position.set(v.x,groundHeight(v.x,v.z),v.z);
    v.blob.position.set(v.x,groundHeight(v.x,v.z)+.07,v.z);
    v.mesh.rotation.y=v.heading;
  });

  // Pickups and discoveries.
  if(state.started){
    for(const s of refs.shards)if(!s.taken&&Math.hypot(player.x-s.x,player.z-s.z)<4){
      s.taken=true;s.mesh.visible=false;state.shards++;sfx.pickup();refreshQuest();
      burst(s.x,groundHeight(s.x,s.z)+2.4,s.z,0xffa63d,60,6);
      toast(`◆ Ember shard ${state.shards}/3 — ${s.where}`);
      if(state.shards===3&&state.quest===1){state.quest=2;refreshQuest();sfx.quest();
        showBanner('Light the Two Beacons','West and East braziers await the shards')}
      guideForQuest(); // next step updates the moment this one completes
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
  const haloPulse=1+Math.sin(t*1.7)*.09;
  pillar.material.opacity=.14+Math.sin(t*1.7)*.035;
  pillar.scale.set(haloPulse,1,haloPulse);
  pillarGlow.position.set(obj.x,groundHeight(obj.x,obj.z)+6.5,obj.z);
  pillarGlow.scale.set(17*haloPulse,17*haloPulse,1);
  pillarGlow.material.opacity=.3+Math.sin(t*1.7)*.07;
  pillarGlow2.position.set(obj.x,groundHeight(obj.x,obj.z)+13,obj.z);
  pillarGlow2.scale.set(30*(2-haloPulse),30*(2-haloPulse),1);
  pillarGlow2.material.opacity=.13+Math.sin(t*1.7+1.2)*.04;
  marker.position.set(obj.x,groundHeight(obj.x,obj.z)+7+Math.sin(t*2.4)*.8,obj.z);
  marker.rotation.y+=dt*2.4;markerGlow.position.copy(marker.position);
  updateEmbers(dt,t);updateBursts(dt);
  routeDots.forEach((d,i)=>{
    const f=(i+1)/(routeDots.length+1);
    const x=player.x+(obj.x-player.x)*f,z=player.z+(obj.z-player.z)*f;
    d.position.set(x,surfaceHeight(x,z)+1.1+Math.sin(t*4-i*.7)*.28,z);
    d.visible=state.started&&Math.hypot(obj.x-player.x,obj.z-player.z)>10;
  });
  const dist=Math.round(Math.hypot(obj.x-player.x,obj.z-player.z));
  const distText=state.quest===4?'✦ Free roam':`◆ ${dist} m — ${obj.where||obj.title}`;
  if(distText!==frame.lastDist){frame.lastDist=distText;$('quest-dist').textContent=distText;
    $('objective-pill').textContent=state.quest===4?'✦ Free roam — explore Embervale'
      :`◆ ${dist} m · ${obj.where||obj.title}`}
  const controlsText=state.riding
    ?'WASD ride · Shift gallop · F dismount · drag look · M map · N sound · H help'
    :'WASD move · mouse drag look · Shift run · Space jump · E interact · F ride stag · M map · N sound · H help';
  if(controlsText!==frame.lastControls){frame.lastControls=controlsText;$('controls').textContent=controlsText}
  if(state.started&&state.guideUntil&&state.time>state.guideUntil){
    state.guideUntil=0;$('guide').classList.add('hidden')}
  const hit=state.started&&!state.helpOpen?nearestInteract():null;
  let promptText=hit&&!state.dialogOpen?hit.label:'';
  if(state.started&&!state.helpOpen&&!state.dialogOpen&&!state.riding&&
      Math.hypot(player.x-stagPos.x,player.z-stagPos.z)<8)
    promptText+=(promptText?'  ·  ':'')+'F — Ride the ember stag';
  if(promptText!==frame.lastPrompt){frame.lastPrompt=promptText;
    const prompt=$('prompt');prompt.textContent=promptText;
    prompt.classList.toggle('hidden',!promptText)}

  // Compass strip.
  if(!frame.compassReady){frame.compassReady=true; // built once, not every frame
    const dirs=['N','NE','E','SE','S','SW','W','NW'];
    $('compass-strip').innerHTML=dirs.concat(dirs,dirs).map(d=>
      `<span style="display:inline-block;width:74px;text-align:center">${d}</span>`).join('')}
  const headingDeg=(180-camYaw*180/Math.PI%360+360)%360;
  const compassLeft=Math.round(($('compass').clientWidth||300)/2-37-74*8-headingDeg/45*74); // span centre on the pin
  if(compassLeft!==frame.lastCompass){frame.lastCompass=compassLeft;
    $('compass-strip').style.left=compassLeft+'px'}

  mapTimer-=dt;
  if(state.started&&mapTimer<0){drawMap($('minimap'),player,obj,state.discovered,false,stagPos);mapTimer=.16}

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
  // Shadow frustum follows the player, snapped to texel steps so edges
  // stay soft and stable instead of crawling.
  if(refs.sun){
    const snap=116/2048*4;
    const fx=Math.round(player.x/snap)*snap,fz=Math.round(player.z/snap)*snap;
    const fy=groundHeight(fx,fz);
    refs.sun.position.set(fx+refs.sunDir.x*190,fy+refs.sunDir.y*190,fz+refs.sunDir.z*190);
    refs.sun.target.position.set(fx,fy,fz);
    refs.sun.target.updateMatrixWorld();
  }
  if(state.started)updateAudio(player.x,player.z);

  // Camera feel: no FOV kick (it fought the pull-back and read as jitter).
  // Instead the focus height eases, the camera pulls back gently with speed,
  // pulls in quickly when terrain or a solid object blocks the view, and
  // relaxes slowly again so passing a tree never pumps the zoom.
  const seatedCam=state.riding&&state.rideBlend>=1;
  const focusTargetY=seatedCam?stagGround+4.6:player.y+2.5-landDip*.5;
  if(camFocusY===null)camFocusY=focusTargetY;
  camFocusY=damp(camFocusY,focusTargetY,7.5,dt);
  camZoom=damp(camZoom,1+Math.min(1,player.speed/27)*.16,2.2,dt);
  const wantDist=camDist*camZoom*(seatedCam?1.35:1),cp=Math.cos(camPitch);
  const dirX=-Math.sin(camYaw)*cp,dirY=Math.sin(camPitch),dirZ=-Math.cos(camYaw)*cp;
  const clear=cameraClearance(player.x,camFocusY,player.z,dirX,dirY,dirZ,wantDist);
  const clearRatio=Math.min(1,clear/wantDist);
  camOcclusion=damp(camOcclusion,clearRatio,clearRatio<camOcclusion?14:3,dt);
  const camReach=wantDist*camOcclusion;
  vFocus.set(player.x,camFocusY,player.z);
  // Shoulder offset: shift camera and look target right so the pilgrim,
  // hat, backpack, cloak and lantern sit left of centre and never cover
  // the route ahead.
  const shoulder=state.started?2.1:0,shX=-Math.cos(camYaw)*shoulder,shZ=Math.sin(camYaw)*shoulder; // camera-right
  vCamPos.set(vFocus.x+dirX*camReach+shX,vFocus.y+dirY*camReach,vFocus.z+dirZ*camReach+shZ);
  const camFloor=surfaceHeight(vCamPos.x,vCamPos.z,vCamPos.y+2)+.7;
  if(vCamPos.y<camFloor)vCamPos.y=camFloor; // never look through a hillside
  vLook.set(vFocus.x+Math.sin(camYaw)*2.2+shX,vFocus.y+.35,vFocus.z+Math.cos(camYaw)*2.2+shZ);
  if(!state.started||camBlend<1){
    // Cinematic postcard orbit on the title screen, blending into gameplay.
    const ang=t*.045+2.35;
    vCinePos.set(-98+Math.sin(ang)*58,30+Math.sin(t*.11)*4,58+Math.cos(ang)*58);
    vCineLook.set(-30,9,-16);
    if(state.started)camBlend=Math.min(1,camBlend+rawDt/1.8);
    const k=state.started?smooth01(camBlend):0;
    camera.position.lerpVectors(vCinePos,vCamPos,k);
    camera.lookAt(vCineLook.lerp(vLook,k));
  }else{
    if(snapCam){camera.position.copy(vCamPos);snapCam=false}else camera.position.lerp(vCamPos,Math.min(1,dt*8));
    const cx=camera.position.x-vFocus.x,cy=camera.position.y-vFocus.y,cz=camera.position.z-vFocus.z;
    const reach=Math.hypot(cx,cy,cz);
    if(reach>.001){const finalClear=cameraClearance(vFocus.x,vFocus.y,vFocus.z,cx/reach,cy/reach,cz/reach,reach);
      if(finalClear<reach-.001)camera.position.set(vFocus.x+cx/reach*finalClear,vFocus.y+cy/reach*finalClear,vFocus.z+cz/reach*finalClear)}
    camera.lookAt(vLook);
  }
  pilgrim.group.visible=!state.started||camera.position.distanceTo(vFocus)>.75;
  const liveFloor=surfaceHeight(camera.position.x,camera.position.z,camera.position.y+2)+.6;
  if(window.__view){const v=window.__view;camera.position.set(v[0],v[1],v[2]);camera.lookAt(v[3],v[4],v[5]);}
  if(camera.position.y<liveFloor)camera.position.y=liveFloor;
  // Off-screen objective edge arrow.
  const arrow=$('edge-arrow');
  if(state.started&&state.quest<4){
    vProject.set(obj.x,groundHeight(obj.x,obj.z)+7,obj.z).project(camera);
    const behind=vProject.z>1,off=behind||Math.abs(vProject.x)>.88||Math.abs(vProject.y)>.82;
    if(off){
      let ex=vProject.x,ey=vProject.y;if(behind){ex=-ex;ey=-1}
      const m=Math.max(Math.abs(ex)/.88,Math.abs(ey)/.82,1);ex/=m;ey/=m;
      arrow.style.left=((ex*.5+.5)*innerWidth)+'px';
      arrow.style.top=((-ey*.5+.5)*innerHeight)+'px';
      arrow.style.transform=`translate(-50%,-50%) rotate(${Math.atan2(-ey,ex)}rad)`;
      arrow.textContent=`◆➤ ${dist}m`;arrow.classList.remove('hidden');
    }else arrow.classList.add('hidden');
  }else arrow.classList.add('hidden');
  if(composer)composer.render();else renderer.render(scene,camera);
}
refreshQuest();
frame();
