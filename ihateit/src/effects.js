const words=[
 ['那天的太阳，落了很久。','直到街灯都不再等它。','海水泛上来，又退了回去。','铁轨的尽头，还搁着半个夏天。','风把汽笛声吹得很远。'],
 ['我认得回家的路。','只是那扇窗已经换了灯。','雪又盖住了先前的脚印。','路灯照着一把合上的伞。','每年冬天，天都黑得更早。'],
 ['楼上的人，一盏一盏地睡了。','天亮以前，再走一条街。','雨停在了第十二层。','门后的收音机一直开着。','末班车的尾灯拐进了雨里。']
];
const roll=rng(7918);
for(let i=0;i<1750;i++)flakes.push([roll()*26,roll()*15,roll()*26,roll(),roll()*6.28]);
function blocked(x,z){
  const u=x-cam.x,v=z-cam.z;
  if(u*u+v*v<4)return false;
  for(const m of blocks.values()){
    if(m.ox>Math.max(cam.x,x)+2||m.oz>Math.max(cam.z,z)+2||m.ox+42<Math.min(cam.x,x)||m.oz+42<Math.min(cam.z,z))continue;
    for(const h of m.hits){
      if(h[2]-h[0]<1||h[3]-h[1]<1)continue;
      const x1=(h[0]-cam.x)/(u||1e-7),x2=(h[2]-cam.x)/(u||1e-7),z1=(h[1]-cam.z)/(v||1e-7),z2=(h[3]-cam.z)/(v||1e-7);
      if(Math.max(0,Math.min(x1,x2),Math.min(z1,z2))<Math.min(.986,Math.max(x1,x2),Math.max(z1,z2)))return true;
    }
  }
  return false;
}
function halo(x,y,r,color,gain){
  if(r<1||gain<.006)return;
  r=Math.min(r,width*.65);g.globalAlpha=limit(gain,0,1);
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color+'fc');grad.addColorStop(.16,color+'8c');
  grad.addColorStop(.44,color+'39');grad.addColorStop(1,color+'00');
  g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
}
function bird(b){
  const t=film+b.word,ay=1.25+.09*Math.sin(t*.93);
  const c=project(b.x,ay,b.z);if(!c||c[3]>32||blocked(b.x,b.z))return;
  const [x,y,scale,z]=c;
  const u=.3*Math.sin(t*.76)+.8;
  const corner=(a,k,d=0)=>project(b.x+.71*(a*Math.cos(u)-d*Math.sin(u)),ay+.71*k,b.z+.71*(a*Math.sin(u)+d*Math.cos(u)));
  function face(fill,...pts){
    if(pts.some(p=>!p))return;
    g.fillStyle=fill;g.beginPath();for(const p of pts)g.lineTo(p[0],p[1]);g.closePath();g.fill();
  }
  g.globalCompositeOperation='lighter';halo(x,y,scale*.58,'#ef2e1a',.19);g.globalCompositeOperation='source-over';
  const a=corner(-.51,.22),n=corner(-.33,.31),l=corner(-.1,-.08),r=corner(.14,-.052),m=corner(.02,.08),tail=corner(.62,.24);
  const base=corner(0,-.146),wing=.27+.11*Math.cos(t*1.64);
  const up=corner(.08,wing,.63),down=corner(.05,wing,-.64);
  g.globalAlpha=limit((32-z)/10,0,1);
  face('#a6120f',l,up,r);face('#fb3d20',l,up,m);face('#ff6541',r,tail,m);face('#b41009',r,m,base);
  face('#ff4b21',a,n,corner(-.275,.242));face('#ff3814',n,l,m);face('#c41c11',l,base,m);
  face('#ff2a16',l,r,down);face('#ff7853',m,r,down);g.globalAlpha=1;
}
function discover(){
  for(const m of blocks.values()){
    const b=m.bird;
    if(!b||found.has(b.key)||square(avatar.x-b.x)+square(avatar.z-b.z)>3.2)continue;
    found.add(b.key);
    if(found.size>400)found.delete(found.values().next().value);
    i18n.verse(view,b.word);$('ghost').classList.add('visible');
    clearTimeout(wordTimer);wordTimer=setTimeout(()=>$('ghost').classList.remove('visible'),4400);
    for(let i=0;i<78;i++)particles.push([b.x,1.27,b.z,roll()*3-1.5,roll()*2.7,roll()*3-1.5,film]);
  }
}
// Open vertical columns between the service buildings. A little overhang
// at the sill and a full dry strip under the steel canopy.
function exposedToRain(x,y,z){
  const X=x-40*Math.round(x/40),Z=z-40*Math.round(z/40);
  const alongX=Math.abs(X)>Math.abs(Z),u=alongX?Z:X,t=alongX?X:Z;
  if(Math.abs(u)>3.78&&Math.abs(t)>=4)return false;
  if(u< -2.73&&t>9.84&&t<13.52&&y<3.87)return false;
  return true;
}
function rainDrips(t){
  g.strokeStyle='#f5c49c';
  for(const m of blocks.values()){
    if(!m.drips||Math.abs(m.ox+20-cam.x)>39||Math.abs(m.oz+20-cam.z)>39)continue;
    for(const [x,y,z] of m.drips){
      const depth=square(x-cam.x)+square(z-cam.z);
      if(depth>230||blocked(x,z))continue;
      const seed=windowSeed(x,y,z);
      const age=unit(t+seed*1.5,.89+seed*.57);
      const h=y-4.905*age*age;
      if(h<.08)continue;
      const a=project(x,h,z),b=project(x,Math.min(y,h+.032+.11*age),z);
      if(!a||!b)continue;
      g.globalAlpha=.62/(1+depth*.047);g.lineWidth=limit(a[2]*.005,.55,2.1);
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
    }
  }
}
function air(){
  g.clearRect(0,0,width,height);g.globalCompositeOperation='lighter';
  if(view===0){
    const s=project(cam.x,cam.y+12,cam.z+100);
    if(s&&s[3]>45){halo(s[0],s[1],s[2]*38,'#ff3909',.16)}
  }
  for(const m of blocks.values()){
    if(!visible(m))continue;
    for(const [x,y,z,r,c,a] of m.lights){
      const u=project(x,y,z);
      if(!u||u[3]>65||u[0]<-100||u[0]>width+100||u[1]<-120||u[1]>height+120||blocked(x,z))continue;
      halo(u[0],u[1],u[2]*r,c,a*Math.min(1,18/u[3]));
    }
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  for(const m of blocks.values())if(m.bird&&!found.has(m.bird.key))bird(m.bird);
  if(!prefs.motion){g.globalAlpha=1;return}
  const t=film,count=view===0?310:view===1?1750:1570;
  if(view===2)rainDrips(t);
  for(let i=0;i<count;i++){
    const a=flakes[i];
    const x=cam.x+unit(a[0]-cam.x+t*(view===2?-.8:.32)+.28*Math.sin(t+a[4]),26)-13;
    const z=cam.z+unit(a[2]-cam.z,26)-13;
    const y=unit(a[1]-t*(view===0?.23+a[3]*.42:view===1?.6+a[3]:8+a[3]*6),15);
    const p=project(x,y,z);if(!p||p[0]<-4||p[0]>width+4||p[1]<-40||p[1]>height)continue;
    if(view===2&&(!exposedToRain(x,y,z)||blocked(x,z)))continue;
    const size=limit((.004+.01*a[3])*p[2],.37,4.5);
    const a1=limit((14-p[3])*.41,0,1)*Math.min(1,p[3]*1.34);
    g.globalAlpha=a1*(view===2?.08+.21*a[3]:.22+.51*a[3]);
    if(view===2){
      const end=project(x-.009,Math.max(.012,y-.13),z);
      if(!end||y<.025)continue;
      g.strokeStyle='#bbebe4';g.lineWidth=size*.57;
      g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(end[0],end[1]);g.stroke();
    }else{
      g.fillStyle=view===1?'#f0f5ff':(a[3]>.84?'#ffd397':'#1a0805');
      g.beginPath();g.ellipse(p[0],p[1],size,view===1?size:size*.45,a[4]+t,0,tau);g.fill();
    }
  }
  for(let i=particles.length-1;i>=0;i--){
    const b=particles[i],t=film-b[6];
    if(t>2){particles.splice(i,1);continue}
    const p=project(b[0]+b[3]*t,b[1]+b[4]*t-t*t,b[2]+b[5]*t);if(!p||p[3]<.2)continue;
    const [x,y,k]=p,w=.028*k;
    g.globalAlpha=1-t*.5;g.fillStyle='#ff3823';g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y-w*.43);g.lineTo(x+w*Math.sin(t*8),y+w*.7);g.fill();
  }
  g.globalAlpha=1;
}
let ready=false,refresh=true,nextSea=0;
function fit(){
  width=innerWidth;height=innerHeight;
  const dpi=Math.min(devicePixelRatio||1,1.5,2048/width);
  field.width=width*dpi;field.height=height*dpi;g.setTransform(dpi,0,0,dpi,0,0);
  camera();engine?.size();refresh=true;ink.stamp($('stamp'));
}
function rebuild(){
  clearWorld();stream();camera();bank=null;bank=bake(view);engine.set();lastDraw='';refresh=true;
}
function renderScene(now){
  stream();camera();
  const p=avatar,pose=[cam.x.toFixed(4),cam.y.toFixed(4),cam.z.toFixed(4),p.yaw.toFixed(5),p.pitch.toFixed(5)].join('_');
  if(lastDraw!==pose||refresh||(engine.gpu&&view!==1&&prefs.motion&&now>nextSea)){
    refresh=engine.render(lastDraw!==''&&lastDraw!==pose);lastDraw=pose;nextSea=now+65;
  }
  air();
}
async function initialise(){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(gl)try{engine=makeGPU(gl)}catch(e){console.error(e)}
  if(!engine){
    if(gl){const c=canvas.cloneNode(false);canvas.replaceWith(c);engine=softwareRenderer(c)}
    else engine=softwareRenderer(canvas);
  }
  try{
    await Promise.all(plates.map(img=>img.decode()));
    fit();rebuild();ready=true;renderScene(performance.now());body.classList.add('built');
  }catch(e){console.error(e);tell('sceneError')}
}
