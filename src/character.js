// The pilgrim and the ember stag: low-poly figures built from primitives,
// animated procedurally so the walk, run and gallop need no asset files.
import * as THREE from 'three';
function mat(color,extra={}){return new THREE.MeshStandardMaterial({color,roughness:.85,...extra})}
function part(parent,geo,color,x,y,z){
  const m=new THREE.Mesh(geo,mat(color));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
export function buildPilgrim(){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const cloak=part(body,new THREE.ConeGeometry(1.08,2.55,16),0x38618c,0,1.52,0);
  cloak.scale.z=.82;
  const hem=part(body,new THREE.CylinderGeometry(1.1,1.22,.34,16,1,true),0x2f5273,0,.42,0);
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
  for(const [arm,sx] of [[armL,-1],[armR,1]]){
    part(arm,new THREE.SphereGeometry(.3,12,10),0x466f96,0,-.05,0);              // shoulder pad
    part(arm,new THREE.CylinderGeometry(.17,.21,1.3,9),0x2f5273,0,-.62,0);
    part(arm,new THREE.CylinderGeometry(.24,.26,.3,10),0xd9a441,0,-1.12,0);      // cuff
    part(arm,new THREE.SphereGeometry(.2,10,8),0xf0c8a0,0,-1.36,0);
  }
  // Staff with hook, bells and a glowing lantern in the right hand.
  const staff=part(armR,new THREE.CylinderGeometry(.055,.075,3.25,8),0x5a3a24,.15,-.7,.25);
  staff.rotation.x=.12;
  const hook=part(armR,new THREE.TorusGeometry(.3,.055,7,14,Math.PI*1.25),0x5a3a24,.15,1.02,.42);
  hook.rotation.z=2.4;
  for(let i=0;i<3;i++){const bell=new THREE.Mesh(new THREE.SphereGeometry(.1,9,7),
    mat(0xd9a441,{metalness:.6,roughness:.35}));
    bell.position.set(.02+i*.16,.82-i*.05,.48);armR.add(bell)}
  part(armR,new THREE.CylinderGeometry(.34,.38,.12,10),0x3a3630,.15,1.28,.42);
  const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.27,.31,.55,10),
    mat(0xffd98a,{emissive:0xff9d2e,emissiveIntensity:2.4}));
  lamp.position.set(.15,.95,.42);armR.add(lamp);
  part(armR,new THREE.ConeGeometry(.44,.34,10),0x3a3630,.15,1.42,.42);
  part(armR,new THREE.CylinderGeometry(.36,.36,.1,10),0x3a3630,.15,.64,.42);
  for(let i=0;i<4;i++){const a=i/4*6.28+.4;
    part(armR,new THREE.BoxGeometry(.06,.58,.06),0x3a3630,.15+Math.cos(a)*.31,.95,.42+Math.sin(a)*.31)}
  const glow=new THREE.PointLight(0xffb84d,14,17,1.8);glow.position.copy(lamp.position);armR.add(glow);
  const legL=new THREE.Group(),legR=new THREE.Group();
  legL.position.set(-.34,.95,0);legR.position.set(.34,.95,0);body.add(legL,legR);
  for(const leg of[legL,legR]){
    part(leg,new THREE.CylinderGeometry(.2,.23,.95,9),0x5a4632,0,-.45,0);
    part(leg,new THREE.CylinderGeometry(.25,.27,.34,10),0x8a623f,0,-.72,0);       // leg wrap
    part(leg,new THREE.CylinderGeometry(.24,.26,.3,10),0x3d2c1e,0,-.88,.02);      // boot cuff
    part(leg,new THREE.BoxGeometry(.36,.2,.66),0x3d2c1e,0,-.95,.14);
    part(leg,new THREE.BoxGeometry(.38,.1,.3),0x2c1f14,0,-1.02,-.08);            // heel
  }
  return {group:g,body,armL,armR,legL,legR,lamp};
}
export function animatePilgrim(p,speed,t,riding){
  const swing=riding?0:Math.min(1,speed/9)*Math.sin(t*(speed>11?13:9))*.75;
  p.armL.rotation.x=swing;p.armR.rotation.x=riding?-.5:-swing*.8;
  p.legL.rotation.x=riding?-.9:-swing;p.legR.rotation.x=riding?-.9:swing;
  p.body.position.y=riding?0:Math.abs(Math.sin(t*(speed>11?13:9)))*.12*Math.min(1,speed/6);
  p.body.rotation.x=riding?.08:Math.min(.16,speed*.008);
}
export function buildStag(){
  const g=new THREE.Group(),body=new THREE.Group();body.position.y=2.15;g.add(body);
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
export function animateStag(s,speed,t){
  const amp=Math.min(1,speed/16),ph=t*(speed>13?11:7);
  s.legs[0].rotation.x=Math.sin(ph)*.85*amp;s.legs[3].rotation.x=Math.sin(ph)*.85*amp;
  s.legs[1].rotation.x=Math.sin(ph+Math.PI)*.85*amp;s.legs[2].rotation.x=Math.sin(ph+Math.PI)*.85*amp;
  s.body.position.y=2.15+Math.abs(Math.sin(ph))*.22*amp;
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
