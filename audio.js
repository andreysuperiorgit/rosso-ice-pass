// Four combustion events per 720 crank degrees. No road-speed pitch mapping.
class TwinCharge {
 constructor(sr,bank){
  this.bank=bank;this.sr=sr;this.random=84791;
  this.s={rpm:1060,v:0,slip:0,change:0,on:0,gas:0,hit:0,ice:0,edge:0};
  this.rpm=1060;this.pedal=0;this.level=0;this.boost=0;this.shaft=0;this.case=0;this.crank=0;this.order=0;this.charge=0;this.plenum=0;this.duct=0;this.mode=0;this.revFlow=0;this.tremor=0;this.past=1060;this.pulsation=0;this.waste=0;
  this.wind=0;this.pulse=0;this.impulse=1;this.clunk=0;this.contact=0;
  this.a=0;this.b=0;this.c=0;this.d=0;this.tire=0;this.dirt=0;this.rough=0;
  this.attenuation=1;this.pan=0;this.outside=0;this.onset=2;this.returnGain=0;this.click=0;this.cut=10;this.airRate=1;
  this.phase=new Float64Array(bank.length);
  this.history=new Float32Array(4096);this.ptr=0;this.snap=0;
  this.whirr=0;this.res=0;this.spark=1;this.valve=0;
 }
 rand(){this.random=(Math.imul(this.random,1664525)+1013904223)|0;return this.random/2147483648}
 set(s){
  const shift=s.change>this.s.change+.02;
  if(s.on&&this.s.on){
   if(shift){this.clunk=.8+this.boost*.45;this.click=.028;this.snap=1}
   if((shift||(!s.open&&this.s.open))&&this.onset>.195&&this.boost>.14){
    this.onset=0;this.returnGain=this.boost*(shift?(s.down?.34:.78):1);
    this.airRate=.92+.19*this.rand()+.1*this.boost;
    this.cut=shift?11:17;
    this.phase[8]=550+520*this.rand();this.phase[9]=220;this.phase[this.cut]=30;
    this.valve=this.returnGain*(.76+.18*this.rand())
   }
   if(s.hit>this.s.hit+.04)this.contact=s.hit;
  }
  this.s=s
 }
 sample(i,step,loop=true){
  const buf=this.bank[i],p=this.phase[i],k=p|0;
  if(!loop&&p>=buf.length-1)return 0;
  const x=buf[k]+(buf[k+1===buf.length?0:k+1]-buf[k])*(p-k);
  const next=p+step;this.phase[i]=loop&&next>=buf.length?next-buf.length:next;
  return x
 }
 fill(L,R){
  const s=this.s,sr=this.sr,dt=1/sr,rate=24000*dt,w=Math.PI*2;
  const speed=Math.min(1.38,Math.abs(s.v)/30),slip=Math.min(1,Math.abs(s.slip)*1.62);
  const throttle=s.gas*(1-Math.min(1,s.change*15)),hist=this.history;
  const bounded=x=>Math.min(1,Math.max(0,x));
  for(let i=0;i<L.length;i++){
   this.level+=(s.on-this.level)*dt*84;
   if(!s.on&&this.level<1e-6){L.fill(0,i);R.fill(0,i);this.level=0;this.contact=0;this.onset=2;return}
   this.rpm+=(s.rpm-this.rpm)*92*dt;
   this.pedal+=(throttle-this.pedal)*dt*48;
   this.boost+=((s.boost||0)-this.boost)*dt*22;
   this.shaft+=(this.boost-this.shaft)*dt*(this.shaft<this.boost?7:3.3);
   this.outside+=((s.exterior?1:0)-this.outside)*dt*14;
   this.tire+=(speed*slip-this.tire)*dt*13;
   let a=this.rand(),b=this.rand(),rpm=this.rpm,k=this.pedal,p=this.boost,j=this.ptr;
   this.a+=(a-this.a)*dt*6700;this.b+=(this.a-this.b)*dt*1730;
   this.c+=(b-this.c)*dt*14800;this.d+=(this.c-this.d)*dt*790;
   this.wind+=(a-this.wind)*dt*342;
   const cycle=rpm*dt/30*(1+this.b*.017);
   this.crank+=cycle;
   this.past+=(rpm-this.past)*dt*6.7;
   this.pulsation+=(this.impulse-this.pulsation)*dt*46;
   let rise=bounded((rpm-this.past)/430),back=bounded((this.past-rpm)/275);
   this.tremor+=dt*68*(this.d-this.tremor);
   this.order+=cycle*.25;if(this.order>=1)this.order--;
   if(this.crank>=1){
    this.crank-=1;this.impulse=.91+.31*b;this.spark=.98+.32*a;
    if(rpm>7660&&b>.3)this.impulse=.38;
   }
   this.pulse+=(this.impulse-this.pulse)*dt*965;
   const e=cycle*160;
   const low=this.sample(0,e),pull=this.sample(1,e),roar=this.sample(2,e),inlet=this.sample(3,e),over=this.sample(4,e),cut=this.sample(5,e);
   const idle=this.sample(6,rate*Math.min(2,rpm/1070));
   let run=bounded((rpm-1170)/1610),mid=bounded((rpm-2870)/1770),high=bounded((rpm-4400)/1920);
   let tube=low*(1-mid)+mid*(pull*(1-high)+roar*high);
   let fire=Math.exp(-this.crank*7)-Math.exp(-this.crank*65)-.127;
   this.case+=(fire*this.spark-this.case)*dt*13700;
   let fuel=k*(.7+.3*p);
   const bypass=bounded((rpm-7350)/520);
   const waste=bypass*bounded((.95-this.impulse)*5);
   this.waste+=(waste-this.waste)*dt*205;
   fuel*=1-.56*this.waste;
   let changing=bounded(Math.abs(this.past-rpm)/320);
   let rasp=this.sample(15,rate*(.55+rpm/7700+.092*this.b));
   let growlMic=.68*this.sample(16,rate*rpm/4700);
   let intake=.5*this.sample(18,rate*(.51+rpm/11200+.09*this.b));
   let motor=(.22+.31*fuel+.126*rise)*tube+(.137+.28*fuel)*inlet+cut*(.063+.096*fuel)*high;
   motor=run*(motor*(.75+.48*this.pulse)+over*(1-k)*.61)+idle*(1-run)*.88;
   let th=this.order*w;
   let growl=.113*Math.cos(2*th+.33)+.053*Math.cos(th+2.55)+.047*Math.sin(3*th+1.4);
   let burn=(this.case*(.14+.24*fuel)+growl*(.45+.32*k))*run;
   let snarl=.128*growlMic*(.35+.65*fuel)+rasp*(.139+.205*fuel+.128*back)+.136*intake*fuel;
   motor+=snarl*run*(.73+.33*this.spark);
   // Short, unequal header reflections form the loaded rasp.
   this.plenum+=dt*11600*(fire*this.spark-this.plenum);
   this.duct+=dt*2870*(this.plenum-this.duct);
   let resonance=(this.plenum-this.duct)*(.29+.48*k)*(.51+.84*this.impulse);
   this.charge+=dt*7100*(this.b-this.charge);
   burn+=resonance*run*(.51+.25*a)+this.charge*fuel*.29;
   let pulse=hist[(j-119)&4095]*.26-hist[(j-201)&4095]*.18+hist[(j-319)&4095]*.14;
   let block=(motor+burn+pulse)*(.31+.201*run+.64*k)*(.53+.50*this.pulse);
   block*=(1-.36*this.waste-.18*back)+this.tremor*.59;
   this.res+=(block-this.res)*dt*9240;
   let throat=.43*block+.71*this.res;
   hist[j]=throat;this.ptr=(j+1)&4095;
   // Positive-displacement blower follows the crank. The turbo winds down independently.
   const by=bounded((4350-rpm)/1610);
   this.whirr+=(rpm*6.66/60)*(1+.018*this.b)*dt;this.whirr%=1;
   let gear=by*k*run*(.052*Math.sin(this.whirr*w)+.029*Math.sin(2*this.whirr*w+this.b));
   this.revFlow+=((.64*this.shaft+.36*rpm/8000)-this.revFlow)*dt*6.6;
   let whine=.78*this.sample(13,rate*(.71+1.86*this.revFlow+.054*this.b+.091*(p-this.shaft)));
   let air=.59*this.sample(7,rate*(.67+.88*this.shaft+.23*this.b));
   let whistle=whine*(.082+.080*k+.162*rise+.014*slip+.062*changing)*this.shaft+air*(.148*p+.083*k);
   let t=this.onset;this.onset+=dt;
   let vent=0,spit=0;
   if(t<1.05){
    let flutter=this.sample(8,rate*this.airRate*(1.12-.54*t),false);
    let release=this.sample(9,rate*(.94+.14*this.airRate),false);
    let tail=this.sample(this.cut,rate*this.airRate,false);
    vent=this.returnGain*Math.min(1,t*120)*(.93*flutter*Math.exp(-4.3*t)+.61*release*Math.exp(-5.74*t));
    spit=this.valve*tail*Math.exp(-4.5*t)*.89;
   }
   if(this.click>0&&(this.click-=dt)<=0)this.snap=.65;
   let knock=this.snap*(a*.068+.75*this.a)+this.clunk*(this.b*2.35+.16*Math.sin(57*this.clunk))+this.contact*(3*this.b+.3*b);
   this.snap*=1-153*dt;this.clunk*=1-26*dt;this.contact*=1-11*dt;
   this.dirt*=1-311*dt;if(b>.99826)this.dirt=a;
   let road=(this.c-this.d)*(.041*speed+.095*this.tire+.16*s.edge)+this.b*speed*.24+this.wind*speed*.87;
   let scrub=.46*this.sample(14,rate*(.52+.67*speed+.16*s.ice))*(.079*this.tire+.056*speed);
   let gravel=(this.dirt*.31+.13*this.a)*this.tire;
   this.mode+=dt*(64+speed*935+this.b*13);this.mode%=1;
   let whir=(.025+.021*k+.052*back)*speed*Math.sin(this.mode*w+1.35*this.tremor);
   let transmission=whir+.36*intake*(.15+.23*k)*speed;
   let dry=throat+transmission*(1-.82*this.outside)+this.outside*(.4*block-.13*throat)+.84*spit+knock+gear+vent+whistle*(1-.36*this.outside)+road+scrub+gravel;
   this.attenuation+=((s.attenuation??1)-this.attenuation)*dt*22;
   this.pan+=((s.pan||0)-this.pan)*dt*15;
   let pan=(scrub+road+gravel)*s.slip*.46;
   let room=(1-.74*this.outside);
   let l=dry+pan+room*(.189*hist[(j-417)&4095]+.098*hist[(j-1133)&4095])+.097*whistle;
   let r=dry-pan+room*(.154*hist[(j-554)&4095]+.123*hist[(j-1321)&4095])+.16*vent;
   L[i]=this.level*.402*this.attenuation*(1-this.pan)*Math.tanh(l*.958);
   R[i]=this.level*.402*this.attenuation*(1+this.pan)*Math.tanh(r*.958)
  }
 }
}
function telemetry(u,gas,on){return {exterior:typeof chase!=="undefined"&&chase,rpm:u.rpm,boost:u.boost,v:u.v,slip:u.slip,change:u.shift,down:u.down,gear:u.gear,open:!!gas,gas:u.fuel,edge:u.edgeSnow,ice:u.surface,hit:u.blow,on:+on}}
let sound,output,muted=false,backup;
function updateSound(){
 let s=telemetry(r,review?r.pedal>.3:gas(),(mode==='run'||(mode==='replay'&&!review.paused))&&!muted);
 if(review?.view===0){
   const dx=camera.position.x-r.x,dz=camera.position.z-r.z,d=max(1,hypot(dx,dz));
   const radial=r.v*(dx*sin(r.heading)-dz*cos(r.heading))/d;
   s.rpm*=clip(343/(343-radial),.90,1.12);
   s.attenuation=min(1,11/(d+2.5));s.pan=.18*radial/max(12,abs(r.v))
 }
 if(output?.port)output.port.postMessage(s);if(backup)backup.set(s)
}
async function soundOn(){
 if(sound){if(sound.state==='suspended')await sound.resume();return}
 sound=new AudioContext({latencyHint:'interactive'});sound.resume();
 try{
 const program=TwinCharge.toString()+`
 class PassProcessor extends AudioWorkletProcessor{
 constructor(opts){super();this.m=new TwinCharge(sampleRate,opts.processorOptions.samples);this.port.onmessage=e=>this.m.set(e.data)}
 process(ins,out){this.m.fill(out[0][0],out[0][1]);return true}
 }
 registerProcessor('pass-motor',PassProcessor)`;
 const uri=URL.createObjectURL(new Blob([program],{type:'text/javascript'}));
 await sound.audioWorklet.addModule(uri);URL.revokeObjectURL(uri);
 output=new AudioWorkletNode(sound,'pass-motor',{processorOptions:{samples:engineBank},numberOfInputs:0,outputChannelCount:[2]})
 }catch{
 backup=new TwinCharge(sound.sampleRate,engineBank);output=sound.createScriptProcessor(1024,0,2);
 output.onaudioprocess=e=>backup.fill(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1))
 }
 output.connect(sound.destination);updateSound()
}
