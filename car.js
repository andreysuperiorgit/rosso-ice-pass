let chase=false,vehicleRoot;
const vehicle=(()=>{
const scene=world,V=T.Vector3;
const group=(par=scene)=>{const a=new T.Group;par.add(a);return a}
function mesh(g,m,p=scene,x=0,y=0,z=0){const a=new T.Mesh(g,m);p.add(a);a.position.set(x,y,z);return a}
const boxG=new T.BoxGeometry(1,1,1);
function box(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){let a=mesh(boxG,m,p,x,y,z);a.scale.set(w,h,d);a.rotation.set(rx,ry,rz);return a}
const mat=(color,opt={})=>new T.MeshStandardMaterial({color,...opt}), flat=color=>new T.MeshBasicMaterial({color});
function cyl(p,m,x,y,z,r,h,rx=0,rz=0,n=24,r2=r){let a=mesh(new T.CylinderGeometry(r2,r,h,n),m,p,x,y,z);a.rotation.set(rx,0,rz);return a}
function grid(rows,material,parent=scene){let pts=[],idx=[],uv=[],w=rows[0].length;rows.forEach((row,i)=>row.forEach((v,j)=>{let k=pts.length/3;pts.push(...v);uv.push(j/(w-1),i/(rows.length-1));if(i*j)idx.push(k-w-1,k-w,k,k-w-1,k,k-1)}));let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();material.side=T.DoubleSide;return mesh(g,material,parent)}
function rod(p,m,start,end,r){let q=new V(...start),b=new V(...end),mid=q.clone().lerp(b,.5),a=cyl(p,m,...mid.toArray(),r,q.distanceTo(b),0,0,10);a.quaternion.setFromUnitVectors(new V(0,1,0),b.sub(q).normalize());return a}
function canvas(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m}
const origin={value:new T.Vector3()},wheels=[],car=group(bodyPass);vehicleRoot=car; car.rotation.order="YXZ";
function finish(tint,spec=.2,alpha=1){
 const base=new T.Color(tint).convertLinearToSRGB();
 return new T.ShaderMaterial({side:T.DoubleSide,transparent:alpha<1,depthWrite:alpha===1,uniforms:{origin,wood:{value:woods},grain:{value:ice},base:{value:base},sheen:{value:spec},opacity:{value:alpha}},vertexShader:`
 varying vec3 pos,N,vw;
 void main(){vec4 world=modelMatrix*vec4(position,1.);pos=world.xyz;N=normalize(mat3(viewMatrix)*mat3(modelMatrix)*normal);vw=(viewMatrix*world).xyz;gl_Position=projectionMatrix*vec4(vw,1.);}`,
 fragmentShader:`varying vec3 pos,N,vw;
 uniform vec3 origin,base;uniform sampler2D wood,grain;uniform float sheen,opacity;
 void main(){
 vec3 n=normalize(N);if(dot(vw,n)>0.)n=-n;
 vec3 eye=normalize(pos-cameraPosition);vec3 wn=normalize((vec4(n,0.)*viewMatrix).xyz);
 vec3 r=reflect(eye,wn);
 float f=pow(clamp(1.+dot(wn,eye),0.,1.),3.);
 float u=atan(r.x,r.z)*.59+dot(pos.xz,vec2(.007,-.009));
 vec3 env=texture2D(wood,vec2(u,.16+clamp(r.y,0.,.78))).rgb;
 env=mix(vec3(.39,.43,.47),env,smoothstep(-.26,.03,r.y));
 env=mix(env,vec3(.91,.95,1.),smoothstep(.41,.84,r.y));
 float a=.63+.30*wn.y+.21*dot(wn,normalize(vec3(-.5,.57,.53)));
 vec3 lit=base*a;
 float coat=sheen*(.18+f*.79+.4*max(0.,r.y));
 vec3 col=mix(lit,env,coat);
 float height=pos.y-origin.y;
 vec3 rel=pos-origin;
 float bumps=texture2D(grain,vec2(length(rel.xz),rel.y)*vec2(.76,2.38)).g;
 float snow=texture2D(grain,vec2(length(rel.xz),rel.y)*vec2(1.7,.73)).g;
 col*=.83+.19*smoothstep(.22,.96,height);
 float dirt=(1.-smoothstep(.17,.79,height+.14*(snow-.65)))*.57;
 col=mix(col,vec3(.385,.367,.33),dirt*.45*bumps);
 col+=.19*(bumps-.54)*dirt;
 float salt=texture2D(grain,vec2(length(rel.xz)*3.3,rel.y*8.83)).g;
 float fleck=smoothstep(.70,.94,salt+.07*bumps);
 col=mix(col,vec3(.75,.775,.82),dirt*(.23+fleck*.61));
 col*=.94+.06*smoothstep(.35,.8,height);
 col*=.973+.05*sin(pos.x*.42+pos.z*.29);
 
 
 col+=sheen*.33*pow(max(0.,dot(r,normalize(vec3(-.75,.41,.42)))),22.);
 col+=.018*vec3(.79,.85,1.);
 gl_FragColor=vec4(col,opacity);
 }`})
}
const white=finish(0xfaf8ed,.47),black=finish(0x171820,.16),coal=finish(0x303237,.12),tire=finish(0x212329,.02),rubber=finish(0x42454a,.035),glass=finish(0x111929,.76),cover=finish(0x16202a,.64,.76),steel=finish(0x95969a,.52),silver=finish(0xddd8c9,.35),red=finish(0xb71917,.15),navy=finish(0x121e41,.27),blue=finish(0x2597ce),maroon=finish(0x780c13,.3),amber=finish(0xc75812,.28),hot=flat(0xff6040);
const b=(m,...v)=>box(car,m,...v),tube=(m,a,b,r)=>rod(car,m,a,b,r);
function stamp(p,x,y,z,w,h,ang,yaw,fn){
 let map=canvas(840,Math.round(840*h/w),a=>{a.scale(840/w,840/w);fn(a,w,h)});
 map.anisotropy=min(12,renderer.capabilities.getMaxAnisotropy());map.colorSpace=T.NoColorSpace;
 let m=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 let q=mesh(new T.PlaneGeometry(w,h),m,p,x,y,z);q.rotation.set(ang,yaw,0,'YXZ');return q
}
const txt=(t,color,bg,font="Helvetica Neue")=>(a,w,h)=>{
 if(bg){a.fillStyle=bg;a.fillRect(0,0,w,h)}
 a.scale(.001,.001);a.font='900 '+Math.floor(h*936)+'px '+font;a.fillStyle=color;a.textAlign='center';a.textBaseline='middle';a.fillText(t,w*500,h*545,w*954)
};
const tag=(t,m,x,y,z,w,h,bg)=>stamp(car,x,y,z,w,h,0,0,txt(t,m,bg));
// A compact space frame and a removable rear engine cover.
b(black,0,.445,-.22,1.43,.41,3.37);b(coal,0,.258,.04,1.35,.122,3.36);
let stations=[[-2,.771,.684],[-1.95,.824,.733],[-1.4,.849,.796],[-.807,.832,.836],[-.58,.81,.855],[.36,.812,.896],[.72,.84,.922],[1.18,.874,.942],[1.82,.909,.931],[1.918,.888,.909]];
function loft(z,w,h){return [[-w,.48],[-w,h-.067],[-w+.01,h-.019],[-w+.035,h],[0,h+.016],[w-.035,h],[w-.01,h-.019],[w,h-.067],[w,.48]].map(([x,y])=>[x,y,z])}
grid(stations.map(v=>loft(...v)),white,car);
b(black,0,.537,-1.988,1.567,.278,.087);b(white,0,.318,-1.956,1.64,.204,.17);
// Fluted glass, recessed radiators, hood pins and front splitter.
const lensMap=canvas(128,128,g=>{
 const halo=g.createRadialGradient(64,65,4,64,64,64);
 halo.addColorStop(0,'#ffffff');halo.addColorStop(.38,'#fff9e4');halo.addColorStop(.81,'#efe0b3');halo.addColorStop(.97,'#756c5b');halo.addColorStop(1,'#212023');
 g.fillStyle=halo;g.fillRect(0,0,128,128);
 for(let j=0;j<20;j++){g.fillStyle='rgba(92,75,44,.17)';g.fillRect(6*j,0,2,128);g.fillStyle='#fffded99';g.fillRect(6*j+3,0,1,128)}
 g.fillStyle='#fffeefb5';g.fillRect(6,65,118,3)
});
lensMap.colorSpace=T.NoColorSpace;
const lamp=new T.MeshBasicMaterial({map:lensMap,side:T.DoubleSide});
b(black,0,.198,-1.981,1.72,.05,.22);
b(navy,0,.234,-2.047,1.642,.044,.032);
b(black,0,.322,-2.045,.93,.133,.029);
b(black,0,.55,-2.048,.616,.22,.057);
for(let j=0;j<8;j++){
 b(steel,0,.455+.026*j,-2.083,.602,.006,.007);
 b(coal,0,.266+.015*j,-2.068,.894,.004,.006);
}
for(let j=-5;j<=5;j++)b(coal,j*.081,.323,-2.07,.008,.125,.01);
b(navy,0,.547,-2.09,.139,.152,.012);
stamp(car,0,.55,-2.099,.125,.114,0,PI,txt('R','#ede6d4','#192538'));
for(const i of [-1,1]){
 b(black,i*.653,.328,-2.051,.262,.111,.029);
 b(amber,i*.7,.348,-2.069,.14,.036,.01);
 b(white,i*.773,.338,-1.88,.119,.182,.264);
 for(let j=0;j<3;j++){
   b([red,blue,navy][j],i*(.526+j*.06),.256,-2.071,.053,.038,.006,0,0,-.28);
   b([red,blue,navy][j],i*(.46+j*.054),.707,-1.977,.049,.015,.05,-.65)
 }
 for(let j=0;j<6;j++)b(black,i*.315,.778+j*.010,-1.516+j*.082,.328,.017,.041,-.13);
 cyl(car,steel,i*.666,.748,-1.8,.032,.016);
 tube(black,[i*.13,.865,-.866],[i*.594,.912,-.809],.01);
 tube(coal,[i*.67,.859,-.857],[i*.635,1.288,-.421],.014)
}
b(red,-.503,.263,-2.096,.037,.119,.039,.21);
stamp(car,0,1.265,-.438,1.265,.107,.817,PI,txt('R O S S O    C O R S E','#fdf7e9','#13253d'));
b(coal,0,.42,1.652,1.5,.27,.15);b(white,0,.72,1.906,1.762,.384,.063);b(black,0,.722,1.941,1.54,.236,.018);
for(let j=0;j<28;j++)b(coal,-.735+j*.054,.714,1.953,.005,.215,.008);
for(let j=0;j<8;j++)b(coal,0,.628+j*.026,1.957,1.42,.004,.004);
b(white,0,.56,1.954,1.57,.108,.042);
b(black,0,.545,1.983,.58,.134,.017);
tag('TO   27  86','#161922',0,.545,1.994,.55,.114,'#c7c5b8');
b(white,0,.889,1.923,1.71,.105,.065);
tag('R O S S O    •    S 4','#1d1b20',0,.889,1.96,.79,.087);
const roof=[[-.84,.846,.784],[-.37,1.292,.682],[-.275,1.356,.667],[-.12,1.37,.66],[.63,1.36,.667],[.751,1.34,.687]];
grid(roof.map(([z,h,w])=>loft(z,w,h).map(([x,y,k])=>[x,y===.48?.849:y,k])),white,car);
grid([[[-.77,.853,-.858],[.77,.853,-.858]],[[-.65,1.336,-.346],[.65,1.336,-.346]]],glass,car);
b(black,0,1.016,.751,1.28,.265,.133);
b(black,0,1.002,1.18,1.31,.068,.644);
for(let i of [-1,1]){
 // The intercooler ducts and bracing are visible through the glazed hatch.
 b(coal,i*.36,1.008,1.22,.461,.086,.564,-.167);
 for(let j=0;j<11;j++)b(steel,i*.36,1.061-.007*j,1.02+j*.045,.348,.016,.018);
 tube(silver,[i*.587,1.196,.802],[i*.092,.874,1.724],.056);
 tube(steel,[i*.61,.99,.883],[i*.09,1.253,.804],.024);
 tube(steel,[i*.65,.391,1.76],[i*.32,.23,1.89],.027);
 tube(steel,[i*.55,.502,1.7],[i*.43,.21,1.87],.012);
 b(black,i*.46,.361,1.788,.201,.27,.12);
 for(let j=0;j<8;j++)b(steel,i*.405,.25+.028*j,1.853,.088,.009,.021);
}
cyl(car,steel,0,.339,1.825,.121,.634,0,PI/2,36);
for(let x of [-.235,.235])cyl(car,coal,x,.336,1.825,.124,.022,0,PI/2,36);
cyl(car,steel,.373,.316,1.956,.056,.17,PI/2);
cyl(car,black,.373,.316,2.045,.044,.017,PI/2);
const hatch=(u,t,off=0)=>[u*(.677+.113*t),1.348-.398*t+.027*sin(PI*t)+off,.765+1.092*t];
const row=(f,n=10)=>Array.from({length:n+1},(_,j)=>f(j/n));
grid(row(t=>row(u=>hatch(u*2-1,t))),cover,car);
for(let j=0;j<4;j++)for(let k=0;k<4;k++){
 let t=.057+.037*j,x=(k-1.5)*.303;
 b(black,x,hatch(0,t)[1]+.014,hatch(0,t)[2],.239,.024,.044,.32);
 b(rubber,x,hatch(0,t)[1]+.026,hatch(0,t)[2]+.017,.233,.01,.014)
}
b(navy,0,1.44,.815,1.403,.181,.118,.15);
b(white,0,1.539,.762,1.488,.03,.277,.095);
stamp(car,0,1.444,.881,1.355,.145,.15,0,txt('ROSSO CORSE','#fffef3'));
b(black,0,1.388,.151,.493,.043,.481);b(white,0,1.423,.18,.532,.035,.465,-.09);
tube(black,[.35,1.38,.29],[.35,1.776,.437],.006);
for(const i of [-1,1]){
 for(let j=0;j<4;j++)b(black,i*.902,.882,1.322+j*.065,.03,.021,.036,.13);
 
 const plate=(x,y,z,w,h,fn,tilt=0)=>stamp(car,x*i,y,z,w,h,tilt,PI/2*i,fn);
 b(coal,i*.911,.707,1.385,.004,.119,.22);
 b(black,.805*i,.67,1.946,.15,.25,.056);
 b(maroon,.805*i,.661,1.973,.129,.222,.036);
 b(amber,.805*i,.739,1.995,.112,.049,.008);
 b(hot,.805*i,.626,1.995,.117,.086,.009);
 for(let j=0;j<4;j++)b(maroon,.805*i,.597+.022*j,2.002,.119,.004,.004);
 tag('VELOCE','#211e22',.513*i,.56,1.979,.393,.082);
 for(let j=0;j<3;j++)b([navy,blue,red][j],i*(.5+.11*j),.891,1.959,.095,.07,.009,0,0,.37);
 grid(row(t=>[hatch(i,t,.004),hatch(i*1.029,t,.007),hatch(i*1.048,t,.02),hatch(i*1.118,t,.018),hatch(i*1.141,t,-.018),[i*(.841+t*.04),.905,.765+1.092*t]]),white,car);
 b(black,i*.693,1.446,.789,.032,.18,.23,.09);
 b(coal,i*.797,.575,-1.98,.039,.19,.02);
 for(let x of [.43,.677]){cyl(car,steel,i*x,.594,-2.047,.113,.044,PI/2);cyl(car,black,i*x,.594,-2.072,.106,.029,PI/2);mesh(new T.CircleGeometry(.094,32),lamp,car,i*x,.594,-2.09)}
 // Bonded side glass, window seals, mirrors and the thick side intakes.
 function windowPt(y,z,dx=0){return [i*(.806-.256*(y-.88)+dx),y,z]}
 const rect=[[-.805,.88],[-.317,1.332],[.685,1.331],[.708,.916]];
 function sheet(k,dx,m){let pts=rect.map(([z,y])=>windowPt(1.11+(y-1.11)*k,.06+(z-.06)*k,dx));grid([[pts[0],pts[1]],[pts[3],pts[2]]],m,car)}
 sheet(1,.008,black);sheet(.928,.013,glass);
 tube(black,windowPt(.908,.289,.034),windowPt(1.315,.286,.018),.022);
 tube(coal,windowPt(.888,-.48,.016),windowPt(1.293,-.274,.019),.008);
 b(coal,i*.883,.955,-.643,.181,.031,.047);b(black,i*.97,.99,-.674,.194,.092,.115,0,-.17*i);
 b(steel,i*.977,.992,-.612,.158,.067,.012,0,-.17*i);
 b(white,i*.795,.545,-.121,.086,.632,1.528);
 b(black,i*.841,.226,-.16,.037,.086,1.644);b(red,i*.858,.244,-.16,.027,.037,1.61);
 for(let z of [-.745,.367])b(coal,i*.839,.556,z,.005,.574,.007);
 b(black,i*.845,.806,.237,.018,.036,.134);
 grid([[[.815,.855],[.695,1.316],[.742,1.34],[.779,1.331],[.864,.919]],[[.867,.868],[.811,1.221],[.88,1.261],[.934,1.236],[.961,.931]],[[.895,.906],[.88,.979],[.91,1.032],[.921,1.054],[.942,.942]]].map((r,j)=>r.map(([x,y],k)=>[x*i,y,[.437,.494,.534,.601,.526][k]+[0,.21,.917][j]])),white,car);
 grid([[[i*.826,.899,.531],[i*.913,.934,.706]],[[i*.75,1.294,.554],[i*.887,1.21,.712]]],black,car);
 grid([[[i*.823,.941,.531],[i*.913,.962,.708]],[[i*.766,1.253,.554],[i*.889,1.198,.712]]],coal,car);
 plate(.926,.832,1.147,.319,.082,txt('  TURBO  ','#e6e5e3','#242936'));
 plate(.844,.814,-.253,.435,.048,txt('  ROSSO   /   CORSE  ','#e7e4dc','#152138'));
 plate(.849,.563,-.112,1.307,.543,(a,w,h)=>{
 a.scale(.001,.001);
 for(let j=0;j<3;j++){a.strokeStyle=['#182345','#2f87c4','#d81c24'][j];a.lineWidth=44;
 a.beginPath();a.moveTo(0,387+47*j);a.lineTo(458,387+47*j);a.lineTo(1254,-4+47*j);a.lineTo(1320,-4+47*j);a.stroke()}
 a.fillStyle='#19202f';a.fillRect(295,36,438,454);a.fillStyle='#f3f1e7';a.fillRect(301,86,426,396);
 a.fillStyle='#191920';a.font='900 368px Helvetica';a.fillText('27',308,423,392);
 a.fillStyle='#fff';a.font='bold 41px Helvetica';a.fillText('ICE PASS     /     1986',331,76,380);
 a.fillStyle='#151f35';a.font='italic 900 67px Helvetica';a.fillText('ROSSO',814,467);
 });
 for(let z of [-1.29,1.27]){
 let hub=group(car),roller=group(hub);hub.position.set(.801*i,.33,z);wheels.push({hub,roller,z});
 cyl(roller,tire,0,0,0,.34,.241,0,PI/2,36);
 for(const [x,r,m] of [[.12,.329,tire],[.126,.31,rubber],[.13,.296,tire],[.135,.24,black],[.14,.229,silver],[.146,.212,white],[.158,.085,silver],[.162,.054,coal],[.17,.029,red]])cyl(roller,m,i*x,0,0,r,.014,0,PI/2,32);
 for(let j=0;j<15;j++){
 let a=j*TAU/15;
 box(roller,black,i*.155,.171*sin(a),.171*cos(a),.012,.037,.051,-a);
 if(j%3===0)cyl(roller,black,i*.175,.062*sin(a),.062*cos(a),.012,.018,0,PI/2,7)
 }
 let verts=row(t=>{
 let th=-.31+t*(PI+.62),y=.33+.395*sin(th),dz=.411*cos(th);
 return [[.883,y-.014,dz*.98],[.948,y,dz],[.964,y+.015,dz*1.02],[.961,y+.043,dz*1.083],[.93,y+.075,dz*1.135],[.84,y+.128,dz*1.286]].map(([x,h,o])=>[x*i,h,z+o])},32);
 grid(verts,white,car);
 for(let j=4;j<31;j+=5){let v=verts[j][2];cyl(car,rubber,v[0]+i*.003,v[1],v[2],.009,.008,0,PI/2,8)}
 
 grid(verts.map(a=>[a[0],[.637*i,a[0][1]-.017,a[0][2]]]),black,car);
 b(red,i*.826,.214,z+.421,.285,.25,.021,-.131);
 b(coal,i*.826,.318,z+.433,.266,.033,.02);
 if(z>0){
 b(black,i*.926,.343,1.755,.067,.236,.05);
 b(red,i*.798,.224,1.84,.402,.022,.354,.19);b(red,i*.954,.326,1.791,.024,.195,.32,.16);
 b(black,i*.773,.224,1.985,.39,.009,.012);
 tube(steel,[i*.751,.509,1.948],[i*.533,.274,1.965],.008);
 }
 }
}
stamp(car,0,1.024,1.699,.446,.14,-1.23,0,txt('ICE PASS','#ffc136','#111929'));
car.traverse(o=>{if(o.isMesh){let m=o.material;if(m.isMeshStandardMaterial&&!m.userData.lifted){m.userData.lifted=true;m.emissive.copy(m.color).multiplyScalar(.14).addScalar(.035)}}});
// Batch stationary body panels and each wheel independently. Moving hubs stay separate.
function batch(parent){
 const sets=new Map();
 for(const child of parent.children){
   if(!child.isMesh||child.material.transparent)continue;
   if(!sets.has(child.material))sets.set(child.material,[]);
   sets.get(child.material).push(child)
 }
 for(const [m,set] of sets){
  if(set.length<2)continue;
  const pos=[],norm=[],uv=[],faces=[];
  for(const obj of set){
   obj.updateMatrix();
   const g=obj.geometry.clone().applyMatrix4(obj.matrix),base=pos.length/3;
   pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
   for(const idx of g.index.array)faces.push(idx+base);
   parent.remove(obj);g.dispose()
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  geo.setIndex(faces);mesh(geo,m,parent)
 }
}
batch(car);for(const {roller} of wheels)batch(roller);
const ao=canvas(256,256,g=>{
 for(let i=0;i<36;i++){g.fillStyle='rgba(0,0,0,.065)';g.beginPath();g.roundRect(2+i*1.35,2+i*.89,252-i*2.7,252-i*1.78,46);g.fill()}
});
let shade=mesh(new T.PlaneGeometry(3.15,5.45),new T.MeshBasicMaterial({transparent:true,opacity:.68,map:ao,depthWrite:false}),scene);
shade.rotation.order='YXZ';
const puff=canvas(128,128,g=>{let grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#fff');grad.addColorStop(.45,'rgba(255,255,255,.62)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,128,128)});
const cloud=group(),snow=[];
for(let i=0;i<64;i++){
 let m=new T.Sprite(new T.SpriteMaterial({map:puff,depthWrite:false,transparent:true,color:0xe6edf7}));cloud.add(m);snow.push(m)
}
let points=[],last=-1;
const halos=[];
for(const i of [-1,1]){
 for(const front of [true,false]){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:puff,depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:front?0xffe6be:0xff391a}));
 car.add(sprite);sprite.position.set(i*(front?.55:.805),front?.594:.628,front?-2.13:2.035);sprite.scale.set(front?.92:.52,front?.52:.32,1);
 halos.push({sprite,front})
 }
}

return function update(r){
 car.visible=cloud.visible=shade.visible=chase;
 if(!chase)return;
 const s=along(r),g=grade(s),rot=wrap(r.body-at(r.i).a),height=elevation(s);
 car.position.set(r.x,height+.02,r.z);origin.value.copy(car.position);
 car.rotation.set(g*cos(rot)-.0022*r.ax,-r.body,-.004*r.ay-g*sin(rot));
 shade.position.set(r.x,height+.027,r.z);shade.rotation.set(-PI/2+g*cos(rot),-r.body,-g*sin(rot));
 const braking=r.stop>.2||r.brakeHand>.15;
 hot.color.set(braking?0xffb697:0xe3371a);
 for(const {sprite,front} of halos)sprite.material.opacity=front?.35:braking?.88:.125;
 for(const {hub,roller,z} of wheels){
  hub.rotation.y=z<0?-r.rack:0;
  roller.rotation.x=-r.distance/.35
 }
 if(r.clock<last||r.clock-last>.18)points=[];
 if(last!==r.clock) {
 const z=1.38;
 for(let side of [-1,1]){
 let l=points.length;
 points.unshift({t:r.clock,x:r.x+side*.83*cos(r.body)-z*sin(r.body),z:r.z+side*.83*sin(r.body)+z*cos(r.body),y:height+.19,v:r.spray,side,dir:r.body,k:sin(r.clock*118+side)})
 }
 points.length=min(points.length,snow.length);last=r.clock;
 }
 snow.forEach((m,i)=>{
 let o=points[i];m.visible=!!o;if(!o)return;
 let t=r.clock-o.t,d=t*(o.side*(1.9+o.k)+o.k-2.8*r.slip);
 m.position.set(o.x+d*cos(o.dir),o.y+t*(1.7+.82*o.k),o.z+d*sin(o.dir));
 m.material.opacity=min(.39,.91*o.v)*max(0,1-t*1.86)**1.65;
 m.scale.setScalar(.39+t*(5.2+o.k))
 })
}
})();
