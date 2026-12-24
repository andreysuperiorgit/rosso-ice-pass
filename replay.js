// Keep the last minute of the run in memory at 30 Hz. No capture, account or upload.
const tapeSize=1801, tape=new Array(tapeSize);
let samples=0,review=null;
function rememberFrame(){
 tape[samples++%tapeSize]={...r,ty:[...r.ty]};
}
function hasReplay(){return samples>=31}
function sampleReplay(time){
 const offset=max(0,samples-tapeSize);
 const n=clip(time*30,0,samples-offset-1),index=Math.floor(n);
 const first=tape[(offset+index)%tapeSize],second=tape[min(samples-1,offset+index+1)%tapeSize];
 const t=n-index,frame={...(t<.5?first:second)};
 for(const k of ['clock','x','z','v','ax','ay','distance','rack','steer','wheel','shake','braking','slip','look','roll','lean','rpm','pedal','fuel','boost','brakeHand','spray','shiftTime','shift','angle']){
   frame[k]=mix(first[k],second[k],t)
 }
 for(const k of ['body','heading','camHeading']){
   const a=first[k]??first.heading,b=second[k]??second.heading;
   frame[k]=a+t*wrap(b-a)
 }
 return frame
}
function startReplay(){
 if(!hasReplay()||review)return;
 if(mode==='run')pause();
 review={live:r,mode,chase,pausedKeys,hidden,points:trailPos.slice(),prev,head,
         end:(min(tapeSize,samples)-1)/30,t:0,rate:1,paused:false,view:0,last:0};
 mode='replay';keys={};pausedKeys={};hidden=false;chase=true;
 $('review').hidden=false;$('seek').max=review.end;$('speed').textContent='1×';
 $('angle').textContent='Trackside';$('freeze').textContent='Pause';
 menu();resize();seekReplay(0)
}
function endReplay(){
 if(!review)return;
 ({live:r,mode,chase,pausedKeys,hidden,head,prev}=review);
 trailPos.set(review.points);trailBuf.needsUpdate=true;
 review=null;$('review').hidden=true;last=0;
 resize();menu();draw();updateSound()
}
function replayFrame(){
 r=sampleReplay(review.t);
 $('seek').value=review.t;$('timecode').textContent=review.t.toFixed(1)+'s';
 draw();updateSound()
}
function seekReplay(time){
 review.t=clip(time,0,review.end);review.last=0;head=0;prev=null;trailPos.fill(0);trailBuf.needsUpdate=true;
 for(let j=max(0,Math.floor(review.t*30)-650);j<=Math.floor(review.t*30);j++){
   r=tape[(max(0,samples-tapeSize)+j)%tapeSize];printTracks()
 }
 replayFrame()
}
function replayPlay(play){
 if(play&&review.t>=review.end)seekReplay(0);
 review.paused=!play;review.last=0;
 $('freeze').textContent=play?'Pause':review.t>=review.end?'Replay':'Play';
 updateSound()
}
function replayCamera(){
 review.view=(review.view+1)%3;chase=review.view!==2;
 $('angle').textContent=['Trackside','Outside','Cockpit'][review.view];
 resize();draw();updateSound()
}
function replayLoop(now){
 if(review.paused)return;
 const dt=review.last?min(.12,(now-review.last)/1000):0;
 review.last=now;review.t=min(review.end,review.t+dt*review.rate);
 replayFrame();printTracks();
 if(review.t>=review.end)replayPlay(false)
}
function reviewKey(code){
 switch(code){
 case 'Escape':case 'KeyV':return endReplay();
 case 'KeyC':return replayCamera();
 case 'KeyP':case 'Space':return replayPlay(review.paused);
 case 'ArrowLeft':case 'ArrowRight':return seekReplay(review.t+(code==='ArrowRight'?2:-2));
 case 'KeyM':muted=!muted;updateSound();return;
 }
}
// A tripod on the outside of each bend. The rig stays fixed while the lens pans.
function roadside(camera){
 const station=along(r),span=46;
 const n=Math.floor((station+10)/span)*span+30;
 const side=at(n).k>0?-1:1;
 const [x,y,z]=coord(n,side*(width(n)+.64),2.46);
 const distance=hypot(x-r.x,z-r.z);
 camera.position.set(x,y,z);
 camera.lookAt(r.x+.46*sin(r.heading),elevation(station)+.78,r.z-.46*cos(r.heading));
 camera.fov=clip(2*Math.atan(4.0/max(4,distance))*180/PI,13,74);
 camera.updateProjectionMatrix()
}
