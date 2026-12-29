// The pilgrim and the ember stag: low-poly figures built from primitives,
// animated procedurally so the walk, run and gallop need no asset files.
import * as THREE from 'three';
// Procedural material detail for figures: woven fabric, fur, leather and
// wood grain canvas maps, tinted by part color so no part is a flat block.
const CTEX={};let cSeed=17;const crand=()=>{cSeed=(cSeed*16807)%2147483647;return cSeed/2147483647};
function cTex(name,draw){
  if(CTEX[name])return CTEX[name];
  const c=document.createElement('canvas');c.width=c.height=128;
  draw(c.getContext('2d'),128);
  const tx=new THREE.CanvasTexture(c);
  tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(2,2);
  tx.colorSpace=THREE.SRGBColorSpace;CTEX[name]=tx;return tx;
}
function fabricTex(){return cTex('fabric',(g,s)=>{
  g.fillStyle='#ececec';g.fillRect(0,0,s,s);
  for(let y=0;y<s;y+=3){g.fillStyle=y%6?'rgba(0,0,0,.13)':'rgba(255,255,255,.22)';g.fillRect(0,y,s,1.4)}
  for(let x=0;x<s;x+=3){g.fillStyle=x%6?'rgba(0,0,0,.09)':'rgba(255,255,255,.15)';g.fillRect(x,0,1.4,s)}
  for(let i=0;i<260;i++){g.fillStyle=`rgba(90,80,70,${.08+crand()*.16})`;
    g.fillRect(crand()*s,crand()*s,1+crand()*2.4,1)}
})}
function furTex(){return cTex('fur',(g,s)=>{
  g.fillStyle='#e6e2dc';g.fillRect(0,0,s,s);
  for(let i=0;i<1500;i++){const x=crand()*s,y=crand()*s,v=120+((crand()*120)|0);
    g.strokeStyle=`rgba(${v},${v},${v},.55)`;g.lineWidth=1;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(crand()-.5)*4,y+4+crand()*7);g.stroke()}
})}
function leatherTex(){return cTex('leather',(g,s)=>{
  g.fillStyle='#e2d8cc';g.fillRect(0,0,s,s);
  for(let i=0;i<2400;i++){const v=150+((crand()*90)|0);
    g.fillStyle=`rgba(${v},${v-14},${v-34},.5)`;
    g.beginPath();g.arc(crand()*s,crand()*s,.6+crand()*1.7,0,7);g.fill()}
  g.strokeStyle='rgba(96,70,48,.4)';
  for(let i=0;i<14;i++){g.beginPath();let x=crand()*s,y=crand()*s;g.moveTo(x,y);
    x+=(crand()-.5)*44;y+=(crand()-.5)*44;g.lineTo(x,y);g.stroke()}
})}
const FABRIC=new Set([0x38618c,0x2f5273,0x466f96,0xc94f4f,0xe8b84b,0x5d7a45,0x3f7f8c,0xd9825c,0x7a4a8c,0xf0dfbc,0xe8d3ae,0xd97742,0xf4ead2,0xf2c9d8,0xd98b2b,0xa63a2e,0x6c8f3c]);
const LEATHER=new Set([0x8a623f,0x6b4630,0x4a3826,0x5a3a24,0xb06a42,0x9b7a4e,0x3d2c1e,0x5a4632,0x6b5138,0x2c1f14]);
// Round 2: skin, metal and glowing parts get their own maps instead of
// falling back to fur (or to a flat fill), so no part of a figure is a
// single flat colour block.
const SKIN=new Set([0xf0c8a0,0xe8b48c,0xe89a7a]);
const METAL=new Set([0xd9a441,0x8a8a8a,0xb8b0a4,0xb8862e]);
const GLOW=new Set([0xffa63d,0xffd98a,0xffca6a]);
function skinTex(){return cTex('skin',(g,s)=>{
  g.fillStyle='#f0ece8';g.fillRect(0,0,s,s);
  for(let i=0;i<500;i++){const v=200+((crand()*50)|0);
    g.fillStyle=`rgba(${v},${v-10},${v-18},.28)`;g.beginPath();g.arc(crand()*s,crand()*s,1+crand()*4,0,7);g.fill()}
  for(let i=0;i<60;i++){g.fillStyle='rgba(214,150,130,.14)';g.beginPath();g.arc(crand()*s,crand()*s,2+crand()*7,0,7);g.fill()}
})}
function metalTex(){return cTex('metal',(g,s)=>{
  g.fillStyle='#e8e4dc';g.fillRect(0,0,s,s);
  for(let i=0;i<700;i++){const x=crand()*s,y=crand()*s,v=150+((crand()*100)|0);
    g.strokeStyle=`rgba(${v},${v},${v},.35)`;g.lineWidth=1;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+5+crand()*16,y+(crand()-.5)*2);g.stroke()}
  for(let i=0;i<40;i++){g.fillStyle='rgba(110,100,84,.3)';g.beginPath();g.arc(crand()*s,crand()*s,1+crand()*3,0,7);g.fill()}
})}
function glowTex(){return cTex('glow',(g,s)=>{
  const gr=g.createRadialGradient(s*.5,s*.55,3,s*.5,s*.5,s*.75);
  gr.addColorStop(0,'#ffffff');gr.addColorStop(.5,'#f4e6c8');gr.addColorStop(1,'#b89a6a');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
  for(let i=0;i<120;i++){g.fillStyle='rgba(140,100,50,.18)';g.beginPath();g.arc(crand()*s,crand()*s,.6+crand()*2,0,7);g.fill()}
})}
let _cRough=null;
function roughTex(){
  if(_cRough)return _cRough;
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  g.fillStyle='#b8b8b8';g.fillRect(0,0,64,64);
  for(let i=0;i<420;i++){const v=90+((crand()*160)|0);g.fillStyle=`rgba(${v},${v},${v},.45)`;
    g.beginPath();g.arc(crand()*64,crand()*64,.8+crand()*3,0,7);g.fill()}
  _cRough=new THREE.CanvasTexture(c);_cRough.wrapS=_cRough.wrapT=THREE.RepeatWrapping;_cRough.repeat.set(2,2);
  return _cRough;
}
function mat(color,extra={}){
  const e={...extra};
  if(!e.map&&typeof color==='number'){
    if(e.emissive&&GLOW.has(color))e.map=glowTex();
    else if(METAL.has(color))e.map=metalTex();
    else if(SKIN.has(color))e.map=skinTex();
    else if(FABRIC.has(color))e.map=fabricTex();
    else if(LEATHER.has(color))e.map=leatherTex();
    else e.map=furTex();
  }
  if(e.map&&!e.roughnessMap)e.roughnessMap=roughTex();
  if(METAL.has(color)&&e.roughness===undefined)e.roughness=.5;
  if(e.map&&e.bumpMap===undefined){e.bumpMap=e.map;e.bumpScale=.35}
  return new THREE.MeshStandardMaterial({color,roughness:.85,...e});
}
function part(parent,geo,color,x,y,z){
  const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
export function buildPilgrim(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const cloak=part(body,new THREE.ConeGeometry(.98,1.85,16,1,true),0x38618c,0,1.95,-.14);
  cloak.scale.z=.8;cloak.material.side=THREE.DoubleSide;
  const hem=part(body,new THREE.CylinderGeometry(1.0,1.12,.3,16,1,true),0x2f5273,0,1.08,-.14);
  hem.scale.z=.82;hem.material.side=THREE.DoubleSide;
  const capelet=part(body,new THREE.ConeGeometry(.92,.95,16),0x466f96,0,2.42,0);capelet.scale.z=.85;
  part(body,new THREE.TorusGeometry(.72,.1,8,20),0xd9a441,0,1.78,0).rotation.x=Math.PI/2; // belt trim
  part(body,new THREE.BoxGeometry(.34,.26,.14),0xd9a441,0,1.78,.78);                     // buckle
  const pendant=new THREE.Mesh(new THREE.OctahedronGeometry(.17),
    mat(0xffa63d,{emissive:0xff7b1c,emissiveIntensity:1.5}));
  pendant.position.set(0,2.32,.72);pendant.scale.y=1.4;body.add(pendant);
  part(body,new THREE.SphereGeometry(.52,18,14),0xf0c8a0,0,3.05,0);              // head
  part(body,new THREE.SphereGeometry(.13,10,8),0xe8b48c,0,2.98,.5);              // nose
  for(const sx of[-1,1]){part(body,new THREE.SphereGeometry(.075,8,8),0x241812,sx*.19,3.14,.47);
    const blush=part(body,new THREE.SphereGeometry(.11,8,6),0xe89a7a,sx*.34,2.94,.42);blush.scale.z=.45;
    const hair=part(body,new THREE.SphereGeometry(.3,10,8),0x5a3a24,sx*.42,2.92,-.12);hair.scale.set(.55,1.25,.8)}
  part(body,new THREE.ConeGeometry(.95,.78,16),0xe8b84b,0,3.58,0);               // pilgrim hat
  part(body,new THREE.CylinderGeometry(1.02,1.06,.14,18),0xd9a441,0,3.3,0);
  part(body,new THREE.TorusGeometry(.58,.09,8,18),0xc94f4f,0,3.42,0).rotation.x=Math.PI/2;
  const feather=part(body,new THREE.ConeGeometry(.13,.95,7),0x3f7f8c,.62,3.85,-.1);
  feather.rotation.z=-.55;feather.scale.z=.35;
  const scarf=part(body,new THREE.TorusGeometry(.48,.18,9,20),0xc94f4f,0,2.72,0);
  scarf.rotation.x=Math.PI/2.25;
  const scarfTail=part(body,new THREE.BoxGeometry(.34,1.05,.1),0xc94f4f,.42,2.18,.55);
  scarfTail.rotation.z=.18;scarfTail.rotation.x=.12;
  part(body,new THREE.BoxGeometry(.36,.16,.12),0xd9825c,.5,1.72,.6).rotation.z=.18;
  // Backpack: body, flap, straps, bedroll, canteen, scroll tube, hanging mug.
  part(body,new THREE.BoxGeometry(.88,1.08,.52),0x8a623f,0,2.02,-.74);
  part(body,new THREE.BoxGeometry(.94,.42,.58),0x6b4630,0,2.5,-.74);
  for(const sx of[-.26,.26])part(body,new THREE.BoxGeometry(.13,1.05,.08),0x4a3826,sx,2.02,-1.02);
  part(body,new THREE.CylinderGeometry(.3,.3,.95,11),0x5d7a45,0,2.88,-.74).rotation.z=Math.PI/2;
  for(const sx of[-.32,.32])part(body,new THREE.TorusGeometry(.31,.05,7,14),0x4a3826,sx,2.88,-.74).rotation.y=Math.PI/2;
  part(body,new THREE.CylinderGeometry(.17,.19,.5,10),0x3f7f8c,.58,1.78,-.78);
  part(body,new THREE.CylinderGeometry(.09,.09,.16,8),0xd9a441,.58,2.1,-.78);
  const scroll=part(body,new THREE.CylinderGeometry(.13,.13,1.05,9),0xf0dfbc,-.58,2.25,-.78);
  scroll.rotation.z=.22;
  part(body,new THREE.CylinderGeometry(.14,.11,.24,10),0xb06a42,-.55,1.52,-.82);
  const armL=new THREE.Group(),armR=new THREE.Group();
  armL.position.set(-.78,2.45,0);armR.position.set(.78,2.45,0);body.add(armL,armR);
  const elbows={};
  for(const [arm,sx] of [[armL,-1],[armR,1]]){
    part(arm,new THREE.SphereGeometry(.3,12,10),0x466f96,0,-.05,0);              // shoulder pad
    part(arm,new THREE.CylinderGeometry(.16,.19,.68,9),0x2f5273,0,-.34,0);       // upper arm
    const elbow=new THREE.Group();elbow.position.set(0,-.68,0);arm.add(elbow);
    part(elbow,new THREE.SphereGeometry(.16,10,8),0x38618c,0,0,0);               // elbow joint
    part(elbow,new THREE.CylinderGeometry(.14,.17,.62,9),0x2f5273,0,-.3,0);       // forearm
    part(elbow,new THREE.CylinderGeometry(.22,.24,.28,10),0xd9a441,0,-.56,0);     // cuff
    part(elbow,new THREE.SphereGeometry(.19,10,8),0xf0c8a0,0,-.78,0);            // hand
    elbows[sx<0?'L':'R']=elbow;
  }
  // Staff with hook, bells and a glowing lantern in the right hand.
  const staff=part(elbows.R,new THREE.CylinderGeometry(.055,.075,3.25,8),0x5a3a24,.15,-.02,.25);
  staff.rotation.x=.12;
  const hook=part(elbows.R,new THREE.TorusGeometry(.3,.055,7,14,Math.PI*1.25),0x5a3a24,.15,.34,.42);
  hook.rotation.z=2.4;
  for(let i=0;i<3;i++){const bell=new THREE.Mesh(new THREE.SphereGeometry(.1,9,7),
    mat(0xd9a441,{metalness:.6,roughness:.35}));
    bell.position.set(.02+i*.16,.14-i*.05,.48);elbows.R.add(bell)}
  // The lantern hangs from a pivot so it can swing behind the staff hand.
  const lanternPivot=new THREE.Group();lanternPivot.position.set(.15,.27,.42);elbows.R.add(lanternPivot);
  part(lanternPivot,new THREE.CylinderGeometry(.34,.38,.12,10),0x3a3630,0,.33,0);
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.27,.31,.55,10),
    mat(0xffd98a,{emissive:0xff9d2e,emissiveIntensity:2.4}));
  lanternPivot.add(lamp);
  part(lanternPivot,new THREE.ConeGeometry(.44,.34,10),0x3a3630,0,.47,0);
  part(lanternPivot,new THREE.CylinderGeometry(.36,.36,.1,10),0x3a3630,0,-.31,0);
  for(let i=0;i<4;i++){const a=i/4*6.28+.4;
    part(lanternPivot,new THREE.BoxGeometry(.06,.58,.06),0x3a3630,Math.cos(a)*.31,0,Math.sin(a)*.31)}
  const glow=new THREE.PointLight(0xffb84d,14,17,1.8);lanternPivot.add(glow);
  const legL=new THREE.Group(),legR=new THREE.Group();
  legL.position.set(-.34,1.02,0);legR.position.set(.34,1.02,0);body.add(legL,legR);
  const knees={};
  for(const [leg,sx] of [[legL,-1],[legR,1]]){
    part(leg,new THREE.CylinderGeometry(.19,.22,.52,9),0x5a4632,0,-.26,0);        // thigh
    const knee=new THREE.Group();knee.position.set(0,-.52,0);leg.add(knee);
    part(knee,new THREE.SphereGeometry(.19,10,8),0x6b5138,0,0,0);                 // knee joint
    part(knee,new THREE.CylinderGeometry(.16,.19,.44,9),0x5a4632,0,-.22,0);       // shin
    part(knee,new THREE.CylinderGeometry(.23,.25,.3,10),0x8a623f,0,-.3,0);        // leg wrap
    part(knee,new THREE.CylinderGeometry(.22,.24,.26,10),0x3d2c1e,0,-.46,.02);    // boot cuff
    part(knee,new THREE.BoxGeometry(.36,.2,.66),0x3d2c1e,0,-.52,.14);             // boot
    part(knee,new THREE.BoxGeometry(.38,.1,.3),0x2c1f14,0,-.59,-.08);             // heel
    knees[sx<0?'L':'R']=knee;
  }
  // Cloak back panels + scarf tail: spring-lagged secondary motion.
  const cloakPanels=[];
  for(let i=-1;i<=1;i++){
    const pivot=new THREE.Group();pivot.position.set(i*.42,2.55,-.62);body.add(pivot);
    const panel=part(pivot,new THREE.BoxGeometry(.72,1.9,.07),i?0x2f5273:0x38618c,0,-.95,-.08);
    panel.rotation.x=.1;cloakPanels.push(pivot);
  }
  return {group:g,body,armL,armR,legL,legR,lamp,lanternPivot,elbows,knees,cloakPanels,scarfTail,phase:0,cloakVel:0,cloakAng:0,pose:null};
}
const clamp01=(v,a,b)=>Math.max(a,Math.min(b,v));
const damp=(cur,target,rate,dt)=>cur+(target-cur)*(1-Math.exp(-rate*dt));
// Every pose is written as a target and then damped, so idle, walk, run,
// jump, fall, land and ride hand over to one another instead of snapping.
export function animatePilgrim(p,speed,t,riding,vy=0,grounded=true,dt=.016,landDip=0,ridePhase=0){
  // Phase advances with distance so feet match ground speed (no skating).
  const run=speed>10.5,amp=Math.min(1,speed/8);
  p.phase+=dt*speed*(run?.62:.78);
  const ph=p.phase,air=!grounded&&!riding;
  const pose=p.pose||(p.pose={legL:0,legR:0,legLz:0,legRz:0,kneeL:0,kneeR:0,armL:0,armR:0,armLz:0,armRz:0,
    elbowL:0,elbowR:0,bodyY:0,bodyX:0,bodyZ:0,bodyYaw:0});
  const T=pose; // target values for this frame
  T.armLz=0;T.armRz=0;T.legLz=0;T.legRz=0;
  if(riding){
    const bob=Math.abs(Math.sin(ridePhase));
    // Seated in the saddle: thighs forward and spread around the stag's
    // barrel, shins hanging down its sides, hands low on the reins.
    T.legL=T.legR=-1.02;T.kneeL=T.kneeR=1.28;
    T.legLz=.42;T.legRz=-.42;
    T.armL=-.68+Math.sin(ridePhase)*.05;T.armR=-.68;
    T.armLz=.34;T.armRz=-.34;               // both hands meet the reins
    T.elbowL=-.52;T.elbowR=-.52;
    T.bodyY=bob*.09;T.bodyX=.1+Math.sin(ridePhase+1.1)*.035;T.bodyZ=0;T.bodyYaw=0;
  }else if(air){
    const rise=vy>1;
    T.legL=rise?-.55:-.25;T.legR=rise?.3:.45;
    T.kneeL=rise?.9:.45;T.kneeR=rise?.35:.8;
    T.armL=rise?-2.2:-1.1;T.armR=rise?-1.7:-.8;
    T.elbowL=-.5;T.elbowR=-.35;
    T.bodyY=0;T.bodyX=rise?-.06:.14;T.bodyZ=Math.sin(t*3)*.04;T.bodyYaw=0;
  }else if(speed>.4){
    const hipAmp=run?.73:.42,kneeAmp=run?1.35:.66;
    const swing=s=>Math.sin(ph+s)*hipAmp*amp;
    const bend=s=>Math.pow(Math.max(0,Math.sin(ph+s+1.9)),1.4)*kneeAmp*amp+.06;
    T.legL=swing(0);T.legR=swing(Math.PI);T.kneeL=bend(0);T.kneeR=bend(Math.PI);
    T.armL=-swing(0)*.85;T.armR=-swing(Math.PI)*.55-.18;
    T.elbowL=-(run?1.45:.5)-Math.max(0,Math.sin(ph))*.35*amp;
    T.elbowR=-.42-Math.max(0,Math.sin(ph+Math.PI))*.2*amp;
    T.bodyY=Math.abs(Math.sin(ph))*(run?.16:.09)*amp;
    T.bodyX=run?.21:.07+speed*.006;T.bodyZ=Math.sin(ph)*.045*amp;T.bodyYaw=Math.sin(ph)*.07*amp;
  }else{
    const br=Math.sin(t*1.5);
    T.legL=T.legR=0;T.kneeL=T.kneeR=.05;
    T.armL=Math.sin(t*1.5)*.05;T.armR=-.16+Math.sin(t*1.5+1)*.04;
    T.elbowL=-.22+br*.06;T.elbowR=-.4;
    T.bodyY=br*.025;T.bodyX=.02+br*.012;T.bodyZ=Math.sin(t*.45)*.02;T.bodyYaw=Math.sin(t*.3)*.05;
  }
  if(grounded&&!riding&&landDip>0){
    // Landing: hips and knees absorb the impact while the torso dips.
    T.legL-=landDip*1.2;T.legR-=landDip*1.2;T.kneeL+=landDip*2.2;T.kneeR+=landDip*2.2;
    T.bodyY-=landDip*.3;T.bodyX+=landDip*.22;
  }
  const rate=air?15:riding?11:(speed>.4?19:10);
  p.legL.rotation.x=damp(p.legL.rotation.x,T.legL,rate,dt);
  p.legR.rotation.x=damp(p.legR.rotation.x,T.legR,rate,dt);
  p.legL.rotation.z=damp(p.legL.rotation.z,T.legLz,rate,dt);
  p.legR.rotation.z=damp(p.legR.rotation.z,T.legRz,rate,dt);
  p.knees.L.rotation.x=damp(p.knees.L.rotation.x,T.kneeL,rate,dt);
  p.knees.R.rotation.x=damp(p.knees.R.rotation.x,T.kneeR,rate,dt);
  p.armL.rotation.x=damp(p.armL.rotation.x,T.armL,rate,dt);
  p.armR.rotation.x=damp(p.armR.rotation.x,T.armR,rate,dt);
  p.armL.rotation.z=damp(p.armL.rotation.z,T.armLz,rate,dt);
  p.armR.rotation.z=damp(p.armR.rotation.z,T.armRz,rate,dt);
  p.elbows.L.rotation.x=damp(p.elbows.L.rotation.x,T.elbowL,rate,dt);
  p.elbows.R.rotation.x=damp(p.elbows.R.rotation.x,T.elbowR,rate,dt);
  p.body.position.y=damp(p.body.position.y,T.bodyY,rate,dt);
  p.body.rotation.x=damp(p.body.rotation.x,T.bodyX,rate,dt);
  p.body.rotation.z=damp(p.body.rotation.z,T.bodyZ,rate,dt);
  p.body.rotation.y=damp(p.body.rotation.y,T.bodyYaw,rate,dt);

  // Cloak spring: lag behind speed/air, overshoot on stops, never fold into the pack.
  const target=clamp01(speed*.045+(air?.45:0)+Math.max(0,-vy)*.012,.02,.8);
  p.cloakVel+=((target-p.cloakAng)*38-p.cloakVel*7)*dt;
  p.cloakAng=clamp01(p.cloakAng+p.cloakVel*dt,.02,.8);
  p.cloakPanels.forEach((panel,i)=>{
    panel.rotation.x=clamp01(p.cloakAng+Math.sin(t*3.1+i*1.3)*.05*(1+speed*.12),.05,.86);
    panel.rotation.z=clamp01(Math.sin(t*2.3+i*2.1)*.05*(1+speed*.1),-.2,.2);
  });
  // The scarf tail sits in front of the body, so it swings away from the chest.
  const scarfX=clamp01(-.1-p.cloakAng*.35+Math.sin(t*4.2)*.07*(1+speed*.15),-.55,-.04);
  p.scarfTail.rotation.x=damp(p.scarfTail.rotation.x,scarfX,10,dt);
  p.scarfTail.rotation.z=damp(p.scarfTail.rotation.z,clamp01(.18+Math.sin(t*2.6)*.06,-.1,.32),8,dt);
  // Lantern pendulum: trails the staff hand and settles after jumps.
  const lampX=clamp01(speed*.021+Math.max(-.3,Math.min(.3,vy*.014)),-.42,.42)+Math.sin(ph)*.05*amp;
  p.lanternPivot.rotation.x=damp(p.lanternPivot.rotation.x,lampX,8,dt);
  p.lanternPivot.rotation.z=damp(p.lanternPivot.rotation.z,Math.sin(t*1.9)*.035*(1+speed*.08),8,dt);
}
export function buildStag(){
  const g=new THREE.Group(),body=new THREE.Group();body.position.y=2.56;g.add(body);
  const torso=part(body,new THREE.SphereGeometry(1.45,20,16),0x9a6a44,0,0,0);
  torso.scale.set(.82,.78,1.45);
  const belly=part(body,new THREE.SphereGeometry(1.32,18,14),0xd9b98c,0,-.38,.05);
  belly.scale.set(.72,.62,1.32);
  for(const sx of[-1,1]){const shoulder=part(body,new THREE.SphereGeometry(.72,14,11),0xa87850,sx*.55,.05,1.15);
    shoulder.scale.set(.62,1,1.15);
    const haunch=part(body,new THREE.SphereGeometry(.78,14,11),0xa87850,sx*.58,.12,-1.25);
    haunch.scale.set(.6,1.05,1.1)}
  // Ember spot markings.
  for(let i=0;i<10;i++){const sx=i%2?1:-1;
    const spot=new THREE.Mesh(new THREE.SphereGeometry(.13+(i%3)*.05,8,6),
      mat(0xffa63d,{emissive:0xff7b1c,emissiveIntensity:1.15}));
    spot.position.set(sx*1.08,.35-(i%4)*.28,1.15-((i/2)|0)*.58);spot.scale.x=.35;body.add(spot)}
  // Saddle blanket with fringe, saddle, stirrups, girth strap.
  part(body,new THREE.BoxGeometry(1.5,.24,1.9),0xc94f4f,0,.92,-.1);
  part(body,new THREE.BoxGeometry(1.58,.14,1.98),0xffd166,0,.8,-.1);
  for(let i=0;i<7;i++)for(const sx of[-1,1])
    part(body,new THREE.ConeGeometry(.09,.42,6),0xffd166,sx*.78,.55,-.95+i*.3).rotation.x=Math.PI;
  part(body,new THREE.BoxGeometry(1.05,.3,1.15),0x6b4630,0,1.16,-.1);
  part(body,new THREE.BoxGeometry(.9,.42,.24),0x5a3a24,0,1.32,-.68);              // cantle
  part(body,new THREE.SphereGeometry(.2,10,8),0xd9a441,0,1.42,.42);              // pommel
  part(body,new THREE.TorusGeometry(1.02,.09,8,22),0x4a3826,0,-.05,.32).rotation.y=0;
  body.children[body.children.length-1].scale.set(.82,1,1);
  for(const sx of[-1,1]){part(body,new THREE.BoxGeometry(.09,.85,.16),0x4a3826,sx*.82,.55,-.1);
    const stirrup=part(body,new THREE.TorusGeometry(.24,.055,7,14),0xb8b0a4,sx*.86,.02,-.1);
    stirrup.rotation.y=Math.PI/2}
  const neck=new THREE.Group();neck.position.set(0,.55,1.75);neck.rotation.x=-.65;body.add(neck);
  part(neck,new THREE.CylinderGeometry(.42,.62,1.75,12),0x9a6a44,0,.75,0);
  for(let i=0;i<5;i++){const mane=part(neck,new THREE.ConeGeometry(.3,.85,8),0x6b4630,0,.25+i*.36,-.48);
    mane.rotation.x=-.5;mane.scale.x=.55}
  const collar=part(neck,new THREE.TorusGeometry(.52,.11,8,18),0xc94f4f,0,.42,.08);
  collar.rotation.x=Math.PI/2.15;
  const collarGem=new THREE.Mesh(new THREE.OctahedronGeometry(.19),
    mat(0xffa63d,{emissive:0xff7b1c,emissiveIntensity:1.7}));
  collarGem.position.set(0,.18,.55);collarGem.scale.y=1.4;neck.add(collarGem);
  const head=new THREE.Group();head.position.set(0,1.65,.15);head.rotation.x=.55;neck.add(head);
  const skull=part(head,new THREE.SphereGeometry(.55,16,13),0xa87850,0,0,.25);skull.scale.set(.8,.85,1.35);
  const muzzle=part(head,new THREE.SphereGeometry(.34,13,10),0xd9b98c,0,-.14,.82);muzzle.scale.set(.78,.72,1.15);
  part(head,new THREE.SphereGeometry(.14,9,8),0x2c1c0d,0,-.06,1.14);
  for(const sx of[-1,1]){
    part(head,new THREE.SphereGeometry(.05,7,6),0x140d08,sx*.09,-.02,1.24);
    part(head,new THREE.SphereGeometry(.1,9,8),0x1c1410,sx*.35,.17,.64);
    part(head,new THREE.SphereGeometry(.035,7,6),0xffffff,sx*.4,.23,.71);
    const ear=part(head,new THREE.ConeGeometry(.19,.62,8),0x9a6a44,sx*.52,.4,-.05);
    ear.rotation.z=sx*-.85;ear.scale.z=.55;
    const inner=part(head,new THREE.ConeGeometry(.11,.42,7),0xe8b48c,sx*.56,.4,.02);
    inner.rotation.z=sx*-.85;inner.scale.z=.4;
    // Branching antlers: main beam, four tines, red cord, bell, ember tip.
    const antler=new THREE.Group();antler.position.set(sx*.3,.5,-.1);head.add(antler);
    const main=part(antler,new THREE.CylinderGeometry(.045,.095,2.15,7),0xe8dcc2,sx*.4,.95,-.08);
    main.rotation.z=sx*-.4;main.rotation.x=.12;
    for(let i=0;i<4;i++){const tine=part(antler,new THREE.CylinderGeometry(.028,.055,.95-i*.1,6),0xe8dcc2,
      sx*(.34+i*.27),.62+i*.52,.16);tine.rotation.x=-.75;tine.rotation.z=sx*-.22}
    const back=part(antler,new THREE.CylinderGeometry(.03,.05,.8,6),0xd9cbb0,sx*.55,1.15,-.42);
    back.rotation.x=.85;back.rotation.z=sx*-.3;
    const cord=part(antler,new THREE.TorusGeometry(.13,.045,7,12),0xc94f4f,sx*.18,.28,0);
    cord.rotation.z=sx*.4;
    const bell=new THREE.Mesh(new THREE.SphereGeometry(.11,9,7),
      mat(0xd9a441,{metalness:.6,roughness:.35}));
    bell.position.set(sx*.3,.05,.12);antler.add(bell);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.14,9,8),
      mat(0xffca6a,{emissive:0xff8c1a,emissiveIntensity:2.1}));
    tip.position.set(sx*.84,2.02,-.18);antler.add(tip);
  }
  // Reins from head toward saddle (static curve of segments).
  for(const sx of[-1,1])for(let i=0;i<4;i++){
    const seg=part(body,new THREE.CylinderGeometry(.035,.035,.78,6),0x4a3826,
      sx*.42,1.62-i*.16,2.15-i*.62);
    seg.rotation.x=1.25;seg.rotation.z=sx*.12}
  const legs=[];
  for(const [x,z] of [[-.62,1.25],[.62,1.25],[-.62,-1.3],[.62,-1.3]]){
    const leg=new THREE.Group();leg.position.set(x,-.55,z);body.add(leg);
    part(leg,new THREE.CylinderGeometry(.24,.17,1.05,9),0x8a5f3c,0,-.48,0);        // upper leg
    part(leg,new THREE.SphereGeometry(.21,10,8),0x9a6a44,0,-1.02,0);              // knee
    part(leg,new THREE.CylinderGeometry(.15,.12,.82,8),0xa87850,0,-1.38,0);       // cannon
    part(leg,new THREE.CylinderGeometry(.17,.19,.24,9),0xe8dcc2,0,-1.72,0);       // fetlock sock
    part(leg,new THREE.BoxGeometry(.32,.22,.54),0x3d2c1e,0,-1.9,.09);             // hoof
    legs.push(leg);
  }
  const tail=part(body,new THREE.ConeGeometry(.34,1.25,9),0xe8dcc2,0,.3,-2.2);
  tail.rotation.x=2.55;tail.scale.x=.75;
  part(body,new THREE.SphereGeometry(.3,10,8),0xf4ead2,0,-.28,-2.42);
  return {group:g,body,legs,head};
}
export function animateStag(s,speed,t,dt=.016){
  // Distance-driven gait: the walk uses diagonal pairs; the gallop gathers
  // hind then front legs. Both blend continuously with speed.
  const amp=Math.min(1,speed/16),g=clamp01((speed-12)/4,0,1);
  if(!s.phase)s.phase=0;
  s.phase+=dt*speed*(g>0?2*Math.PI/9:2*Math.PI/6.5);
  const ph=s.phase;
  const walk=[Math.sin(ph),Math.sin(ph+Math.PI),Math.sin(ph+Math.PI),Math.sin(ph)];
  const gallop=[Math.sin(ph),Math.sin(ph+.55),Math.sin(ph+Math.PI),Math.sin(ph+Math.PI+.55)];
  for(let i=0;i<4;i++)s.legs[i].rotation.x=(walk[i]+(gallop[i]-walk[i])*g)*.85*amp;
  s.body.position.y=2.56+Math.abs(Math.sin(ph))*(.16+.1*g)*amp;
  s.body.rotation.x=Math.sin(ph+.6)*.07*g*amp;
  s.head.rotation.x=.55+Math.sin(ph*2)*.06*amp;
}
const NPC_LOOKS=[[0xc94f4f,0xe8b84b],[0x5d7a45,0x8a623f],[0x7a4a8c,0xf0dfbc],[0x3f7f8c,0xc94f4f],[0xd97742,0x38618c]];
export function buildVillager(i){
  const [cloak,hat]=NPC_LOOKS[i%NPC_LOOKS.length];
  const g=new THREE.Group();
  const skirt=part(g,new THREE.ConeGeometry(1,2.35,14),cloak,0,1.42,0);skirt.scale.z=.86;
  part(g,new THREE.CylinderGeometry(1.02,1.12,.3,14,1,true),hat,0,.32,0).material.side=THREE.DoubleSide;
  part(g,new THREE.TorusGeometry(.66,.09,8,18),0x4a3826,0,1.62,0).rotation.x=Math.PI/2; // belt
  if(i%2===0){const apron=part(g,new THREE.BoxGeometry(.82,1.25,.1),0xf0dfbc,0,1.28,.72);
    apron.rotation.x=.14;part(g,new THREE.BoxGeometry(.6,.42,.08),0xe8d3ae,0,.95,.8).rotation.x=.14}
  else part(g,new THREE.OctahedronGeometry(.15),0xffd166,0,2.05,.62).scale.y=1.35;
  part(g,new THREE.SphereGeometry(.48,16,12),0xf0c8a0,0,2.85,0);
  part(g,new THREE.SphereGeometry(.11,9,7),0xe8b48c,0,2.79,.45);
  for(const sx of[-1,1])part(g,new THREE.SphereGeometry(.065,8,7),0x241812,sx*.17,2.93,.43);
  if(i===0){ // Elder: white beard + bun + staff.
    const beard=part(g,new THREE.ConeGeometry(.34,.95,11),0xf4ead2,0,2.28,.34);beard.rotation.x=.16;
    part(g,new THREE.SphereGeometry(.24,11,9),0xf4ead2,0,3.28,-.28);
    const staff=part(g,new THREE.CylinderGeometry(.05,.065,3.1,8),0x5a3a24,.85,1.55,.25);staff.rotation.z=.1;
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),
      mat(0xffca6a,{emissive:0xff9d2e,emissiveIntensity:1.6}));
    orb.position.set(.7,3.18,.25);g.add(orb);
  }else if(i%3===1){ // Headscarf + knot.
    const scarf=part(g,new THREE.SphereGeometry(.54,14,10,0,6.29,0,1.85),hat,0,2.95,0);
    part(g,new THREE.SphereGeometry(.17,9,7),hat,.42,3.3,-.2);
    part(g,new THREE.BoxGeometry(.3,.75,.09),hat,-.4,2.55,-.3).rotation.z=.25;
  }else{ // Hat + feather / hair bun.
    part(g,new THREE.ConeGeometry(.84,.72,15),hat,0,3.34,0);
    part(g,new THREE.CylinderGeometry(.92,.95,.13,16),hat,0,3.08,0);
    if(i%2){const feather=part(g,new THREE.ConeGeometry(.11,.8,7),0xc94f4f,.55,3.62,-.05);
      feather.rotation.z=-.5;feather.scale.z=.35}
    else part(g,new THREE.SphereGeometry(.23,11,9),0x3d2a1a,0,3.24,-.34);
  }
  // Static arms with sleeves, cuffs, hands; some carry basket/tool/book.
  for(const sx of[-1,1]){
    const arm=new THREE.Group();arm.position.set(sx*.68,2.28,0);arm.rotation.z=sx*.32;g.add(arm);
    (g.userData.arms||(g.userData.arms=[])).push(arm);
    part(arm,new THREE.CylinderGeometry(.15,.19,1.15,9),cloak,0,-.52,0);
    part(arm,new THREE.CylinderGeometry(.21,.23,.26,10),hat,0,-1.02,0);
    part(arm,new THREE.SphereGeometry(.18,10,8),0xf0c8a0,0,-1.24,0);
  }
  if(i%3===2){ // Basket of produce in front.
    part(g,new THREE.CylinderGeometry(.52,.38,.55,12,1,true),0x9b7a4e,.78,.92,.45).material.side=THREE.DoubleSide;
    part(g,new THREE.TorusGeometry(.5,.06,7,16,Math.PI),0x7c4a2d,.78,1.2,.45);
    for(let j=0;j<5;j++)part(g,new THREE.SphereGeometry(.17,9,7),
      [0xd98b2b,0xa63a2e,0x6c8f3c][j%3],.58+(j%3)*.2,1.22,.38+((j/3)|0)*.22);
  }else if(i%3===0&&i!==0){ // Book.
    const book=part(g,new THREE.BoxGeometry(.62,.85,.16),0x7a4a8c,.72,1.35,.5);book.rotation.z=-.2;
    part(g,new THREE.BoxGeometry(.54,.76,.18),0xf4ead2,.72,1.35,.52).rotation.z=-.2;
  }else if(i!==0){ // Tool: hammer/hoe over shoulder.
    const handle=part(g,new THREE.CylinderGeometry(.05,.06,1.7,8),0x8a623f,-.82,2.15,-.25);
    handle.rotation.z=.65;
    part(g,new THREE.BoxGeometry(.55,.24,.24),0x8a8a8a,-1.28,2.82,-.25).rotation.z=.65;
  }
  for(const sx of[-1,1])part(g,new THREE.BoxGeometry(.32,.18,.58),0x3d2c1e,sx*.32,.1,.16);
  return g;
}
