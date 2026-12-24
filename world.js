const world=new T.Scene(),camera=new T.PerspectiveCamera(57,2,.08,236);
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false});
renderer.setClearColor(0xe4ecf7);renderer.autoClear=false;
const canvas3=renderer.domElement;
function tex(img,wrap=true){
 let t=new T.Texture(img);t.needsUpdate=true;
 if(wrap){t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy())}
 return t
}
const ice=tex(assets.ice),woods=tex(assets.forest),trees=tex(assets.trees,false);
function strip(mat){
 const points=[],uv=[],faces=[],colors=[];
 function add(v,x,y,c=1){points.push(...v);uv.push(x,y);colors.push(c)}
 function quad(a,b,c,d){faces.push(a,b,d,b,c,d)}
 function place(){
 const g=new T.BufferGeometry();
 for(let [key,array,n] of [['position',points,3],['uv',uv,2],['tone',colors,1]])g.setAttribute(key,new T.Float32BufferAttribute(array,n));
 g.setIndex(faces);const m=new T.Mesh(g,mat);world.add(m);return m
 }
 return {add,quad,place,count:()=>colors.length}
}
function material(map,fragment,vert=''){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pic:{value:map}},vertexShader:`
 attribute float tone;varying vec2 v;varying float distanceZ,light;varying vec3 wp;
 void main(){vec3 p=position;v=uv;light=tone;${vert}
 vec4 pt=modelViewMatrix*vec4(p,1.);distanceZ=-pt.z;wp=p;gl_Position=projectionMatrix*pt;}`,
 fragmentShader:`uniform sampler2D pic;varying vec2 v;varying float distanceZ,light;varying vec3 wp;
 void main(){vec3 col; ${fragment}
 float fog=1.-exp(-.0043*distanceZ-.000077*distanceZ*distanceZ);
 float lit=sin(wp.x*.59+wp.z*.28)+.6*sin(wp.x*.31+wp.z*.23)+.55*cos(wp.x*.25-wp.z*.35);
 col*=.927+.099*smoothstep(-1.3,1.25,lit);
 col+=vec3(.066,.046,.023)*smoothstep(.68,1.87,lit);
 gl_FragColor=vec4(mix(col,vec3(.887,.927,.968),clamp(fog,0.,1.)),1.);}`})
}
const projection={value:new T.Vector4()},brakeGlow={value:0};
const ground=strip(material(ice,`
 float d=v.x;float s=v.y;
 vec3 grain=texture2D(pic,vec2(d*.19,s*.085)).rgb;
 float ridge=texture2D(pic,wp.xz*.052).g-.69;
 float road=1.-smoothstep(.83,1.01,abs(d)+ridge*.28);
 float phase=.14*sin(s*.073)+.08*cos(s*.143);
 float stripe=texture2D(pic,vec2(d*2.15+phase*.18,s*.028)).g;
 float sweep=texture2D(pic,vec2(d*2.9-phase*.4,s*.066)).g;
 float q=(stripe-.68)*.97+(sweep-.68)*.68+ridge*.25;
 float ruts=cos(49.*d+phase*6.)*.018+sin(d*19.+sin(s*.035)*2.)*.022;
 float damp=texture2D(pic,vec2(d*1.03,s*.026)).r;
 float packed=smoothstep(.72,.93,damp+.056*abs(d)+ridge*.34);
 float shine=pow(max(0.,dot(normalize(wp.xz-cameraPosition.xz),normalize(vec2(-.76,-.77)))),18.);
 vec3 base=vec3(.273,.298,.352)+q*.57+ruts*.70+.26*packed+.115*ridge;
 base+=shine*vec3(.22,.208,.184)*(.66+ridge*2.9+1.2*q)+.028*sin(s*.34);
 float lateral=d*(6.45+1.10*pow(abs(sin(s*18.849556/${N}.)),6.));
 float sheet=clamp(1.4*sin(s*56.548668/${N}.-.44)+.65*cos(s*182.212374/${N}.+.37*lateral)-.48,0.,1.);
 base+=vec3(.083,.108,.13)*sheet*(.78+1.5*ridge+.5*q);
 base+=vec3(.08,.084,.093)*smoothstep(.43,.88,abs(d)+ridge*.3);
 // Break up the ice reflection in the wheel paths. Both lamps follow the body in a slide.
 vec2 delta=wp.xz-rig.xy;
 float alongBeam=dot(delta,rig.zw),sideways=dot(delta,vec2(-rig.w,rig.z));
 float range=1.-smoothstep(4.,24.,alongBeam);
 float dLight=abs(abs(sideways)-.62);
 float cone=1.-smoothstep(.17,.55+max(0.,alongBeam)*.195,dLight);
 base+=vec3(.148,.124,.082)*range*cone*smoothstep(1.8,5.,alongBeam)*(.69+ridge+sheet*.36);
 base+=vec3(.28,.023,.009)*brakeGlow*(1.-smoothstep(.01,.44,abs(abs(sideways)-.8)))*(1.-smoothstep(.05,2.1,abs(alongBeam+2.35)))*(.53+sheet*.56+ridge);
 base+=vec3(.022,.032,.045)*sheet*pow(1.-clamp(abs(cameraPosition.y-wp.y)/max(1.,distanceZ),0.,1.),5.);
 vec3 white=vec3(.841,.884,.94)+(grain.g-.67)*.24+ridge*.33;
 float ao=texture2D(pic,wp.xz*.147).r-.65;
 float steep=smoothstep(1.25,2.25,d);
 vec2 rockUV=vec2(s*.12,wp.y*.29+s*.034+ridge*.25);
 float stone=texture2D(pic,rockUV).g;
 float seam=.18*sin(.47*s-1.6*wp.y)+.16*sin(s*.27+wp.y*.9)+.09*sin(wp.y*5.2+s*.84);
 float rock=steep*(1.-smoothstep(.51,.68,stone+seam+ridge*.32));
 white=mix(white,vec3(.37,.395,.435)+(.34*ao+.3*ridge+(stone-.46)*.88),rock*.88);
 col=mix(white,base,road)*light+smoothstep(1.05,1.42,abs(d))*(ao*.86-.088);

`));
function bank(i,d){let h=max(0,d-width(i)-1.4);return h*(.61+.23*sin(i*.102)+.12*sin(i*.33)+.052*sin(i*.83))}
const offsets=[0,.44,.74,.92,1,1.075,1.15,1.25,1.42,1.8,2.4,3.8,5.1];
for(let side of [-1,1])for(let i=0;i<=N;i++){
 let n=offsets.length;
 offsets.forEach((f,j)=>{
 let idx=ground.count(),dist=f*width(i),turb=.13*sin(i*.88+side)+.18*cos(i*.28)+random()*.09;
 let y=[0,0,0,.022,.13,.35,.49,.5,.37,.31,.47,.77,1.5][j]+(j>=5?turb*(j<8?.5:1):0);
 let light=[.99,1,1,1,1,.91,.98,1.04,.98,.98,.91,.89,.87][j];
 ground.add(coord(i,side*(dist+(j>3?turb*.58:0)),y+(side>0?bank(i,dist):0)),side*f,i,light+(j>=5?random()*.04:0));
 if(i&&j)ground.quad(idx-n-1,idx-n,idx,idx-1)
 })
}
const roadSurface=ground.place(),roadMat=roadSurface.material;
roadMat.uniforms.rig=projection;roadMat.uniforms.brakeGlow=brakeGlow;
roadMat.fragmentShader='uniform vec4 rig; uniform float brakeGlow;\n'+roadMat.fragmentShader;
const backdrop=strip(material(woods,`
 vec3 raw=texture2D(pic,v).rgb;
 float top=smoothstep(.25,1.,v.y);
 col=mix(raw*.83+vec3(.104,.115,.126),vec3(.887,.927,.968),top);
`));
for(let side of [-1,1])for(let i=0;i<=N;i+=2){
 let d=30+sin(i*.044)*2.5;
 let ix=backdrop.count();
 for(let t of [0,1])backdrop.add(coord(i,side*d,-1.7+t*(15+2*sin(i*.042+side))),i/44,t);
 if(i)backdrop.quad(ix-2,ix-1,ix+1,ix)
}
backdrop.place();
const treeMat=material(trees,`
 vec4 tree=texture2D(pic,v);if(tree.a<.53)discard;
 col=(tree.rgb*vec3(.87,.884,.914)+vec3(.023,.037,.048))*light;
`,`
 vec2 face=normalize(cameraPosition.xz-p.xz);
 p.xz+=vec2(face.y,-face.x)*offsetX;`);
treeMat.vertexShader='attribute float offsetX;\n'+treeMat.vertexShader;
for(let start=0;start<N;start+=104){
 const leaves=strip(treeMat),dx=[];
 for(let side of [-1,1])for(let j=0;j<202;j++){
  let i=start+Math.floor(random()*min(104,N-start)),kind=random()<.56?1:(j%2?0:2),h,d;
  if(j<92){h=6+random()*12;d=15+random()*13}
  else if(j<148){h=2+random()*10;d=width(i)+3+random()*8}
  else{h=.58+random()*3.8;d=width(i)+1.9+random()*7;kind=random()<.55?1:0}
  if(side>0&&d<13&&h>4)h*=.28;
  if(d<15&&kind===2)kind=1;
  let tone=.79+random()*.33,sx=(random()<.5?-1:1)*h*(.43+.13*random()),idx=leaves.count();
  for(let [x,y] of [[0,0],[0,1],[1,1],[1,0]]){
   leaves.add(coord(i,d*side,.12+(side>0?bank(i,d):0)+(y-.03)*h),[.001,.305,.656][kind]+x*[.3,.345,.343][kind],y,tone);
   dx.push((x-.5)*sx)
  }
  leaves.quad(idx,idx+1,idx+2,idx+3)
 }
 leaves.place().geometry.setAttribute('offsetX',new T.Float32BufferAttribute(dx,1))
}
const detail=strip(material(null,`col=light<0.?vec3(.79,.135,.064)*(-light):vec3(.86,.91,.97)*light;`));
function pole(pos,rad,h,c,lean=0){
 let idx=detail.count();
 for(let j=0;j<=7;j++){
 let t=j/7*TAU,x=pos[0]+rad*cos(t),z=pos[2]+rad*sin(t),light=c*(.83+.2*sin(t));
 detail.add([x,pos[1],z],0,0,light*.87);detail.add([x+lean,pos[1]+h,z],0,1,light);
 if(j){let q=idx+j*2;detail.quad(q-2,q-1,q+1,q)}
 }}
for(let i=0;i<N;i+=32)for(let side of [-1,1]){
 if(side<0)continue;let [x,y,z]=coord(i,side*(width(i)+.69),.15),lean=random()*.11-.055;
 for(let [h,b,c] of [[0,.81,.97],[.81,.32,-1],[1.13,.14,1.18],[1.27,.09,-.97]])pole([x+h*lean,y+h,z],.05,b,c,lean*b);
}
for(let i=0;i<N;i+=34){
 let pos=coord(i,-width(i)-3.6,.25),next=coord(i+34,-width(i+34)-3.6,.25);
 pole(pos,.135,6.65,.43,.12);
 for(let offset of [0,.37]){
 let idx=detail.count();
 for(let j=0;j<=12;j++){
  let t=j/12,x=mix(pos[0],next[0],t)+.12,z=mix(pos[2],next[2],t),y=mix(pos[1],next[1],t)+6.32-offset-sin(t*PI)*.81;
  detail.add([x,y,z],0,0,.43);detail.add([x,y+.046,z],0,1,.43);
  if(j){let q=idx+j*2;detail.quad(q-2,q-1,q+1,q)}
 }
 }}
let lastRail;
for(let i=0;i<=N;i++){
 let d=-width(i)-.41;
 if(i%4===0){
 pole(coord(i,d-.08,.09),.065,1.01,.44);
 pole(coord(i,d-.08,1.1),.061,.12,-.93)
 }
 let f=detail.count();
 let levels=[[.62,0,.4],[.65,.045,.72],[.72,.035,.66],[.79,0,.33],[.84,.041,.72],[.93,.041,.72],[.97,0,1.11],[.99,-.16,.94],[.965,-.17,.54]];
 for(let j=0;j<levels.length;j++){
  const [y,dx,l]=levels[j];detail.add(coord(i,d+dx,y),0,0,l);
  if(i&&j)detail.quad(lastRail+j-1,lastRail+j,f+j,f+j-1)
 }lastRail=f}
// Pairs of retroreflective chevrons mark the outside of each long bend.
const markers=strip(material(null,`
 vec2 face=v;float gx=abs(face.x-.5),gy=abs(face.y-.5);
 float border=1.-smoothstep(.435,.477,max(gx,gy));
 float line=abs(face.x-.29-.78*gy);
 float arrow=1.-smoothstep(.127,.14,line);
 vec3 ceramic=vec3(.90,.91,.89)+.03*sin(wp.x*69.);
 col=mix(vec3(.149,.154,.166),mix(ceramic,vec3(.77,.093,.041),arrow),border);
 col+=.14*smoothstep(.42,.50,face.y-.5);
`));
for(let i=8;i<N-80;i++){
 if(abs(at(i).k)<.011||abs(at(i-1).k)>=.011)continue;
 let side=-sign(at(i).k);
 for(let j of [24,43,62]){
  const n=i+j;
  const [x,y,z]=coord(n,side*(width(n)+.92),side>0?.49:.08);
  const a=at(n).a-.43*side,dx=cos(a),dz=sin(a);
  pole([x,y,z],.05,1.52,.47);
  let k=markers.count();
  for(let b of [0,1])for(let u of [0,1]){
    let t=(u-.5)*.9;
    markers.add([x+t*dx-.084*sin(a),y+1.05+b*.9,z+t*dz+.084*cos(a)],side>0?u:1-u,b)
  }
  markers.quad(k,k+1,k+3,k+2)
 }
}
const signs=markers.place(),barrier=detail.place();
// The car is resolved separately, but banks, guard rails and signs must still hide it.
const bodyPass=new T.Scene(),depthOnly=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
for(const surface of [roadSurface,signs,barrier]){
 const occluder=new T.Mesh(surface.geometry,depthOnly);
 occluder.renderOrder=-10;bodyPass.add(occluder)
}
const trailPos=new Float32Array(2*6*3*550);
let head=0,prev;
const trailGeo=new T.BufferGeometry(),trailBuf=new T.BufferAttribute(trailPos,3).setUsage(T.DynamicDrawUsage);
trailGeo.setAttribute('position',trailBuf);
const trails=new T.Mesh(trailGeo,new T.MeshBasicMaterial({color:0x414958,side:T.DoubleSide,transparent:true,opacity:.275,depthWrite:false}));
trails.frustumCulled=false;world.add(trails);
function printTracks(){
 if(!r.drift&&r.pull<.32){prev=null;return}
 if(prev&&r.distance-prev.d<.38)return;
 let a=r.heading+r.slip,X=r.x-1.27*sin(a),Z=r.z+1.27*cos(a),now=[];
 for(let f of [-.965,-.81,.81,.965])now.push([X+cos(a)*f,elevation(along(r)-1.27*cos(a-at(r.i).a)-f*sin(a-at(r.i).a))+.029,Z+sin(a)*f]);
 if(prev){let j=head*36;
 for(let k of [0,2])for(let pt of [prev.p[k],prev.p[k+1],now[k],now[k],prev.p[k+1],now[k+1]]){trailPos.set(pt,j);j+=3}
 head=(head+1)%550;trailBuf.needsUpdate=true}
 prev={p:now,d:r.distance}
}

// World-space flakes wrap around the active camera. Wind and gravity continue in replays.
const snowfall=(()=>{
 const geo=new T.BufferGeometry(),pts=[];
 for(let j=0;j<3200;j++)pts.push(random()*44,random()*24,random()*44);
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{moment:{value:0},screenH:{value:720}},
 vertexShader:`
 uniform float moment,screenH;varying float opacity;
 void main(){
   float k=fract(position.x*.731+position.z*.329);
   vec3 drift=vec3(.86*moment+.51*sin(position.y+.81*moment),-moment*(1.15+k*.89),.24*moment+.26*cos(position.x+moment));
   vec3 span=vec3(44.,24.,44.);
   vec3 delta=mod(position+drift-cameraPosition+span*.5,span)-span*.5;
   vec4 pt=viewMatrix*vec4(delta+cameraPosition,1.);
   float d=max(.1,-pt.z);
   opacity=(.36+.44*k)*(1.-smoothstep(10.,21.,length(delta)))*smoothstep(.85,2.,d);
   gl_PointSize=clamp(screenH*(.007+.012*k)/d,1.3,6.5);
   gl_Position=projectionMatrix*pt;
 }`,
 fragmentShader:`varying float opacity;void main(){
    vec2 p=gl_PointCoord-vec2(.5);
    gl_FragColor=vec4(.946,.97,1.,opacity*(1.-smoothstep(.08,.51,length(p))));
 }`});
 const particles=new T.Points(geo,mat);particles.frustumCulled=false;world.add(particles);
 return mat.uniforms
})();
const buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:4});
const glassFX=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
// A tightly cropped, multisampled pass keeps paint and lettering at a stable
// resolution even when the scenery needs a smaller render target.
const bodyCamera=new T.PerspectiveCamera(),clipMatrix=new T.Matrix4(),corner=new T.Vector3();
const bodyTarget=new T.WebGLRenderTarget(1,1,{depthBuffer:true,samples:min(4,renderer.capabilities.maxSamples)});
const bodyRegion=new T.Vector4(),outputStep=new T.Vector2();
const clearSky=new T.Color();
function renderCar(){
 const root=vehicleRoot;
 root.updateMatrixWorld(true);
 let x0=1,y0=1,x1=-1,y1=-1;
 for(const x of [-1.12,1.12])for(const y of [-.12,1.88])for(const z of [-2.26,2.18]){
   corner.set(x,y,z).applyMatrix4(root.matrixWorld).project(camera);
   if(corner.z>1||corner.z< -1){x0=y0=-1;x1=y1=1;break}
   x0=min(x0,corner.x);x1=max(x1,corner.x);y0=min(y0,corner.y);y1=max(y1,corner.y)
 }
 // Align the crop to output pixels to keep fine details stable across frames.
 const left=max(0,Math.floor((x0+1)*outW*.5)-12),right=min(outW,Math.ceil((x1+1)*outW*.5)+12);
 const bottom=max(0,Math.floor((y0+1)*outH*.5)-12),top=min(outH,Math.ceil((y1+1)*outH*.5)+12);
 const w=max(1,right-left),h=max(1,top-bottom);
 bodyRegion.set(left/outW,bottom/outH,w/outW,h/outH);
 clipMatrix.set(outW/w,0,0,(outW-left-right)/w,0,outH/h,0,(outH-top-bottom)/h,0,0,1,0,0,0,0,1);
 bodyCamera.copy(camera,false);
 bodyCamera.projectionMatrix.premultiply(clipMatrix);
 bodyCamera.projectionMatrixInverse.copy(bodyCamera.projectionMatrix).invert();
 renderer.getClearColor(clearSky);
 renderer.setRenderTarget(bodyTarget);renderer.setScissorTest(false);
 renderer.setClearColor(0,0);renderer.clear();
 renderer.render(bodyPass,bodyCamera);
 renderer.setClearColor(clearSky,1)
}
const optical=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{bodyTex:{value:bodyTarget.texture},region:{value:bodyRegion},stepUV:{value:outputStep},outside:{value:false},image:{value:buffer.texture},velocity:{value:0},focus:{value:.5}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D image,bodyTex;uniform float velocity,focus;
 uniform vec4 region;uniform vec2 stepUV;uniform bool outside;
 void main(){
  vec2 p=v-vec2(focus,.557);
  vec2 speed=p*vec2(1.,.75)*velocity*(.13+smoothstep(.11,.54,abs(p.x))+.4*smoothstep(.03,.44,abs(p.y)));
  vec3 c=vec3(0.);
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  if(dot(speed,speed)<.0000007){
   c=texture2D(image,v).rgb;
   if(!outside){
    // Gently restore local contrast in the clear part of the windscreen.
    vec2 d=1./vec2(textureSize(image,0));
    vec3 nearAvg=.25*(texture2D(image,v+d).rgb+texture2D(image,v-d).rgb+
       texture2D(image,v+vec2(-d.x,d.y)).rgb+texture2D(image,v+vec2(d.x,-d.y)).rgb);
    c+=clamp(.24*(c-nearAvg),-.032,.032);
   }
  }
  else{
   for(int j=0;j<9;j++)c+=texture2D(image,v+speed*(float(j)-4.+jitter*.5)*.117).rgb;
   c/=9.;
  }
  if(outside){
   vec2 uv=(v-region.xy)/region.zw;
   if(min(uv.x,uv.y)>0. && max(uv.x,uv.y)<1.){
    vec2 d=.25*stepUV/region.zw;
    vec4 car=.25*(texture2D(bodyTex,uv+d)+texture2D(bodyTex,uv-d)
                 +texture2D(bodyTex,uv+vec2(d.x,-d.y))+texture2D(bodyTex,uv+vec2(-d.x,d.y)));
    c=car.rgb+c*(1.-car.a);
   }
  }
  c=(c-.53)*1.113+.53+.006*jitter;
 c+=vec3(.072,.048,.012)*exp(-7.*length(p*vec2(1.,.8)+vec2(.085,-.067)));
  c=mix(c,vec3(dot(c,vec3(.25,.6,.15))),.15);
  gl_FragColor=vec4(c,1.);
 }`});
glassFX.add(new T.Mesh(new T.PlaneGeometry(2,2),optical));
let tw,th,mw,mh,outW,outH;
function resolution(f){
 outW=screen.width;outH=chase?screen.height:Math.round(screen.height*814/941);
 // The rear-view strip stays independent of the adaptive road buffer.
 mw=outW>=1920?800:600;mh=mw*.27;
 const base=min(outW,chase?2048:2304);
 tw=Math.round(max(base*f,min(base,chase?1152:1280)));th=Math.round(tw*outH/outW);
 if(canvas3.width!==outW||canvas3.height!==outH+mh)renderer.setSize(outW,outH+mh,false);
 outputStep.set(1/outW,1/outH);
 if(chase){
  const high=outW>=1920;
  bodyTarget.setSize(high?1536:1152,high?960:768)
 }
 buffer.samples=tw>=.92*base?min(4,renderer.capabilities.maxSamples):0;
 buffer.setSize(tw,th)
}
function renderView(ctx){
 projection.value.set(r.x,r.z,sin(r.body),-cos(r.body));
 brakeGlow.value=chase?(r.stop>.2||r.brakeHand>.15?1:.11):0;
 vehicle(r);
 const a=r.heading+r.slip, vib=r.shake*7+abs(r.v)*.045,tm=r.clock,ybob=vib*(.55*sin(tm*57)+.45*sin(tm*79));
 renderer.setScissorTest(true);
 function pass(rear){
 let w=rear?mw:tw,h=rear?mh:th,y=0;
 renderer.setScissor(0,y,w,h);renderer.setViewport(0,y,w,h);renderer.clear();
 camera.position.set(r.x-(rear?2*sin(a):.26*cos(a)),elevation(along(r)-(rear?2:0))+1.47+ybob*.005,r.z+(rear?2*cos(a):-.26*sin(a)));
 camera.aspect=w/h;
 camera.fov=rear?24:55+abs(r.v)*.109;
 camera.rotation.order='YXZ';
 camera.rotation.set((rear?-1:1)*grade(along(r))*.89,rear?PI-a:-r.heading-r.slip+.535*r.look,rear?0:-r.roll*.072+ybob*.00089);
 camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=rear?.04:-.108+r.braking*.028+ybob*.002;
 if(review?.view===0){roadside(camera)}
 else if(mode==='ready'&&chase){
   camera.position.set(r.x-4.08,elevation(0)+1.62,r.z+4.49);
   camera.lookAt(r.x,elevation(0)+1.09,r.z);
   camera.fov=49;camera.updateProjectionMatrix();
   camera.projectionMatrix.elements[8]=innerWidth>700?-.418:0
 }else if(chase){
   let dir=(r.camHeading??r.heading)+.075*r.look;
   let distance=6.49+abs(r.v)*.032;
   let g=grade(along(r))*cos(dir-at(r.i).a);
   camera.position.set(r.x-distance*sin(dir),elevation(along(r))+2.27-distance*g+ybob*.005,r.z+distance*cos(dir));
   camera.rotation.set(g-.14,-dir,-r.roll*.014);
   camera.fov=52+abs(r.v)*.11;camera.updateProjectionMatrix()
 }
 snowfall.moment.value=r.clock;snowfall.screenH.value=h;
 renderer.render(world,camera)
 }
 renderer.setRenderTarget(buffer);renderer.setScissorTest(false);
 renderer.setViewport(0,0,tw,th);renderer.setScissor(0,0,tw,th);
 pass(false);
 if(chase)renderCar();
 renderer.setRenderTarget(null);
 optical.uniforms.outside.value=chase;
 renderer.setScissorTest(true);renderer.setScissor(0,mh,outW,outH);renderer.setViewport(0,mh,outW,outH);
 optical.uniforms.velocity.value=review?.view===0?0:chase?min(.016,abs(r.v)*.00057):min(.015,abs(r.v)*.00052);
 optical.uniforms.focus.value=.5-.16*r.slip;
 renderer.render(glassFX,lens);if(!chase)pass(true);
 ctx.drawImage(canvas3,0,0,outW,outH,0,0,1672,chase?941:814);
}
