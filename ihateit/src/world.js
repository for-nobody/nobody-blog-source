// Metres; east is +X, high is +Y, north (towards the sun) is +Z.
const body=document.body, street=$('world'), canvas=$('scene'), field=$('field');
const plates=all('#plates img'), g=field.getContext('2d');
const unit=(n,m)=>((n%m)+m)%m, square=x=>x*x, frac=x=>x-Math.floor(x);
const avatar={x:0,z:5,y:0,vx:0,vz:0,vy:0,crouch:0,stride:0,yaw:0,pitch:.115,fast:false};
const slots=[null,null,null],held=new Set(),drag={x:0,z:0};
const skyColors=[[128,43,32],[113,124,148],[102,179,166]];
const seedFor=(i,j,w)=>Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(w+4,83492791);
const colors3d=new Map();
function tint(s){
  if(colors3d.has(s))return colors3d.get(s);
  if(s.length==4)s='#'+s[1]+s[1]+s[2]+s[2]+s[3]+s[3];
  const c=parseInt(s.slice(1),16);
  const v=[c>>16,(c>>8)&255,c&255];colors3d.set(s,v);return v;
}
const diff3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm3=a=>{let s=Math.hypot(...a)||1;return [a[0]/s,a[1]/s,a[2]/s]};
let width,height,film=0,changing=false,opening=true,bank,engine=null,lastDraw='',wordTimer;
const cam={},blocks=new Map(),found=new Set(),flakes=[],particles=[];
const windowSeed=(x,y,z)=>frac(Math.sin(x*11.64+z*68.47+y*25.934+11.58)*24713.8);
class Mesh {
  constructor(i,j,near,scene){
    this.i=i;this.j=j;this.near=near;this.ox=i*40;this.oz=j*40;this.scene=scene;
    this.rand=rng(seedFor(i,j,scene));this.hits=[];this.lights=[];
    this.data=[];this.bird=null;
  }
  hit(x,z,w,d){this.hits.push([x-w/2,z-d/2,x+w/2,z+d/2])}
  glow(x,y,z,r,c,s=1){this.lights.push([x,y,z,r,c,s])}
  face(a,b,c,d,col,mat,U,V){
    const ab=diff3(b,a),ad=diff3(d||c,a),n=norm3(cross3(ab,ad));
    const rgb=tint(col),nx=Math.abs(n[0]),ny=Math.abs(n[1]);
    const k=mat===1?1:(.68+ny*.32+nx*.19)*(mat?1.11:1);
    const r=rgb[0]*k,g=rgb[1]*k,bv=rgb[2]*k;
    const seed=windowSeed(Math.round((a[0]+c[0])*.5),Math.round((a[1]+c[1])*.5),Math.round((a[2]+c[2])*.5));
    const arr=this.data,ox=this.ox,oz=this.oz;
    function vertex(p,u,v){
      const ao=mat===1?1:.65+.35*Math.min(1,Math.max(p[1]*1.88,0));
      arr.push(p[0]-ox,p[1],p[2]-oz,u,v,mat,r*ao,g*ao,bv*ao,seed)
    }
    vertex(a,0,0);vertex(b,U,0);vertex(c,U,V);
    if(d){vertex(a,0,0);vertex(c,U,V);vertex(d,0,V)}
  }
  tri(a,b,c,col,mat=0){this.face(a,b,c,null,col,mat,1,1)}
  quad(a,b,c,d,col,mat=0,u=1,v=1){this.face(a,b,c,d,col,mat,u,v)}
  box(x,y,z,w,h,d,col,mat=0,solid=false){
    if(solid)this.hit(x,z,w,d);
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z-d/2,k=z+d/2;
    const size=mat===10?3.2:mat===4?2.1:mat===7?9:4;
    const uw=Math.max(.08,w/size),vh=Math.max(.08,h/size),ud=Math.max(.08,d/size);
    const a=[l,t,f],m=[r,t,f],c=[r,t,k],e=[l,t,k],p=[l,b,f],q=[r,b,f],s=[r,b,k],v=[l,b,k];
    this.quad(a,m,q,p,col,mat,uw,vh);this.quad(m,c,s,q,col,mat,ud,vh);
    this.quad(c,e,v,s,col,mat,uw,vh);this.quad(e,a,p,v,col,mat,ud,vh);
    this.quad(e,c,m,a,col,mat,uw,ud);
    if(b>.02)this.quad(p,q,s,v,col,mat,uw,ud);
  }
  rod(a,b,r,col,mat=0,n=5){
    const w=norm3(diff3(b,a)),u=norm3(cross3(w,Math.abs(w[1])<.95?[0,1,0]:[1,0,0])),v=cross3(w,u);
    let prevA,prevB;
    for(let k=0;k<=n;k++){
      const c=r*Math.cos(k*tau/n),s=r*Math.sin(k*tau/n);
      const x=c*u[0]+s*v[0],y=c*u[1]+s*v[1],z=c*u[2]+s*v[2];
      const p=[a[0]+x,a[1]+y,a[2]+z],q=[b[0]+x,b[1]+y,b[2]+z];
      if(k)this.quad(prevA,p,q,prevB,col,mat,.2,1);
      prevA=p;prevB=q;
    }
  }
  ball(x,y,z,rx,ry,rz,col,mat=0,n=6){
    const top=[x,y+ry,z],bottom=[x,y-ry,z];let a,b;
    for(let i=0;i<=n;i++){
      const u=Math.cos(i*tau/n)*rx,v=Math.sin(i*tau/n)*rz;
      const c=[x+u*.87,y+ry*.49,z+v*.87],d=[x+u,y-ry*.33,z+v];
      if(i){this.tri(a,c,top,col,mat);this.quad(a,c,d,b,col,mat);this.tri(b,d,bottom,col,mat)}
      a=c;b=d;
    }
  }
  finish(){this.data=new Float32Array(this.data);return this}
}
let cell='';
function stream(force=false){
  const i=Math.floor(avatar.x/40),j=Math.floor(avatar.z/40);
  const sector=i+','+j;
  if(!force&&cell===sector)return;
  cell=sector;
  const wanted=new Set();
  for(let di=-2;di<=2;di++)for(let dj=-2;dj<=2;dj++){
    const a=i+di,b=j+dj,key=a+','+b,near=Math.abs(di)<2&&Math.abs(dj)<2;
    wanted.add(key);
    if(blocks.get(key)?.near===near)continue;
    if(blocks.has(key))engine?.drop(blocks.get(key));
    const m=new Mesh(a,b,near,view);
    if(view===0)harborBlock(m,a,b,near);else cityBlock(m,view,a,b,near);
    const pick=rng(seedFor(a,b,view+8));
    if((!a&&!b||pick()<.39)&&(view!==0||a<=0)){
      const id=view+'/'+key;
      m.bird={x:a*40+(pick()-.5)*2.8,z:b*40+(!a&&!b?19:11+pick()*17),key:id,
        word:(!a&&!b?0:Math.floor(1+pick()*4))};
    }
    blocks.set(key,m.finish());
  }
  for(const [key,m] of blocks)if(!wanted.has(key)){engine?.drop(m);blocks.delete(key)}
  lastDraw='';
}
function clearWorld(){
  for(const m of blocks.values())engine?.drop(m);
  blocks.clear();cell='';lastDraw='';
}
function camera(){
  const p=avatar,speed=prefs.motion&&p.y===0?Math.min(1,Math.hypot(p.vx,p.vz)*.5):0;
  const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),sp=Math.sin(p.pitch),cp=Math.cos(p.pitch);
  const stride=speed*.023*Math.sin(p.stride);
  const eye=1.67+p.y-.66*p.crouch+speed*.023*Math.sin(p.stride*2);
  const f=Math.min(height*.967,Math.max(width*.625,height*.675));
  Object.assign(cam,{x:p.x+stride*cy,y:eye,z:p.z-stride*sy,sy,cy,sp,cp,f,
      r:[cy,0,-sy],u:[-sp*sy,cp,-sp*cy],d:[cp*sy,sp,cp*cy]});
}
function project(x,y,z){
  const X=x-cam.x,Z=z-cam.z,Y=y-cam.y;
  const fw=X*cam.sy+Z*cam.cy,depth=fw*cam.cp+Y*cam.sp;
  if(depth<.09)return null;
  const k=cam.f/depth;
  return [width*.5+(X*cam.cy-Z*cam.sy)*k,height*.5-(Y*cam.cp-fw*cam.sp)*k,k,depth];
}
function visible(m){
  if(m.i===0&&view===0)return true;
  const x=m.ox+20-cam.x,z=m.oz+20-cam.z;
  const ahead=x*cam.sy+z*cam.cy;
  return Math.abs(cam.sp)>.54||ahead> -32&&Math.abs(x*cam.cy-z*cam.sy)<(ahead+34)*(width*.5/cam.f)+36;
}
function moveAxis(p,dx,dz){
  let x=p.x+dx,z=p.z+dz;
  if(view===0)x=Math.min(5.13,x);
  for(const m of blocks.values()){
    if(Math.abs(x-m.ox-20)>27||Math.abs(z-m.oz-20)>27)continue;
    for(const h of m.hits){
      const r=.27;
      if(x<=h[0]-r||x>=h[2]+r||z<=h[1]-r||z>=h[3]+r)continue;
      if(dx)x=dx>0?h[0]-r:h[2]+r;
      if(dz)z=dz>0?h[1]-r:h[3]+r;
    }
  }
  p.x=x;p.z=z;
}
