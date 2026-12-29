// Canvas maps drawn from the same heightfield and landmark list as the 3D
// world, so the map always matches the land the player is crossing.
import {groundHeight,LANDMARKS,ROUTE,WORLD_R} from './world.js';

function paintLand(ctx,w,h){
  const img=ctx.createImageData(w,h);
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
    const x=(px/w*2-1)*WORLD_R,z=(py/h*2-1)*WORLD_R,hh=groundHeight(x,z),i=(py*w+px)*4;
    let r,g,b;
    if(hh<.8){r=62;g=150;b=178}else if(hh<2){r=217;g=189;b=130}
    else if(hh<9){r=111;g=166;b=83}else if(hh<16){r=150;g=158;b=82}
    else if(hh<27){r=139;g=119;b=96}else{r=242;g=234;b=216}
    img.data[i]=r;img.data[i+1]=g;img.data[i+2]=b;img.data[i+3]=255;
  }
  const off=document.createElement('canvas');off.width=w;off.height=h;
  off.getContext('2d').putImageData(img,0,0);return off;
}
let landCache=null;
export function drawMap(canvas,player,objective,discovered,big=false,stag=null){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  if(!landCache)landCache=paintLand(ctx,220,220);
  ctx.clearRect(0,0,w,h);ctx.drawImage(landCache,0,0,w,h);
  const X=x=>(x/WORLD_R*.5+.5)*w, Y=z=>(z/WORLD_R*.5+.5)*h;
  // Pilgrim Road.
  ctx.strokeStyle='#e8cf9a';ctx.lineWidth=big?5:3;ctx.lineCap='round';ctx.beginPath();
  ROUTE.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Y(z)):ctx.moveTo(X(x),Y(z)));ctx.stroke();
  ctx.strokeStyle='rgba(146,104,52,.75)';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);
  // Route to the current objective.
  if(objective){ctx.strokeStyle='#ff8c1a';ctx.lineWidth=big?3:2;ctx.setLineDash([7,6]);
    ctx.beginPath();ctx.moveTo(X(player.x),Y(player.z));ctx.lineTo(X(objective.x),Y(objective.z));ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#ff8c1a';ctx.font=`bold ${big?24:17}px system-ui`;ctx.textAlign='center';
    ctx.fillText('◆',X(objective.x),Y(objective.z)+6);}
  for(const l of LANDMARKS){
    const seen=discovered.has(l.id);
    ctx.fillStyle=seen?'#fff3d6':'rgba(255,243,214,.45)';
    ctx.beginPath();ctx.arc(X(l.x),Y(l.z),big?6:4,0,7);ctx.fill();
    ctx.strokeStyle='#6b4a26';ctx.lineWidth=1.5;ctx.stroke();
    if(big){ctx.fillStyle='#43331f';ctx.font='bold 15px Georgia';ctx.textAlign='center';
      ctx.fillText(`${l.icon} ${l.name}`,X(l.x),Y(l.z)-11)}
  }
  // The stag is a usable route tool, so show where it is waiting.
  if(stag){ctx.fillStyle='#fff8e8';ctx.strokeStyle='#5a3a24';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(X(stag.x),Y(stag.z),big?7:5,0,7);ctx.fill();ctx.stroke();
    ctx.font=`${big?15:11}px system-ui`;ctx.textAlign='center';ctx.fillText('🦌',X(stag.x),Y(stag.z)+(big?5:4))}
  // Player arrow.
  ctx.save();ctx.translate(X(player.x),Y(player.z));ctx.rotate(Math.PI-player.heading);
  ctx.fillStyle='#c22f2f';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(0,big?-13:-10);ctx.lineTo(big?8:6,big?10:8);ctx.lineTo(0,big?5:4);ctx.lineTo(big?-8:-6,big?10:8);
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.fillStyle='#43331f';ctx.font=`bold ${big?17:12}px system-ui`;ctx.textAlign='center';
  ctx.fillText('N',w/2,big?24:17);
}
