// Embervale's geography: one analytic heightfield shared by terrain,
// movement, placement and the map, so every system agrees about the land.
import * as THREE from 'three';

export const WORLD_R = 205;
export const WATER_LEVEL = .55;
export const LANDMARKS = [
  { id:'village', name:'Embervale Village', x:-98, z:58, icon:'⌂' },
  { id:'arch', name:'Pilgrim Arch', x:-38, z:18, icon:'∩' },
  { id:'lake', name:'Mirror Lake', x:48, z:42, icon:'≈' },
  { id:'grove', name:'Lantern Grove', x:-72, z:-52, icon:'♣' },
  { id:'windmill', name:'Windmill Hill', x:18, z:-72, icon:'✣' },
  { id:'shrine', name:'Crystal Shrine', x:112, z:-72, icon:'◆' },
  { id:'tower', name:'Sunken Bell Tower', x:58, z:-128, icon:'♜' },
];
export const ROUTE = [
  [-98,72],[-82,48],[-58,30],[-38,18],[-32,58],[16,58],[43,55.25],[70,58],[86,58],
  [96,-6],[112,-48],[112,-66],[88,-104],[58,-118]
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const gauss=(x,z,cx,cz,r)=>Math.exp(-(((x-cx)**2+(z-cz)**2)/(r*r)));

export function groundHeight(x,z){
  const d=Math.hypot(x,z);
  let h=3.2+Math.sin(x*.025)*2.1+Math.cos(z*.031)*1.8+Math.sin((x+z)*.012)*2.4;
  h+=smooth(145,205,d)*34;                       // crater rim
  h+=gauss(x,z,58,-128,58)*13;                    // bell-tower hill
  h+=gauss(x,z,18,-72,48)*8;                      // windmill hill
  h+=gauss(x,z,-128,-88,55)*10;
  h-=gauss(x,z,48,42,62)*9.5;                     // Mirror Lake basin
  h-=gauss(x,z,112,-72,42)*2.5;
  const village=gauss(x,z,-98,58,48);
  h=h*(1-village*.88)+2.4*(village*.88);          // village shelf
  const tower=gauss(x,z,58,-128,24);
  h=h*(1-tower*.75)+15.5*(tower*.75);
  return h;
}
// Mirror Lake bridge deck: visual planks span x 16..70 at deck-top height
// 2.17..3.67 while the lakebed below sits near -2, so movement must ride
// the deck, not the terrain. Dry approach ramps now run from the west shore
// (x -32, where the bank is dry) and to the east shore (x 86); the old x 4..82 ramps began below
// the water line. bridgeProfile is the single source for deck-top height,
// shared by the plank visuals and surfaceHeight below.
function bridgeProfile(x){
  if(x<16)return .62+(2.17-.62)*smooth(-32,16,x);
  if(x>70)return 2.17+(.82-2.17)*smooth(70,86,x);
  return 2.17+Math.sin((x-16)/54*Math.PI)*1.5;
}
export function bridgeHeight(x,z){
  if(x<-32||x>86)return null;
  const f=clamp((x-16)/54,0,1),zc=58-Math.sin(f*Math.PI)*3.5;
  if(Math.abs(z-zc)>4.3)return null;
  return bridgeProfile(x);
}
// Walkable surface: terrain, or the bridge deck when the walker is already
// near deck height (climbed the ramp / falling onto it). Someone wading
// under the bridge stays on the lakebed instead of snapping up 5m.
export function surfaceHeight(x,z,currentY=Infinity){
  const g=groundHeight(x,z),b=bridgeHeight(x,z);
  if(b===null||currentY<b-1.4)return g;
  return Math.max(g,b);
}
// Distance to the Pilgrim Road centreline (ROUTE polyline; the visual
// ribbon is a CatmullRom through the same points, half-width 2.5).
export function roadDistance(x,z){
  let best=Infinity;
  for(let i=0;i<ROUTE.length-1;i++){
    const [x1,z1]=ROUTE[i],[x2,z2]=ROUTE[i+1];
    const dx=x2-x1,dz=z2-z1,L2=dx*dx+dz*dz;
    const t=clamp(((x-x1)*dx+(z-z1)*dz)/L2,0,1);
    best=Math.min(best,Math.hypot(x-(x1+dx*t),z-(z1+dz*t)));
  }
  return best;
}
export const isOnRoad=(x,z)=>roadDistance(x,z)<3.4;
export const colliders=[];
// Village huts (x,z,ry,wall,roof) — single source for buildVillage and
// for the tree keep-out audit below.
export const VILLAGE_HUTS=[
  [-119,41,.4,0xf0dfbc,0xbc5a3c],[-79,37,-.3,0xe8d3ae,0x96603a],
  [-119,79,2.7,0xf4e7c8,0x4a7cae],[-77,81,3.4,0xe9d8b8,0xbc5a3c],
  [-99,29,.1,0xf0dfbc,0x74945a],
];
// Structures trees must never grow through: [x,z,baseRadius]. A tree is
// only planted when its centre is farther than baseRadius + canopy
// margin (4.6*scale) from every entry, so crowns clear roofs/walls.
const STRUCTURE_KEEPOUT=[
  ...VILLAGE_HUTS.map(([x,z])=>[x,z,7.6]),
  [-98,58,3.2],   // well
  [-87,67,4.0],[-109,67,4.0], // market stalls
  [-85,50,3.4],   // cart
  [-122,58,3.4],  // haystack
  [-102,52,2.8],  // campfire ring
];
export function clearOfStructures(x,z,margin){
  return STRUCTURE_KEEPOUT.every(([kx,kz,kr])=>Math.hypot(x-kx,z-kz)>kr+margin);
}
// Procedural canvas textures: plaster, roof shingles, wood planks, stone
// courses, bark, leaf speckle and ground detail. Grayscale-ish maps tinted
// by material color, so every building/tree/bridge reads textured, not flat.
const TEX={};
function canvasTex(name,size,draw,rx=1,ry=1){
  if(TEX[name])return TEX[name];
  const c=document.createElement('canvas');c.width=c.height=size;
  draw(c.getContext('2d'),size);
  const tx=new THREE.CanvasTexture(c);
  tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(rx,ry);
  tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
  TEX[name]=tx;return tx;
}
let texSeed=31;const trand=()=>{texSeed=(texSeed*16807)%2147483647;return texSeed/2147483647};
function speckle(g,s,n,cols,a0,a1,r0,r1){
  for(let i=0;i<n;i++){g.fillStyle=cols[(trand()*cols.length)|0];
    g.globalAlpha=a0+trand()*(a1-a0);
    g.beginPath();g.arc(trand()*s,trand()*s,r0+trand()*(r1-r0),0,7);g.fill()}
  g.globalAlpha=1;
}
function plasterTex(){return canvasTex('plaster',256,(g,s)=>{
  g.fillStyle='#f2ead8';g.fillRect(0,0,s,s);
  speckle(g,s,2600,['#e2d4b8','#fff8ea','#d8c8a4','#cbb894'],.25,.6,.6,2.4);
  g.strokeStyle='rgba(150,128,96,.35)';g.lineWidth=1;
  for(let i=0;i<9;i++){g.beginPath();let x=trand()*s,y=trand()*s;g.moveTo(x,y);
    for(let j=0;j<5;j++){x+=(trand()-.5)*36;y+=trand()*30;g.lineTo(x,y)}g.stroke()}
  const gr=g.createLinearGradient(0,s*.78,0,s);
  gr.addColorStop(0,'rgba(120,96,64,0)');gr.addColorStop(1,'rgba(120,96,64,.4)');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
},2,1)}
function roofTex(){return canvasTex('roof',256,(g,s)=>{
  g.fillStyle='#eae4dc';g.fillRect(0,0,s,s);
  const rows=8,rh=s/rows,cols=6,cw=s/cols;
  for(let r=0;r<rows;r++)for(let c=-1;c<cols+1;c++){
    const x=c*cw+(r%2?cw/2:0),y=r*rh,v=206+((trand()*49)|0);
    g.fillStyle=`rgb(${v},${v-8},${v-18})`;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+cw,y);g.lineTo(x+cw,y+rh*.72);
    g.arc(x+cw/2,y+rh*.72,cw/2,0,Math.PI);g.closePath();g.fill();
    g.strokeStyle='rgba(60,44,36,.55)';g.lineWidth=2;g.stroke();
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+3,y+3,cw-6,4);
  }
  speckle(g,s,700,['#8a7a68','#fff2e0'],.12,.3,.5,1.6);
},3,2)}
function woodTex(){return canvasTex('wood',256,(g,s)=>{
  g.fillStyle='#cbb59a';g.fillRect(0,0,s,s);
  const planks=5,pw=s/planks;
  for(let i=0;i<planks;i++){
    const v=175+((trand()*45)|0);g.fillStyle=`rgb(${v},${v-22},${v-52})`;
    g.fillRect(i*pw,0,pw,s);
    g.strokeStyle='rgba(70,48,28,.7)';g.lineWidth=3;
    g.beginPath();g.moveTo(i*pw,0);g.lineTo(i*pw,s);g.stroke();
    for(let j=0;j<26;j++){g.strokeStyle=`rgba(96,64,36,${.14+trand()*.25})`;g.lineWidth=1;
      const x=i*pw+4+trand()*(pw-8);g.beginPath();g.moveTo(x,0);
      g.bezierCurveTo(x+(trand()-.5)*7,s*.33,x+(trand()-.5)*7,s*.66,x+(trand()-.5)*5,s);g.stroke()}
    if(trand()<.8){const kx=i*pw+pw*(.3+trand()*.4),ky=trand()*s;
      g.strokeStyle='rgba(80,52,30,.65)';for(let r=2;r<8;r+=2.4){
        g.beginPath();g.ellipse(kx,ky,r,r*1.5,0,0,7);g.stroke()}}
  }
},1,1)}
function stoneTex(){return canvasTex('stone',256,(g,s)=>{
  g.fillStyle='#9a8f80';g.fillRect(0,0,s,s);
  const rows=6,rh=s/rows;
  for(let r=0;r<rows;r++){let x=r%2?-30:0;
    while(x<s){const w=52+trand()*46,v=138+((trand()*52)|0);
      g.fillStyle=`rgb(${v},${v-10},${v-26})`;
      g.beginPath();g.roundRect(x+3,r*rh+3,w-6,rh-6,7);g.fill();
      g.strokeStyle='rgba(66,56,44,.6)';g.lineWidth=2.5;g.stroke();
      g.fillStyle='rgba(255,250,238,.16)';g.fillRect(x+7,r*rh+6,w-14,5);
      x+=w}}
  speckle(g,s,1500,['#6e6252','#c9bda6','#8a9a6a'],.15,.4,.6,2.2);
},2,1)}
function barkTex(){return canvasTex('bark',128,(g,s)=>{
  g.fillStyle='#a88a6c';g.fillRect(0,0,s,s);
  for(let i=0;i<70;i++){const x=trand()*s;g.strokeStyle=`rgba(62,42,26,${.3+trand()*.45})`;
    g.lineWidth=1+trand()*3;g.beginPath();g.moveTo(x,0);
    g.bezierCurveTo(x+(trand()-.5)*14,s*.33,x+(trand()-.5)*14,s*.66,x+(trand()-.5)*10,s);g.stroke()}
  speckle(g,s,500,['#c9ae8a','#5d4630'],.2,.45,.5,1.8);
},1,2)}
function leafTex(){return canvasTex('leaf',128,(g,s)=>{
  g.fillStyle='#e8e8e8';g.fillRect(0,0,s,s);
  for(let i=0;i<900;i++){const v=120+((trand()*135)|0);
    g.fillStyle=`rgb(${v},${v},${v})`;g.globalAlpha=.5+trand()*.5;
    g.save();g.translate(trand()*s,trand()*s);g.rotate(trand()*6.28);
    g.beginPath();g.ellipse(0,0,2+trand()*3.4,1.2+trand()*1.8,0,0,7);g.fill();g.restore()}
  g.globalAlpha=1;
},2,2)}
function groundTex(){return canvasTex('ground',256,(g,s)=>{
  g.fillStyle='#f6f3ea';g.fillRect(0,0,s,s);
  for(let i=0;i<46;i++){ // soft light/dark blotches, meadow mottling up close
    const bx=trand()*s,by=trand()*s,br=22+trand()*52;
    const gr=g.createRadialGradient(bx,by,0,bx,by,br);
    const dark=trand()<.5;
    gr.addColorStop(0,dark?'rgba(96,110,70,.20)':'rgba(255,252,230,.22)');
    gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;
    g.beginPath();g.arc(bx,by,br,0,7);g.fill()}
  speckle(g,s,5200,['#ccd2b2','#ffffff','#b4bc96','#e9e4cc'],.35,.8,.5,2);
  g.strokeStyle='rgba(140,140,120,.35)';
  for(let i=0;i<420;i++){const x=trand()*s,y=trand()*s;g.lineWidth=1;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(trand()-.5)*5,y-3-trand()*6);g.stroke()}
},70,70)}
const STONE_COLS=new Set([0x77685c,0x8a7a68,0x9c8f7a,0xa89880,0x7b7268,0x9a8874,0xa8947c,0x8d7d6b,0x7d6c5a,0x6f5f50,0x9a8f7a,0xb3a891,0xc4b498]);
const WOOD_COLS=new Set([0x5a3a24,0x6b4630,0x8a623f,0x9b7a4e,0x7c4a2d,0x4a3826,0x5d4030,0x8a5a38,0x3d2a1a]);
const PLASTER_COLS=new Set([0xf0dfbc,0xe8d3ae,0xf4e7c8,0xe9d8b8,0xe8dcc2,0xd9c49a,0xcbb489]);
const ROOF_COLS=new Set([0xa64b32,0x7c4a2d,0x38618c,0x5d7a45,0x8a4b32,0x7c4230,0x6e3826,0xbc5a3c,0x96603a,0x4a7cae,0x74945a]);

// ---- Round 2: no flat colour blocks anywhere. Every material gets a
// procedural map (material-appropriate) plus a shared roughness map, so
// surfaces vary in both colour and sheen instead of reading as flat fills.
const METAL_COLS=new Set([0xd9a441,0xb8862e,0x8a6420,0x6b4a1e,0x2e2e2c,0x3a3a38,0x4a4a48,0x5a6a7a,0x3a3630,0x8a8a8a,0xb8b0a4,0x3a2c1e,0x2e2119,0x4a2a22]);
const CLOTH_COLS=new Set([0xc94f4f,0x3f7f8c,0x7a4a8c,0xf4ead2,0xffd166,0x38618c,0x5d7a45,0xd97742]);
const MOSS_COLS=new Set([0x5a7242,0x4e7a3f,0x8a8f4b,0x8fbf4d]);
const THATCH_COLS=new Set([0xd9b95c,0xc7a55c]);
const POTTERY_COLS=new Set([0xb06a42,0x9c5a38]);
const CRYSTAL_COLS=new Set([0x9be7ff,0xbfeaff,0xffa63d,0xffca6a]);
const GLASS_COLS=new Set([0xffd98a]);
function clothTex(){return canvasTex('cloth',128,(g,s)=>{
  g.fillStyle='#efefef';g.fillRect(0,0,s,s);
  for(let y=0;y<s;y+=2){g.fillStyle=y%4?'rgba(0,0,0,.11)':'rgba(255,255,255,.2)';g.fillRect(0,y,s,1)}
  for(let x=0;x<s;x+=2){g.fillStyle=x%4?'rgba(0,0,0,.08)':'rgba(255,255,255,.15)';g.fillRect(x,0,1,s)}
  for(let i=0;i<5;i++){const x=trand()*s,gr=g.createLinearGradient(x-14,0,x+14,0);
    gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,'rgba(0,0,0,.24)');gr.addColorStop(1,'rgba(255,255,255,.18)');
    g.fillStyle=gr;g.fillRect(x-14,0,28,s)}
  speckle(g,s,420,['#ffffff','#b8b0a4','#8a8278'],.1,.3,.5,1.4);
},2,2)}
function metalTex(){return canvasTex('metal',128,(g,s)=>{
  g.fillStyle='#e6e2da';g.fillRect(0,0,s,s);
  for(let i=0;i<800;i++){const x=trand()*s,y=trand()*s,v=150+((trand()*100)|0);
    g.strokeStyle='rgba('+v+','+v+','+v+',.35)';g.lineWidth=1;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+6+trand()*18,y+(trand()-.5)*2);g.stroke()}
  speckle(g,s,240,['#8f8a80','#ffffff','#6f6a60'],.12,.35,1,4);
  speckle(g,s,26,['#5a7068','#7a8a80'],.25,.45,2,5);
  for(let i=0;i<10;i++){g.fillStyle='rgba(40,36,30,.55)';g.beginPath();g.arc(8+i*12,10,2.2,0,7);g.fill();
    g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(7.4+i*12,9.4,1,0,7);g.fill()}
},1,1)}
function thatchTex(){return canvasTex('thatch',128,(g,s)=>{
  g.fillStyle='#e8e0cc';g.fillRect(0,0,s,s);
  for(let i=0;i<1300;i++){const x=trand()*s,y=trand()*s,v=140+((trand()*110)|0);
    g.strokeStyle='rgba('+v+','+(v-8)+','+(v-30)+',.6)';g.lineWidth=1+trand();
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(trand()-.5)*5,y+8+trand()*16);g.stroke()}
  for(let i=0;i<6;i++){g.fillStyle='rgba(60,44,24,.22)';g.fillRect(0,i*s/6,s,2)}
},2,2)}
function mossTex(){return canvasTex('moss',128,(g,s)=>{
  g.fillStyle='#e4e8dc';g.fillRect(0,0,s,s);
  speckle(g,s,1400,['#ffffff','#c9d4bc','#a9b89a','#f2f0d8'],.25,.6,.8,3);
  speckle(g,s,160,['#8a9a6a','#d9d2a0','#6f8a5a'],.3,.6,1.5,4.5);
},2,2)}
function potteryTex(){return canvasTex('pottery',128,(g,s)=>{
  g.fillStyle='#ece4da';g.fillRect(0,0,s,s);
  for(let y=0;y<s;y+=4){g.fillStyle='rgba(90,60,40,'+(.06+trand()*.16)+')';g.fillRect(0,y,s,2)}
  g.fillStyle='rgba(255,255,255,.3)';g.fillRect(0,s*.28,s,7);
  g.fillStyle='rgba(60,40,26,.32)';g.fillRect(0,s*.36,s,3);
  g.fillStyle='rgba(255,255,255,.22)';g.fillRect(0,s*.62,s,5);
  speckle(g,s,480,['#ffffff','#b09a84'],.1,.35,.5,1.6);
},1,1)}
function crystalTex(){return canvasTex('crystal',128,(g,s)=>{
  const gr=g.createLinearGradient(0,0,s,s);
  gr.addColorStop(0,'#ffffff');gr.addColorStop(.5,'#c4d6e8');gr.addColorStop(1,'#f4f8ff');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
  for(let i=0;i<14;i++){g.strokeStyle='rgba(255,255,255,'+(.35+trand()*.5)+')';g.lineWidth=1+trand()*2;
    const x=trand()*s,y=trand()*s;g.beginPath();g.moveTo(x,y);g.lineTo(x+(trand()-.5)*90,y+(trand()-.5)*90);g.stroke()}
  for(let i=0;i<10;i++){const x=trand()*s,y=trand()*s;
    g.fillStyle='rgba(40,60,90,'+(.12+trand()*.2)+')';g.beginPath();
    g.moveTo(x,y);g.lineTo(x+20+trand()*40,y+trand()*30);g.lineTo(x+trand()*30,y+20+trand()*40);g.closePath();g.fill()}
},1,1)}
function glassTex(){return canvasTex('glass',128,(g,s)=>{
  const gr=g.createRadialGradient(s*.5,s*.62,4,s*.5,s*.55,s*.75);
  gr.addColorStop(0,'#ffffff');gr.addColorStop(.45,'#f6ead2');gr.addColorStop(1,'#b89a6a');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
  speckle(g,s,200,['#8a6a3a','#ffffff'],.08,.25,.6,2.4);
  g.strokeStyle='rgba(60,40,20,.35)';g.lineWidth=2;
  for(let i=1;i<4;i++){g.beginPath();g.moveTo(0,i*s/4);g.lineTo(s,i*s/4);g.stroke()}
},1,1)}
function bladeTex(){return canvasTex('blade',64,(g,s)=>{
  const gr=g.createLinearGradient(0,s,0,0);
  gr.addColorStop(0,'#6f7f56');gr.addColorStop(.5,'#dbe4c8');gr.addColorStop(1,'#ffffff');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
  for(let i=0;i<24;i++){const x=trand()*s;g.strokeStyle='rgba(40,60,30,'+(.15+trand()*.3)+')';g.lineWidth=1;
    g.beginPath();g.moveTo(x,s);g.lineTo(x+(trand()-.5)*6,0);g.stroke()}
},1,1)}
function reedTex(){return canvasTex('reed',64,(g,s)=>{
  g.fillStyle='#e8ead8';g.fillRect(0,0,s,s);
  for(let i=0;i<38;i++){const x=trand()*s,v=150+((trand()*100)|0);
    g.strokeStyle='rgba('+v+','+v+','+(v-30)+',.5)';g.lineWidth=1+trand()*2;
    g.beginPath();g.moveTo(x,0);g.lineTo(x+(trand()-.5)*4,s);g.stroke()}
  for(let i=0;i<5;i++){g.fillStyle='rgba(70,80,40,.25)';g.fillRect(0,trand()*s,s,2)}
},1,2)}
function lilyTex(){return canvasTex('lily',128,(g,s)=>{
  g.fillStyle='#e8f0dc';g.fillRect(0,0,s,s);
  g.save();g.translate(s/2,s/2);
  for(let i=0;i<22;i++){g.strokeStyle='rgba(60,90,50,'+(.3+trand()*.3)+')';g.lineWidth=1.4;
    const a=i/22*6.28;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*s*.7,Math.sin(a)*s*.7);g.stroke()}
  g.restore();
  speckle(g,s,260,['#ffffff','#b8c8a0'],.15,.4,.8,2.4);
},1,1)}
function ringTex(){return canvasTex('rings',128,(g,s)=>{
  g.fillStyle='#f0e6d0';g.fillRect(0,0,s,s);
  g.save();g.translate(s/2,s/2);
  for(let r=4;r<s*.72;r+=3+trand()*4){g.strokeStyle='rgba(110,78,44,'+(.3+trand()*.4)+')';g.lineWidth=1+trand();
    g.beginPath();g.ellipse(0,0,r,r*(.92+trand()*.1),trand(),0,7);g.stroke()}
  g.strokeStyle='rgba(70,48,26,.7)';g.lineWidth=5;g.beginPath();g.arc(0,0,s*.46,0,7);g.stroke();
  g.restore();
},1,1)}
function ropeTex(){return canvasTex('rope',64,(g,s)=>{
  g.fillStyle='#f0e8d4';g.fillRect(0,0,s,s);
  for(let i=-s;i<s*2;i+=8){g.strokeStyle='rgba(110,84,50,.55)';g.lineWidth=2.4;
    g.beginPath();g.moveTo(i,0);g.lineTo(i+s*.5,s);g.stroke()}
  speckle(g,s,180,['#8a6a40','#ffffff'],.15,.35,.5,1.2);
},1,6)}
function cloudTex(){return canvasTex('cloud',128,(g,s)=>{
  g.fillStyle='#ffffff';g.fillRect(0,0,s,s);
  speckle(g,s,700,['#ffffff','#e6dccc','#f6ece0'],.2,.5,3,9);
},1,1)}
function birdTex(){return canvasTex('bird',64,(g,s)=>{
  g.fillStyle='#c9ced4';g.fillRect(0,0,s,s);
  for(let i=0;i<46;i++){const x=trand()*s,y=trand()*s;
    g.strokeStyle='rgba(40,48,58,'+(.25+trand()*.45)+')';g.lineWidth=1+trand()*2;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+5+trand()*8,y+(trand()-.5)*5);g.stroke()}
},1,1)}
function beamTex(){return canvasTex('beam',64,(g,s)=>{
  const gr=g.createLinearGradient(0,s,0,0);
  gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.18,'rgba(255,236,190,.7)');
  gr.addColorStop(.7,'rgba(255,220,160,.22)');gr.addColorStop(1,'rgba(255,220,160,0)');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
  for(let i=0;i<18;i++){const x=trand()*s;g.strokeStyle='rgba(255,255,255,'+(.08+trand()*.2)+')';
    g.lineWidth=1+trand()*3;g.beginPath();g.moveTo(x,s);g.lineTo(x+(trand()-.5)*7,0);g.stroke()}
},1,1)}
function wellWaterTex(){return canvasTex('wellwater',128,(g,s)=>{
  g.fillStyle='#9fb8c4';g.fillRect(0,0,s,s);
  for(let i=0;i<26;i++){g.strokeStyle='rgba(255,255,255,'+(.15+trand()*.3)+')';g.lineWidth=1.2;
    const x=trand()*s,y=trand()*s,r=6+trand()*22;g.beginPath();g.ellipse(x,y,r,r*.45,0,0,7);g.stroke()}
  speckle(g,s,280,['#dff4ff','#5f8896'],.15,.4,.6,2);
},1,1)}
function flameTex(){return canvasTex('flame',64,(g,s)=>{
  const gr=g.createLinearGradient(0,s,0,0);
  gr.addColorStop(0,'#fff2c8');gr.addColorStop(.35,'#ffb347');gr.addColorStop(.75,'#ff6a1f');gr.addColorStop(1,'#b02a0a');
  g.fillStyle=gr;g.fillRect(0,0,s,s);
  for(let i=0;i<30;i++){const x=trand()*s;g.strokeStyle='rgba(255,255,220,'+(.2+trand()*.4)+')';g.lineWidth=1+trand()*2;
    g.beginPath();g.moveTo(x,s);g.lineTo(x+(trand()-.5)*10,trand()*s*.5);g.stroke()}
},1,1)}
function petalTex(){return canvasTex('petal',64,(g,s)=>{
  g.clearRect(0,0,s,s);
  for(let i=0;i<5;i++){const a=i/5*6.28;g.save();g.translate(s/2+s*.2*Math.cos(a),s/2+s*.2*Math.sin(a));g.rotate(a);
    g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.ellipse(0,0,s*.2,s*.13,0,0,7);g.fill();g.restore()}
  g.fillStyle='rgba(255,240,200,1)';g.beginPath();g.arc(s/2,s/2,s*.1,0,7);g.fill();
},1,1)}
function gritTex(){return canvasTex('grit',128,(g,s)=>{
  g.fillStyle='#eeeeee';g.fillRect(0,0,s,s);
  speckle(g,s,1500,['#ffffff','#d8d8d8','#c4c4c4','#f6f6f6'],.2,.55,.6,2.6);
  for(let i=0;i<40;i++){g.strokeStyle='rgba(120,120,120,'+(.12+trand()*.2)+')';g.lineWidth=1;
    const x=trand()*s,y=trand()*s;g.beginPath();g.moveTo(x,y);g.lineTo(x+(trand()-.5)*30,y+(trand()-.5)*30);g.stroke()}
},2,2)}
let _rough=null;
function roughTex(){
  if(_rough)return _rough;
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#b4b4b4';g.fillRect(0,0,128,128);
  speckle(g,128,700,['#ffffff','#6a6a6a','#d8d8d8','#8a8a8a'],.2,.55,1.5,7);
  _rough=new THREE.CanvasTexture(c);_rough.wrapS=_rough.wrapT=THREE.RepeatWrapping;_rough.repeat.set(3,3);
  return _rough;
}
// Explicit materials for parts whose look must not follow the colour routing.
function ropeMat(){return new THREE.MeshStandardMaterial({color:0xd9c49a,roughness:.95,map:ropeTex(),roughnessMap:roughTex()})}
function ringMat(){return new THREE.MeshStandardMaterial({color:0xd9c49a,roughness:.9,map:ringTex(),roughnessMap:roughTex()})}


function capTex(){return canvasTex('cap',128,(g,s)=>{
  g.fillStyle='#cfcfcf';g.fillRect(0,0,s,s);
  speckle(g,s,300,['#b8b8b8','#e6e6e6','#a8a8a8'],.2,.5,1,3.5);
  for(let i=0;i<26;i++){const x=trand()*s,y=trand()*s,r=3+trand()*5;
    g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(x,y,r,0,7);g.fill();
    g.strokeStyle='rgba(140,140,140,.55)';g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
},1,1)}
function bloomTex(){return canvasTex('bloom',64,(g,s)=>{
  g.fillStyle='#f0e8ee';g.fillRect(0,0,s,s);
  g.save();g.translate(s/2,s/2);
  for(let i=0;i<12;i++){g.rotate(6.28/12);g.strokeStyle='rgba(190,120,150,.45)';g.lineWidth=2;
    g.beginPath();g.moveTo(0,0);g.lineTo(0,s*.7);g.stroke()}
  g.restore();speckle(g,s,120,['#ffffff','#d9b8c8'],.2,.5,.8,2.4);
},1,1)}
// Round 2: per-instance tint for instanced meshes that carry none, so repeated
// rocks, stones and scree do not read as one flat repeated colour.
function tintInstances(scene){
  const m=new THREE.Matrix4(),c=new THREE.Color();
  scene.traverse(o=>{
    if(!o.isInstancedMesh||o.instanceColor)return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      const px=m.elements[12],pz=m.elements[14];
      const h=Math.abs(Math.sin(px*12.9898+pz*78.233)*43758.5453)%1;
      const v=.76+h*.36;
      c.setRGB(v,v*(.96+(i%3)*.016),v*(.91+(i%5)*.014));
      o.setColorAt(i,c);
    }
    if(o.instanceColor)o.instanceColor.needsUpdate=true;
  });
}
// Round 3: every opaque, non-emissive mesh of a sensible size casts and
// receives shadows, so props added with a bare Mesh are no longer shadowless.
function shadowPass(scene){
  const box=new THREE.Box3();
  scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh)return;
    const m=o.material;
    if(!m||Array.isArray(m)||m.isShaderMaterial||m.isMeshBasicMaterial||m.transparent)return;
    if(m.emissive&&m.emissiveIntensity>0.5)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox);
    const sz=Math.max(box.max.x-box.min.x,box.max.y-box.min.y,box.max.z-box.min.z);
    if(sz<0.3||sz>200)return;
    if(!o.castShadow)o.castShadow=true;
    if(!o.receiveShadow)o.receiveShadow=true;
  });
}
function mat(color,rough=.9,extra={}){
  const e={...extra};
  if(typeof color==='number'){
    if(!e.map){
      if(e.emissive&&GLASS_COLS.has(color))e.map=glassTex();
      else if(e.emissive&&CRYSTAL_COLS.has(color))e.map=crystalTex();
      else if(METAL_COLS.has(color))e.map=metalTex();
      else if(STONE_COLS.has(color))e.map=stoneTex();
      else if(PLASTER_COLS.has(color))e.map=plasterTex();
      else if(WOOD_COLS.has(color))e.map=woodTex();
      else if(CLOTH_COLS.has(color))e.map=clothTex();
      else if(MOSS_COLS.has(color))e.map=mossTex();
      else if(THATCH_COLS.has(color))e.map=thatchTex();
      else if(POTTERY_COLS.has(color))e.map=potteryTex();
      else e.map=gritTex();
    }
    if(!e.roughnessMap)e.roughnessMap=roughTex();
  }
  if(e.map&&e.bumpMap===undefined){e.bumpMap=e.map;e.bumpScale=.55}
  return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0,...e});
}
function roofMat(color){return new THREE.MeshStandardMaterial({color,roughness:.86,map:roofTex(),emissive:color,emissiveIntensity:.2})}
function box(parent,w,h,d,color,x,z,y=0,ry=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));
  m.position.set(x,groundHeight(x,z)+y+h/2,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
function cyl(parent,rt,rb,h,color,x,z,y=0,seg=14){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat(color));
  m.position.set(x,groundHeight(x,z)+y+h/2,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
function cone(parent,r,h,color,x,z,y=0,seg=16){
  const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg),mat(color));
  m.position.set(x,groundHeight(x,z)+y+h/2,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
let seed=7; const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

// Gentle wind sway for instanced foliage, shared clock with grass.
export function addSway(material,refs,amp=.05){
  material.onBeforeCompile=sh=>{
    sh.uniforms.uTime=refs.grassTime||(refs.grassTime={value:0});
    sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         vec2 swayWp=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);
         float gust=.55+.45*sin(uTime*.55-swayWp.x*.045-swayWp.y*.03);
         float swayPh2=swayWp.x*.31+swayWp.y*.23;
         float swayK=max(position.y,0.)*${amp}*gust;
         transformed.x+=sin(uTime*1.7+swayPh2)*swayK;
         transformed.z+=cos(uTime*1.3+swayPh2)*swayK*.7;
       #endif`);
  };
  return material;
}
// --- Procedural trees (own implementation) ---
// A tree is real branching geometry: tapered tubes for trunk and limbs,
// plus many small alpha-textured leaf cards hung along the outer twigs.
// A handful of variants are baked once and instanced across the map, so
// the forest stays a few draw calls. Vertex colours bake a soft AO:
// inner / lower cards darker, outer / upper cards lighter.
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function leafClusterTex(kind){
  return canvasTex('leafcluster-'+kind,256,(g,s)=>{
    g.clearRect(0,0,s,s);
    const R=mulberry(kind==='cherry'?99:kind==='pine'?55:kind==='autumn'?71:17);
    if(kind==='pine'){
      // Needle spray: fans of thin strokes from a short stem.
      g.lineCap='round';
      for(let i=0;i<240;i++){
        const t=R(),x0=s/2+(R()-.5)*26,y0=s-14-t*s*.72;
        const a=-Math.PI/2+(R()-.5)*2.0,l=34+R()*62*(1-t*.35);
        const v=205+R()*50|0;
        g.strokeStyle=`rgba(${v*.94|0},${v},${v*.9|0},.95)`;g.lineWidth=2.4;
        g.beginPath();g.moveTo(x0,y0);
        g.quadraticCurveTo(x0+Math.cos(a)*l*.6,y0+Math.sin(a)*l*.6+7,x0+Math.cos(a)*l,y0+Math.sin(a)*l+13);
        g.stroke();
      }
      return;
    }
    // Twig: a branching stem carrying many individual leaves / blossoms.
    const stem=(x,y,a,l,w,d)=>{
      if(d<=0||l<12)return;
      const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;
      g.strokeStyle='rgba(96,74,54,.9)';g.lineWidth=w;g.lineCap='round';
      g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
      const n=3+(R()*3|0);
      for(let i=0;i<n;i++){
        const t=.25+.75*(i+ R())/n,px=x+(x2-x)*t,py=y+(y2-y)*t;
        if(kind==='cherry'){
          if(R()<.16){ // a few green leaves among the blossom for depth
            const la=a+(R()<.5?-1:1)*(.55+R()*.7),ll=15+R()*14;
            g.save();g.translate(px,py);g.rotate(la);
            g.fillStyle='rgba(116,168,92,.95)';
            g.beginPath();g.ellipse(ll/2,0,ll/2,ll*.2,0,0,7);g.fill();g.restore();
            continue;
          }
          for(let k=0;k<3;k++){
            const bx=px+(R()-.5)*38,by=py+(R()-.5)*34,br=5.5+R()*7.5;
            const v=218+R()*37|0;
            g.fillStyle=`rgba(255,${v-30},${v-4},.94)`;
            for(let p=0;p<5;p++){const pa=p/5*6.283+R();
              g.beginPath();g.ellipse(bx+Math.cos(pa)*br*.55,by+Math.sin(pa)*br*.55,br*.62,br*.42,pa,0,7);g.fill()}
            g.fillStyle='rgba(214,120,150,.9)';
            g.beginPath();g.arc(bx,by,br*.28,0,7);g.fill();
          }
        }else{
          const la=a+(R()<.5?-1:1)*(.55+R()*.7),ll=17+R()*17,lw=ll*.42;
          const v=225+R()*30|0;
          g.save();g.translate(px,py);g.rotate(la);
          if(kind==='autumn'){
            const pal=[[255,166,60],[244,116,44],[255,205,84],[196,74,40],[250,150,70],[226,92,52]];
            const pc=pal[(R()*pal.length)|0];
            g.fillStyle=`rgba(${pc[0]},${pc[1]},${pc[2]},.97)`;
          }else g.fillStyle=`rgba(${v*.95|0},${v},${v*.9|0},.97)`;
          g.beginPath();g.ellipse(ll/2,0,ll/2,lw/2,0,0,7);g.fill();
          g.fillStyle=kind==='autumn'?'rgba(255,236,190,.34)':'rgba(255,255,240,.28)';
          g.beginPath();g.ellipse(ll/2,-lw*.16,ll*.34,lw*.2,0,0,7);g.fill();
          g.restore();
        }
      }
      stem(x2,y2,a-(.32+R()*.4),l*.72,w*.68,d-1);
      stem(x2,y2,a+(.32+R()*.4),l*.72,w*.68,d-1);
      if(R()<.55)stem(x2,y2,a+(R()-.5)*.4,l*.8,w*.72,d-1);
    };
    stem(s/2,s-4,-Math.PI/2,s*.34,5,4);
    stem(s/2,s-4,-Math.PI/2-.55,s*.27,4,3);
    stem(s/2,s-4,-Math.PI/2+.55,s*.27,4,3);
  });
}
function treeVariant(seedNum,type){
  const R=mulberry(seedNum*7919+13),rr=(a,b)=>a+R()*(b-a);
  const bp=[],bn=[],bi=[],lp=[],ln=[],lu=[],lc=[],li=[];
  const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
  function tube(pts,r0,r1,sides=6){
    const base=bp.length/3;
    pts.forEach((p,i)=>{
      const t=i/(pts.length-1);
      const dir=(pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)])).normalize();
      const up=Math.abs(dir.y)>.92?V3(1,0,0):V3(0,1,0);
      const u=V3(0,0,0).crossVectors(up,dir).normalize(),v=V3(0,0,0).crossVectors(dir,u);
      let rad=r0+(r1-r0)*t;
      if(i===0&&p.y<.2)rad*=1.55; // root flare
      for(let k=0;k<=sides;k++){
        const a=k/sides*Math.PI*2,n=u.clone().multiplyScalar(Math.cos(a)).add(v.clone().multiplyScalar(Math.sin(a)));
        const wob=1+.07*Math.sin(a*3+seedNum+i);
        bp.push(p.x+n.x*rad*wob,p.y+n.y*rad*wob,p.z+n.z*rad*wob);
        bn.push(n.x,n.y,n.z);
      }
    });
    for(let i=0;i<pts.length-1;i++)for(let k=0;k<sides;k++){
      const a=base+i*(sides+1)+k,b=a+sides+1;bi.push(a,b,a+1,a+1,b,b+1);
    }
  }
  function card(p,dir,size,ao){
    const d=dir.clone().normalize();
    let u=V3(0,0,0).crossVectors(d,V3(0,1,0));
    if(u.lengthSq()<.01)u=V3(1,0,0);u.normalize();
    const base=lp.length/3,tint=rr(.86,1.1);
    // Soft normal: blend card facing with up/outward so light wraps the crown.
    const n=d.clone().multiplyScalar(.45).add(V3(p.x,2.2,p.z).normalize().multiplyScalar(.75)).normalize();
    for(const [sx,sy] of [[-1,0],[1,0],[-1,1],[1,1]]){
      const q=p.clone().add(u.clone().multiplyScalar(sx*size*.5)).add(d.clone().multiplyScalar(sy*size));
      q.y-=sy*sy*size*.12;
      lp.push(q.x,q.y,q.z);ln.push(n.x,n.y,n.z);lu.push(sx<0?0:1,sy);
      const c=ao*tint*(sy?.96:1.04);lc.push(c,c,c);
    }
    li.push(base,base+1,base+3,base,base+3,base+2);
  }
  const twigs=[];
  function limb(start,dir,len,rad,lev){
    const segs=4,pts=[start.clone()],d=dir.clone();
    for(let i=1;i<=segs;i++){
      d.add(V3(rr(-.16,.16),rr(.02,.2)-lev*.035,rr(-.16,.16))).normalize();
      pts.push(pts[i-1].clone().add(d.clone().multiplyScalar(len/segs)));
    }
    tube(pts,rad,rad*.34,lev?5:6);
    if(lev>=1)twigs.push({pts,lev});
    if(lev<2){
      const kids=lev?3:4;
      for(let k=0;k<kids;k++){
        const t=rr(.38,.98),f=t*segs,i=Math.min(segs-1,f|0);
        const at=pts[i].clone().lerp(pts[i+1],f-i);
        const az=k/kids*Math.PI*2+R()*1.2,tilt=rr(.5,.95);
        const axis=pts[i+1].clone().sub(pts[i]).normalize();
        const side=V3(Math.cos(az),0,Math.sin(az));
        const nd=axis.multiplyScalar(Math.cos(tilt)).add(side.multiplyScalar(Math.sin(tilt))).normalize();
        limb(at,nd,len*rr(.46,.62),rad*.48,lev+1);
      }
    }
  }
  if(type==='pine'){
    const H=rr(9.2,13.2),trunkPts=[];
    for(let i=0;i<=6;i++)trunkPts.push(V3(rr(-.05,.05)*i,i/6*H*.97,rr(-.05,.05)*i));
    tube(trunkPts,.34,.05,7);
    const layers=12+(R()*6|0);
    for(let i=0;i<layers;i++){
      const t=i/(layers-1),y=1.7+t*(H-2.6);
      const reach=rr(2.3,3.3)*Math.pow(1-t,.82)+.28;
      const branches=Math.round(9-4*t);
      for(let k=0;k<branches;k++){
        const a=k/branches*Math.PI*2+i*1.13+rr(-.16,.16);
        const out=V3(Math.cos(a),0,Math.sin(a));
        const droop=rr(.12,.4)*(1-t*.6);
        const p0=V3(0,y,0),p1=out.clone().multiplyScalar(reach*.55).setY(y-droop*.5),
              p2=out.clone().multiplyScalar(reach).setY(y-droop+rr(.05,.3));
        if(reach>.7)tube([p0,p1,p2],.055,.014,4);
        const cards=reach>1.7?4:reach>.9?3:2;
        for(let j=0;j<cards;j++){
          const u=.22+.78*j/(cards-1||1);
          const p=p0.clone().lerp(p2,u);p.y+=Math.sin(u*Math.PI)*.12;
          const ao=.55+.45*u;
          card(p,out.clone().add(V3(rr(-.25,.25),rr(-.05,.3),rr(-.25,.25))),
               Math.min(2.15,reach*.78+.55)*rr(.8,1.08),ao);
          if(j>1)card(p,out.clone().add(V3(-out.z*.8,rr(-.15,.15),out.x*.8)),
               Math.min(1.8,reach*.62+.45)*rr(.8,1.05),ao*.92);
        }
      }
    }
    card(V3(0,H-.7,0),V3(.2,1,.1),1.15,1);
    card(V3(0,H-.7,0),V3(-.5,1,.6),1.0,.95);
  }else{
    const H=(type==='cherry'?rr(6.4,8.4):rr(7,9.8)),trunkH=H*rr(.44,.58),trunkPts=[];
    let bx=0,bz=0;
    for(let i=0;i<=5;i++){bx+=rr(-.07,.07);bz+=rr(-.07,.07);
      trunkPts.push(V3(bx,i/5*trunkH,bz))}
    tube(trunkPts,.42,.19,7);
    const limbs=(type==='cherry'?5:6)+(R()*4|0);
    for(let i=0;i<limbs;i++){
      const t=(i+rr(.1,.7))/limbs;
      const y=H*.3+t*trunkH*.68;
      const az=i*2.4+rr(-.35,.35),tilt=rr(.78,1.18)-t*.28;
      const dir=V3(Math.cos(az)*Math.sin(tilt),Math.cos(tilt),Math.sin(az)*Math.sin(tilt));
      limb(V3(bx*t,y,bz*t),dir,H*.5*rr(.85,1.1)*(1-t*.18),.2,0);
    }
    // Leaf cards along every outer twig, denser and smaller toward tips.
    for(const {pts,lev} of twigs){
      const n=lev>1?(type==='cherry'?5:6)+(R()*(type==='cherry'?2:3)|0):3;
      for(let i=0;i<n;i++){
        const t=lev>1?.14+.86*(i+.5)/n:.5+.5*i/n;
        const f=t*(pts.length-1),k=Math.min(pts.length-2,f|0);
        const p=pts[k].clone().lerp(pts[k+1],f-k);
        const axis=pts[k+1].clone().sub(pts[k]).normalize();
        const outward=V3(p.x,1.1,p.z).normalize();
        const dir=axis.multiplyScalar(.65).add(outward.multiplyScalar(.7))
          .add(V3(rr(-.4,.4),rr(-.1,.35),rr(-.4,.4)));
        const ao=.58+.42*Math.min(1,Math.hypot(p.x,p.z)/3.4)*(.6+.4*p.y/H);
        card(p,dir,(type==='cherry'?1.28:2.0)*rr(.78,1.12),ao);
      }
    }
  }
  const barkGeo=new THREE.BufferGeometry();
  barkGeo.setAttribute('position',new THREE.Float32BufferAttribute(bp,3));
  barkGeo.setAttribute('normal',new THREE.Float32BufferAttribute(bn,3));
  barkGeo.setIndex(bi);
  const leafGeo=new THREE.BufferGeometry();
  leafGeo.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
  leafGeo.setAttribute('normal',new THREE.Float32BufferAttribute(ln,3));
  leafGeo.setAttribute('uv',new THREE.Float32BufferAttribute(lu,2));
  leafGeo.setAttribute('color',new THREE.Float32BufferAttribute(lc,3));
  leafGeo.setIndex(li);
  return {barkGeo,leafGeo};
}
function plantTrees(scene,refs,spots,type,variantCount,colorFor){
  (refs.treeAudit=refs.treeAudit||[]).push(...spots.map(([x,z,h,sc])=>({x,z,type,canopyR:4.6*sc})));
  // spots: [x,z,groundH,scale]; group by variant, one InstancedMesh pair each.
  const tex=leafClusterTex(type);
  const leafMat=addSway(new THREE.MeshStandardMaterial({
    map:tex,alphaTest:type==='cherry'?.5:.42,side:THREE.DoubleSide,roughness:.95,vertexColors:true,
    emissive:type==='cherry'?0x2a141c:type==='autumn'?0x3a1e0c:0x1e3318,
    emissiveIntensity:type==='cherry'?.38:.55}),refs,.045);
  const barkMat=new THREE.MeshStandardMaterial({color:type==='cherry'?0x6b4a3e:0x74563c,roughness:1,map:barkTex()});
  const groups=Array.from({length:variantCount},()=>[]);
  spots.forEach((sp,i)=>groups[(i*2654435761>>>8)%variantCount].push(sp));
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  groups.forEach((group,vi)=>{
    if(!group.length)return;
    const {barkGeo,leafGeo}=treeVariant(vi*3+(type==='pine'?40:type==='cherry'?80:type==='autumn'?120:0),type==='autumn'?'broad':type);
    const bark=new THREE.InstancedMesh(barkGeo,barkMat,group.length);
    const leaf=new THREE.InstancedMesh(leafGeo,leafMat,group.length);
    leaf.customDepthMaterial=new THREE.MeshDepthMaterial({
      depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:.42});
    group.forEach(([x,z,h,s],i)=>{
      const hash=Math.abs(Math.sin(x*12.9898+z*78.233+vi*3.7)*43758.5453)%1;
      const hash2=Math.abs(Math.sin(x*39.346+z*11.135+vi*7.1)*24634.6345)%1;
      e.set((hash-.5)*.09,hash*6.283,(hash2-.5)*.09);q.setFromEuler(e);
      const sx=s*(.82+hash*.42),sy=s*(.85+hash2*.45),sz=s*(.82+((hash+hash2)%1)*.42);
      m4.compose(new THREE.Vector3(x,h-.15,z),q,new THREE.Vector3(sx,sy,sz));
      bark.setMatrixAt(i,m4);leaf.setMatrixAt(i,m4);
      const col=colorFor(x,z,i);
      col.offsetHSL((hash-.5)*.035,(hash2-.5)*.14,(hash-.5)*.09);
      leaf.setColorAt(i,col);
    });
    bark.castShadow=leaf.castShadow=true;bark.receiveShadow=true;
    if(leaf.instanceColor)leaf.instanceColor.needsUpdate=true;
    scene.add(bark,leaf);
  });
}
export function buildWorld(scene){
  const refs={beacons:[],shards:[],stones:[],lanterns:[],animated:{}};
  // Sky, light and distance haze.
  scene.background=new THREE.Color(0xf2c99a);
  scene.fog=new THREE.Fog(0xecc9a3,205,500);
  scene.add(new THREE.HemisphereLight(0xc4dcf2,0x71804e,1.04));
  const sun=new THREE.DirectionalLight(0xffc489,3.35);
  sun.position.set(-140,78,95);sun.castShadow=true;
  sun.shadow.bias=-0.00012;sun.shadow.normalBias=0.02;
  sun.shadow.radius=4;
  refs.sunDir=sun.position.clone().normalize();
  refs.sun=sun;
  sun.shadow.mapSize.set(2048,2048);
  // Tight shadow frustum that follows the player (see main loop): a
  // world-sized frustum makes every shadow a hard, blocky slab.
  Object.assign(sun.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:10,far:420});
  scene.add(sun);scene.add(sun.target);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(620,32,18),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{sunDir:{value:refs.sunDir}},
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform vec3 sunDir;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){return .55*vn(p)+.30*vn(p*2.13+7.3)+.15*vn(p*4.7+3.1);}
      void main(){vec3 d=normalize(v);
        float t=clamp(d.y*1.45+.22,0.,1.);
        vec3 col=mix(vec3(1.,.72,.42),vec3(.30,.58,.82),pow(t,.75));
        col=mix(col,vec3(1.,.86,.62),pow(1.-abs(d.y),6.)*.55);
        float s=max(dot(d,sunDir),0.);
        col+=vec3(1.,.55,.22)*pow(s,18.)*.55;
        col+=vec3(1.,.72,.38)*pow(s,160.)*1.1;
        col+=vec3(1.,.92,.78)*smoothstep(.9993,.9997,s)*2.2;
        vec2 cp=d.xz/(max(d.y,0.)+.22);cp=vec2(cp.x*.55,cp.y*1.9)*1.35;
        float cl=fbm(cp*1.4);
        float band=smoothstep(.42,.72,cl)*smoothstep(.05,.22,d.y)*(1.-smoothstep(.55,.92,d.y));
        col=mix(col,mix(vec3(1.,.86,.74),vec3(1.,.62,.34),pow(s,3.)),band*.5);
        col+=(hash(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(col,1.);}`
  }));scene.add(sky);

  // Round 3: warm distance haze so far hills, trees and buildings sit in the
  // same air as the sky instead of keeping full-contrast local colours.
  scene.fog=new THREE.Fog(0xe8cfae,130,560);

  // Terrain with painted height bands.
  const geo=new THREE.PlaneGeometry(440,440,150,150);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=[];
  const cGrass=new THREE.Color(0x76ba50),cDry=new THREE.Color(0xd2b06a),cRock=new THREE.Color(0x8a7862),
        cSand=new THREE.Color(0xd9bd82),cSnow=new THREE.Color(0xf2ead8),tmp=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=groundHeight(x,z);pos.setY(i,h);
    tmp.copy(cGrass).lerp(cDry,smooth(9,17,h)).lerp(cRock,smooth(14,27,h)).lerp(cSnow,smooth(30,42,h));
    if(h<1.5)tmp.lerp(cSand,smooth(1.5,-1,h));
    const n=.92+rand()*.14;
    // Round 3: low-frequency dry/lush patches so distant meadows are not one tone.
    const mac=.5+.5*Math.sin(x*.043+Math.sin(z*.061)*1.9)*Math.cos(z*.038+Math.sin(x*.052)*1.4);
    if(h>1.2&&h<16)tmp.lerp(cDry,mac*.26*(1-smooth(9,16,h)));
    // Tidenook-style lush/deep green patchwork
    if(h>1.2&&h<16){tmp.lerp(new THREE.Color(0x9bd263),smooth(.55,.9,mac)*.42);
      tmp.lerp(new THREE.Color(0x4c8a3e),smooth(.45,.1,mac)*.24)}
    // Finer second patch scale so the meadow mottles at walking distance.
    const mac2=.5+.5*Math.sin(x*.16+Math.sin(z*.19)*2.4)*Math.cos(z*.14+Math.sin(x*.11)*2);
    if(h>1.2&&h<16)tmp.lerp(mac2>.5?new THREE.Color(0xa8d86e):new THREE.Color(0x57964a),
      Math.abs(mac2-.5)*.5*(1-smooth(9,16,h)));
    const tv=n*(.95+mac*.14);
    colors.push(tmp.r*tv,tmp.g*tv,tmp.b*tv);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const terrain=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,map:groundTex()}));
  terrain.receiveShadow=true;scene.add(terrain);

  // Mirror Lake.
  const water=new THREE.Mesh(new THREE.CircleGeometry(58,64),new THREE.ShaderMaterial({
    transparent:true,fog:false,
    uniforms:{time:{value:0},sunDir:{value:refs.sunDir}},
    vertexShader:`varying vec3 wp;varying vec2 uv2;
      void main(){uv2=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 wp;varying vec2 uv2;uniform float time;uniform vec3 sunDir;
      float wave(vec2 p,float t){return sin(p.x*.45+t*.9)*.55+sin(p.y*.8-t*.7+p.x*.25)*.3+sin((p.x-p.y)*1.6+t*1.3)*.15;}
      void main(){
        vec2 p=wp.xz;float e=.22,h0=wave(p,time);
        float dx=(wave(p+vec2(e,0.),time)-h0)/e,dz=(wave(p+vec2(0.,e),time)-h0)/e;
        vec3 n=normalize(vec3(-dx*.075,1.,-dz*.075));
        vec3 V=normalize(cameraPosition-wp);
        float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);
        vec3 R=reflect(-V,n);
        vec3 skyR=mix(vec3(1.,.78,.56),vec3(.35,.58,.78),pow(clamp(R.y,0.,1.),.55));
        float rs=max(dot(R,sunDir),0.);
        skyR+=vec3(1.,.85,.63)*(pow(rs,14.)*.55+pow(rs,180.)*3.);
        float rr=length(p-vec2(48.,42.))/58.;
        vec3 base=mix(vec3(.06,.25,.32),vec3(.18,.56,.68),smoothstep(.55,1.,rr))*(.74+.26*h0);
        vec3 col=mix(base,skyR,clamp(F*.95,0.,1.));
        vec3 H=normalize(sunDir+V);float nh=max(dot(n,H),0.);
        col+=vec3(1.,.85,.63)*(pow(nh,420.)*4.+pow(nh,36.)*.4);
        float caust=pow(max(0.,sin(p.x*2.6+time*1.7)*sin(p.y*2.9-time*1.4)),6.);
        col+=vec3(1.,.9,.7)*caust*.36*(1.-rr);
        float ang=atan(p.y-42.,p.x-48.);
        float foam=smoothstep(.885,.995,rr)*smoothstep(.3,.78,.5+.5*sin(rr*210.-time*2.4+sin(ang*7.+time*.7)*1.1));
        col=mix(col,vec3(.95,.94,.9),foam*.5);
        gl_FragColor=vec4(col,clamp(.62+F*.55+foam*.45,0.,.97));}`
  }));
  water.rotation.x=-Math.PI/2;water.position.set(48,WATER_LEVEL,42);scene.add(water);
  refs.animated.water=water;

  // Pilgrim Road: a pale ribbon laid over the heightfield.
  const roadPts=ROUTE.map(([x,z])=>new THREE.Vector3(x,0,z));
  const curve=new THREE.CatmullRomCurve3(roadPts);
  const rp=[],ri=[],ruv=[];
  for(let i=0;i<=180;i++){
    const p=curve.getPoint(i/180),t=curve.getTangent(i/180),n=new THREE.Vector3(-t.z,0,t.x).normalize();
    for(const s of[-2.5,2.5]){const x=p.x+n.x*s,z=p.z+n.z*s;rp.push(x,groundHeight(x,z)+.14,z);ruv.push(s<0?0:1,i/6)}
    if(i<180){const a=i*2;ri.push(a,a+1,a+2,a+1,a+3,a+2)}
  }
  const rg=new THREE.BufferGeometry();
  rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));
  rg.setAttribute('uv',new THREE.Float32BufferAttribute(ruv,2));rg.setIndex(ri);rg.computeVertexNormals();
  const road=new THREE.Mesh(rg,new THREE.MeshStandardMaterial({color:0xe3c795,roughness:1,map:stoneTex()}));road.receiveShadow=true;scene.add(road);
  { // soft dirt shoulder: grass fades into path instead of a hard cut
    const sp=[],si2=[];
    for(let i=0;i<=180;i++){
      const p=curve.getPoint(i/180),t=curve.getTangent(i/180),n=new THREE.Vector3(-t.z,0,t.x).normalize();
      for(const sd of[-4.1,4.1]){const x=p.x+n.x*sd,z=p.z+n.z*sd;sp.push(x,groundHeight(x,z)+.07,z)}
      if(i<180){const a=i*2;si2.push(a,a+1,a+2,a+1,a+3,a+2)}
    }
    const sg=new THREE.BufferGeometry();
    sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sg.setIndex(si2);sg.computeVertexNormals();
    const shoulder=new THREE.Mesh(sg,mat(0xb59a63,1,{transparent:true,opacity:.5}));
    shoulder.receiveShadow=true;scene.add(shoulder);
  }
  refs.routeCurve=curve;

  // Forest, rocks and flowers (instanced, deterministic).
  const treeSpots=[];
  for(let i=0;i<1800&&treeSpots.length<330;i++){
    const a=rand()*Math.PI*2,r=25+rand()*165,x=Math.cos(a)*r,z=Math.sin(a)*r,h=groundHeight(x,z);
    if(h<1.4||h>24)continue;
    if(LANDMARKS.some(l=>Math.hypot(x-l.x,z-l.z)<17))continue;
    if(roadDistance(x,z)<7)continue; // keep the whole road, not only its control points, clear
    const sc=.75+rand()*.8;
    if(!clearOfStructures(x,z,4.6*sc))continue; // crowns never clip huts/props
    treeSpots.push([x,z,h,sc]);
  }
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(const [x,z,h,sc] of treeSpots)colliders.push({x,z,r:.72*sc,h:10*sc}); // pine trunks
  for(const [x,z,h,sc] of treeSpots)colliders.push({x,z,r:2.6*sc*1.27,yMin:h+2.8*sc*.85,yMax:h+12.6*sc*1.35,solid:false});
  plantTrees(scene,refs,treeSpots,'pine',8,(x,z)=>{
    const c=new THREE.Color(0x4c8a4e).lerp(new THREE.Color(0x8ab85e),((x*13+z*7)%10+10)%10/10);
    if(Math.hypot(x+72,z+52)<42&&((x+z)%3+3)%3<1)c.lerp(new THREE.Color(0x9a7a3c),.28);
    return c;
  });

  const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x9a8f80,roughness:1,map:stoneTex(),flatShading:true}),130);
  for(let i=0;i<130;i++){
    const a=rand()*6.28,r=20+rand()*175,x=Math.cos(a)*r,z=Math.sin(a)*r,s=.5+rand()*2.2;
    e.set(rand()*3,rand()*3,rand()*3);q.setFromEuler(e);
    // Rocks never sit on the road. A zero-scale instance keeps the seeded
    // layout (and every later placement) identical to the original world.
    const onRoad=roadDistance(x,z)<5.5;
    m4.compose(new THREE.Vector3(x,groundHeight(x,z)+s*.3,z),q,onRoad?new THREE.Vector3(0,0,0):new THREE.Vector3(s,s*.75,s));rocks.setMatrixAt(i,m4);
    if(!onRoad&&s>1)colliders.push({x,z,r:.85*s,h:1.6*s}); // big boulders only
  }
  rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks);

  const flowerGeo=new THREE.BufferGeometry(),fp=[],fc=[];
  const palette=[new THREE.Color(0xffd166),new THREE.Color(0xff8fab),new THREE.Color(0xffffff),new THREE.Color(0xb892ff)];
  for(let i=0;i<900;i++){
    const a=rand()*6.28,r=15+rand()*160,x=Math.cos(a)*r,z=Math.sin(a)*r,h=groundHeight(x,z);
    if(h<1||h>18)continue;fp.push(x,h+.45,z);const c=palette[i%4];fc.push(c.r,c.g,c.b);
  }
  flowerGeo.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));
  flowerGeo.setAttribute('color',new THREE.Float32BufferAttribute(fc,3));
  scene.add(new THREE.Points(flowerGeo,new THREE.PointsMaterial({size:.8,vertexColors:true,map:petalTex(),transparent:true,alphaTest:.35,depthWrite:false})));
  { // 3D flower heads dotted through the grass
    const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,8,6),mat(0xffffff,.8),700);
    let hp=0;
    for(let i=0;i<4200&&hp<700;i++){
      const a=rand()*6.28,r=12+Math.sqrt(rand())*165,x=Math.cos(a)*r,z=Math.sin(a)*r,h=groundHeight(x,z);
      if(h<1.3||h>18||roadDistance(x,z)<3.6)continue;
      const sc=.8+rand()*.9;e.set(0,rand()*6.28,0);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,h+.42*sc,z),q,new THREE.Vector3(sc,sc*.75,sc));
      heads.setMatrixAt(hp,m4);heads.setColorAt(hp,palette[hp%4]);hp++;
    }
    heads.count=hp;if(heads.instanceColor)heads.instanceColor.needsUpdate=true;scene.add(heads);
  }

  // Clouds and drifting ember motes.
  refs.animated.clouds=new THREE.Group();
  for(let i=0;i<22;i++){
    const cloud=new THREE.Group(),cm=mat(0xfff4e2,1,{transparent:true,opacity:.8,emissive:0xffdfba,emissiveIntensity:.38,map:cloudTex()});
    for(let j=0;j<4;j++){const s=new THREE.Mesh(new THREE.SphereGeometry(5+rand()*7,12,8),cm);
      s.position.set(j*7-10,rand()*2,rand()*5);s.scale.y=.42;cloud.add(s)}
    cloud.position.set(-260+rand()*520,72+rand()*38,-260+rand()*520);
    refs.animated.clouds.add(cloud);
  }
  scene.add(refs.animated.clouds);

  // Grass tufts: instanced 3-blade cones, color-varied, wind-swayed.
  {
    const N=5400,grass=new THREE.InstancedMesh(
      new THREE.ConeGeometry(.34,1.15,5),mat(0xffffff,.95,{map:bladeTex()}),N);
    const gA=new THREE.Color(0x5da244),gB=new THREE.Color(0xa5d65e),gC=new THREE.Color(0xe2c46a),gc=new THREE.Color();
    let placed=0;
    for(let i=0;i<N*3&&placed<N;i++){
      const a=rand()*6.28,r=12+Math.sqrt(rand())*178,x=Math.cos(a)*r,z=Math.sin(a)*r,h=groundHeight(x,z);
      if(h<1.3||h>20)continue;
      if(ROUTE.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<4.2))continue;
      if(LANDMARKS.some(l=>Math.hypot(x-l.x,z-l.z)<6))continue;
      // Clumped meadows: patch noise gates density so tufts gather in
      // drifts with bare gaps between, instead of an even sprinkle.
      const patch=.5+.5*Math.sin(x*.11+Math.sin(z*.13)*2.2)*Math.cos(z*.09+Math.sin(x*.07)*1.8);
      const nearVillage=Math.hypot(x+98,z-58)<40;
      if(!nearVillage&&rand()>0.18+patch*1.05)continue; // village green stays lush
      const sc=(.4+rand()*.75)*(.75+patch*.55);
      e.set((rand()-.5)*.35,rand()*6.28,(rand()-.5)*.35);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,h+.5*sc,z),q,new THREE.Vector3(sc,sc,sc));
      grass.setMatrixAt(placed,m4);
      gc.copy(gA).lerp(gB,rand()*.85+patch*.3);gc.offsetHSL((rand()-.5)*.03,0,(rand()-.5)*.08);if(rand()<.07)gc.lerp(gC,.55);
      grass.setColorAt(placed,gc);placed++;
    }
    grass.count=placed;
    if(grass.instanceColor)grass.instanceColor.needsUpdate=true;
    grass.material.onBeforeCompile=sh=>{
      sh.uniforms.uTime=refs.grassTime||(refs.grassTime={value:0});
      sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         #ifdef USE_INSTANCING
           vec2 gWp=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);
           float gust=.5+.5*sin(uTime*.55-gWp.x*.045-gWp.y*.03);
           float swayPh=gWp.x*.35+gWp.y*.27;
           float bend=max(position.y,0.)*(.32+.55*gust);
           transformed.x+=sin(uTime*2.2+swayPh)*bend;
           transformed.z+=cos(uTime*1.8+swayPh)*bend*.65;
         #endif`);
    };
    scene.add(grass);
  }
  // Pilgrim Road dressing: edge stones + alternating lantern posts.
  {
    const stones=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.42,0),new THREE.MeshStandardMaterial({color:0xb8a88e,roughness:1,map:stoneTex(),flatShading:true}),220);
    let si=0;
    for(let i=0;i<110&&si<220;i++){
      const f=i/109,p=curve.getPoint(f),t=curve.getTangent(f),n=new THREE.Vector3(-t.z,0,t.x).normalize();
      for(const side of[-3.4,3.4]){
        if(si>=220)break;
        const x=p.x+n.x*side,z=p.z+n.z*side,sc=.6+rand()*.9;
        e.set(rand()*3,rand()*3,rand()*3);q.setFromEuler(e);
        m4.compose(new THREE.Vector3(x,groundHeight(x,z)+.18,z),q,new THREE.Vector3(sc,sc*.7,sc));
        stones.setMatrixAt(si++,m4);
      }
    }
    stones.count=si;stones.castShadow=true;scene.add(stones);
    for(let i=1;i<15;i++){
      const f=i/15,p=curve.getPoint(f),t=curve.getTangent(f),n=new THREE.Vector3(-t.z,0,t.x).normalize();
      const side=i%2?4.6:-4.6,x=p.x+n.x*side,z=p.z+n.z*side;
      if(groundHeight(x,z)<1.2)continue;
      lantern(scene,refs,x,z);
    }
  }
  // Birds circling thermals over lake and grove.
  refs.animated.birds=[];
  for(const [cx,cz,rad,hgt,n] of [[48,42,34,34,7],[-72,-52,26,30,5],[58,-110,30,44,6]]){
    const flock=new THREE.Group();scene.add(flock);
    for(let i=0;i<n;i++){
      const bird=new THREE.Group();
      const wm=new THREE.MeshBasicMaterial({color:0x3a4350,map:birdTex(),side:THREE.DoubleSide});
      for(const sx of[-1,1]){
        const wing=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.38),wm);
        wing.position.x=sx*.62;const pivot=new THREE.Group();pivot.add(wing);
        pivot.rotation.z=sx*.25;bird.add(pivot);bird.userData['w'+sx]=pivot;
      }
      flock.add(bird);
      refs.animated.birds.push({bird,cx,cz,rad:rad+(rand()-.5)*10,hgt:hgt+(rand()-.5)*6,
        ph:rand()*6.28,sp:.14+rand()*.08,off:i*.55});
    }
  }
  // Modeling detail layer: broadleaf trees, bushes, mushrooms, mossy rocks,
  // reeds, lily pads, stumps and fallen logs (instanced where possible).
  {
    const clear=(x,z,rL=15)=>groundHeight(x,z)>1.3&&groundHeight(x,z)<23&&
      !LANDMARKS.some(l=>Math.hypot(x-l.x,z-l.z)<rL)&&roadDistance(x,z)>7.5;
    const spots=[];
    for(let i=0;i<3000&&spots.length<110;i++){const a=rand()*6.28,r=28+rand()*155,
      x=Math.cos(a)*r,z=Math.sin(a)*r,sc=.8+rand()*.9;
      if(clear(x,z)&&clearOfStructures(x,z,4.6*sc))spots.push([x,z,sc])}
    const gA=new THREE.Color(0x6fae4e),gB=new THREE.Color(0xa8cc68),gC=new THREE.Color(0xd97742),gc2=new THREE.Color();
    const broad=[],cherry=[],autumn=[];
    spots.forEach(([x,z,s],i)=>{
      const nearVillage=Math.hypot(x+98,z-58)<70,nearLake=Math.hypot(x-48,z-42)<72;
      const nearGrove=Math.hypot(x+72,z+52)<58;
      const roll=(i*37)%10;
      if((nearVillage||nearLake)&&roll<3)cherry.push([x,z,groundHeight(x,z),s]);
      else if((nearGrove&&roll<6)||(nearVillage&&roll===7))autumn.push([x,z,groundHeight(x,z),s]);
      else broad.push([x,z,groundHeight(x,z),s]);
    });
    plantTrees(scene,refs,broad,'broad',9,(x,z)=>
      gA.clone().lerp(gB,((x*11+z*5)%10+10)%10/10));
    plantTrees(scene,refs,autumn,'autumn',6,(x,z)=>
      new THREE.Color(0xffffff).lerp(new THREE.Color(0xffd9a8),((x*7+z*3)%10+10)%10/16));
    plantTrees(scene,refs,cherry,'cherry',6,(x,z)=>
      new THREE.Color(0xffffff).lerp(new THREE.Color(0xf0d4de),((x*7+z*3)%10+10)%10/14));
    for(const [x,z,sc] of spots)colliders.push({x,z,r:.85*sc,h:9*sc}); // broadleaf trunks
    for(const [x,z,sc] of spots){const h=groundHeight(x,z);colliders.push({x,z,r:2.7*sc,yMin:h+2.7*sc,yMax:h+7.1*sc,solid:false})}
    // Bushes: crossed leaf-card clusters (same cards as the trees), so
    // shrubs read as foliage with gaps, not solid blobs.
    const bushGeo=(()=>{const pos=[],uv=[],nor=[],idx=[];
      for(let k=0;k<3;k++){const a=k*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a),b=pos.length/3;
        pos.push(-dx,0,-dz, dx,0,dz, -dx*.8,1.5,-dz*.8, dx*.8,1.5,dz*.8);
        uv.push(0,0,1,0,0,1,1,1);
        for(let j=0;j<4;j++)nor.push(-dz,.55,dx);
        idx.push(b,b+1,b+3,b,b+3,b+2)}
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
      g.setIndex(idx);return g})();
    const bush=new THREE.InstancedMesh(bushGeo,
      addSway(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,map:leafClusterTex('broad'),
        alphaTest:.42,side:THREE.DoubleSide,emissive:0x1e3318,emissiveIntensity:.4}),refs,.03),280);
    let bp=0;for(let i=0;i<1600&&bp<280;i++){const a=rand()*6.28,r=14+rand()*172,
      x=Math.cos(a)*r,z=Math.sin(a)*r,h=groundHeight(x,z);
      if(h<1.3||h>21||roadDistance(x,z)<4.5||!clearOfStructures(x,z,1.3))continue;
      const s=.55+rand()*1.05;e.set(0,rand()*6.28,0);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,h-.05,z),q,new THREE.Vector3(s*1.15,s,s*1.15));bush.setMatrixAt(bp,m4);
      gc2.copy(gA).lerp(gB,rand());if(rand()<.12)gc2.lerp(new THREE.Color(0xb23a3a),.45);
      bush.setColorAt(bp,gc2);bp++}
    bush.count=bp;if(bush.instanceColor)bush.instanceColor.needsUpdate=true;scene.add(bush);
    // Mushroom clusters near trees/grove.
    const mStem=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.19,.55,7),mat(0xe8dfc8,.9,{map:reedTex()}),120);
    const mCap=new THREE.InstancedMesh(new THREE.SphereGeometry(.42,10,6,0,6.29,0,1.57),
      mat(0xffffff,.9,{map:capTex()}),120);
    let mp=0;for(let i=0;i<900&&mp<120;i++){const base=spots[(rand()*spots.length)|0]||[-72,-52,1];
      const x=base[0]+(rand()-.5)*7,z=base[1]+(rand()-.5)*7,h=groundHeight(x,z);
      if(h<1.3)continue;const s=.6+rand()*1.1;e.set(0,rand()*6.28,0);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,h+.27*s,z),q,new THREE.Vector3(s,s,s));mStem.setMatrixAt(mp,m4);
      m4.compose(new THREE.Vector3(x,h+.55*s,z),q,new THREE.Vector3(s,s,s));mCap.setMatrixAt(mp,m4);
      mCap.setColorAt(mp,new THREE.Color(rand()<.7?0xc0392b:0xd97742));mp++}
    mStem.count=mCap.count=mp;if(mCap.instanceColor)mCap.instanceColor.needsUpdate=true;
    scene.add(mStem,mCap);
    // Mossy boulders + scree.
    const moss=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),
      mat(0x5a7242,.95,{flatShading:true}),90);
    for(let i=0;i<90;i++){const a=rand()*6.28,r=22+rand()*168,x=Math.cos(a)*r,z=Math.sin(a)*r,
      s=.8+rand()*2.1;e.set(rand(),rand()*3,rand());q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,groundHeight(x,z)+s*.42,z),q,new THREE.Vector3(s,s*.5,s));
      moss.setMatrixAt(i,m4);
      if(s>1.1&&roadDistance(x,z)>5)colliders.push({x,z,r:.8*s,h:1.5*s})} // mossy boulders
    moss.castShadow=true;scene.add(moss);
    const scree=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.38,0),new THREE.MeshStandardMaterial({color:0xa89a86,roughness:1,map:stoneTex(),flatShading:true}),260);
    for(let i=0;i<260;i++){const a=rand()*6.28,r=16+rand()*180,x=Math.cos(a)*r,z=Math.sin(a)*r,
      s=.5+rand()*1.3;e.set(rand()*3,rand()*3,rand()*3);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,groundHeight(x,z)+.16,z),q,new THREE.Vector3(s,s*.7,s));
      scree.setMatrixAt(i,m4)}
    scene.add(scree);
    // Reeds around Mirror Lake shore + lily pads on the water.
    const reed=new THREE.InstancedMesh(new THREE.ConeGeometry(.13,2.6,5),mat(0x8a8f4b,.9,{map:reedTex()}),340);
    const reedHead=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.15,.75,6),mat(0x6b4a2e,.95,{map:thatchTex()}),340);
    let rp2=0;for(let i=0;i<1600&&rp2<340;i++){const a=rand()*6.28,r=49+rand()*10,
      x=48+Math.cos(a)*r,z=42+Math.sin(a)*r,h=groundHeight(x,z);
      if(h<-.4||h>2.4)continue;const s=.75+rand()*.7;
      e.set((rand()-.5)*.22,rand()*6.28,(rand()-.5)*.22);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,Math.max(h,.1)+1.2*s,z),q,new THREE.Vector3(s,s,s));
      reed.setMatrixAt(rp2,m4);
      m4.compose(new THREE.Vector3(x,Math.max(h,.1)+2.55*s,z),q,new THREE.Vector3(s,s,s));
      reedHead.setMatrixAt(rp2,m4);rp2++}
    reed.count=reedHead.count=rp2;scene.add(reed,reedHead);
    const lily=new THREE.InstancedMesh(new THREE.CircleGeometry(1,9,0.4,5.5),
      mat(0x4e7a3f,.85,{side:THREE.DoubleSide,map:lilyTex()}),64);
    const lilyFlower=new THREE.InstancedMesh(new THREE.ConeGeometry(.3,.5,7),mat(0xf2c9d8,.8,{map:bloomTex()}),64);
    let lp=0;for(let i=0;i<400&&lp<64;i++){const a=rand()*6.28,r=8+rand()*42,
      x=48+Math.cos(a)*r,z=42+Math.sin(a)*r;if(groundHeight(x,z)>1)continue;
      const s=.7+rand()*1.15;e.set(-Math.PI/2,0,rand()*6.28);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,.72,z),q,new THREE.Vector3(s,s,s));lily.setMatrixAt(lp,m4);
      e.set(0,0,0);q.setFromEuler(e);
      m4.compose(new THREE.Vector3(x,.98,z),q,new THREE.Vector3(rand()<.45?1:0.001,1,rand()<.45?1:0.001));
      lilyFlower.setMatrixAt(lp,m4);lp++}
    lily.count=lilyFlower.count=lp;scene.add(lily,lilyFlower);
    // Stumps and fallen logs.
    for(let i=0;i<14;i++){const base=spots[(rand()*spots.length)|0];if(!base)break;
      const x=base[0]+(rand()-.5)*10,z=base[1]+(rand()-.5)*10,h=groundHeight(x,z);if(h<1.3)continue;
      if(i%2){const stump=new THREE.Mesh(new THREE.CylinderGeometry(.75,.95,1.1,11),mat(0x7c5a3c));
        stump.position.set(x,h+.55,z);stump.castShadow=true;scene.add(stump);
        colliders.push({x,z,r:.95,h:1.2});
        const rings=new THREE.Mesh(new THREE.CylinderGeometry(.68,.68,.1,11),ringMat());
        rings.position.set(x,h+1.12,z);scene.add(rings)}
      else{const log=new THREE.Mesh(new THREE.CylinderGeometry(.48,.58,5.6,10),mat(0x6b4630));
        const lry=rand()*6.28;
        log.position.set(x,h+.5,z);log.rotation.set(0,lry,Math.PI/2);log.castShadow=true;scene.add(log);
        for(const lo of[-1.9,0,1.9])colliders.push({x:x+Math.cos(lry)*lo,z:z-Math.sin(lry)*lo,r:.62,h:1.2});
        const mossTop=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,5.2,10,1,false,0,2.2),mat(0x5a7242,.95));
        mossTop.position.copy(log.position);mossTop.rotation.copy(log.rotation);scene.add(mossTop)}}
  }
  buildVillage(scene,refs);buildArch(scene);buildGrove(scene,refs);
  buildWindmill(scene,refs);buildShrine(scene,refs);buildTower(scene,refs);
  buildBridge(scene);buildBeacons(scene,refs);buildCollectibles(scene,refs);
  tintInstances(scene);
  shadowPass(scene);
  return refs;
}

function hut(scene,x,z,ry,wall,roof){
  const g=new THREE.Group();g.position.set(x,groundHeight(x,z),z);g.rotation.y=ry;scene.add(g);
  const timber=0x5a3a24,dark=0x3d2a1a;
  const B=(w,h,d,c,px,py,pz,ry2=0,rz=0,rx=0,ex)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,.9,ex||{}));
    m.position.set(px,py,pz);m.rotation.set(rx,ry2,rz);if(w*h*d>.6)m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
  const CY=(rt,rb,h,c,px,py,pz,seg=10,rz=0,rx=0)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat(c));
    m.position.set(px,py,pz);m.rotation.set(rx,0,rz);m.castShadow=true;g.add(m);return m};
  const SP=(r,c,px,py,pz,sy=1,ex)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),mat(c,.95,ex||{}));
    m.position.set(px,py,pz);m.scale.y=sy;g.add(m);return m};
  // Stone foundation + rubble.
  B(9.7,.9,8.7,0x8a7a68,0,.45,0);B(9.9,.35,8.9,0x77685c,0,.18,0);
  for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.DodecahedronGeometry(.32+rand()*.25,0),mat(0x9c8f7a));
    s.position.set(-4.4+rand()*8.8,.3,4.55);s.rotation.set(rand()*3,rand()*3,0);g.add(s)}
  // Walls with color bands.
  const body=B(9,5.2,8,wall,0,3.4,0);body.castShadow=true;
  B(9.15,.5,8.15,0xd9c49a,0,1.25,0);B(9.15,.4,8.15,0xcbb489,0,5.7,0);
  // Jettied upper storey: upper walls step out over the lower, carried on
  // timber corbels, with alternating stone quoins up each corner.
  B(9.55,1.7,8.55,wall,0,5.05,0);
  B(9.7,.3,8.7,timber,0,4.18,0);
  for(let i=-3;i<=3;i++){if(!i)continue;
    B(.3,.75,.34,timber,i*1.35,3.82,4.32,0,0,.5);B(.3,.75,.34,timber,i*1.35,3.82,-4.32,0,0,-.5)}
  for(const sx of[-4.62,4.62])for(const sz of[-4.12,4.12])
    for(let i=0;i<6;i++)B(.62,.62,.62,i%2?0x9c8f7a:0x8a7a68,sx,1.35+i*.68,sz);
  // Timber frame: corner + mid posts, beams, braces.
  for(const sx of[-4.45,0,4.45])for(const sz of[-3.95,3.95])B(.34,5.2,.34,timber,sx,3.4,sz);
  for(const sz of[-3.95,3.95]){B(9.2,.34,.3,timber,0,5.95,sz);B(9.2,.3,.3,timber,0,.95,sz);
    for(const sx of[-3.4,3.4])B(.22,2.2,.22,timber,sx,4.9,sz,0,sx>0?.7:-.7)}
  for(const sx of[-4.45,4.45]){B(.3,.34,8.2,timber,sx,5.95,0);
    for(const sz of[-2.6,2.6])B(.22,2.2,.22,timber,sx,4.9,sz,0,0,sz>0?.7:-.7)}
  // Gable roof with a sagging profile: steep at the ridge, easing out to
  // a deep overhang. Tiles are laid one by one (instanced) following the
  // curve, each tinted a little differently, a few gone mossy.
  const RW=5.35,RD=5.15,EY=6.05,RY=10.35; // half width/depth, eave/ridge height
  const prof=t=>RY-(RY-EY)*Math.pow(t,.7);       // t: 0 ridge -> 1 eave
  const slopeAt=t=>Math.atan2((RY-EY)*.7*Math.pow(Math.max(t,.02),-.3),RD);
  // Roof deck under the tiles (both slopes, segmented along the curve).
  for(const sgn of[1,-1]){
    const seg=9,pos=[],idx=[];
    for(let i=0;i<=seg;i++){const t=i/seg,y=prof(t)-.14,z=sgn*RD*t;
      pos.push(-RW,y,z,RW,y,z)}
    for(let i=0;i<seg;i++){const a=i*2;
      if(sgn>0)idx.push(a,a+1,a+2,a+1,a+3,a+2);else idx.push(a,a+2,a+1,a+1,a+2,a+3)}
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    const deck=new THREE.Mesh(geo,mat(0x6b4e33));deck.castShadow=true;deck.receiveShadow=true;g.add(deck);
    // Fascia + gutter along the eave, soffit tucked under the overhang.
    B(RW*2,.34,.18,timber,0,EY-.12,sgn*(RD+.02));
    const gut=CY(.17,.17,RW*2,0x3a3630,0,EY-.34,sgn*(RD+.1),10,Math.PI/2);gut.rotation.z=Math.PI/2;
    B(RW*2,.12,1.15,0x6b4a2e,0,EY-.3,sgn*(RD-.55));
  }
  // Laid tiles: rows down each slope, staggered, following the sag.
  {
    const rows=9,cols=15,per=rows*cols;
    const tileGeo=new THREE.CylinderGeometry(.42,.42,.86,7,1,false,0,Math.PI);
    const tiles=new THREE.InstancedMesh(tileGeo,
      new THREE.MeshStandardMaterial({roughness:.86,map:roofTex(),emissive:roof,emissiveIntensity:.17}),per*2);
    const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),
      v=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),base=new THREE.Color(roof),col=new THREE.Color();
    let n=0;
    for(const sgn of[1,-1])for(let r=0;r<rows;r++){
      const t=(r+.5)/rows,y=prof(t),z=sgn*RD*t,ang=slopeAt(t);
      for(let c=0;c<cols;c++){
        const x=-RW+.42+(c+(r%2?.5:0))*(RW*2-.6)/cols;
        e.set(sgn>0?Math.PI/2-ang:-(Math.PI/2-ang),0,Math.PI/2,'YXZ');
        if(sgn<0)e.set(-(Math.PI/2-ang),Math.PI,Math.PI/2,'YXZ');
        q.setFromEuler(e);v.set(x,y+.05,z);
        m4.compose(v,q,sc);tiles.setMatrixAt(n,m4);
        col.copy(base).offsetHSL((rand()-.5)*.015,(rand()-.5)*.06,(rand()-.5)*.13);
        if(rand()<.07)col.lerp(new THREE.Color(0x5d7a45),.55); // mossy tile
        tiles.setColorAt(n,col);n++;
      }
    }
    tiles.castShadow=true;tiles.receiveShadow=true;g.add(tiles);
  }
  // Ridge roll with end caps and a small finial.
  const ridge=CY(.34,.34,RW*2+.3,roof,0,RY+.12,0,12,Math.PI/2);ridge.rotation.z=Math.PI/2;
  ridge.material=roofMat(roof);
  for(const sx of[-RW-.12,RW+.12])SP(.4,roof,sx,RY+.12,0,.9).material=roofMat(roof);
  SP(.34,0xd9a441,0,RY+.72,0,1,{emissive:0xff9d2e,emissiveIntensity:.5});
  CY(.09,.13,.6,timber,0,RY+.32,0,8);
  // Gable ends: plaster triangle, timber bargeboards tracing the sag,
  // a small round window under the peak.
  for(const sx of[-4.55,4.55]){
    const shape=new THREE.Shape();
    shape.moveTo(-4.28,5.85);shape.lineTo(4.28,5.85);
    for(let i=1;i<=8;i++){const t=1-i/8;shape.lineTo(RD*t-.75,prof(t)-.05)}
    for(let i=1;i<=8;i++){const t=i/8;shape.lineTo(-(RD*t-.75),prof(t)-.05)}
    shape.closePath();
    const gab=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.3,bevelEnabled:false}),mat(wall));
    gab.rotation.y=Math.PI/2;gab.position.x=sx-.15;gab.castShadow=true;g.add(gab);
    for(const sgn of[1,-1])for(let i=0;i<5;i++){
      const t0=i/5,t1=(i+1)/5,tm=(t0+t1)/2;
      const len=Math.hypot(RD/5,prof(t0)-prof(t1))+.15;
      const bb=B(.2,.3,len,timber,sx+(sx>0?.62:-.62),(prof(t0)+prof(t1))/2+.02,sgn*RD*tm,0,0,0);
      bb.rotation.x=sgn*slopeAt(tm);
    }
    const gw=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.18,16),
      mat(0xffd98a,.4,{emissive:0xffa63d,emissiveIntensity:1}));
    gw.rotation.z=Math.PI/2;gw.position.set(sx+(sx>0?.2:-.2),8.1,0);g.add(gw);
    const gr=new THREE.Mesh(new THREE.TorusGeometry(.54,.1,8,18),mat(timber));
    gr.rotation.y=Math.PI/2;gr.position.copy(gw.position);g.add(gr);
  }
  // Chimney with cap + smoke puffs (static, soft).
  B(1.15,3.6,1.15,0x8a7a68,2.9,9.5,-1.8);B(1.55,.38,1.55,0x77685c,2.9,11.42,-1.8);B(.8,.5,.8,0x5d4a38,2.9,11.8,-1.8);
  for(let i=0;i<3;i++)SP(.34+i*.17,0xf4e8d8,2.9+i*.42,12.35+i*.7,-1.8,.7,{transparent:true,opacity:.3-i*.07});
  // Dormer on front slope.
  B(1.7,1.9,1.5,wall,-2.4,7.35,3.15);const dr=new THREE.Mesh(new THREE.ConeGeometry(1.5,1.1,4),roofMat(roof));
  dr.position.set(-2.4,8.75,3.15);dr.rotation.y=Math.PI/4;g.add(dr);
  B(.95,1.05,.16,0xffd98a,-2.4,7.4,3.95,0,0,0,{emissive:0xffa63d,emissiveIntensity:1.1});
  B(1.15,.16,.2,timber,-2.4,8,3.95);B(1.15,.16,.2,timber,-2.4,6.8,3.95);
  // Door: frame, lintel, planks, handle, steps, lantern.
  B(2.1,4.4,.3,timber,0,2.95,4.02);B(1.7,3.9,.24,0x6b4630,0,2.75,4.12);
  for(const dx of[-.42,0,.42])B(.1,3.1,.06,dark,dx,2.45,4.26);
  B(2.5,.45,.7,timber,0,4.65,4.15);SP(.14,0xd9a441,.58,2.45,4.32);
  B(.75,.95,.14,0xffd98a,0,3.55,4.26,0,0,0,{emissive:0xffa63d,emissiveIntensity:1.2});
  B(2.6,.32,1.1,0x9c8f7a,0,.62,4.75);B(3.1,.3,1.5,0x8a7a68,0,.3,4.95);
  // Porch awning on two posts + flower pots + stepping stones to the door
  const awn=B(3.6,.18,1.9,roof,0,4.95,4.85);awn.rotation.x=.32;
  for(const px of[-1.55,1.55])CY(.11,.13,4.3,timber,px,2.15,5.55,8);
  for(const px of[-1.85,1.85]){CY(.34,.26,.55,0xb06a42,px,.85,4.6,10);
    SP(.4,0x4e7a3f,px,1.3,4.6,.8);
    for(let i=0;i<4;i++)SP(.14,[0xff8fab,0xffd166,0xc94f4f,0xffffff][i],px+(rand()-.5)*.55,1.5+rand()*.22,4.6+(rand()-.5)*.55)}
  for(let i=0;i<4;i++){const st=CY(.5,.57,.15,0x96876e,(i%2?.32:-.32),.09,6.2+i*1.45,9);st.scale.z=.8}
  const lamp=SP(.3,0xffd98a,1.65,4.1,4.35,1.15,{emissive:0xff9d2e,emissiveIntensity:2.2});
  B(.12,.12,.8,dark,1.65,4.55,4.05);const gl=makeGlow(0xffa63d,3.6,.45);gl.position.set(1.65,4.1,4.5);g.add(gl);
  // Windows front + sides: frame, mullions, sill, flower box.
  const win=(px,py,pz,ry2)=>{const w=new THREE.Group();w.position.set(px,py,pz);w.rotation.y=ry2;g.add(w);
    const add=(geo,c,x2,y2,z2,ex)=>{const m=new THREE.Mesh(geo,mat(c,.85,ex||{}));m.position.set(x2,y2,z2);w.add(m);return m};
    add(new THREE.BoxGeometry(1.7,1.8,.22),timber,0,0,0);
    add(new THREE.BoxGeometry(1.35,1.45,.16),0xffd98a,0,0,.08,{emissive:0xffa63d,emissiveIntensity:1.05});
    add(new THREE.BoxGeometry(.11,1.45,.1),dark,0,0,.18);add(new THREE.BoxGeometry(1.35,.11,.1),dark,0,0,.18);
    add(new THREE.BoxGeometry(1.95,.2,.5),timber,0,-1,.12);
    add(new THREE.BoxGeometry(1.7,.42,.45),0x7c4a2d,0,-1.28,.18);
    for(let i=0;i<5;i++){const f=add(new THREE.SphereGeometry(.19,8,6),[0xff8fab,0xffd166,0xc94f4f,0xffffff][i%4],-.64+i*.32,-1.02,.22);f.scale.y=.8}
    add(new THREE.BoxGeometry(.5,1.5,.08),0x38618c,-1.12,0,.1);add(new THREE.BoxGeometry(.5,1.5,.08),0x38618c,1.12,0,.1)};
  win(-3,3.7,4.05,0);win(3,3.7,4.05,0);win(4.55,3.7,-1.6,Math.PI/2);win(-4.55,3.7,1.6,-Math.PI/2);win(2.2,3.7,-4.05,Math.PI);
  // Round attic window.
  const aw=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.2,18),mat(0xffd98a,.4,{emissive:0xffa63d,emissiveIntensity:1.1}));
  aw.rotation.x=Math.PI/2;aw.position.set(0,5.15,4.08);g.add(aw);
  const awr=new THREE.Mesh(new THREE.TorusGeometry(.66,.11,8,20),mat(timber));awr.position.set(0,5.15,4.14);g.add(awr);
  // Ivy + flower clusters at corners.
  for(const sx of[-4.5,4.5])for(let i=0;i<7;i++)
    SP(.42+rand()*.3,i%3?0x4e7a3f:0xd97742,sx+(rand()-.5)*.7,.8+i*.72,4.15,.85);
  // Firewood stack, barrel, crates, fence.
  for(let r=0;r<3;r++)for(let i=0;i<4-r;i++)CY(.21,.21,1.7,0x8a623f,5.35,.45+r*.42,-2.6+i*.46+r*.23,8,0,Math.PI/2);
  CY(.62,.52,1.35,0x7c4a2d,-5.5,.68,3.2,12);CY(.64,.64,.14,0x4a3826,-5.5,1.05,3.2,12);CY(.6,.6,.14,0x4a3826,-5.5,.35,3.2,12);
  B(1.15,1.15,1.15,0x9b7a4e,-5.6,.58,1.4,.4);B(.9,.9,.9,0x8a623f,-5.5,1.6,1.45,-.25);
  for(let i=0;i<5;i++){B(.18,1.5,.18,timber,-7.6+i*1.7,.75,6.4);if(i<4){B(1.7,.16,.12,timber,-6.75+i*1.7,1.15,6.4);
    B(1.7,.16,.12,timber,-6.75+i*1.7,.55,6.4)}}
  colliders.push({x,z,r:6,h:12});
}
let glowTex=null;
export function getGlowTex(){makeGlow(0xffffff,1,0);return glowTex}
export function makeGlow(color,scale,opacity=.55){
  if(!glowTex){
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d'),grd=g.createRadialGradient(32,32,0,32,32,32);
    grd.addColorStop(0,'rgba(255,255,255,1)');grd.addColorStop(.35,'rgba(255,255,255,.45)');
    grd.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grd;g.fillRect(0,0,64,64);
    glowTex=new THREE.CanvasTexture(c);
  }
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,
    opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  sp.scale.set(scale,scale,1);return sp;
}
function lantern(scene,refs,x,z){
  cyl(scene,.42,.55,.5,0x77685c,x,z,0,10); // stone foot, grounded
  cyl(scene,.12,.16,3.4,0x4a3826,x,z);
  cyl(scene,.19,.19,.16,0xd9a441,x,z,1.15,10);
  cyl(scene,.19,.19,.16,0xd9a441,x,z,2.55,10);
  cyl(scene,.3,.36,.18,0x3a2c1e,x,z,3.95,8);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.33,12,10),
    mat(0xffd98a,.3,{emissive:0xff9d2e,emissiveIntensity:2.2}));
  bulb.position.set(x,groundHeight(x,z)+3.7,z);bulb.scale.y=1.18;scene.add(bulb);refs.lanterns.push(bulb);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(.62,.5,8),mat(0x5a3a24));
  cap.position.set(x,groundHeight(x,z)+4.32,z);scene.add(cap);
  const glow=makeGlow(0xffa63d,2.7,.34);glow.position.copy(bulb.position);scene.add(glow);
  colliders.push({x,z,r:.38,camera:false});
}
function buildVillage(scene,refs){
  // Village spread v3: huts pushed out to a wide ring so lanes between
  // houses and around the well stay passable on foot and stag-back.
  for(const [hx,hz,ry,wall,roof] of VILLAGE_HUTS)hut(scene,hx,hz,ry,wall,roof);
  // Village fill so the spread-out green does not read empty: flower beds
  // around the well, a vegetable garden, stone paths from well to doors.
  for(const a of[.4,1.8,3.4,5.2]){
    const bx=-98+Math.cos(a)*6.6,bz=58+Math.sin(a)*6.6;
    box(scene,4.8,.4,1.7,0x5d4630,bx,bz,0,-a+Math.PI/2);
    for(let i=0;i<9;i++){const t=-2+i*.5;
      const fx=bx+Math.cos(a+Math.PI/2)*t,fz=bz+Math.sin(a+Math.PI/2)*t;
      const bush=new THREE.Mesh(new THREE.SphereGeometry(.42,8,6),mat(0x4e7a3f,.95));
      bush.position.set(fx,groundHeight(fx,fz)+.55,fz);bush.scale.y=.75;scene.add(bush);
      const fl=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),
        mat([0xff8fab,0xffd166,0xc94f4f,0xffffff][i%4],.8));
      fl.position.set(fx,groundHeight(fx,fz)+.88,fz);scene.add(fl)}
  }
  { // vegetable garden: soil strips, crop rows, low fence
    const gx=-83,gz=76;
    for(let r=0;r<3;r++){box(scene,8,.32,1.5,0x5d4630,gx,gz-2.4+r*2.4,0);
      for(let i=0;i<8;i++){const cx=gx-3.5+i,crop=new THREE.Mesh(
        new THREE.ConeGeometry(.42,1.05,7),mat(r===1?0xd97742:0x6fae4e,.95));
        crop.position.set(cx,groundHeight(cx,gz-2.4+r*2.4)+.75,gz-2.4+r*2.4);
        crop.castShadow=true;scene.add(crop)}}
    for(let i=0;i<6;i++){box(scene,.16,1.15,.16,0x5a3a24,gx-4.4+i*1.76,gz+4.1,0);
      if(i<5)box(scene,1.76,.13,.1,0x5a3a24,gx-3.52+i*1.76,gz+4.1,.72)}
    colliders.push({x:gx,z:gz,r:4.6,h:1.4});
  }
  for(const [hx,hz] of VILLAGE_HUTS){ // stepping-stone path, well to door
    const dx=hx+98,dz=hz-58,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
    for(let d=4.6,i=0;d<len-7.6;d+=2.5,i++){
      const px=-98+ux*d+(-uz)*(i%2?.34:-.34),pz=58+uz*d+ux*(i%2?.34:-.34);
      cyl(scene,.55,.63,.18,i%3?0x9c8f7a:0x8a7a68,px,pz,0,9);
    }
  }
  // Well: layered stone ring, posts, crossbeam, rope+bucket, gabled cap.
  const wy=groundHeight(-98,58);
  cyl(scene,2.5,2.7,.7,0x77685c,-98,58,0,18);cyl(scene,2.25,2.45,1.1,0x8a7a68,-98,58,.55,18);
  cyl(scene,1.85,1.85,.3,0x2e4a56,-98,58,1.35,18).material=new THREE.MeshStandardMaterial({color:0x3a5c68,roughness:.18,map:wellWaterTex(),roughnessMap:roughTex()});
  for(let i=0;i<10;i++){const a=i/10*6.28;box(scene,.85,.55,.4,0x9c8f7a,-98+Math.cos(a)*2.35,58+Math.sin(a)*2.35,1.55,-a)}
  cyl(scene,.18,.2,4.8,0x5a3a24,-100.4,58);cyl(scene,.18,.2,4.8,0x5a3a24,-95.6,58);
  const beam=box(scene,5.4,.3,.3,0x5a3a24,-98,58,4.55);
  cyl(scene,.34,.34,1.6,0x8a623f,-98,58,4.15,10).rotation.z=Math.PI/2;
  cyl(scene,.045,.045,2.2,0xd9c49a,-98,58,2.1,6).material=ropeMat();
  cyl(scene,.55,.42,.85,0x7c4a2d,-98,58,1.55,10);
  for(const s of[-1,1]){const slab=box(scene,4.6,.22,3.6,0xa64b32,-98,58+s*1.45,5.35);slab.rotation.x=s*.62}
  box(scene,.4,.4,3.6,0x6e3826,-98,58,6.15);
  // Market stalls: posts, striped awning, counter, crates, produce, jars, sign.
  for(const [x,z,c,ry] of [[-87,67,0xc94f4f,-.35],[-109,67,0x3f7f8c,.35]]){
    const g=new THREE.Group();g.position.set(x,groundHeight(x,z),z);g.rotation.y=ry;scene.add(g);
    const B=(w,h,d,col,px,py,pz,rz=0,rx=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(col));
      m.position.set(px,py,pz);m.rotation.set(rx,0,rz);m.castShadow=true;g.add(m);return m};
    for(const sx of[-2.6,2.6])for(const sz of[-1.6,1.6])B(.24,5.6,.24,0x5a3a24,sx,1.3,sz);
    B(5.6,1.15,3.4,0x8a623f,0,1.25,0);B(5.9,.24,3.7,0x9b7a4e,0,1.95,0);
    for(let i=0;i<7;i++)B(.92,.14,4.4,i%2?0xf4ead2:c,-2.75+i*.92,4.45,0,0,.16);
    B(6.2,.26,.26,0x5a3a24,0,4.15,1.75);
    for(let i=0;i<3;i++){B(1.25,.75,1.25,0x9b7a4e,-1.9+i*1.9,2.45,.55);
      for(let j=0;j<6;j++){const s=new THREE.Mesh(new THREE.SphereGeometry(.3,9,7),
        mat([0xd98b2b,0xa63a2e,0x6c8f3c][i]));s.position.set(-2.25+i*1.9+(j%3)*.38,2.95+((j/3)|0)*.34,.35+((j/3)|0)*.4);g.add(s)}}
    for(const sx of[-2.2,2.2]){const jar=new THREE.Mesh(new THREE.SphereGeometry(.52,12,10),mat(0xb06a42));
      jar.position.set(sx,2.55,-1.05);jar.scale.y=1.25;g.add(jar);
      const neck=new THREE.Mesh(new THREE.CylinderGeometry(.24,.34,.5,10),mat(0x9c5a38));
      neck.position.set(sx,3.3,-1.05);g.add(neck)}
    B(2.2,.85,.14,0xf0dfbc,0,3.55,1.85);B(1.7,.16,.06,0x5a3a24,0,3.62,1.94);B(1.2,.14,.06,0x5a3a24,0,3.32,1.94);
    colliders.push({x,z,r:3.4,h:5});
  }
  // Cart, haystack, signpost, campfire ring, stepping stones.
  {const g=new THREE.Group();g.position.set(-85,groundHeight(-85,50),50);g.rotation.y=.8;scene.add(g);
   const bed=new THREE.Mesh(new THREE.BoxGeometry(3.6,.5,2.2),mat(0x8a623f));bed.position.y=1.25;bed.castShadow=true;g.add(bed);
   for(const sz of[-1.05,1.05]){const side=new THREE.Mesh(new THREE.BoxGeometry(3.6,.85,.16),mat(0x9b7a4e));
     side.position.set(0,1.85,sz);g.add(side)}
   for(const sx of[-1.25,1.25]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.85,.17,8,18),mat(0x5a3a24));
     wheel.position.set(sx,.9,1.25);g.add(wheel);
     for(let i=0;i<4;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.13,1.55,.13),mat(0x7c4a2d));
       spoke.position.copy(wheel.position);spoke.rotation.z=i*Math.PI/4;g.add(spoke)}}
   for(let i=0;i<4;i++){const sack=new THREE.Mesh(new THREE.SphereGeometry(.62,10,8),mat([0xd9c49a,0xb8925c,0x8fbf4d,0xd97742][i],.95,{map:clothTex()}));
     sack.position.set(-1.2+i*.8,1.95,(i%2-.5)*.8);sack.scale.y=.78;g.add(sack)}
   for(const sz of[-.7,.7]){const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,3.2,7),mat(0x5a3a24));
     shaft.position.set(3.1,.85,sz);shaft.rotation.z=1.25;g.add(shaft)}}
  cone(scene,2.6,3.6,0xd9b95c,-122,58,0,12);cone(scene,1.9,2.6,0xc7a55c,-122,58,2.2,12);
  cyl(scene,.14,.18,4.2,0x5a3a24,-94,47);
  box(scene,2.6,.55,.14,0xf0dfbc,-93.2,47,3.5,.5);box(scene,2.2,.5,.14,0xe8d3ae,-94.7,47,2.8,-2.6);
  for(let i=0;i<9;i++){const a=i/9*6.28,s=new THREE.Mesh(new THREE.DodecahedronGeometry(.5,0),mat(0x7b7268));
    s.position.set(-102+Math.cos(a)*1.7,groundHeight(-102,52)+.35,52+Math.sin(a)*1.7);scene.add(s)}
  cyl(scene,.16,.2,1.7,0x6b4630,-104.3,52,0,8).rotation.z=Math.PI/2;
  cyl(scene,.16,.2,1.7,0x6b4630,-99.7,52,0,8).rotation.z=Math.PI/2;
  const fire=new THREE.Mesh(new THREE.ConeGeometry(.75,1.9,10),
    mat(0xffffff,.5,{map:flameTex(),emissive:0xffffff,emissiveMap:flameTex(),emissiveIntensity:1.6,transparent:true,opacity:.92}));
  fire.position.set(-102,groundHeight(-102,52)+1.05,52);scene.add(fire);
  const fglow=makeGlow(0xff8c3a,7,.55);fglow.position.copy(fire.position);scene.add(fglow);
  refs.animated.campfire=fire;
  for(let i=0;i<6;i++)cyl(scene,.6,.68,.2,0x96876e,-98+Math.sin(i*1.7)*1.4,49.5+i*3.1,0,10);
  colliders.push({x:-98,z:58,r:2.9,h:7});       // well
  colliders.push({x:-85,z:50,r:2.6,h:3});       // cart
  colliders.push({x:-122,z:58,r:2.7,h:4});      // haystack
  colliders.push({x:-94,z:47,r:.4,camera:false}); // signpost
  colliders.push({x:-102,z:52,r:1.9,h:2});      // campfire ring
  for(const [x,z] of [[-98,49],[-89,58],[-107,58],[-93.5,70],[-81,52],[-115,63]])lantern(scene,refs,x,z);
}
function buildArch(scene){
  const g=new THREE.Group();g.position.set(-38,groundHeight(-38,18),18);g.rotation.y=.7;scene.add(g);
  const stone=0x9a8874,stone2=0xa8947c,dark=0x77685c;
  const B=(w,h,d,c,px,py,pz,rz=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));
    m.position.set(px,py,pz);m.rotation.z=rz;m.castShadow=m.receiveShadow=true;g.add(m);return m};
  for(const sx of[-5,5]){
    B(3.6,1.1,4,dark,sx,.55,0);B(3.1,.8,3.5,stone2,sx,1.45,0);
    for(let i=0;i<7;i++)B(2.4+(i%2)*.22,1.62,2.8, i%2?stone:stone2, sx+(i%2?.09:-.09),2.65+i*1.62,0);
    B(3.3,.85,3.6,stone2,sx,13.15,0);B(2.8,.55,3.1,dark,sx,13.85,0);
    // Stone lantern + pennant pole at each foot.
    B(.85,1.7,.85,dark,sx*1.55,.85,2.6);B(1.25,.3,1.25,stone,sx*1.55,1.85,2.6);
    const lb=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),
      mat(0xffd98a,.35,{emissive:0xff9d2e,emissiveIntensity:1.9}));
    lb.position.set(sx*1.55,2.45,2.6);g.add(lb);
    const lc=new THREE.Mesh(new THREE.ConeGeometry(.85,.7,4),mat(0x5a3a24));
    lc.position.set(sx*1.55,3.1,2.6);lc.rotation.y=Math.PI/4;g.add(lc);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,6.5,7),mat(0x5a3a24));
    pole.position.set(sx*1.55,3.25,-2.8);g.add(pole);
    B(1.7,.75,.07,sx<0?0xc94f4f:0x38618c,sx*1.55+(sx<0?.85:-.85),6.05,-2.8);
    // Ivy climbing the pillar.
    for(let i=0;i<8;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.4+rand()*.28,9,7),
      mat(i%3?0x4e7a3f:0xd97742,.95));s.position.set(sx+(rand()-.5)*2.2,1.6+i*1.45,1.5);s.scale.y=.85;g.add(s)}
  }
  // Voussoir arch segments over a torus core.
  const arch=new THREE.Mesh(new THREE.TorusGeometry(5.2,1.05,10,24,Math.PI),mat(stone));
  arch.position.y=13.4;arch.castShadow=true;g.add(arch);
  for(let i=0;i<=10;i++){const a=i/10*Math.PI;
    B(1.55,2.15,2.95,i%2?stone2:stone,Math.cos(a)*5.2,13.4+Math.sin(a)*5.2,0,a-Math.PI/2)}
  B(1.9,2.7,3.3,0xbfae94,0,18.85,0); // keystone
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(1.15),
    mat(0xffa63d,.25,{emissive:0xff7b1c,emissiveIntensity:1.7}));
  gem.position.y=20.9;gem.scale.y=1.35;g.add(gem);
  const gglow=makeGlow(0xff9d2e,7,.5);gglow.position.y=20.9;g.add(gglow);
  // Hanging lanterns + pennant string under arch.
  for(const fx of[-3.4,0,3.4]){const topY=13.4+Math.sqrt(Math.max(0,27-fx*fx))-.6;
    const chain=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.1,5),mat(0x3a2c1e));
    chain.position.set(fx,topY-1.05,0);g.add(chain);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.44,11,9),
      mat(0xffd98a,.35,{emissive:0xff9d2e,emissiveIntensity:2}));
    bulb.position.set(fx,topY-2.45,0);bulb.scale.y=1.2;g.add(bulb);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(.62,.5,8),mat(0x5a3a24));
    cap.position.set(fx,topY-1.85,0);g.add(cap)}
  for(let i=0;i<9;i++){const fx=-4.4+i*1.1,fy=15.6-Math.abs(fx)*.28;
    const flag=new THREE.Mesh(new THREE.ConeGeometry(.42,1.15,4),mat([0xc94f4f,0xffd166,0x3f7f8c,0xf4ead2][i%4]));
    flag.position.set(fx,fy,1.55);flag.rotation.x=Math.PI;flag.scale.z=.25;g.add(flag)}
  // Steps through the arch.
  for(let i=0;i<4;i++)B(7.5,.32,1.5,0xa89880,0,.16+i*.05,-4.5+i*2.6);
  colliders.push({x:-43,z:15,r:2.4,h:14},{x:-33,z:21,r:2.4,h:14});
  for(const sx of[-5,5])for(const [lx,lz,lr] of [[sx*1.55,2.6,.75],[sx*1.55,-2.8,.35]])
    colliders.push({x:-38+lx*Math.cos(.7)+lz*Math.sin(.7),
                    z:18-lx*Math.sin(.7)+lz*Math.cos(.7),r:lr,h:14});
}
function buildGrove(scene,refs){
  for(let i=0;i<9;i++){const a=i/9*6.28;lantern(scene,refs,-72+Math.cos(a)*13,-52+Math.sin(a)*13)}
  const gy=groundHeight(-72,-52);
  // Bent segmented trunk + branches + root flares.
  let px=-72,py=gy,pz=-52;
  for(let i=0;i<4;i++){const seg=new THREE.Mesh(new THREE.CylinderGeometry(1.15-i*.18,1.45-i*.18,2.6,10),mat(0x5d4030));
    seg.position.set(px,py+1.3,pz);seg.rotation.z=.13;seg.castShadow=true;scene.add(seg);px+=.34;py+=2.45}
  for(let i=0;i<6;i++){const a=i/6*6.28+.4;
    const br=new THREE.Mesh(new THREE.CylinderGeometry(.22,.48,5.2,8),mat(0x5d4030));
    br.position.set(px+Math.cos(a)*2.1,py+1.6,pz+Math.sin(a)*2.1);
    br.rotation.set(Math.sin(a)*.85,0,-Math.cos(a)*.85);br.castShadow=true;scene.add(br);
    const root=new THREE.Mesh(new THREE.ConeGeometry(.75,3.4,7),mat(0x4a3826));
    root.position.set(-72+Math.cos(a)*2.3,gy+.55,-52+Math.sin(a)*2.3);
    root.rotation.set(Math.sin(a)*1.15,0,-Math.cos(a)*1.15);scene.add(root)}
  // Canopy: same branching + multi-tone autumn leaf cards as every other
  // tree (the old icosahedron clusters read as one solid orange blob).
  plantTrees(scene,refs,[[-72,-52,gy,2.05],[-76.5,-55,groundHeight(-76.5,-55),1.35],
    [-67.5,-49,groundHeight(-67.5,-49),1.25]],'autumn',3,()=>
    new THREE.Color(0xffffff));
  // Hanging lantern strings from branches.
  for(let i=0;i<14;i++){const a=rand()*6.28,r=3.5+rand()*4.5,
      lx=px+Math.cos(a)*r,lz=pz+Math.sin(a)*r,ly=gy+9.6-rand()*2.2;
    const str=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.6,4),mat(0x3a2c1e));
    str.position.set(lx,ly+.95,lz);scene.add(str);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.34,10,8),
      mat(0xffd98a,.35,{emissive:0xff9d2e,emissiveIntensity:2}));
    bulb.position.set(lx,ly,lz);bulb.scale.y=1.22;scene.add(bulb);refs.lanterns.push(bulb)}
  // Tree hollow, mushrooms, stone ring, fallen leaves disc.
  const hollow=new THREE.Mesh(new THREE.CircleGeometry(.85,14),mat(0x241812,1));
  hollow.position.set(-70.9,gy+2.6,-50.7);hollow.rotation.y=.78;scene.add(hollow);
  for(let i=0;i<10;i++){const a=rand()*6.28,r=2.6+rand()*2.4,mx=-72+Math.cos(a)*r,mz=-52+Math.sin(a)*r;
    cyl(scene,.13,.18,.55,0xe8dfc8,mx,mz,0,7);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.42,10,6,0,6.29,0,1.57),mat(0xc0392b));
    cap.position.set(mx,groundHeight(mx,mz)+.55,mz);scene.add(cap)}
  for(let i=0;i<16;i++){const a=i/16*6.28,s=new THREE.Mesh(new THREE.DodecahedronGeometry(.55,0),mat(0xa89880));
    s.position.set(-72+Math.cos(a)*8.6,groundHeight(-72+Math.cos(a)*8.6,-52+Math.sin(a)*8.6)+.3,-52+Math.sin(a)*8.6);
    s.rotation.set(rand()*3,rand()*3,0);scene.add(s)}
  const leaves=new THREE.Mesh(new THREE.CircleGeometry(9.5,26),mat(0xc97a3a,1));
  leaves.rotation.x=-Math.PI/2;leaves.position.set(-72,gy+.12,-52);leaves.receiveShadow=true;scene.add(leaves);
  colliders.push({x:-72,z:-52,r:2,h:9});
}
function buildWindmill(scene,refs){
  const wy=groundHeight(18,-72);
  cyl(scene,5.1,5.7,1.2,0x8a7a68,18,-72,0,18);                 // stone base
  cyl(scene,3.4,4.6,15,0xe8dcc2,18,-72,.8,16);
  for(let i=0;i<4;i++)cyl(scene,4.62-i*.3,4.62-i*.3,.42,0xcbb489,18,-72,3.4+i*3.4,16); // wall bands
  cone(scene,4.9,4.8,0x8a4b32,18,-72,15.6,16).material=roofMat(0x8a4b32);
  cone(scene,3.2,2.8,0x7c4230,18,-72,18.6,16).material=roofMat(0x7c4230);
  const fin=new THREE.Mesh(new THREE.SphereGeometry(.5,12,10),
    mat(0xd9a441,.35,{metalness:.6,emissive:0xff9d2e,emissiveIntensity:.35}));
  fin.position.set(18,wy+22.2,-72);scene.add(fin);
  // Balcony gallery + railing.
  cyl(scene,5.3,5.3,.35,0x8a623f,18,-72,10.6,20);
  for(let i=0;i<16;i++){const a=i/16*6.28;
    cyl(scene,.07,.07,1.25,0x5a3a24,18+Math.cos(a)*5.15,-72+Math.sin(a)*5.15,10.9,6)}
  const rail=new THREE.Mesh(new THREE.TorusGeometry(5.15,.09,6,36),mat(0x5a3a24));
  rail.rotation.x=Math.PI/2;rail.position.set(18,wy+12.2,-72);scene.add(rail);
  for(let i=0;i<8;i++){const a=i/8*6.28+.4,strut=box(scene,.2,2.6,.2,0x5a3a24,
    18+Math.cos(a)*4.5,-72+Math.sin(a)*4.5,8.6);strut.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6)}
  // Framed door + windows spiralling up.
  box(scene,2.2,4.8,.35,0x5a3a24,18,-67.55,.6);box(scene,1.7,4.4,.3,0x6b4630,18,-67.4,.6);
  box(scene,2.7,.5,.8,0x5a3a24,18,-67.5,4.35);
  for(let i=0;i<4;i++){const a=.9+i*1.65,wx=18+Math.sin(a)*(4.35-i*.28),wz=-72+Math.cos(a)*(4.35-i*.28);
    const win=box(scene,1.25,1.5,.24,0xffd98a,wx,wz,4.6+i*3.1,a);
    win.material=mat(0xffd98a,.4,{emissive:0xffa63d,emissiveIntensity:1.05});
    box(scene,1.5,.22,.34,0x5a3a24,wx,wz,6.2+i*3.1,a);box(scene,1.5,.22,.5,0x7c4a2d,wx,wz,4.35+i*3.1,a)}
  // Ladder to balcony.
  for(const dx of[-.55,.55]){const rail2=box(scene,.14,10.6,.14,0x5a3a24,21.9,-68.6+dx*.4,.4);
    rail2.rotation.z=-.1;rail2.rotation.x=dx*.18}
  for(let i=0;i<11;i++)box(scene,.14,.13,1.25,0x7c4a2d,21.35+i*.1,-68.6,.9+i*.95);
  // Blades: lattice frames + canvas segments + hub.
  const blades=new THREE.Group();blades.position.set(18,wy+14.2,-66.9);scene.add(blades);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,1.3,14),mat(0x5a3a24));
  hub.rotation.x=Math.PI/2;blades.add(hub);
  const hubCap=new THREE.Mesh(new THREE.SphereGeometry(.55,12,10),mat(0xd9a441,.35,{metalness:.6}));
  hubCap.position.z=.75;blades.add(hubCap);
  for(let i=0;i<4;i++){const holder=new THREE.Group();holder.rotation.z=i*Math.PI/2;blades.add(holder);
    const spar=new THREE.Mesh(new THREE.BoxGeometry(.34,11.4,.24),mat(0x6b4630));
    spar.position.y=5.7;spar.castShadow=true;holder.add(spar);
    for(let j=0;j<5;j++){const y=2.4+j*1.95;
      const bar=new THREE.Mesh(new THREE.BoxGeometry(2.5,.17,.15),mat(0x7c4a2d));
      bar.position.set(1.25,y,0);holder.add(bar);
      const canvas=new THREE.Mesh(new THREE.BoxGeometry(2.3,1.72,.07),
        mat(j%2?0xf4ead2:0xe8dcc2,.95));canvas.position.set(1.28,y+.92,-.1);canvas.castShadow=true;holder.add(canvas)}
    const tip=new THREE.Mesh(new THREE.BoxGeometry(2.5,.3,.18),mat(0xa64b32));
    tip.position.set(1.25,11.35,0);holder.add(tip)}
  refs.animated.windmill=blades;
  // Tail vane behind cap.
  const tail=box(scene,.18,2.6,4.6,0xf4ead2,18,-78.6,16.4);tail.rotation.x=.12;
  box(scene,.24,.3,4.8,0x5a3a24,18,-78.6,17.8);
  // Sacks + barrels at base.
  for(let i=0;i<3;i++){const sack=new THREE.Mesh(new THREE.SphereGeometry(.8,10,8),mat(0xd9c49a,.95,{map:clothTex()}));
    sack.position.set(13.6+i*1.5,groundHeight(13.6+i*1.5,-67.6)+.62,-67.6);sack.scale.y=.8;scene.add(sack)}
  cyl(scene,.7,.58,1.5,0x7c4a2d,22.8,-68.2,0,12);cyl(scene,.7,.58,1.5,0x8a5a38,24,-69.4,0,12);
  colliders.push({x:18,z:-72,r:5,h:20});
  colliders.push({x:22.8,z:-68.2,r:.85,h:1.6},{x:24,z:-69.4,r:.85,h:1.6}); // barrels
}
function buildShrine(scene,refs){
  const sy=groundHeight(112,-72);
  // Two-tier round platform + steps.
  cyl(scene,13.5,14.2,.8,0x9a8f7a,112,-72,0,28);cyl(scene,11.4,12,.8,0xb3a891,112,-72,.7,28);
  cyl(scene,9.6,10.1,.7,0xc4b498,112,-72,1.4,28);
  for(let i=0;i<3;i++)box(scene,4.6-i*.5,.42,1.6,0xa89880,112,-58.6-i*1.35,i*.55);
  // Pillars with bases, capitals, beams, drapes.
  const tops=[];
  for(let i=0;i<6;i++){const a=i/6*6.28,x=112+Math.cos(a)*10,z=-72+Math.sin(a)*10;
    cyl(scene,1.35,1.55,.9,0x9a8f7a,x,z,1.9,10);
    cyl(scene,.78,.98,8.5,0xb9a98e,x,z,2.7,10);
    cyl(scene,1.3,1.05,.8,0xa89880,x,z,11,10);
    box(scene,2.3,.55,2.3,0x9a8f7a,x,z,11.75);
    // Fluting strips.
    for(let j=0;j<4;j++){const fa=a+j*Math.PI/2;
      box(scene,.18,8,.18,0xa08b66,x+Math.cos(fa)*.92,z+Math.sin(fa)*.92,2.9)}
    tops.push([x,z]);colliders.push({x,z,r:1.4,h:13})}
  for(let i=0;i<6;i++){const [x1,z1]=tops[i],[x2,z2]=tops[(i+1)%6];
    const mx=(x1+x2)/2,mz=(z1+z2)/2,len=Math.hypot(x2-x1,z2-z1),ang=Math.atan2(z2-z1,x2-x1);
    const beam=box(scene,len,.55,.7,0x8a7a68,mx,mz,12.15);beam.rotation.y=-ang;
    if(i%2===0){const drape=box(scene,len*.82,2.5,.12,i%4?0x3f7f8c:0x7a4a8c,mx,mz,9.55);
      drape.rotation.y=-ang;drape.material=mat(i%4?0x3f7f8c:0x7a4a8c,.95,{side:THREE.DoubleSide});
      for(let j=0;j<5;j++){const fx=mx+Math.cos(ang)*(j-2)*len*.17,fz=mz+Math.sin(ang)*(j-2)*len*.17;
        const tassel=new THREE.Mesh(new THREE.ConeGeometry(.2,.8,7),mat(0xffd166));
        tassel.position.set(fx,sy+9.15,fz);tassel.rotation.x=Math.PI;scene.add(tassel)}}}
  // Main crystal + satellite clusters + pedestal.
  cyl(scene,2.6,3.4,1.6,0x8a7a68,112,-72,1.9,8);cyl(scene,1.9,2.5,1.2,0xa89880,112,-72,3.3,8);
  const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(3.4),
    mat(0x9be7ff,.15,{emissive:0x2e9fd8,emissiveIntensity:1.3,transparent:true,opacity:.92,flatShading:true}));
  crystal.position.set(112,sy+8.2,-72);crystal.scale.y=1.7;crystal.castShadow=true;scene.add(crystal);
  refs.animated.crystal=crystal;refs.animated.crystalBaseY=sy+8.2;
  const cglow=makeGlow(0x6fd4ff,17,.4);cglow.position.copy(crystal.position);scene.add(cglow);
  for(let i=0;i<9;i++){const a=i/9*6.28+.3,r=4.6+rand()*2.6,x=112+Math.cos(a)*r,z=-72+Math.sin(a)*r,h=.9+rand()*1.7;
    const s=new THREE.Mesh(new THREE.OctahedronGeometry(h*.55,0),
      mat(0x9be7ff,.2,{emissive:0x2e9fd8,emissiveIntensity:1,transparent:true,opacity:.9,flatShading:true}));
    s.position.set(x,groundHeight(x,z)+2+h*.7,z);s.scale.y=1.9;s.rotation.set((rand()-.5)*.5,rand()*3,(rand()-.5)*.5);
    scene.add(s);colliders.push({x,z,r:.7,h:3})}
  colliders.push({x:112,z:-72,r:3.2,h:14}); // main crystal + pedestal
  // Rune ring + gold ring + stone lanterns.
  for(let i=0;i<24;i++){const a=i/24*6.28;
    const rune=box(scene,.85,.24,.34,0xffca6a,112+Math.cos(a)*7.6,-72+Math.sin(a)*7.6,2.05,-a);
    rune.material=mat(0xffca6a,.4,{emissive:0xff9d2e,emissiveIntensity:.85})}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(7,.28,8,44),
    mat(0xffca6a,.35,{emissive:0xff9d2e,emissiveIntensity:.8}));
  ring.rotation.x=Math.PI/2;ring.position.set(112,sy+2.35,-72);scene.add(ring);
  for(let i=0;i<4;i++){const a=i/4*6.28+.78,x=112+Math.cos(a)*12.6,z=-72+Math.sin(a)*12.6;
    box(scene,.9,1.9,.9,0x8a7a68,x,z,.6);box(scene,1.35,.32,1.35,0xa89880,x,z,2.45);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.46,11,9),
      mat(0xbfeaff,.3,{emissive:0x4db8e8,emissiveIntensity:1.9}));
    bulb.position.set(x,groundHeight(x,z)+3.15,z);scene.add(bulb);
    cone(scene,.95,.8,0x5a6a7a,x,z,3.55,4);colliders.push({x,z,r:.85,h:4})}
}
function buildTower(scene,refs){
  const ty=groundHeight(58,-128);
  // Stepped base + buttresses.
  cyl(scene,9.6,10.6,1.4,0x77685c,58,-128,0,20);cyl(scene,8.6,9.4,1.3,0x8a7a68,58,-128,1.2,20);
  for(let i=0;i<6;i++){const a=i/6*6.28+.5;
    const but=box(scene,1.7,11,2.6,0x7d6c5a,58+Math.cos(a)*7.6,-128+Math.sin(a)*7.6,1.2,-a+Math.PI/2);
    but.rotation.x=0;const cap=box(scene,1.9,.6,2.9,0x9a8874,58+Math.cos(a)*7.35,-128+Math.sin(a)*7.35,12,-a+Math.PI/2)}
  cyl(scene,6,8,30,0x8d7d6b,58,-128,1.8,18);
  // Stone bands + quoin blocks.
  for(let i=0;i<5;i++)cyl(scene,7.9-i*.42,7.9-i*.42,.65,0x77685c,58,-128,6.5+i*5.6,18);
  for(let i=0;i<14;i++){const a=i*2.4,y=4+i*1.95,r=7.75-(y/30)*1.8;
    box(scene,1.15,1.5,.4,i%2?0x9a8874:0xa8947c,58+Math.cos(a)*r,-128+Math.sin(a)*r,y,-a+Math.PI/2)}
  cyl(scene,7.5,7.5,3,0x6f5f50,58,-128,31.4,18);
  cyl(scene,8.1,8.1,.7,0x8a7a68,58,-128,34.2,18);
  // Belfry arched openings + railing around gallery.
  for(let i=0;i<8;i++){const a=i/8*6.28,x=58+Math.cos(a)*7.45,z=-128+Math.sin(a)*7.45;
    const arch=box(scene,1.9,3.4,.35,0x2e2119,x,z,31.2,-a+Math.PI/2);
    const head=new THREE.Mesh(new THREE.TorusGeometry(.95,.24,7,14,Math.PI),mat(0xa8947c));
    head.position.set(x,ty+34.6,z);head.rotation.y=-a+Math.PI/2;scene.add(head)}
  for(let i=0;i<20;i++){const a=i/20*6.28;
    cyl(scene,.07,.07,1.3,0x4a3826,58+Math.cos(a)*7.95,-128+Math.sin(a)*7.95,34.8,6)}
  const rail=new THREE.Mesh(new THREE.TorusGeometry(7.95,.09,6,44),mat(0x4a3826));
  rail.rotation.x=Math.PI/2;rail.position.set(58,ty+36.15,-128);scene.add(rail);
  // Layered roof + finial + weathervane.
  cone(scene,8.8,5.5,0x3f5f7a,58,-128,34.7,18).material=roofMat(0x3f5f7a);
  cone(scene,6.2,4.6,0x35536e,58,-128,38.4,18).material=roofMat(0x35536e);
  cone(scene,3.6,3.8,0x2c4763,58,-128,41.6,14).material=roofMat(0x2c4763);
  cyl(scene,.14,.2,3.2,0xd9a441,58,-128,44.6,8);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.62,14,11),
    mat(0xd9a441,.3,{metalness:.7,emissive:0xff9d2e,emissiveIntensity:.4}));
  orb.position.set(58,ty+48.3,-128);scene.add(orb);
  const vane=box(scene,3.4,.14,.14,0xd9a441,58,-128,47.6);
  const vflag=box(scene,1.5,.85,.08,0xc94f4f,59.9,-128,47.35);
  // Bell: segmented cup, crown, clapper, rope, beam.
  const bell=new THREE.Group();bell.position.set(58,ty+30.5,-120.9);scene.add(bell);
  const beamB=new THREE.Mesh(new THREE.BoxGeometry(4.6,.55,.7),mat(0x5a3a24));
  beamB.position.y=2.6;bell.add(beamB);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.55,.8,.8,12),mat(0xb8862e,.35,{metalness:.65}));
  crown.position.y=1.95;bell.add(crown);
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(1.05,2.35,3.4,18),
    mat(0xd9a441,.3,{metalness:.68}));cup.position.y=.1;cup.castShadow=true;bell.add(cup);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(2.32,.3,9,22),mat(0xb8862e,.32,{metalness:.68}));
  lip.rotation.x=Math.PI/2;lip.position.y=-1.55;bell.add(lip);
  const band=new THREE.Mesh(new THREE.TorusGeometry(1.72,.16,8,20),mat(0x8a6420,.35,{metalness:.6}));
  band.rotation.x=Math.PI/2;band.position.y=.75;bell.add(band);
  const clapper=new THREE.Mesh(new THREE.SphereGeometry(.52,12,10),mat(0x6b4a1e,.4,{metalness:.5}));
  clapper.position.y=-2.05;bell.add(clapper);
  const rope=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,13,6),ropeMat());
  rope.position.set(1.9,-4.2,0);bell.add(rope);
  refs.animated.bell=bell;
  // Arched door + framed windows up the front, ivy, steps.
  box(scene,3.9,6.4,.5,0x77685c,58,-120.1,1.2);
  box(scene,3,5.5,.45,0x4a3020,58,-119.95,1.2);
  const darch=new THREE.Mesh(new THREE.TorusGeometry(1.55,.34,8,18,Math.PI),mat(0xa8947c));
  darch.position.set(58,ty+7.35,-119.85);scene.add(darch);
  for(const dx of[-.75,.75])box(scene,.14,5.2,.1,0x2e2119,58+dx,-119.68,1.35);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),mat(0xd9a441,.35,{metalness:.6}));
  knob.position.set(58.9,ty+3.9,-119.6);scene.add(knob);
  for(let i=0;i<3;i++)box(scene,5.2-i*.7,.42,1.5,0xa89880,58,-118.4+i*.1,i*.4);
  for(let i=0;i<5;i++){const y=9.5+i*5;
    box(scene,1.9,2.9,.4,0x77685c,58,-120.75+i*.34,y);
    const win=box(scene,1.3,2.3,.32,0xffd98a,58,-120.6+i*.34,y+.25);
    win.material=mat(0xffd98a,.4,{emissive:0xffa63d,emissiveIntensity:1.05});
    box(scene,.14,2.3,.12,0x3d2a1a,58,-120.4+i*.34,y+.25);
    box(scene,1.3,.14,.12,0x3d2a1a,58,-120.4+i*.34,y+1.35);
    box(scene,2.1,.3,.7,0x8a7a68,58,-120.55+i*.34,y-.15)}
  for(let i=0;i<16;i++){const a=2.2+rand()*1.6,y=3+rand()*17,r=7.9-(y/30)*1.8;
    const s=new THREE.Mesh(new THREE.SphereGeometry(.42+rand()*.34,9,7),mat(i%4?0x4e7a3f:0xd97742,.95));
    s.position.set(58+Math.cos(a)*(r-.18),ty+y,-128+Math.sin(a)*(r-.18));s.scale.set(.8,.9,.8);scene.add(s)}
  colliders.push({x:58,z:-128,r:8.5,h:32});
}
function buildBridge(scene){
  // Arched plank bridge on stone piers, rails, rope, end lanterns.
  const pts=[];
  for(let i=0;i<18;i++){const f=i/17,x=16+f*54,z=58-Math.sin(f*Math.PI)*3.5,y=2+Math.sin(f*Math.PI)*1.5;
    pts.push([x,y,z]);
    const plank=box(scene,3.35,.34,8.6,i%2?0x8a623f:0x9b7a4e,x,z,0);
    plank.position.y=y;plank.rotation.z=Math.cos(f*Math.PI)*.09;plank.rotation.y=(rand()-.5)*.03}
  // Approach ramps down to each shore, following bridgeProfile so the
  // visible planks match the walkable deck exactly.
  for(const [x0,x1,n] of [[-32,15,19],[71,86,8]])for(let i=0;i<n;i++){
    const x=x0+(x1-x0)*i/(n-1),y=bridgeProfile(x);
    const ramp=box(scene,2.6,.34,8.6,i%2?0x8a623f:0x9b7a4e,x,58,0);
    ramp.position.y=y-.17;ramp.rotation.z=Math.atan2(bridgeProfile(x+1)-bridgeProfile(x-1),2);
    for(const dz of[-2.2,2.2]){const post=cyl(scene,.32,.4,3.4,0x77685c,x,58+dz,-1.2,8);
      post.position.y=y-.34-1.7;colliders.push({x,z:58+dz,r:.5,yMax:y-.5,camera:false})}}
  for(const f of[.12,.38,.62,.88]){const x=16+f*54,z=58-Math.sin(f*Math.PI)*3.5;
    const deckBottom=1.83+Math.sin(f*Math.PI)*1.5,beamBottom=deckBottom-.62;
    for(const dz of[-2.2,2.2]){const bed=groundHeight(x,z+dz)-.5,top=beamBottom,h=top-bed;
      const pier=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.9,h,10),mat(0x77685c));
      pier.position.set(x,(top+bed)/2,z+dz);pier.castShadow=pier.receiveShadow=true;scene.add(pier)}
    const beam=box(scene,2.6,.6,9.0,0x8a7a68,x,z,0);beam.position.y=deckBottom-.32;
    colliders.push({x,z:z-2.2,r:1.9,yMax:beamBottom,camera:false},{x,z:z+2.2,r:1.9,yMax:beamBottom,camera:false},{x,z,r:1.6,yMax:beamBottom,camera:false})}
  for(const dz of[-4,4]){
    for(let i=0;i<9;i++){const f=i/8,x=17+f*52,z=58-Math.sin(f*Math.PI)*3.5+dz,y=2+Math.sin(f*Math.PI)*1.5;
      const post=cyl(scene,.17,.2,2.5,0x5a3a24,x,z,0,8);post.position.y=y+1.15;
      
      const capB=new THREE.Mesh(new THREE.SphereGeometry(.26,9,7),mat(0xd9a441,.4,{metalness:.5}));
      capB.position.set(x,y+2.5,z);scene.add(capB)}
    for(let i=0;i<8;i++){const f1=i/8,f2=(i+1)/8;
      const x1=17+f1*52,x2=17+f2*52,z1=58-Math.sin(f1*Math.PI)*3.5+dz,z2=58-Math.sin(f2*Math.PI)*3.5+dz;
      const y1=4.35+Math.sin(f1*Math.PI)*1.5,y2=4.35+Math.sin(f2*Math.PI)*1.5;
      const len=Math.hypot(x2-x1,y2-y1,z2-z1);
      const rail=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,len,7),mat(0x6b4630));
      rail.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
      rail.rotation.z=Math.PI/2-Math.atan2(y2-y1,x2-x1);rail.rotation.y=-Math.atan2(z2-z1,x2-x1);
      scene.add(rail);
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,len,5),ropeMat());
      rope.position.set((x1+x2)/2,(y1+y2)/2-.85,(z1+z2)/2);
      rope.rotation.copy(rail.rotation);scene.add(rope)}}
  // Rail lines as a chain of small colliders so walkers/riders cannot
  // clip through the rails off the deck edge.
  // NOTE: no rail colliders. Radial collider push at the rail line shoved
  // walkers outward off the deck into the lake (reproduced in playtest);
  // the deck clamp in main.js is the rail barrier.
  // Approach ramps get the same rails + collider chain as the deck: the
  // ramps used to be open edges over the water, which is how the pilgrim
  // ended up under the bridge.
  for(const [x0,x1] of [[-31,16],[70,85]])for(const dz of[-4,4]){
    const n=Math.round((x1-x0)/3.2);let prev=null;
    for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=bridgeProfile(x),z=58+dz;
      const post=cyl(scene,.16,.19,2.3,0x5a3a24,x,z,0,8);post.position.y=y+1.05;
      if(prev){const len=Math.hypot(x-prev[0],y-prev[1]);
        const rail=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,len,7),mat(0x6b4630));
        rail.position.set((x+prev[0])/2,(y+prev[1])/2+2.15,z);
        rail.rotation.z=Math.PI/2-Math.atan2(y-prev[1],x-prev[0]);scene.add(rail);
        const rope=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,len,5),ropeMat());
        rope.position.set((x+prev[0])/2,(y+prev[1])/2+1.35,z);
        rope.rotation.copy(rail.rotation);scene.add(rope)}
      prev=[x,y]}}

  for(const [x,z] of [[15,54.45],[15,61.55],[71,54.45],[71,61.55]]){
    const deckY=bridgeProfile(x);
    // Stone pier runs from the lakebed up through the deck so the lamp
    // post is grounded, never floating beside the ramp.
    const pier=box(scene,1.15,deckY+2.6,1.15,0x77685c,x,z,0);
    pier.position.y=(deckY-2.6)/2+1.3;
    const post=box(scene,.9,2.1,.9,0x8a7a68,x,z,0);
    post.position.y=deckY+1.05;
    
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(.45,11,9),
      mat(0xffd98a,.35,{emissive:0xff9d2e,emissiveIntensity:2}));
    bulb.position.set(x,deckY+2.75,z);scene.add(bulb);
    const cap=cone(scene,.9,.75,0x5a3a24,x,z,3.1,4);cap.position.y=deckY+3.475;
    const gl=makeGlow(0xffa63d,5,.45);gl.position.copy(bulb.position);scene.add(gl);
    colliders.push({x,z,r:.85,yMin:deckY-1,camera:false})}
}
function buildBeacons(scene,refs){
  for(const [name,x,z] of [['West Beacon',-58,-18],['East Beacon',96,18]]){
    const by=groundHeight(x,z);
    cyl(scene,3.4,4,1,0x77685c,x,z,0,14);cyl(scene,2.5,3.1,1.6,0x8a7a68,x,z,.8,14);
    cyl(scene,1.7,2.3,3.2,0x77685c,x,z,2.2,12);
    for(let i=0;i<8;i++){const a=i/8*6.28;
      box(scene,.95,1.3,.45,i%2?0x9a8874:0xa8947c,x+Math.cos(a)*2.15,z+Math.sin(a)*2.15,2.4,-a+Math.PI/2)}
    // Iron brazier bowl on tripod legs, logs, coals.
    for(let i=0;i<3;i++){const a=i/3*6.28+.5;
      const leg=cyl(scene,.13,.17,2.4,0x2e2e2c,x+Math.cos(a)*1.15,z+Math.sin(a)*1.15,4.6,7);
      leg.rotation.set(Math.sin(a)*.32,0,-Math.cos(a)*.32)}
    cyl(scene,2.15,1.15,1.25,0x3a3a38,x,z,6.3,14);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(2.12,.2,8,24),mat(0x4a4a48,.5,{metalness:.55}));
    rim.rotation.x=Math.PI/2;rim.position.set(x,by+7.55,z);scene.add(rim);
    for(let i=0;i<5;i++){const a=i/5*6.28,log=cyl(scene,.24,.28,2.6,0x4a3020,
      x+Math.cos(a)*.7,z+Math.sin(a)*.7,7.35,8);log.rotation.set(Math.PI/2.4,0,a)}
    for(let i=0;i<7;i++){const coal=new THREE.Mesh(new THREE.IcosahedronGeometry(.34+rand()*.2,0),
      mat(0x4a2a22,.8,{emissive:0xff5a1f,emissiveIntensity:.55}));
      coal.position.set(x+(rand()-.5)*2.2,by+7.75,z+(rand()-.5)*2.2);scene.add(coal)}
    const flame=new THREE.Mesh(new THREE.ConeGeometry(1.3,3.6,12),
      mat(0xffffff,.5,{map:flameTex(),emissive:0xffffff,emissiveMap:flameTex(),emissiveIntensity:1.2,transparent:true,opacity:.45}));
    flame.position.set(x,by+9.4,z);scene.add(flame);
    const inner=new THREE.Mesh(new THREE.ConeGeometry(.72,2.3,10),
      mat(0xffd98a,.4,{transparent:true,opacity:0,emissive:0xffb84d,emissiveIntensity:2}));
    inner.position.set(x,by+8.9,z);scene.add(inner);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.6,4.2,55,16,1,true),
      new THREE.MeshBasicMaterial({color:0xffc978,map:beamTex(),transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    beam.position.set(x,by+34,z);scene.add(beam);
    // Flag pole + pennant, stone ring, spare logs.
    cyl(scene,.09,.12,8.5,0x5a3a24,x+3.4,z+1.5,0,7);
    box(scene,2.1,.95,.08,0xc94f4f,x+4.45,z+1.5,7.5);
    box(scene,2.1,.3,.09,0xffd166,x+4.45,z+1.5,7.85);
    for(let i=0;i<10;i++){const a=i/10*6.28,s=new THREE.Mesh(new THREE.DodecahedronGeometry(.55,0),mat(0xa89880));
      s.position.set(x+Math.cos(a)*4.6,groundHeight(x+Math.cos(a)*4.6,z+Math.sin(a)*4.6)+.32,z+Math.sin(a)*4.6);
      scene.add(s)}
    for(let i=0;i<4;i++)cyl(scene,.26,.3,2.4,0x6b4630,x-3.6,z-1.6+i*.62,0,8).rotation.z=Math.PI/2;
    refs.beacons.push({name,x,z,flame,inner,beam,lit:false});
    colliders.push({x,z,r:2.8,h:12},{x:x+3.4,z:z+1.5,r:.35,camera:false});
  }
}
function buildCollectibles(scene,refs){
  const shardAt=[[2,66,'Mirror Lake shore'],[-72,-38,'Lantern Grove'],[-38,30,'Pilgrim Arch']];
  for(const [x,z,where] of shardAt){
    const s=new THREE.Mesh(new THREE.OctahedronGeometry(1.15),
      mat(0xffa63d,.2,{emissive:0xff6b1a,emissiveIntensity:2,flatShading:true}));
    s.position.set(x,groundHeight(x,z)+2.2,z);s.scale.y=1.8;s.castShadow=true;scene.add(s);
    const gl=makeGlow(0xff8c3a,6.5,.5);gl.position.copy(s.position);scene.add(gl);
    for(let i=0;i<3;i++){const mini=new THREE.Mesh(new THREE.OctahedronGeometry(.34,0),
      mat(0xffca6a,.25,{emissive:0xff8c1a,emissiveIntensity:1.6,flatShading:true}));
      const a=i/3*6.28;mini.position.set(x+Math.cos(a)*1.5,groundHeight(x,z)+1.5+i*.45,z+Math.sin(a)*1.5);
      mini.scale.y=1.7;scene.add(mini)}
    refs.shards.push({x,z,where,mesh:s,taken:false});
  }
  const stoneAt=[[-120,20],[-58,52],[-18,-28],[28,8],[86,66],[126,8],[132,-96],[84,-142],
                 [8,-118],[-48,-96],[-126,-42],[-132,92]];
  for(const [x,z] of stoneAt){
    const s=new THREE.Mesh(new THREE.OctahedronGeometry(.72),
      mat(0xbfeaff,.2,{emissive:0x4db8e8,emissiveIntensity:1.5,flatShading:true}));
    s.position.set(x,groundHeight(x,z)+1.7,z);s.scale.y=1.6;scene.add(s);
    const gl=makeGlow(0x6fd4ff,4,.4);gl.position.copy(s.position);scene.add(gl);
    refs.stones.push({x,z,mesh:s,taken:false});
  }
}
export function animateWorld(refs,t,dt){
  if(refs.animated.water){refs.animated.water.position.y=WATER_LEVEL+Math.sin(t*1.3)*.07;
    if(refs.animated.water.material.uniforms)refs.animated.water.material.uniforms.time.value=t}
  if(refs.grassTime)refs.grassTime.value=t;
  if(refs.animated.birds)for(const b of refs.animated.birds){
    const a=t*b.sp+b.ph;
    b.bird.position.set(b.cx+Math.cos(a)*b.rad,b.hgt+Math.sin(t*.9+b.off)*1.6,b.cz+Math.sin(a)*b.rad);
    b.bird.rotation.y=-a;
    const flap=Math.sin(t*9+b.off*3)*.65;
    b.bird.userData['w-1'].rotation.z=-.15-flap;b.bird.userData['w1'].rotation.z=.15+flap;
  }
  refs.lanterns.forEach((l,i)=>{l.material.emissiveIntensity=2.05+Math.sin(t*7+i*1.9)*.3});
  if(refs.animated.windmill)refs.animated.windmill.rotation.z+=dt*.55;
  if(refs.animated.crystal){refs.animated.crystal.rotation.y+=dt*.6;
    refs.animated.crystal.position.y=(refs.animated.crystalBaseY||groundHeight(112,-72)+8.2)+Math.sin(t*1.4)*.45}
  if(refs.animated.campfire){const f=refs.animated.campfire;
    f.scale.set(1+Math.sin(t*9)*.13,1+Math.sin(t*11.3)*.2,1+Math.cos(t*8)*.13);f.rotation.y+=dt*2.4}
  if(refs.animated.clouds)refs.animated.clouds.children.forEach((c,i)=>{c.position.x+=dt*(1.1+i%3*.35);
    if(c.position.x>290)c.position.x=-290});
  refs.shards.forEach((s,i)=>{if(!s.taken){s.mesh.rotation.y+=dt*2;
    s.mesh.position.y=groundHeight(s.x,s.z)+2.2+Math.sin(t*2+i)*.35}});
  refs.stones.forEach((s,i)=>{if(!s.taken){s.mesh.rotation.y+=dt*1.6;
    s.mesh.position.y=groundHeight(s.x,s.z)+1.7+Math.sin(t*2.2+i)*.25}});
  refs.beacons.forEach((b,i)=>{if(b.lit){b.flame.scale.set(1+Math.sin(t*9+i)*.14,1+Math.sin(t*11+i)*.2,1);
    b.flame.rotation.y+=dt*3;
    if(b.inner){b.inner.material.opacity=.95;b.inner.scale.set(1,1+Math.sin(t*13+i)*.22,1)}}});
}
