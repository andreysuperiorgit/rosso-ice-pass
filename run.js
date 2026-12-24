let r=fresh(),mode='ready',keys={},gas=()=>!!keys.ArrowUp,best=0,hidden=false;
let notice='',until=0,last=0,acc=0,frames=0,elapsed=0;
const sceneQuality=[.7,.8,.9,1];
let qualityStep=3,recovery=0,previousCamera=false;
function resize(){
 const pixels=screen.clientWidth*min(devicePixelRatio,2);
 const w=Math.round(clip(pixels,1280,2560));
 screen.width=w;screen.height=Math.round(w*9/16);
 c.setTransform(screen.width/1672,0,0,screen.height/941,0,0);
 if(previousCamera!==chase){qualityStep=3;previousCamera=chase}
 frames=elapsed=recovery=0;
 resolution(sceneQuality[qualityStep]);last=0
}
function adaptQuality(dt){
 if(dt<=0)return;
 elapsed+=dt;frames++;
 if(elapsed<2.6)return;
 const fps=frames/elapsed,old=qualityStep;
 recovery=fps>55?recovery+1:0;
 if(fps<42&&qualityStep>0)qualityStep--;
 else if(recovery>=2&&qualityStep<sceneQuality.length-1)qualityStep++;
 if(old!==qualityStep){resolution(sceneQuality[qualityStep]);recovery=0}
 frames=elapsed=0
}
const ink='#f1f3f5',gold='#ffcc65',dim='#acb4b9';
function label(str,x,y,size,color=ink,align='left',type='500',font='Helvetica Neue,Arial,sans-serif'){
 c.fillStyle=color;c.textAlign=align;c.font=type+' '+size+'px '+font;c.fillText(str,x,y)
}
function fmt(n){return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
function hud(){
 if(mode==='replay'){
 c.save();c.fillStyle='#080d13db';c.fillRect(32,28,410,58);
 label('REPLAY',51,67,26,gold,'left','800');
 label(Math.round(abs(r.v)*3.6)+' km/h     '+Math.round(r.angle)+'°',190,67,26,ink,'left','600','monospace');
 c.restore();return
 }
 if(mode!=='run'||hidden)return;
 c.save();c.textBaseline='middle';c.shadowColor='#080a10';c.shadowBlur=4;
 const box=(x,y,w,h)=>{c.fillStyle='rgba(6,9,13,.83)';c.beginPath();c.roundRect(x,y,w,h,4);c.fill()};
 const number=(n,x,y,size,color=ink)=>label(n,x,y,size,color,'right','bold','Menlo,monospace');
 if(r.rally){
 box(32,27,373,66);
 label('RALLY',49,60,21,gold,'left','700');
 number(stamp(r.clock),282,60,28);
 label(max(0,N-r.progress)+' m',389,60,20,ink,'right','600');
 c.fillStyle=gold;c.fillRect(40,88,356*clip(r.progress/N,0,1),2);
 let curve=wrap(at(r.i+50).a-at(r.i+26).a);
 if(abs(curve)>.12){box(755,27,162,50);label(curve>0?'Right   ↗':'↖   Left',836,52,25,ink,'center','600')}
 }else{
 let w=demo?257:340;
 box(32,27,w,75);
 label('DRIFT',51,63,30,ink,'left','800');
 number(Math.round(r.angle)+'°',32+w-16,63,43,r.drift?gold:ink);
 const mid=32+w/2;
 c.fillStyle='#748189';c.fillRect(42,94,w-20,2);c.fillRect(mid-1,89,2,12);
 c.fillStyle=gold;c.fillRect(mid,92,clip(r.slip/.79,-1,1)*(w/2-10),6);
 if(!demo){
 c.translate(0,10);box(32,99,340,51);
 number(fmt(r.score),139,125,23);
 if(r.cool>0){
 number('+'+fmt(r.chain),267,125,22,gold);
 label('×'+r.combo.toFixed(1),354,125,21,ink,'right');
 c.fillStyle=gold;c.fillRect(40,146,324*clip(r.cool/2.1,0,1),2)
 }else if(r.land>0)label('+'+fmt(r.paid)+'  banked',350,125,20,gold,'right');
 else label('Best  '+fmt(best),352,125,19,dim,'right');c.translate(0,-10)
 }
 }
 if(chase){
 const y=matchMedia('(pointer:coarse)').matches?646:812;
 box(1367,y,267,93);
 number(Math.round(abs(r.v)*3.6),1493,y+42,54);
 label('km/h',1503,y+49,20,ink,'left','600');
 number(r.gear<0?'R':r.gear,1610,y+42,51,gold);
 c.fillStyle='#565e63';c.fillRect(1382,y+78,236,4);c.fillStyle=r.rpm>7400?'#ff633a':gold;c.fillRect(1382,y+78,236*r.rpm/8000,4)
 }
 if(r.damage>.001){
 c.save();if(matchMedia('(pointer:coarse)').matches)c.translate(-5,160);
 c.fillStyle='rgba(10,11,16,.72)';c.fillRect(1310,32,325,50);
 label('Damage   '+Math.floor(r.damage*100)+'%',1617,58,22,'#ffb285','right','600');c.restore()
 }
 if(!demo){
 if(r.pull>.09||r.hbTime>0||keys.Space){
 box(32,171,211,45);label('HANDBRAKE',49,193,23,gold,'left','800')
 }
 if(!r.rally&&r.progress<39&&r.progress>=25&&along(r)>=25.8&&r.v>10&&r.angle<9&&!r.wasHand&&!r.entrySeen&&!r.manual){
 box(672,27,328,58);label(matchMedia('(pointer:coarse)').matches?'←   HANDBRAKE':'←   TAP SPACE',836,56,28,gold,'center','800')
 }
 if(!r.rally&&!r.sport&&!r.manual&&r.progress>=39&&r.progress<133&&r.v>9&&!r.hit){
 const toward=wrap(r.heading-at(r.i+13).a);
 let help='';
 if(r.progress<96&&(!keys.ArrowLeft||toward>.14)&&r.d>-3)help='←   HOLD LEFT';
 if((r.progress>=98||r.d< -3.3&&r.progress>80)&&!keys.ArrowRight)help='SWITCH   →';
 if(help){box(665,27,342,58);label(help,836,56,27,gold,'center','800')}
 }
 if(!r.rally&&r.links&&r.cool>0&&r.brakeHand<.1){box(32,171,226,45);label('LINKS   '+r.links,49,194,23,gold,'left','800')}
 if(r.manual&&r.rpm>7400&&r.gear<5){box(727,90,218,49);label('SHIFT UP',836,115,23,gold,'center','800')}
 }
 let msg=performance.now()<until?notice:r.hit>0?(r.side<0?'Guardrail hit':'Snowbank hit'):cos(r.heading-at(r.i).a)<0||r.v<-1?'Wrong way':r.clock<2&&abs(r.v)<.3?'Hold ↑ to start':'';
 if(msg)label(msg,836,chase?903:870,26,ink,'center','600');
 c.restore()
}
function draw(){renderView(c);if(!chase){c.fillStyle='#060609';c.fillRect(0,814,1672,128);cabin()}hud()}
function status(str){notice=str;until=performance.now()+1450}
const $=id=>document.getElementById(id);
let pausedKeys={};
let demo=false,frameNo=0,race='drift',pb=0,awaiting=false,unlocked=false;
let panel=$('panel'),intro=$('title'),actions=$('actions');
function remember(k,v){try{localStorage.setItem('rosso.6.'+k,String(v))}catch{}}
function read(k){try{return Number(localStorage.getItem('rosso.6.'+k))||0}catch{return 0}}
let sport=read('sport')===1,manual=read('manual')===1,spaceTap=false;
unlocked=read('access')===1;best=read('points8');pb=read('lap8');
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0');
function add(text,fn,cl=''){
 let el=document.createElement('button');el.className=cl;el.textContent=text;el.onclick=fn;actions.appendChild(el);return el
}
function cameraLabels(){
 $('inside').setAttribute('aria-pressed',String(!chase));
 $('outside').setAttribute('aria-pressed',String(chase));
 $('camBtn').setAttribute('aria-pressed',String(!chase));
 $('camOut').setAttribute('aria-pressed',String(chase));
 $('driveBar').hidden=mode!=='run'||hidden;
}
function setView(outside){
 if(chase===outside)return;
 chase=outside;cameraLabels();resize();draw();updateSound()
}
function action(text,shortcut,fn,style=''){
 const el=add(text,fn,style);
 const key=document.createElement('kbd');key.textContent=shortcut;el.prepend(key);
 return el
}
function replayButton(){
 if(hasReplay())action('Watch replay','V',startReplay,'handling')
}
function menu(){
 cameraLabels();panel.hidden=mode==='run'||mode==='replay';document.body.classList.toggle('manual',manual&&!demo);$('touch').hidden=$('pauseBtn').hidden=mode!=='run';
 $('credit').hidden=mode!=='pause';if(panel.hidden){document.activeElement?.blur();return}
 actions.replaceChildren();
 const show=(a,b,d)=>{intro.innerHTML=a;$('sub').textContent=b;$('foot').textContent=d};
 const mobile=matchMedia('(pointer:coarse)').matches;
 const title='ROSSO <em>ICE PASS</em>';
 if(!unlocked){
 show(title,'Follow @andreysuperior on X, then return here to confirm.','Choose Cockpit to sit behind the wheel or Outside to follow the car.');
 let follow=document.createElement('a');follow.target='_blank';follow.rel='noopener noreferrer';follow.className='prime';follow.href='https://x.com/andreysuperior';follow.textContent='Open X profile';actions.appendChild(follow);
 let accept=add('Confirm follow',()=>{if(!awaiting)return;unlocked=true;remember('access',1);menu()});
 accept.disabled=!awaiting;
 follow.onclick=()=>{awaiting=true;accept.disabled=false;follow.className='';accept.className='prime';accept.textContent='Confirm follow'};
 return
 }
 const handling=()=>{let br=document.createElement('span');br.className='break';actions.appendChild(br);
 action(sport?'Sport steering':'Steering assist','S',()=>press('KeyS'),'handling');
 action(manual?'Manual gears':'Auto gears','G',()=>press('KeyG'),'handling')
 };
 if(mode==='ready'){
 show(title,mobile?'Hold ↑ to accelerate. Turn and tap Handbrake to drift.':'Hold ↑ to accelerate. At 60 km/h, steer with ← or → and tap Space to start a drift.',
 mobile?'Turn your phone sideways for a wider view.':(manual?'Q / E to shift. ':'')+'↓ Brake or reverse   ·   Esc Pause   ·   V Replay   ·   M Sound');
 action('Start drift','1',()=>start('drift'),'prime');
 action('Rally','2',()=>start('rally'));
 action('Watch demo','D',()=>start('demo'));
 handling()
 }else if(mode==='dnf'){
 show('DID NOT <em>FINISH</em>','Too much damage. Repair the car and try again.',max(0,N-r.progress)+' m to go     Impacts  '+r.impacts);
 add('Repair & restart',()=>start('rally'),'prime');add('Main menu',reset)
 }else if(mode==='finish'){
 show('FINISH <em>'+stamp(r.clock)+'</em>',r.record?'New personal best!':'Personal best  '+stamp(pb),'Impacts  '+r.impacts+'     Damage  '+Math.floor(r.damage*100)+'%');
 add('Race again',()=>start('rally'),'prime');add('Main menu',reset)
 }else if(mode==='end'){
 show('DEMO <em>COMPLETE</em>','Your turn. Ease off the gas to bring the rear back in line.',mobile?'Tap a driving control in the demo to take the wheel.':'Press an arrow key during the demo to take the wheel.');
 add('Drift',()=>start('drift'),'prime');add('Rally',()=>start('rally'));add('Restart demo',()=>start('demo'),'second')
 }else{
 show('PAUSED',demo?'Demo run':r.rally?'Rally   '+stamp(r.clock)+'   /   '+max(0,N-r.progress)+' m to go':'Drift   '+fmt(r.score)+' pts     Best   '+fmt(best),mobile?'Tap HB for the handbrake. Return to the menu to repair the car.':'Space  Handbrake     H  HUD     C  Camera     Q / E  Shift     G  Auto / manual\nBackspace  Restart     R  Repair and return to menu');
 add('Resume',play,'prime');replayButton();add('Main menu',reset);add(muted?'Unmute':'Mute',()=>press('KeyM'),'second');if(!demo)handling()
 }
 if(['finish','end','dnf'].includes(mode))replayButton()
}
function clean(){
 samples=0;pausedKeys={};keys={};r=fresh();r.manual=manual;r.sport=sport;spaceTap=false;r.impacts=0;frameNo=0;head=0;prev=null;trailPos.fill(0);trailBuf.needsUpdate=true;hidden=false;
 acc=last=elapsed=frames=until=0
}
function start(kind){
 if(!unlocked)return;
 clean();demo=kind==='demo';race=kind;if(demo)r.manual=r.sport=false;r.rally=kind==='rally';rememberFrame();play()
}
function play(){if(!unlocked)return;if(mode==='pause'&&!demo)keys=pausedKeys;pausedKeys={};mode='run';last=0;acc=0;menu();soundOn().catch(()=>status('Audio unavailable'))}
function pause(){
 if(mode==='pause')return play();
 if(mode!=='run')return;
 mode='pause';spaceTap=false;pausedKeys=demo?{}:{...keys};keys={};updateSound();draw();menu()
}
function reset(){clean();demo=false;mode='ready';qualityStep=3;resize();updateSound();draw();menu()}
function press(code){
 if(review)return reviewKey(code);
 if(code==='KeyC')return setView(!chase);
 if(!unlocked)return;
 if(code==='KeyV'){if(!hasReplay()&&mode==='run')status('Drive for a second to start a replay');return startReplay()}
 if(code==='KeyG'&&!demo){
 manual=!manual;r.manual=manual;remember('manual',+manual);status(manual?'Manual   Q ↓   E ↑':'Automatic');menu();return
 }
 if(code==='KeyS'&&!demo&&(mode==='ready'||mode==='pause')){sport=!sport;r.sport=sport;remember('sport',+sport);menu();return}
 if(code==='KeyR')return reset();
 if(code==='Backspace'&&mode==='run'){let held=demo?{}:keys;start(r.rally?'rally':'drift');keys=held;return}
 if(code==='KeyP'||code==='Escape')return pause();
 if(code==='KeyM'){muted=!muted;status(muted?'Muted':'Sound on');updateSound();menu();return}
 if(code==='KeyF'){
 if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>status('Full screen unavailable'));return}

 if(code==='KeyH'&&mode==='run'){hidden=!hidden;cameraLabels();return}
 if(mode==='ready'||mode==='finish'||mode==='dnf'||mode==='end'){
 if(code==='KeyD')return start('demo');
 if(code==='Digit2')return start('rally');
 if(code==='Digit1')return start('drift');
 if(code==='Enter')return start((mode==='finish'||mode==='dnf')?'rally':'drift');
 if(code==='ArrowUp'||code==='ArrowDown')start((mode==='finish'||mode==='dnf')?'rally':'drift')
 }
 if(mode==='pause'&&(code==='Enter'||code==='ArrowUp'))play();
 if(mode==='run'&&controls.includes(code)){
 if(demo){demo=false;r.manual=manual;r.sport=sport;race='drift';keys={};r.score=r.links=r.slideTime=r.chain=r.cool=r.last=r.held=r.land=0;r.combo=1;status('You’re driving')}
 if(code==='KeyE'||code==='KeyQ'){
  if(!manual){manual=r.manual=true;remember('manual',1);status('Manual   Q ↓   E ↑')}
  changeGear(r,code==='KeyE'?1:-1);return
 }
 if(code==='Space'){spaceTap=true;if(r.progress>14)r.entrySeen=true}
 keys[code]=true
 }
}
function tick(){
 if(demo)keys=controlsFor(frameNo);
 let contact=r.contact;
 if(r.clock===0&&!keys.ArrowUp&&!keys.ArrowDown)return;advance(r,1/120,spaceTap?{...keys,Space:true}:keys);spaceTap=false;frameNo++;if(frameNo%4===0)rememberFrame();
 if(r.contact>contact)r.impacts++;
 if(!demo&&!r.rally&&r.score>best){best=r.score;remember('points8',best)}
 if(demo&&frameNo>=inputs.length*24)mode='end';
 if(r.rally&&r.damage>=1)mode='dnf';
 else if(r.rally&&r.progress>=N){mode='finish';r.record=!pb||r.clock<pb;if(r.record){pb=r.clock;remember('lap8',pb)}}
 if(mode!=='run'){keys={};menu()}
}

const controls=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyQ','KeyE'];
window.addEventListener('keydown',e=>{
 if((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('button,a'))return;
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches?.('input'))return;
 if(controls.includes(e.code)||e.code==='Backspace')e.preventDefault();
 if(!e.repeat)press(e.code)
});
window.addEventListener('keyup',e=>{delete keys[e.code];delete pausedKeys[e.code];if(review)delete review.pausedKeys[e.code]});
function blurPause(){if(review){review.pausedKeys={};replayPlay(false);return}pausedKeys={};keys={};if(mode==='run')pause()}
window.addEventListener('blur',blurPause);document.addEventListener('visibilitychange',()=>{if(document.hidden)blurPause()});
window.addEventListener('resize',()=>{resize();if(mode==='ready'&&unlocked)menu();draw()});
screen.addEventListener('pointerdown',e=>{if(mode==='run'&&e.pointerType==='touch')pause()});
for(let el of document.querySelectorAll('#touch button')){
 let key=el.dataset.key;
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(key)};
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{delete keys[key];delete pausedKeys[key];if(review)delete review.pausedKeys[key]}
}
$('inside').onclick=()=>setView(false);$('outside').onclick=()=>setView(true);
$('pauseBtn').onclick=pause;
$('camBtn').onclick=e=>{e.currentTarget.blur();setView(false)};
$('camOut').onclick=e=>{e.currentTarget.blur();setView(true)};
$('seek').oninput=e=>seekReplay(Number(e.target.value));
$('speed').onclick=e=>{review.rate=review.rate===1?.5:review.rate===.5?.25:1;e.currentTarget.textContent=review.rate+'×'};
$('leave').onclick=endReplay;$('angle').onclick=replayCamera;
$('freeze').onclick=()=>replayPlay(review.paused);
$('review').addEventListener('click',e=>e.target.blur());

function loop(now){
 if(review)replayLoop(now);
 if(mode==='run'){
 let dt=last?min(.12,(now-last)/1000):0;last=now;acc+=dt;
 while(mode==="run"&&acc>=1/120){tick();acc-=1/120}
 printTracks();updateSound();draw();
 adaptQuality(dt)
 }
 requestAnimationFrame(loop)
}
resize();document.getElementById('status').textContent='';
menu();
/*TEST*/
draw();requestAnimationFrame(loop)
