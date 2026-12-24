const {driver,dash}=assets;
const screen=document.querySelector('canvas'),c=screen.getContext('2d',{alpha:false});
const wind=new Path2D('M 475 282 Q 446 220 508 203 C 650 148 981 136 1161 165 L 1160 196 Q 1115 194 1086 197 Q1065 201 1067 232 Q1066 261 1087 263 L1179 270 1180 275 1198 276 1200 270 1274 272 Q1294 271 1290 239 Q1289 212 1272 209 Q1227 200 1175 197 L1178 166 C1296 179 1437 208 1493 241 Q1512 253 1499 274 Q1456 377 1404 456 L1397 459 1397 451 1348 440 1305 437 1297 432 1263 430 1154 445 1100 456 1077 465 929 475 1074 454 1073 449 1026 447 971 449 939 448 766 489 561 521 Q509 410 475 282Z');
const left=new Path2D('M-3 124 Q42 95 129 78 Q212 147 312 269 Q290 279 321 303 L336 294 431 482 427 502 409 502 Q398 456 345 457 C269 458 278 591 360 575 Q397 568 407 526 L421 526 407 586 Q153 670 -4 778Z');
const right=new Path2D('M1675 230 L1675 502 1513 479 1503 443 1514 441 C1537 499 1602 460 1583 409 C1570 370 1519 377 1508 422 L1499 424 1496 416 1574 289 Q1584 268 1607 260Z');
const tint=new Path2D('M442 292 C780 198 1228 210 1512 292 L1517 111 425 110Z');
// Cache the cutouts once, with extra samples for rotated edges on high-DPI screens.
const cabinScale=screen.clientWidth*devicePixelRatio>=1500?2:1;
function tmp(w,h){
 const x=document.createElement('canvas');
 x.width=w*cabinScale;x.height=h*cabinScale;
 const ctx=x.getContext('2d');ctx.scale(cabinScale,cabinScale);
 ctx.imageSmoothingQuality='high';
 return ctx
}
const frame=tmp(1672,941);
frame.drawImage(dash,0,0,1672,941);
for(let cut of [wind,left,right]){
 frame.save();frame.clip(cut);frame.clearRect(0,0,1672,941);
 if(cut===wind){
 frame.save();frame.clip(tint);frame.fillStyle='rgba(12,191,197,.45)';frame.fillRect(400,130,1150,172);
 frame.fillStyle='rgba(0,28,40,.53)';
 for(let i=0;i<4;i++){let x=i*56+454;frame.fill(new Path2D('M'+x+' 294 l100 -155 h32 l-100 155Z'))}
 frame.restore();
 let glaze=frame.createLinearGradient(0,135,0,251);
 glaze.addColorStop(0,'rgba(77,122,134,.36)');glaze.addColorStop(.51,'rgba(74,162,165,.14)');glaze.addColorStop(1,'rgba(0,0,0,0)');
 frame.fillStyle=glaze;frame.fillRect(400,135,1200,155);
 }else{frame.fillStyle='rgba(31,56,71,.09)';frame.fillRect(0,0,1672,941)}
 for(let i=0;i<11500;i++){
 let x=random()*1672,y=100+random()*580;
 if(y>225&&abs(x-963)<399&&random()>.05)continue;
 frame.fillStyle=random()>.36?'rgba(26,41,52,.21)':'rgba(250,255,255,.55)';
 let k=random()**3*1.6;frame.fillRect(x,y,k,k*1.16)
 }
 frame.restore()
}
const lhand=new Path2D('M495 698 Q497 680 535 665 Q565 647 566 621 Q572 586 612 562 Q627 557 636 546 Q648 537 662 548 Q642 555 648 580 Q663 596 694 576 Q709 580 697 603 L678 618 Q659 656 627 673 L604 706 Q606 737 587 753 L544 750Z');
const rhand=new Path2D('M989 674 Q1016 674 1033 713 L1045 767 Q1051 780 1080 790 L1098 813 Q1052 843 1011 875 Q994 842 985 807 L958 779 Q943 752 933 725 Q927 701 943 698 Q969 727 994 700 Q1003 686 989 674Z');
const lsleeve=new Path2D('M245 942 Q259 901 304 879 L467 726 Q518 657 577 714 L588 747 523 944Z');
const rsleeve=new Path2D('M1046 943 L1011 871 Q1019 798 1092 808 L1296 943Z');
const hub=new Path2D('M630 634 L699 657 Q728 679 753 655 Q817 611 866 679 Q875 694 948 702 L935 745 877 730 Q861 725 845 747 Q807 771 806 785 L801 853 766 850 771 787 Q774 768 751 754 L723 717 Q717 700 687 695 L628 682Z');
function part(p,x,y,w,h){
 let buf=tmp(w,h);buf.translate(-x,-y);buf.clip(p);buf.drawImage(driver,0,0);
 return ()=>c.drawImage(buf.canvas,x,y,w,h)
}
const hands=[part(lhand,485,532,230,227),part(rhand,920,668,189,220)],sleeves=[part(lsleeve,238,676,358,268),part(rsleeve,1004,800,308,144)],spokes=part(hub,620,630,341,231);
let rim=tmp(420,420);rim.translate(-585,-484);
rim.beginPath();rim.ellipse(795,694,194.5,193,0,0,TAU);rim.ellipse(795,694,156.5,154,0,0,TAU);rim.clip('evenodd');
rim.fillStyle='#101116';rim.fillRect(585,484,420,420);
for(let [start,end] of [[-2.31,-.15],[.64,2.77]]){
 rim.save();rim.beginPath();rim.moveTo(795,694);rim.arc(795,694,201,start,end);rim.closePath();rim.clip();rim.drawImage(driver,0,0);rim.restore()
}
let ringShade=rim.createRadialGradient(795,694,154,795,694,194);
for(let [u,k] of [[0,.5],[.28,0],[.85,.04],[1,.46]])ringShade.addColorStop(u,'rgba(0,0,0,'+k+')');
rim.fillStyle=ringShade;rim.fillRect(585,484,420,420);
const ease=t=>{t=clip(t,0,1);return t*t*(3-2*t)};
const knobXY=g=>g<0?[1246,770]:[1218+(Math.ceil(g/2)-2)*23,g%2?719:767];
function leverPose(){
 const t=.62-r.shiftTime, reach=r.shiftTime?min(ease(t/.236),ease(r.shiftTime/.246)):0;
 let [x,y]=knobXY(r.gear);
 if(r.shiftTime){
   let [ax,ay]=knobXY(r.shiftFrom),[bx,by]=knobXY(r.shiftTo);
   x=mix(ax,bx,ease((t-.24)/.102));y=mix(mix(ay,744,ease((t-.18)/.095)),by,ease((t-.292)/.094));
 }
 return {reach,x,y,t}
}
function gearbox(){
 const {x,y}=leverPose();
 c.save();
 // shadowed aperture behind the knob
 let plate=c.createLinearGradient(1185,714,1204,802);
 plate.addColorStop(0,'#1b1b20');plate.addColorStop(.4,'#191b22');plate.addColorStop(.86,'#22252c');plate.addColorStop(1,'#111218');
 c.fillStyle=plate;c.fill(new Path2D('M1193 726 L1235 721 1258 795 1199 803Z'));
 c.strokeStyle='#30323a';c.lineWidth=1;c.beginPath();c.moveTo(1195,734);c.lineTo(1237,728);c.stroke();
 c.translate(1215,811);
 let a=Math.atan2(x-1215,811-y);
 c.rotate(a);
 let length=hypot(x-1215,811-y);
 const shaft=c.createLinearGradient(-12,0,12,0);
 ['#050509','#1a1b21','#33343b','#101115','#020307'].forEach((col,i)=>shaft.addColorStop(i*.25,col));
 c.fillStyle=shaft;c.fillRect(-10,-length,20,length+1);
 c.fillStyle='#07080b';c.fillRect(-11,-length+21,22,6);
 c.restore();
 c.save();c.translate(x,y);
 c.shadowBlur=10;c.shadowOffsetX=4;c.shadowOffsetY=6;c.shadowColor='rgba(0,0,0,.62)';
 c.beginPath();c.ellipse(0,0,20.2,21.6,0,0,TAU);c.clip();c.drawImage(dash,1197,728,42,45,-21,-22,42,45);
 c.restore()
}
function wheel(){
 const th=r.wheel;
 c.save();c.translate(795,694);c.rotate(th);c.translate(-795,-694);c.fillStyle='#16171b';c.beginPath();c.ellipse(638,570,25,12,-.86,0,TAU);c.fill();c.restore();
 c.save();c.translate(795,694);c.rotate(th);c.translate(-795,-694);spokes();c.drawImage(rim.canvas,585,484,420,420);
 c.fillStyle='#1b1b20';c.fill(new Path2D('M923 698 L947 703 941 728 920 721Z'));c.restore();
 for(let side of [0,1]){
 let [x,y,ex,ey]=side?[1050,828,1232,1036]:[542,707,340,1010];
 let u=x-795,v=y-694;
 let ax=795+u*cos(th)-v*sin(th),ay=694+u*sin(th)+v*cos(th);
 let reach=0,rotHand=th,scaleHand=1;
 if(side){
  const shift=leverPose();
  const grab=(1-shift.reach)*r.brakeHand;
  reach=shift.reach+grab;
  let hx=795+(shift.x-795)/1.12,hy=694+(shift.y-696)/1.12;
  let handX=795+(1295+28*r.brakeHand-795)/1.12,handY=694+(611+12*r.brakeHand-696)/1.12;
  let u=(shift.reach*hx+grab*handX)/max(.0001,reach),v=(shift.reach*hy+grab*handY)/max(.0001,reach);
  rotHand=mix(th,.46,shift.reach)+grab*(.72-th);
  scaleHand=1-.16*reach;
  let tx=u+scaleHand*(77*cos(rotHand)-132*sin(rotHand));
  let ty=v+scaleHand*(77*sin(rotHand)+132*cos(rotHand));
  ax=mix(ax,tx,reach)+sin(PI*reach)*22;ay=mix(ay,ty,reach)-sin(PI*reach)*31;
  ex+=reach*42;ey+=reach*23
 }
 let q=Math.atan2(ey-y,ex-x),rot=wrap(Math.atan2(ey-ay,ex-ax)-q);
 let len=hypot(ex-ax,ey-ay)/hypot(ex-x,ey-y);
 c.save();c.translate(ax,ay);c.rotate(rot);
 c.rotate(q);c.scale(clip(len,.63,1.66)*1.13,scaleHand);c.rotate(-q);c.translate(-x,-y);
 sleeves[side]();c.restore();
 c.save();c.translate(ax,ay);c.rotate(rotHand);c.scale(scaleHand,scaleHand);c.translate(-x,-y);
 if(side&&reach>.05){
  c.save();c.globalAlpha=ease((reach-.34)*1.6);c.fillStyle='#262327';c.beginPath();c.ellipse(972,703,38,21,-.19,0,TAU);c.fill();
  c.save();c.beginPath();c.ellipse(970,700,34,19,-.25,0,TAU);c.clip();c.drawImage(driver,968,726,48,36,935,679,78,43);c.restore();
  c.strokeStyle='#302b2d';c.lineWidth=2;c.beginPath();c.moveTo(943,703);c.quadraticCurveTo(951,687,976,689);c.stroke();c.restore()
 }
 hands[side]();c.restore();
 }}
function reflect(path,x,y,w,h,src,sw){
 c.save();c.clip(path);c.translate(x+w,y);c.scale(-1,1);
 c.drawImage(canvas3,src*mw/400,outH,sw*mw/400,mh,0,0,w,h);
 c.fillStyle='rgba(62,83,100,.18)';c.fillRect(0,0,w,h);
 if(r.spray>.02){
 c.globalAlpha=min(.89,r.spray);
 for(let j=0;j<7;j++){
 let t=(j*.618+r.distance*.085)%1,q=w*(.5+.35*sin(j*13.2)+.32*r.slip),v=h*(1.15-.48*t),size=w*(.19+.44*t);
 let puff=c.createRadialGradient(q,v,0,q,v,size);puff.addColorStop(0,'rgba(250,252,255,'+(.87*(1-t))+')');puff.addColorStop(1,'rgba(234,242,255,0)');
 c.fillStyle=puff;c.fillRect(0,0,w,h)
 }}
 c.fillStyle='rgba(40,57,79,.04)';c.fillRect(0,0,w,h);c.restore()
}
function oval(x,y,w,h){let p=new Path2D();p.ellipse(x,y,w,h,0,0,TAU);return p}
const rearview=new Path2D('M1075 231 Q1076 203 1093 204 Q1185 201 1265 215 Q1284 218 1281 253 Q1281 265 1269 264 L1091 256 Q1073 255 1075 231');
// Keep the gauge scale fixed behind the moving needle and wheel.
const rpmAngle=rpm=>-2.39+4.8*clip(rpm/8500,0,1);
function dialPosition(ctx){ctx.translate(790,585);ctx.scale(1.13,1.13)}
function tachometer(ctx){
 ctx.save();dialPosition(ctx);
 const face=ctx.createRadialGradient(-4,-13,1,0,0,31);
 face.addColorStop(0,'#1d2027');face.addColorStop(1,'#0c0d12');
 ctx.fillStyle=face;ctx.beginPath();ctx.arc(0,0,29,0,TAU);ctx.fill();
 ctx.strokeStyle='#373940';ctx.lineWidth=.65;ctx.stroke();
 ctx.font='600 5.3px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let i=0;i<=42;i++){
  const a=rpmAngle(200*i),major=i%5===0;
  ctx.fillStyle=i>=36?'#fe6642':major?'#e1e2db':'#939799';
  ctx.save();ctx.rotate(a);
  ctx.fillRect(major?-.55:-.28,-26.5,major?1.1:.56,major?4.1:2.1);
  ctx.restore();
  if(major)ctx.fillText(i/5,19*sin(a),-19*cos(a))
 }
 ctx.font='bold 3.8px Arial';ctx.fillStyle='#aaacae';ctx.fillText('×1000',0,10);
 ctx.restore()
}
tachometer(frame);
function instruments(){
 c.save();dialPosition(c);c.rotate(rpmAngle(r.rpm));
 c.fillStyle='#ff4826';c.beginPath();c.moveTo(-.5,-25);c.lineTo(.5,-25);
 c.lineTo(1.3,5);c.lineTo(-1.3,5);c.closePath();c.fill();
 c.fillStyle='#23252a';c.beginPath();c.arc(0,0,3.8,0,TAU);c.fill();
 c.strokeStyle='#54555a';c.lineWidth=.7;c.stroke();c.restore()
}
function cabin(){
 let bob=(r.shake*8+abs(r.v)*.036)*sin(r.clock*53);
 c.save();c.translate(814+clip(r.look*178,-142,142)+2*sin(r.clock*2),453+bob+8*r.braking+2.7*sin(r.distance*.37));c.rotate(r.lean*.091+.025+.0022*sin(r.distance*.26));c.scale(1.265,1.29);c.translate(-836,-470);
 c.drawImage(frame.canvas,0,0,1672,941);
 if(r.damage>.15){
 c.save();c.clip(wind);let n=Math.floor((r.damage-.13)*12);
 for(let j=0;j<n;j++){
 let x=j%2?1320:632,y=438-13*j;
 c.strokeStyle='rgba(233,245,255,.77)';c.lineWidth=.8;
 for(let a=0;a<6;a++){
 c.beginPath();c.moveTo(x,y);let u=x,v=y;
 for(let t=0;t<6;t++){u+=cos(a*1.04+j+.44*sin(17*t+a))*10;v+=sin(a*1.04+j+.4*sin(27*t+a))*9;c.lineTo(u,v)}
 c.stroke()
 }}
 c.restore()
 }
 
 c.save();c.beginPath();c.moveTo(405,589);c.lineTo(545,557);c.lineTo(570,517);c.lineTo(808,484);c.lineTo(1210,464);c.lineTo(1410,465);c.lineTo(1650,527);c.lineTo(1650,938);c.lineTo(100,935);c.lineTo(120,741);c.closePath();c.clip();c.fillStyle='rgba(0,3,7,.25)';c.fillRect(0,0,1672,941);c.restore();
 reflect(rearview,1073,200,211,69,34,332);
 reflect(oval(347,517,46,52),299,462,97,111,292,106);
 reflect(oval(1550,426,28,39),1521,386,59,80,2,85);
 instruments();
 c.save();c.translate(1145,604);c.rotate(-.128);
 c.fillStyle='#0a0b0e';c.fillRect(-54,-25,106,49);c.translate(69,-19);c.scale(1.1,1.1);
 c.fillStyle='#111216';c.strokeStyle='#2d2e31';c.lineWidth=1;c.beginPath();c.roundRect(-67,-35,134,69,6);c.fill();c.stroke();
 c.fillStyle='#050608';c.fillRect(-56,-27,112,54);
 for(let xx of [-61,61])for(let yy of [-29,28]){c.beginPath();c.arc(xx,yy,1.8,0,TAU);c.fillStyle='#4b4c50';c.fill()}
 
 c.transform(1,0,-.11,1,0,0);
 for(let i=0;i<32;i++){
 let k=i<r.rpm/248;c.fillStyle=k?'#ff643c':'#491917';c.shadowColor='#ff3411';c.shadowBlur=k?7:0;c.fillRect(-51+i*3.2,-23,2.52,8)
 }
 c.shadowBlur=2.5;c.shadowColor='#ffb079';c.fillStyle='#ffebd4';if(r.gear>0){c.font='bold 12px Helvetica Neue,Arial';c.fillText(r.manual?'M':'A',-51,3)}
 c.font='italic 500 35px Helvetica Neue, Arial';c.fillText(r.gear<0?'R':r.gear,-41,18);c.font='600 22px Helvetica Neue, Arial';c.textAlign='right';c.fillText(Math.round(abs(r.v)*3.6),21,14);c.font='bold 12px Arial';c.fillText('km/h',53,12);c.restore();
 if(r.brakeHand>.003){
   c.save();c.beginPath();c.moveTo(1273,570);c.lineTo(1300,570);c.lineTo(1343,775);c.lineTo(1306,768);c.closePath();c.clip();
   c.drawImage(dash,1360,570,70,205,1273,570,70,205);c.restore();
   c.save();c.translate(1328,765);c.rotate(.19*r.brakeHand);c.translate(-1328,-765);
   c.beginPath();c.moveTo(1276,577);c.lineTo(1301,574);c.lineTo(1339,762);c.lineTo(1312,766);c.closePath();c.clip();c.drawImage(dash,0,0);c.restore()
 }
 gearbox();
 c.save();c.translate(795,696);c.scale(1.12,1.12);c.translate(-795,-694);wheel();c.restore();
 let light=sin(r.x*.59+r.z*.28)+.6*sin(r.x*.31+r.z*.23)+.55*cos(r.x*.25-r.z*.35);
 let beam=c.createLinearGradient(255,693,1288,470);
 beam.addColorStop(0,'rgba(6,15,26,'+clip(.145-light*.096,0,.32)+')');
 beam.addColorStop(.64,'rgba(19,31,44,.022)');beam.addColorStop(1,'rgba(3,10,20,'+clip(.122+light*.075,0,.28)+')');
 c.fillStyle=beam;c.beginPath();c.moveTo(52,753);c.lineTo(420,583);c.lineTo(570,525);c.lineTo(780,495);c.lineTo(1100,471);c.lineTo(1570,488);c.lineTo(1672,941);c.lineTo(0,941);c.fill();
 // Soft, moving forest light across the rim, gloves and dash.
 const wash=c.createLinearGradient(360,705,1150,480),f=.5+.5*sin(r.x*.31+r.z*.23);
 const sun=clip((light+.18)*.084,0,.145);
 wash.addColorStop(0,'rgba(148,185,225,0)');
 wash.addColorStop(.31+f*.23,'rgba(255,230,191,'+sun+')');
 wash.addColorStop(1,'rgba(215,230,255,0)');
 c.save();c.globalCompositeOperation='screen';c.fillStyle=wash;
 c.beginPath();c.moveTo(112,755);c.lineTo(521,537);c.lineTo(970,480);c.lineTo(1350,469);c.lineTo(1610,592);c.lineTo(1672,940);c.lineTo(62,940);c.fill();c.restore();
 c.restore()
}
