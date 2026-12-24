const {sin,cos,abs,min,max,PI,exp,sign,hypot}=Math,TAU=PI*2;
const clip=(x,l,h)=>max(l,min(x,h)),mix=(a,b,u)=>a+(b-a)*u,wrap=x=>Math.atan2(sin(x),cos(x)),follow=(a,b,t)=>mix(a,b,1-exp(-t));
let seed=13119;
function random(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
const path=[];
let px=0,pz=0,a0=0;
for(let half=0;half<2;half++){
 for(let [len,rad] of [[23,0],[83,-1.27],[18,0],[124,1.96],[33,0],[74,-1.12],[19,0],[169,2.77],[50,0],[96,-1.32],[26,0],[127,PI-1.02],[42,0]]){
  for(let i=0;i<len;i++){
   let k=rad/(len-8)*min(1,(i+.5)/8,(len-i-.5)/8);
   path.push({x:px,z:pz,a:a0,k});px+=sin(a0+k*.5);pz-=cos(a0+k*.5);a0+=k;
  }
 }
}
const N=path.length,at=i=>path[(i%N+N)%N],width=i=>6.45+1.10*Math.pow(sin(3*TAU*i/N),6);
// Smooth road elevation, local surface conditions and camber.
const elevation=s=>3.6*sin(s*TAU*3/N)+.87*sin(s*TAU*8/N+.64)+.22*sin(s*TAU*17/N);
const grade=s=>(elevation(s+2)-elevation(s-2))*.25;
function along(r){let p=at(r.i);return r.i+sin(p.a)*(r.x-p.x)-cos(p.a)*(r.z-p.z)}
function coord(i,d=0,y=0){let p=at(i);return [p.x+d*cos(p.a),y+elevation(i),p.z+d*sin(p.a)]}
function locate(r){
 let best=Infinity,idx=r.i;
 for(let j=r.i-5;j<=r.i+5;j++){
 let p=at(j),d=(p.x-r.x)**2+(p.z-r.z)**2;
 if(d<best){idx=j;best=d}
 }
 r.i=(idx+N)%N;let p=at(idx);
 r.d=(r.x-p.x)*cos(p.a)+(r.z-p.z)*sin(p.a);
 return p
}
function fresh(i=0,reverse=false){
 const p=at(i);return {x:p.x,z:p.z,i,d:0,heading:p.a+(reverse?PI:0),v:0,slip:0,wheel:0,steer:0,yaw:0,shake:0,clock:0,gear:1,rpm:1000,score:0,chain:0,combo:1,held:0,last:0,cool:0,hit:0,paid:0,land:0,angle:0,braking:0,distance:0,drift:false,surface:0,edgeSnow:0,damage:0,blow:0,contact:0,side:0,shift:0,brakeHand:0,shiftTime:0,shiftFrom:1,shiftTo:1,down:false,lock:0,pull:0,flick:0,trigger:0,hbTime:0,loose:0,gripTime:0,look:0,lean:0,roll:0,steerRate:0,spray:0,lap:0,progress:0,body:p.a+(reverse?PI:0),u:0,w:0,omega:0,ax:0,ay:0,pedal:0,stop:0,spin:0,driveSlip:0,load:0,boost:0,rotSpeed:0,transferTime:0,launch:0,slideTime:0,bestSlide:0,links:0,peakLinks:0,fuel:0,rack:0,ty:[0,0,0,0]}
}
// Body axes: forward u, right w. Yaw positive clockwise. Force in N, distance in m.
const mass=1290,Iz=1580,A=1.14,B=1.44,L=A+B,H=.51,halfTrack=.77,G=9.81;
function tireGrip(i,d){
 const ice=clip(1.4*sin(i*TAU*9/N-.44)+.65*cos(i*TAU*29/N+.37*d)-.48,0,1);
 const shoulder=clip((abs(d)-width(Math.round(i))+.87)/.97,0,1);
 return [1.055-.199*ice-.31*shoulder,ice,shoulder]
}
function chassis(r,h,b){
 let turn=+!!b.ArrowRight-!!b.ArrowLeft,gas=!!b.ArrowUp&&!b.ArrowDown,brake=!!b.ArrowDown,hand=!!b.Space;
 if(hand&&!r.wasHand){r.hbTime=.36;r.gripTime=0}
 r.wasHand=hand;r.hbTime=max(0,r.hbTime-h);
 // Modulate pressure after the initial lock if the player keeps both pedals down.
 let driftKey=(hand||r.hbTime>0)&&r.u>4;
 // A short tap must survive uneven rendering intervals. Opposite lock cancels it immediately.
 if((r.hbTime>.25||hand)&&turn&&r.u>5&&r.trigger!==turn){
  r.trigger=turn;r.flick=(r.sport?.33:.56)*clip((r.u-5)/8,0,1)
 }
 if(turn&&turn!==r.trigger)r.flick=0;
 if(r.flick>0&&gas&&!turn)turn=r.trigger;
 r.flick=max(0,r.flick-h);
 if(!r.flick&&!driftKey)r.trigger=0;
 let squeeze=hand||driftKey?1:0;
 if(driftKey){
   const initial=clip((r.hbTime-.025)/.1,0,1);
   squeeze=mix(gas?.17:1,1,initial)*clip((.58-abs(r.slip))/.25,0,1);
 }
 r.pull=follow(r.pull,squeeze,h*(hand||driftKey?32:10));
 r.brakeHand=follow(r.brakeHand,+(hand||driftKey),h*(hand||driftKey?15:10));
 let kick=driftKey?1:0;
 if(driftKey&&abs(turn))r.gripTime=.78;
 r.gripTime=max(0,r.gripTime-h);
 let breakaway=clip((r.u-4)/4,0,1)*max(kick,r.gripTime/.78);
 r.loose=follow(r.loose,breakaway,h*(breakaway>r.loose?24:5));
 let {u,w,omega}=r,V=hypot(u,w),beta=-Math.atan2(w,max(2,u)),v=max(u,3),station=along(r),road=at(r.i);
 let low=clip((u-2)/4,0,1),tarmac=0,snow=0;
 r.steer=follow(r.steer,turn,h*(turn?11:12));
 r.pedal=follow(r.pedal,+gas,h*(gas?8:15));r.stop=follow(r.stop,+brake,h*15);
 // Retain rear wheel speed between inputs. Rear grip progressively returns on lift.
 let sideways=clip((abs(beta)-.105)/.24,0,1);
 let cross=turn*beta<-.135;
 if(!r.rally&&cross&&V>10&&gas)r.transferTime=.67;
 r.transferTime=max(0,r.transferTime-h);
 let sustain=r.rally?0:clip((V-7)/7,0,1)*max(sideways,r.transferTime>0?.89:0,r.loose);
 r.driveSlip=follow(r.driveSlip,sustain*r.pedal,h*(sustain*r.pedal>r.driveSlip?7:2.9));
 let reverse=brake&&u<.22&&abs(w)<.6&&!hand,braking=reverse?0:r.stop;
 let torque=clip(1.01-.22*((r.rpm-4470)/3230)**2,.66,1);
 let propulsion=r.pedal*[0,9400,7650,6140,4770,3900][max(1,r.gear)]*torque*(1-.23*r.damage)*(r.shift>.025?.14:1);
 if(r.manual&&r.gear>0){
   const ratio=V*3.6/[1,39,60,81,111,150][r.gear];
   propulsion*=1-clip((ratio-1.05)*20,0,1);
   propulsion-=min(2800,max(0,ratio-1.085)*35000)
 }
 if(!r.rally)propulsion*=.93+.09*r.boost;
 let powerSlide=r.driveSlip;
 let traction=clip((V-16)/5,0,1)*clip(abs(r.steer)+abs(beta)*2.8,0,1);
 let limiter=clip((V-(r.rally?20.5:18.9))*.28,0,1);
 if(r.sport)limiter=0;
 let tc=clip((V-(r.rally?25:23))*.30,0,1);
 if(r.sport)tc=0;
 propulsion*=1-(r.sport?.12:.32)*traction;
 propulsion*=1-.78*max(limiter*traction,tc);
 r.fuel=follow(r.fuel,r.pedal*(1-.5*max(limiter*traction,tc)),h*12);
 let engineDrag=clip(u/4,0,1)*(1-r.pedal)*min(1750,.24*r.rpm);
 // With reverse released the short gear provides strong overrun braking, even downhill.
 let reverseDrag=brake||gas?0:clip(-u*1.6,0,1)*3780;
 let power=propulsion-engineDrag-(reverse?4200*r.stop:0)+reverseDrag;
 let transfer=clip(r.ax*H/L,-2,2);
 let roll=clip(r.ay*H/(2*halfTrack),-3.5,3.5);
 let rot=wrap(r.body-road.a),frontFx=0,frontY=0,rearFx=0,rearY=0,twist=0,wheelspin=0;
 // Assisted mode only. Reduce wheelspin when the car is running wide
 // under power, or add a little when cutting too far inside. Never steer or
 // initiate a slide for the player. Sport mode leaves the diff unassisted.
 let regulation=0;
 if(!r.sport&&!r.rally&&turn&&gas){
   let lateral=sin(wrap(r.heading-road.a))*V;
   let margin=(r.d+1.15*lateral)*turn;
   regulation=clip(margin*.043,-.19,.15)*clip((abs(beta)-.19)/.25,0,1);
 }
 let driven=clip(abs(r.steer)*1.45,0,1)*low,split=r.rally?.48:.37-.16*driven;
 let brakingForce=braking*14600*clip(u*2.7,0,1)+limiter*traction*max(0,V-20)*700;
 // Combined longitudinal and cornering slip, load sensitivity and transient relaxation.
 for(let j=0;j<4;j++){
  const front=j<2,x=front?A:-B,y=(j%2?1:-1)*halfTrack;
  let [mu,ice,edge]=tireGrip(station+x*cos(rot)-y*sin(rot),r.d+y*cos(rot)+x*sin(rot));
  tarmac+=ice*.25;snow+=edge*.25;
  let normal=max(390,mass*((front?G*B/L-transfer:G*A/L+transfer)*.5-sign(y)*roll*(front?.56:.44)));
  let cap=mu*normal*clip(1.05-.05*normal/3200,.9,1.05);
  let angle=front?r.rack:0,dx=u-y*omega,dy=w+x*omega,vy=dy*cos(angle)-dx*sin(angle),vx=dx*cos(angle)+dy*sin(angle);
  let requested=.5*((front?split:1-split)*power-(front?.63:.37)*brakingForce);
  if(!front){
   if(V<4&&hand)requested-=clip(vx,-1,1)*5200;
   else if(r.pull>0)requested=mix(requested,-clip(vx,-1,1)*cap*(gas?.64:.91),r.pull);
  }
  let slipAng=Math.atan2(-vy,max(3.1,abs(vx))),rate=clip((abs(slipAng)-.13)/.37,0,1);
  let fx=clip(requested,-cap*.97,cap*(front?.91:(r.rally?.73:.89)));
  if(!front)wheelspin+=max(0,requested-fx)/max(1000,cap)*.5;
  let limit=Math.sqrt(max(0,cap*cap-fx*fx))*(1-.105*rate);
  if(!front)limit*=1-(.38+regulation)*powerSlide;
  
  let fy=limit*Math.tanh((front?11:12.4)*slipAng)*(front?1:(1-.87*r.pull)*(1-.22*r.loose));

  r.ty[j]=follow(r.ty[j],fy,h*(26+V*1.72));
  fy=clip(r.ty[j],-limit,limit);
  let fxB=fx*cos(angle)-fy*sin(angle),fyB=fy*cos(angle)+fx*sin(angle);
  twist-=y*fxB;
  if(front){frontFx+=fxB;frontY+=fyB}else{rearFx+=fxB;rearY+=fyB}
 }
 let X=frontFx+rearFx-u*abs(u)*.86-(215+snow*2520+r.damage*600)*clip(u*1.8,-1,1)-mass*G*grade(station)*cos(rot);
 let Y=frontY+rearY;
 let mZ=A*frontY-B*rearY+twist;
 let yawAcc=mZ/Iz;
 // Keyboard rack servo: use measured rear force to countersteer. No track centre or waypoint feeds steering.
 let grip=1.055-tarmac*.199-snow*.31;
 let limitRate=grip*G/max(v,5);
 let demand=r.steer*min(v*(.021+.02*clip((10-u)/4,0,1)),limitRate*1.09);
 if(!r.rally&&gas)demand*=mix(.76,1,clip((V-13)/5,0,1));
 let gain=r.rally?.33:1.28+.18*powerSlide;
 let entry=mix(gain*r.pedal,1.70,r.loose)*low*r.steer;
 let stabilise=beta*mix(r.rally?2.55:2.12,2.29,r.loose);
 if(beta*r.steer<0)entry*=r.sport?.72:.58;
 if(!r.rally&&gas&&!turn)stabilise*=1-.64*powerSlide;
 if(!r.rally&&turn&&r.transferTime>0&&turn*beta>0)entry*=1.08;
 if(abs(beta)>.72)stabilise+=sign(beta)*(abs(beta)-.72)*6;
 let requestedYaw=demand+entry-stabilise;
 let servo=clip(10.5*(requestedYaw-omega)-.08*yawAcc,-6.8,6.8);
 let needed=(B*rearY-twist+Iz*servo)/A;
 let centre=Math.atan2(w+A*omega,v);
 let assist=centre+clip(needed/(grip*mass*G*B/L)*.133,-.22,.22);
 let park=r.steer*.42;
 // Sport leaves the last part of the catch to the driver and removes the speed governor.
 let physical=r.steer*(.12+.26/(1+.012*u*u));
 let angle=mix(park,r.sport?mix(assist,physical,beta*r.steer<0?.035:.105):assist,low);
 r.rack=follow(r.rack,clip(angle,-.86,.86),h*35);
 r.ax=follow(r.ax,X/mass,h*10);r.ay=follow(r.ay,Y/mass,h*11);
 let nx=u+h*(X/mass+w*omega),ny=w+h*(Y/mass-u*omega);
 r.omega=clip(omega+yawAcc*h,-2.4,2.4);
 r.omega=mix(nx*Math.tan(r.rack)/L,r.omega,clip(V/3.5,0,1));
 if(V<3)ny=follow(ny,r.omega*B,17*h);
 if(!gas&&(!brake||hand)&&abs(nx)<.19)nx=0;
 r.u=clip(nx,-6.5,40);r.w=ny;
 r.body=wrap(r.body+r.omega*h);
 r.slip=r.u>0?-Math.atan2(ny,max(1,r.u)):0;
 r.heading=wrap(r.body-r.slip);r.v=(r.u<0?-1:1)*hypot(r.u,ny);
 r.yaw=follow(r.yaw,r.omega,h*10);
 r.surface=follow(r.surface,tarmac,h*10);r.edgeSnow=follow(r.edgeSnow,snow,h*12);
 r.spin=follow(r.spin,min(1,wheelspin),h*9);
 r.braking=clip(-r.ax/11,-1,1);
 r.distance+=abs(r.v)*h;
 r.x+=h*(r.u*sin(r.body)+ny*cos(r.body));r.z+=h*(-r.u*cos(r.body)+ny*sin(r.body));
}
function advance(r,h,b){
 let old=r.i,gas=b.ArrowUp&&!b.ArrowDown;
 r.clock+=h;r.hit=max(0,r.hit-h);r.land=max(0,r.land-h);
 for(let k=0;k<2;k++)chassis(r,h*.5,b);
 let m=abs(r.v),s=abs(r.slip),speed=clip((m-4)/12,0,1);
 let aim=1.02*Math.tanh(2.06*r.rack);
 let feedback=(.011*sin(r.distance*1.35)+.021*sin(r.distance*.56))*(.48+r.surface+r.edgeSnow)*speed;
 feedback+=r.driveSlip*(.045*sin(r.distance*.41)+.034*sin(r.distance*.73)+.041*(r.rotSpeed-.1));
 r.steerRate+=h*(223*(aim+feedback-r.wheel)-26*r.steerRate);
 r.wheel+=h*r.steerRate;
 r.camHeading=wrap((r.camHeading??r.heading)+wrap(r.heading-(r.camHeading??r.heading))*(1-exp(-h*7)));r.look=follow(r.look,r.slip,h*10);
 r.lean=follow(r.lean,r.yaw,h*8);
 r.roll=follow(r.roll,r.lean,h*6);
 r.spray=follow(r.spray,speed*(.09+.80*s+.74*r.edgeSnow+r.shake),h*5.6);
 r.blow*=exp(-h*7);r.contact=max(0,r.contact-h);
 let p=locate(r),edge=width(r.i)-.69;
 r.progress+=((r.i-old)+N*1.5)%N-N*.5;
 r.lap=max(r.lap,Math.floor(r.progress/N));
 r.shake*=exp(-h*5.2);
 if(abs(r.d)>edge){
 let side=sign(r.d),push=r.d-side*(edge-.06),rel=wrap(r.heading-p.a),toward=sin(rel)*side*sign(r.v);
 r.x-=push*cos(p.a);r.z-=push*sin(p.a);r.d-=push;
 if(toward>0){
 let impact=m*toward;
 let base=p.a+(cos(rel)<0?PI:0);
 r.heading=base-wrap(r.heading-base)*.28-side*.065*sign(r.v*cos(rel));
 r.v*=clip(.96-(r.rally?.063:.047)*impact,.22,.93);r.yaw*=.16;r.slip*=.4;r.body=wrap(r.heading+r.slip);r.u=r.v*cos(r.slip);r.w=-r.v*sin(r.slip);r.omega*=.25;r.ty.fill(0);
 r.shake=clip(impact*.12,.16,1);
 if(impact>2.5){
 if(!r.contact){r.side=side;r.blow=min(1,impact/10);r.damage=min(1,r.damage+(.063+impact*.019)*(side<0?1:.46));r.contact=.38}
 if(!r.rally&&r.chain>0&&impact<6.8){
   r.paid=Math.round(r.chain*.5);r.score+=r.paid;r.land=1;
  }
  r.hit=.85;r.combo=1;r.links=r.slideTime=r.held=r.last=r.cool=r.chain=0}
 }}
 r.angle=abs(r.slip)*180/PI;
 r.drift=r.v>8&&r.angle>=10&&r.hit===0;
 if(r.drift){
 let dir=sign(r.slip);
 if(dir!==r.last&&r.last&&r.slideTime>.22){r.links++;r.peakLinks=max(r.links,r.peakLinks);r.slideTime=0;r.combo=min(5,r.combo+.5);r.held=0}
 r.slideTime+=h;r.bestSlide=max(r.bestSlide,r.slideTime);
 
 r.last=dir;r.held+=h;r.cool=2.1;
 if(r.held>=2.4){r.combo=min(5,r.combo+.5);r.held=0}
 r.chain+=r.combo*h*r.v*(r.angle-6)*.36;r.land=0
 }else if(r.cool>0){
 r.cool-=h;
 if(r.cool<=0){r.paid=Math.round(r.chain);r.score+=r.paid;r.land=1.35;r.links=r.slideTime=r.held=r.last=r.chain=0;r.combo=1}
 }
 // The shifter travels into the gate at the midpoint of the driver's reach.
 let kph=abs(r.v)*3.6;
 r.lock=max(0,r.lock-h);
 r.shift=max(0,r.shift-h);
 if(r.shiftTime>0){
   r.shiftTime=max(0,r.shiftTime-h);
   if(!r.manual&&b.ArrowDown&&r.shiftTo>r.gear){
     r.shiftTo=r.gear;r.lock=.18
   }
   if(r.shiftTime<=.345&&r.gear!==r.shiftTo){
     r.gear=r.shiftTo;r.shift=.17;
   }
 }else if(r.u<-.22){r.gear=-1}
 else if(r.gear<1)r.gear=1;
 else if(!r.manual&&!r.lock){
  if(!b.ArrowDown&&r.gear<5&&kph>[0,33,54,70,102][r.gear])changeGear(r,1);
  else if(r.gear>1&&kph<[0,0,25,44,63,88][r.gear])changeGear(r,-1)
 }
 let gearing=[35,39,60,81,111,150][max(0,r.gear)];
 let driveline=7060*kph/gearing;
 // Compressor lag and wheel speed under load. A lift closes the throttle before the turbine winds down.
 let spool=clip((r.rpm-1850)/3200,0,1)*r.fuel*(r.shift>.02?.08:1);
 r.boost=follow(r.boost,spool,h*(spool>r.boost?3.9:9));
 let scrub=clip(abs(r.ay)/9,0,1),overspeed=min(.22,r.spin*.23)+r.driveSlip*(.038+.084*r.boost+.12*r.surface+.078*(1-scrub));
 // Small patches of glazed snow break traction as each rear wheel passes.
 const rut=sin(r.distance*.41)+.55*sin(r.distance*.73)+.35*sin(r.distance*1.76);
 overspeed=max(0,overspeed+rut*.036*r.driveSlip*(.86+.25*r.surface));
 r.rotSpeed=follow(r.rotSpeed,overspeed*(1-r.pull*.81),h*9);
 let rev=driveline*(1+r.rotSpeed)+r.pedal*(175+310*s+320*r.loose);
 rev=max(1060+18*sin(r.clock*21),rev);
 if(gas)rev=max(rev,2650*r.pedal);
 if(r.shift>0)rev+=(r.down?830:-590)*sin(PI*r.shift/.17);
 let clipped=rev>7890?7780+138*sin(r.clock*74):rev;
 r.rpm=follow(r.rpm,min(7950,clipped),h*18);

}
function changeGear(r,dir){
 let target=r.gear+dir;
 if(r.gear<1||target<1||target>5||r.shiftTime>0)return;
 if(dir<0&&abs(r.v)*3.6>[0,42,64,87,120,165][target])return;
 r.shiftFrom=r.gear;r.shiftTo=target;r.shiftTime=.62;r.lock=.78;r.down=dir<0
}
