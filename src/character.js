// The pilgrim and the ember stag: sculpted procedural figures (v2),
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
// Sculpted-form helpers (v2): smooth ellipsoids, tapered curved tubes and
// lathe profiles replace the old low-segment primitives, so figures read as
// modelled forms rather than stacked boxes/cones. Proportions and the
// SDF-sculpting approach were studied from the MIT-licensed
// threejs-procedural-animals project; all geometry here is original code.
function ell(parent,color,x,y,z,rx,ry,rz,seg=28){
  const m=part(parent,new THREE.SphereGeometry(1,seg,Math.max(12,seg*2/3|0)),color,x,y,z);
  m.scale.set(rx,ry,rz);return m;
}
function capsule(parent,color,x,y,z,r,len,seg=18){
  return part(parent,new THREE.CapsuleGeometry(r,len,8,seg),color,x,y,z);
}
// Tube along a curve with radius tapering r0->r1 (necks, antlers, tails).
function taperedTube(parent,color,pts,r0,r1,seg=40,radial=14){
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
  const frames=curve.computeFrenetFrames(seg,false),pos=[],norm=[],uv=[],idx=[];
  for(let i=0;i<=seg;i++){
    const t=i/seg,c=curve.getPointAt(t),r=r0+(r1-r0)*t;
    const N=frames.normals[i],B=frames.binormals[i];
    for(let j=0;j<=radial;j++){
      const a=j/radial*Math.PI*2,sin=Math.sin(a),cos=Math.cos(a);
      const nx=cos*N.x+sin*B.x,ny=cos*N.y+sin*B.y,nz=cos*N.z+sin*B.z;
      pos.push(c.x+r*nx,c.y+r*ny,c.z+r*nz);norm.push(nx,ny,nz);uv.push(j/radial*2,t*3);
    }
  }
  for(let i=0;i<seg;i++)for(let j=0;j<radial;j++){
    const a=i*(radial+1)+j,b=a+radial+1;idx.push(a,b,a+1,b,b+1,a+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  const m=new THREE.Mesh(geo,mat(color));m.castShadow=true;parent.add(m);return m;
}
// Lathe profile [[r,y],...] with optional wavy hem / z squash.
function lathe(parent,color,profile,x,y,z,{seg=36,squashZ=1,wave=0}={}){
  const pts=profile.map(p=>new THREE.Vector2(Math.max(.001,p[0]),p[1]));
  const geo=new THREE.LatheGeometry(pts,seg);
  if(wave){
    const pa=geo.attributes.position;
    for(let i=0;i<pa.count;i++){
      const px=pa.getX(i),py=pa.getY(i),pz=pa.getZ(i);
      const a=Math.atan2(pz,px),r=Math.hypot(px,pz);
      const hem=Math.max(0,1-Math.abs(py-profile[0][1])/.5);
      const nr=r*(1+Math.sin(a*7)*wave*hem);
      pa.setX(i,Math.cos(a)*nr);pa.setZ(i,Math.sin(a)*nr);
      pa.setY(i,py+Math.cos(a*7)*wave*.35*hem);
    }
    geo.computeVertexNormals();
  }
  const m=part(parent,geo,color,x,y,z);m.scale.z=squashZ;return m;
}
function roundedBox(parent,color,x,y,z,w,h,d){
  const m=ell(parent,color,x,y,z,w/2,h/2,d/2,24);
  m.geometry=new THREE.BoxGeometry(w,h,d,4,4,4);
  const pa=m.geometry.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i);
    const s=1-.16*Math.pow(Math.max(Math.abs(v.x)/(w/2),Math.abs(v.y)/(h/2),Math.abs(v.z)/(d/2)),3);
    pa.setXYZ(i,v.x,v.y,v.z);}
  m.geometry.computeVertexNormals();m.scale.set(1,1,1);return m;
}

export function buildPilgrim(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  // Cloak: lathe profile with wavy hem, shoulders flowing into the skirt.
  const cloak=lathe(body,0x38618c,[[1.06,0],[1.02,.35],[.88,.95],[.72,1.45],[.6,1.8],[.42,2.02],[.001,2.12]],
    0,.98,-.12,{squashZ:.82,wave:.045});
  cloak.material.side=THREE.DoubleSide;
  lathe(body,0x2f5273,[[1.1,0],[1.06,.22],[.98,.4]],0,.96,-.12,{squashZ:.84,wave:.04}).material.side=THREE.DoubleSide;
  ell(body,0x466f96,0,2.52,-.02,.78,.52,.62);                       // chest/shoulders
  ell(body,0x38618c,0,2.05,.08,.62,.62,.5);                          // belly under cloak front
  part(body,new THREE.TorusGeometry(.66,.1,12,32),0xd9a441,0,1.82,0).rotation.x=Math.PI/2;
  roundedBox(body,0xd9a441,0,1.82,.66,.36,.28,.16);
  const pendant=new THREE.Mesh(new THREE.OctahedronGeometry(.17),
    mat(0xffa63d,{emissive:0xff7b1c,emissiveIntensity:1.5}));
  pendant.position.set(0,2.36,.66);pendant.scale.y=1.4;body.add(pendant);
  // Head: shaped skull, cheeks, jaw, ears, brows, hair mass.
  ell(body,0xf0c8a0,0,3.08,0,.5,.56,.5,32);
  ell(body,0xf0c8a0,0,2.82,.14,.36,.34,.36);                         // jaw/chin
  for(const sx of[-1,1]){
    ell(body,0xf0c8a0,sx*.3,2.96,.34,.2,.18,.16);                    // cheeks
    ell(body,0xe8b48c,sx*.52,3.08,0,.09,.16,.13);                    // ears
    const eye=ell(body,0x241812,sx*.19,3.16,.46,.075,.09,.05);
    ell(body,0xffffff,sx*.21,3.2,.5,.028,.028,.02,10);
    const brow=capsule(body,0x5a3a24,sx*.2,3.3,.46,.035,.16,10);
    brow.rotation.z=Math.PI/2+sx*.18;brow.rotation.y=sx*-.25;
    const blush=ell(body,0xe89a7a,sx*.34,2.96,.4,.12,.09,.05);blush.rotation.y=sx*.5;
    const hair=ell(body,0x5a3a24,sx*.44,2.9,-.14,.2,.52,.34);hair.rotation.z=sx*.12;
  }
  ell(body,0xe8b48c,0,3.0,.52,.11,.16,.13);                          // nose
  const mouth=capsule(body,0xb06a5a,0,2.82,.46,.03,.14,10);mouth.rotation.z=Math.PI/2;
  ell(body,0x5a3a24,0,3.34,-.16,.52,.34,.5);                         // hair cap under hat
  // Pilgrim hat: curved lathe brim + soft crown.
  lathe(body,0xd9a441,[[1.08,0],[1.02,.05],[.72,.12],[.56,.2]],0,3.3,0,{squashZ:.94});
  lathe(body,0xe8b84b,[[.58,0],[.6,.22],[.48,.52],[.26,.74],[.001,.82]],0,3.38,0,{squashZ:.92});
  part(body,new THREE.TorusGeometry(.58,.09,12,32),0xc94f4f,0,3.46,0).rotation.x=Math.PI/2;
  const feather=taperedTube(body,0x3f7f8c,[[.55,3.5,-.08],[.78,3.95,-.14],[.95,4.3,-.2]],.1,.02,20,10);
  feather.scale.z=.45;
  const scarf=part(body,new THREE.TorusGeometry(.46,.19,14,32),0xc94f4f,0,2.74,0);
  scarf.rotation.x=Math.PI/2.25;
  const scarfTail=roundedBox(body,0xc94f4f,.42,2.18,.55,.36,1.05,.12);
  scarfTail.rotation.z=.18;scarfTail.rotation.x=.12;
  roundedBox(body,0xd9825c,.5,1.7,.58,.38,.18,.14).rotation.z=.18;
  // Backpack: rounded forms, bedroll, canteen, scroll, mug.
  roundedBox(body,0x8a623f,0,2.02,-.7,.76,.98,.46);
  ell(body,0x6b4630,0,2.48,-.7,.42,.22,.28);
  for(const sx of[-.26,.26])roundedBox(body,0x4a3826,sx,2.02,-1.02,.14,1.05,.09);
  capsule(body,0x5d7a45,0,2.84,-.7,.26,.46).rotation.z=Math.PI/2;
  for(const sx of[-.32,.32])part(body,new THREE.TorusGeometry(.31,.05,10,24),0x4a3826,sx,2.9,-.74).rotation.y=Math.PI/2;
  capsule(body,0x3f7f8c,.58,1.78,-.78,.18,.3);
  capsule(body,0xd9a441,.58,2.08,-.78,.09,.08);
  const scroll=capsule(body,0xf0dfbc,-.58,2.25,-.78,.13,.8);scroll.rotation.z=.22;
  capsule(body,0xb06a42,-.55,1.52,-.82,.13,.14);
  const armL=new THREE.Group(),armR=new THREE.Group();
  armL.position.set(-.78,2.45,0);armR.position.set(.78,2.45,0);body.add(armL,armR);
  const elbows={};
  for(const [arm,sx] of [[armL,-1],[armR,1]]){
    ell(arm,0x466f96,0,-.04,0,.32,.34,.32);                          // shoulder
    capsule(arm,0x2f5273,0,-.36,0,.19,.42);                          // upper arm
    const elbow=new THREE.Group();elbow.position.set(0,-.68,0);arm.add(elbow);
    ell(elbow,0x38618c,0,0,0,.17,.17,.17);
    capsule(elbow,0x2f5273,0,-.3,0,.16,.36);                         // forearm
    capsule(elbow,0xd9a441,0,-.54,0,.21,.16);                        // cuff
    ell(elbow,0xf0c8a0,0,-.76,.02,.17,.21,.18);                      // hand
    for(let f=0;f<4;f++)capsule(elbow,0xf0c8a0,-.1+f*.07,-.94,.05,.035,.1,8);
    elbows[sx<0?'L':'R']=elbow;
  }
  const staff=taperedTube(elbows.R,0x5a3a24,[[.15,-1.7,.3],[.15,-.4,.27],[.15,.75,.2],[.2,1.05,.18]],.075,.05,24,10);
  const hook=part(elbows.R,new THREE.TorusGeometry(.3,.055,10,24,Math.PI*1.25),0x5a3a24,.15,.34,.42);
  hook.rotation.z=2.4;
  for(let i=0;i<3;i++){const bell=new THREE.Mesh(new THREE.SphereGeometry(.1,14,10),
    mat(0xd9a441,{metalness:.6,roughness:.35}));
    bell.position.set(.02+i*.16,.14-i*.05,.48);elbows.R.add(bell)}
  const lanternPivot=new THREE.Group();lanternPivot.position.set(.15,.27,.42);elbows.R.add(lanternPivot);
  capsule(lanternPivot,0x3a3630,0,.33,0,.34,.04);
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.27,.31,.55,20),
    mat(0xffd98a,{emissive:0xff9d2e,emissiveIntensity:2.4}));
  lanternPivot.add(lamp);
  lathe(lanternPivot,0x3a3630,[[.46,0],[.3,.2],[.08,.36],[.001,.4]],0,.3,0,{seg:24});
  capsule(lanternPivot,0x3a3630,0,-.31,0,.35,.04);
  for(let i=0;i<4;i++){const a=i/4*6.28+.4;
    part(lanternPivot,new THREE.BoxGeometry(.06,.58,.06),0x3a3630,Math.cos(a)*.31,0,Math.sin(a)*.31)}
  const glow=new THREE.PointLight(0xffb84d,14,17,1.8);lanternPivot.add(glow);
  const legL=new THREE.Group(),legR=new THREE.Group();
  legL.position.set(-.34,1.02,0);legR.position.set(.34,1.02,0);body.add(legL,legR);
  const knees={};
  for(const [leg,sx] of [[legL,-1],[legR,1]]){
    capsule(leg,0x5a4632,0,-.26,0,.22,.3);                            // thigh
    const knee=new THREE.Group();knee.position.set(0,-.52,0);leg.add(knee);
    ell(knee,0x6b5138,0,0,0,.2,.2,.2);
    capsule(knee,0x5a4632,0,-.22,0,.18,.26);                         // shin
    capsule(knee,0x8a623f,0,-.32,0,.22,.16);                         // leg wrap
    capsule(knee,0x3d2c1e,0,-.46,.02,.22,.14);                       // boot cuff
    ell(knee,0x3d2c1e,0,-.54,.14,.19,.13,.36);                       // boot foot
    roundedBox(knee,0x2c1f14,0,-.62,-.08,.36,.12,.3);
    knees[sx<0?'L':'R']=knee;
  }
  // v3 detail: cloak trim, belt pouches, hair strands, boot straps.
  part(body,new THREE.TorusGeometry(.98,.07,10,36),0xd9a441,0,1.12,-.12).rotation.x=Math.PI/2;
  for(const sx of[-1,1]){
    roundedBox(body,0x6b4630,sx*.62,1.68,.42,.34,.42,.2);
    ell(body,0xd9a441,sx*.62,1.9,.52,.09,.09,.06);
    for(let k=0;k<3;k++){
      const strand=taperedTube(body,0x4a2e1c,[[sx*(.34+k*.1),3.34,-.3],[sx*(.5+k*.08),2.95,-.42],[sx*(.46+k*.08),2.55,-.38]],.07,.025,14,8);
    }
  }
  const cloakPanels=[];
  for(let i=-1;i<=1;i++){
    const pivot=new THREE.Group();pivot.position.set(i*.42,2.55,-.62);body.add(pivot);
    const panel=lathe(pivot,i?0x2f5273:0x38618c,[[.42,-1.95],[.4,-1.2],[.32,-.4],[.2,0]],0,0,-.08,{squashZ:.22,wave:.03});
    panel.material.side=THREE.DoubleSide;cloakPanels.push(pivot);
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
  // Torso: deformed sphere — deep chest, tucked belly, rounded rump.
  const torsoGeo=new THREE.SphereGeometry(1,48,34),tp=torsoGeo.attributes.position;
  for(let i=0;i<tp.count;i++){
    let x=tp.getX(i),y=tp.getY(i),z=tp.getZ(i);
    const chest=Math.max(0,z),rump=Math.max(0,-z);
    x*=.86-.1*rump; y*= .82+.14*chest-.06*rump;
    if(y<0)y*= .88-.25*Math.max(0,1-Math.abs(z+.1));       // belly tuck
    z*=2.05; y+= .1*chest-.04*rump;                        // withers up, croup level
    tp.setXYZ(i,x,y,z);
  }
  torsoGeo.computeVertexNormals();
  part(body,torsoGeo,0x9a6a44,0,0,0);
  ell(body,0xd9b98c,0,-.52,-.05,.62,.5,1.55);              // pale belly
  ell(body,0xf4ead2,0,.05,-1.92,.52,.62,.34);              // white rump patch
  for(const sx of[-1,1]){
    ell(body,0xa87850,sx*.52,-.02,1.28,.4,.72,.78);        // shoulder mass
    ell(body,0xa87850,sx*.56,.08,-1.42,.42,.78,.82);       // haunch mass
    ell(body,0x8a5f3c,sx*.6,-.62,1.3,.3,.42,.5);           // foreleg top
    ell(body,0x8a5f3c,sx*.62,-.55,-1.5,.34,.5,.55);        // thigh
  }
  for(let i=0;i<12;i++){const sx=i%2?1:-1;
    const spot=new THREE.Mesh(new THREE.SphereGeometry(.07+(i%3)*.03,12,9),
      mat(0xffc978,{emissive:0xff8c2e,emissiveIntensity:.8}));
    spot.position.set(sx*.8,.38-(i%4)*.26,1.05-((i/2)|0)*.5);spot.scale.x=.3;body.add(spot)}
  // Saddle blanket (lathe-draped), saddle, stirrups, girth.
  const blanket=lathe(body,0xc94f4f,[[1.02,0],[.98,.3],[.8,.55],[.5,.68],[.001,.72]],0,.42,-.1,{squashZ:1.25,wave:.02});
  blanket.material.side=THREE.DoubleSide;
  lathe(body,0xffd166,[[1.06,0],[1.0,.16],[.9,.3]],0,.4,-.1,{squashZ:1.28}).material.side=THREE.DoubleSide;
  for(let i=0;i<7;i++)for(const sx of[-1,1])
    taperedTube(body,0xffd166,[[sx*.92,.55,-.95+i*.3],[sx*.98,.28,-.95+i*.3]],.07,.02,6,8);
  ell(body,0x6b4630,0,1.14,-.1,.56,.24,.62);               // saddle seat
  ell(body,0x5a3a24,0,1.3,-.66,.48,.3,.16);                // cantle
  ell(body,0xd9a441,0,1.4,.42,.2,.2,.2);                   // pommel
  const girth=part(body,new THREE.TorusGeometry(.98,.09,12,36),0x4a3826,0,-.08,.35);
  girth.scale.set(.88,1,1);
  for(const sx of[-1,1]){
    roundedBox(body,0x4a3826,sx*.84,.55,-.1,.1,.85,.18);
    const stirrup=part(body,new THREE.TorusGeometry(.24,.055,10,24),0xb8b0a4,sx*.88,.02,-.1);
    stirrup.rotation.y=Math.PI/2;
  }
  // Neck: tapered curved tube rising from the chest, mane crest, collar.
  const neck=new THREE.Group();body.add(neck);
  taperedTube(neck,0x9a6a44,[[0,.15,1.55],[0,.85,2.05],[0,1.55,2.35],[0,2.05,2.5]],.62,.4,36,20);
  taperedTube(neck,0xd9b98c,[[0,-.05,1.85],[0,.7,2.32],[0,1.45,2.58]],.42,.3,28,16); // throat
  for(let i=0;i<6;i++){
    const t=i/5,mane=ell(neck,0x6b4630,0,.45+t*1.55,1.62+t*.62,.16,.42,.3);
    mane.rotation.x=-.55;
  }
  const collar=part(neck,new THREE.TorusGeometry(.5,.11,12,32),0xc94f4f,0,1.05,2.22);
  collar.rotation.x=Math.PI/2.6;
  const collarGem=new THREE.Mesh(new THREE.OctahedronGeometry(.19),
    mat(0xffa63d,{emissive:0xff7b1c,emissiveIntensity:1.7}));
  collarGem.position.set(0,.72,2.62);collarGem.scale.y=1.4;neck.add(collarGem);
  // Head: long sculpted skull, tapered muzzle, jaw, ears, branching antlers.
  const head=new THREE.Group();head.position.set(0,2.18,2.52);head.rotation.x=.18;body.add(head);
  const skullGeo=new THREE.SphereGeometry(1,36,26),sp=skullGeo.attributes.position;
  for(let i=0;i<sp.count;i++){
    let x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i);
    const f=Math.max(0,z);
    x*=.44-.17*f; y*=.5-.2*f; z*=1.05; y-=.14*f*f;
    sp.setXYZ(i,x,y,z);
  }
  skullGeo.computeVertexNormals();
  part(head,skullGeo,0xa87850,0,0,.25);
  ell(head,0xd9b98c,0,-.3,.72,.26,.24,.55);                // muzzle/jaw
  ell(head,0x2c1c0d,0,-.16,1.24,.17,.13,.14);              // nose leather
  for(const sx of[-1,1]){
    ell(head,0x140d08,sx*.1,-.13,1.34,.05,.04,.04,10);     // nostrils
    ell(head,0x1c1410,sx*.34,.16,.62,.1,.11,.08);          // eyes
    ell(head,0xffffff,sx*.39,.22,.68,.035,.035,.025,10);
    const brow=ell(head,0x8a5f3c,sx*.34,.3,.58,.14,.07,.12);brow.rotation.z=sx*-.3;
    const ear=lathe(head,0x9a6a44,[[.2,0],[.17,.3],[.08,.58],[.001,.72]],sx*.5,.32,-.08,{squashZ:.5});
    ear.rotation.z=sx*-.95;ear.rotation.x=-.25;
    const inner=lathe(head,0xe8b48c,[[.12,0],[.09,.24],[.001,.44]],sx*.56,.36,-.02,{squashZ:.4});
    inner.rotation.z=sx*-.95;inner.rotation.x=-.25;
    // Antlers: curved tapered main beam with four tines, cord, bell, ember tip.
    const antler=new THREE.Group();antler.position.set(sx*.28,.46,-.12);head.add(antler);
    taperedTube(antler,0xe8dcc2,[[0,0,0],[sx*.34,.62,-.1],[sx*.62,1.28,-.3],[sx*.78,1.95,-.55]],.1,.035,36,12);
    const tineBase=[[.16,.34,-.02],[.4,.82,-.16],[.58,1.3,-.32],[.7,1.7,-.46]];
    tineBase.forEach((b,i)=>{
      taperedTube(antler,0xe8dcc2,[[sx*b[0],b[1],b[2]],[sx*(b[0]+.1),b[1]+.42-i*.04,b[2]+.34],[sx*(b[0]+.14),b[1]+.78-i*.09,b[2]+.48]],.055,.018,20,10);
    });
    taperedTube(antler,0xd9cbb0,[[sx*.45,1.0,-.22],[sx*.62,1.42,-.62]],.045,.016,14,10);
    const cord=part(antler,new THREE.TorusGeometry(.13,.045,10,20),0xc94f4f,sx*.1,.2,-.03);
    cord.rotation.z=sx*.5;cord.rotation.x=.4;
    const bell=new THREE.Mesh(new THREE.SphereGeometry(.11,14,10),
      mat(0xd9a441,{metalness:.6,roughness:.35}));
    bell.position.set(sx*.2,-.02,.1);antler.add(bell);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.14,14,11),
      mat(0xffca6a,{emissive:0xff8c1a,emissiveIntensity:2.1}));
    tip.position.set(sx*.8,2.0,-.58);antler.add(tip);
  }
  for(const sx of[-1,1])
    taperedTube(body,0x4a3826,[[sx*.3,2.0,3.35],[sx*.42,1.72,2.5],[sx*.4,1.5,1.55],[sx*.34,1.42,.6]],.04,.04,28,8);
  // Legs: muscled upper, tapered cannon, fetlock, shaped hoof. Same pivots.
  const legs=[];
  for(const [x,z,front] of [[-.6,1.32,1],[.6,1.32,1],[-.62,-1.42,0],[.62,-1.42,0]]){
    const leg=new THREE.Group();leg.position.set(x,-.55,z);body.add(leg);
    ell(leg,0x8a5f3c,0,-.34,front?.02:-.06,.31,.62,.4);   // upper leg muscle
    ell(leg,0x9a6a44,0,-.98,front?.06:-.1,.19,.2,.2);      // knee/hock
    taperedTube(leg,0xa87850,[[0,-.9,front?.05:-.08],[0,-1.45,front?.02:-.02],[0,-1.78,0]],.19,.13,16,14);
    capsule(leg,0xe8dcc2,0,-1.76,0,.16,.1);                // fetlock sock
    ell(leg,0x3d2c1e,0,-1.94,.1,.17,.13,.3);               // hoof
    legs.push(leg);
  }
  // v3: fur ridge along the spine, chest bib, leg feathering.
  for(let i=0;i<9;i++){
    const t=i/8,tuft=ell(body,i%2?0x7c5232:0x8a5f3c,0,.78-Math.sin(t*Math.PI)*.12,1.55-t*3.3,.14,.3,.24);
    tuft.rotation.x=.5-t*.35;
  }
  ell(body,0xd9b98c,0,-.42,1.72,.5,.62,.42);
  for(const sx of[-1,1])for(const zz of[1.32,-1.42])
    ell(body,0x7c5232,sx*.62,-1.28,zz-.18,.2,.42,.24);
  taperedTube(body,0xe8dcc2,[[0,.42,-2.05],[0,.05,-2.42],[0,-.42,-2.5]],.26,.13,20,14);
  ell(body,0xf4ead2,0,-.5,-2.48,.24,.3,.24);
  return {group:g,body,legs,head,phase:0};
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
  s.head.rotation.x=.18+Math.sin(ph*2)*.06*amp;
}
const NPC_LOOKS=[[0xc94f4f,0xe8b84b],[0x5d7a45,0x8a623f],[0x7a4a8c,0xf0dfbc],[0x3f7f8c,0xc94f4f],[0xd97742,0x38618c]];
const NPC_SKIN=[0xf0c8a0,0xd9a066,0xe8b48c,0xc98a5a,0xf2d0b0];
const NPC_HAIR=[0xf4ead2,0x3d2a1a,0x8a5a38,0x2c1f14,0xb06a42];
export function buildVillager(i){
  const [cloak,hat]=NPC_LOOKS[i%NPC_LOOKS.length];
  const skin=NPC_SKIN[i%NPC_SKIN.length],hairC=NPC_HAIR[i%NPC_HAIR.length];
  const g=new THREE.Group();
  g.scale.setScalar([1.02,.94,1,.97,.88][i%5]);
  const dress=lathe(g,cloak,[[1.04,0],[.98,.5],[.8,1.15],[.64,1.65],[.58,2.05],[.44,2.38],[.001,2.52]],
    0,.18,0,{squashZ:.86,wave:.035});
  dress.material.side=THREE.DoubleSide;
  lathe(g,hat,[[1.08,0],[1.02,.2],[.94,.36]],0,.16,0,{squashZ:.88,wave:.03}).material.side=THREE.DoubleSide;
  ell(g,cloak,0,2.32,0,.6,.42,.5);                          // shoulders/chest
  part(g,new THREE.TorusGeometry(.62,.09,12,32),0x4a3826,0,1.78,0).rotation.x=Math.PI/2;
  if(i%2===0){
    const apron=lathe(g,0xf0dfbc,[[.62,0],[.56,.6],[.44,1.15]],0,.62,.34,{squashZ:.42});
    apron.material.side=THREE.DoubleSide;
    roundedBox(g,0xe8d3ae,0,1.05,.72,.52,.4,.09);
  }else{
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.15),
      mat(0xffd166,{emissive:0xff9d2e,emissiveIntensity:.7}));
    gem.position.set(0,2.2,.5);gem.scale.y=1.35;g.add(gem);
  }
  ell(g,skin,0,2.92,0,.47,.53,.47,30);
  ell(g,skin,0,2.68,.12,.33,.31,.33);
  for(const sx of[-1,1]){
    ell(g,skin,sx*.28,2.82,.31,.18,.16,.15);
    ell(g,0xe8b48c,sx*.48,2.94,0,.08,.14,.11);
    ell(g,0x241812,sx*.17,3.0,.43,.07,.085,.05);
    ell(g,0xffffff,sx*.19,3.04,.47,.026,.026,.02,10);
    const blush=ell(g,0xe89a7a,sx*.31,2.83,.36,.11,.08,.05);blush.rotation.y=sx*.5;
  }
  ell(g,0xe8b48c,0,2.88,.48,.1,.15,.12);
  const mouth=capsule(g,0xb06a5a,0,2.7,.43,.028,.13,10);mouth.rotation.z=Math.PI/2;
  if(i===0){
    taperedTube(g,0xf4ead2,[[0,2.78,.34],[0,2.3,.46],[0,1.82,.4]],.3,.06,20,16); // beard
    ell(g,0xf4ead2,0,3.36,-.26,.24,.24,.24);
    ell(g,0xf4ead2,0,3.22,-.14,.5,.3,.48);                   // white hair cap
    taperedTube(g,0x5a3a24,[[.92,.05,.25],[.86,1.6,.25],[.78,3.1,.25]],.065,.05,20,10);
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),
      mat(0xffca6a,{emissive:0xff9d2e,emissiveIntensity:1.6}));
    orb.position.set(.76,3.28,.25);g.add(orb);
  }else if(i%3===1){
    ell(g,hat,0,3.12,-.06,.52,.42,.5);                       // headscarf mass
    ell(g,hat,.42,3.42,-.2,.17,.17,.17);
    const tail=roundedBox(g,hat,-.42,2.62,-.3,.32,.78,.1);tail.rotation.z=.25;
    ell(g,hairC,0,3.3,.3,.4,.2,.26);                      // fringe
  }else{
    lathe(g,hat,[[.96,0],[.9,.06],[.62,.14],[.52,.2]],0,3.22,0,{squashZ:.94});
    lathe(g,hat,[[.54,0],[.56,.24],[.42,.52],[.18,.7],[.001,.76]],0,3.3,0,{squashZ:.92});
    if(i%2){const feather=taperedTube(g,0xc94f4f,[[.48,3.42,-.05],[.68,3.85,-.1],[.82,4.12,-.14]],.09,.02,16,10);
      feather.scale.z=.45}
    else ell(g,0x3d2a1a,0,3.34,-.32,.23,.23,.23);
  }
  for(const sx of[-1,1]){
    const arm=new THREE.Group();arm.position.set(sx*.66,2.42,0);arm.rotation.z=sx*.34;g.add(arm);
    (g.userData.arms||(g.userData.arms=[])).push(arm);
    ell(arm,cloak,0,-.02,0,.28,.3,.28);
    capsule(arm,cloak,0,-.5,0,.18,.62);
    capsule(arm,hat,0,-1.02,0,.2,.14);
    ell(arm,skin,0,-1.24,.02,.16,.2,.17);
    for(let f=0;f<4;f++)capsule(arm,skin,-.09+f*.06,-1.4,.05,.032,.09,8);
  }
  if(i%3===2){
    lathe(g,0x9b7a4e,[[.4,0],[.52,.3],[.56,.55]],.78,.62,.45,{seg:24}).material.side=THREE.DoubleSide;
    part(g,new THREE.TorusGeometry(.5,.06,10,28,Math.PI),0x7c4a2d,.78,1.18,.45);
    for(let j=0;j<6;j++)ell(g,[0xd98b2b,0xa63a2e,0x6c8f3c][j%3],
      .56+(j%3)*.22,1.24,.36+((j/3)|0)*.24,.17,.16,.17,16);
  }else if(i%3===0&&i!==0){
    const book=roundedBox(g,0x7a4a8c,.72,1.42,.5,.64,.88,.17);book.rotation.z=-.2;
    const pages=roundedBox(g,0xf4ead2,.72,1.42,.53,.55,.78,.18);pages.rotation.z=-.2;
  }else if(i!==0){
    taperedTube(g,0x8a623f,[[-.55,1.35,-.25],[-.95,2.2,-.25],[-1.25,2.95,-.25]],.06,.05,16,10);
    roundedBox(g,0x8a8a8a,-1.3,2.98,-.25,.58,.26,.26).rotation.z=.65;
  }
  for(const sx of[-1,1])ell(g,0x3d2c1e,sx*.32,.12,.18,.17,.12,.34);
  // v3: dress trim, brows, hair bun/braid variety.
  part(g,new THREE.TorusGeometry(.98,.06,10,36),hat,0,.42,0).rotation.x=Math.PI/2;
  for(const sx of[-1,1]){
    const brow=capsule(g,hairC,sx*.18,3.12,.44,.032,.15,8);
    brow.rotation.z=Math.PI/2+sx*.15;
  }
  if(i%5===3)ell(g,hairC,0,3.42,-.34,.24,.24,.24);
  if(i%5===4)taperedTube(g,hairC,[[.3,3.2,-.3],[.48,2.8,-.42],[.44,2.35,-.4]],.11,.05,14,10);
  return g;
}
