// GPU renderer. A mirrored camera renders a second low-resolution color/depth
// pass of the same city for pavement, rainwater and the harbour surface.
const commonGL=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform vec3 rightV,upV,frontV,eye,fog;
uniform vec2 lens;
uniform int world;
uniform float t;
uniform bool reflection;
float depthZ(float z){return 1.00067-.11004/z;}
`;
const cityVS=commonGL+`
layout(location=0) in vec3 position;
layout(location=1) in vec3 uvMat;
layout(location=2) in vec4 color;
uniform vec2 offset;
out vec3 uv;
out vec4 shade;
out vec3 P;
void main(){
  uv=uvMat;shade=vec4(color.rgb/255.,color.a);
  P=position+vec3(offset.x,0,offset.y);
  vec3 p=P;p.y=reflection?-p.y:p.y;p.y-=eye.y;
  float z=dot(p,frontV);
  gl_Position=vec4(vec2(dot(p,rightV),dot(p,upV))/lens,z*1.00067-.11004,z);
}`;
const cityFS=commonGL+`
uniform sampler2DArray atlas;
uniform sampler2D dome;
in vec3 uv;
in vec4 shade;
in vec3 P;
out vec4 fragment;
float nearLamp(vec3 delta,float radius){return 1./(1.+dot(delta,delta)*radius);}
void main(){
  if(P.y<-.014)discard;
  vec3 rel=P-vec3(0.,eye.y,0.);
  float d=length(rel);
  vec3 color=shade.rgb;
  float mat=floor(uv.z+.5);
  vec2 pos=mod(P.xz+eye.xz+20.,40.)-20.;
  vec2 st=abs(pos.x)<abs(pos.y)?pos.xy:pos.yx;
  if(mat>1.5){
    vec4 wall=texture(atlas,uv);
    color*=wall.rgb;
    bool cabin=mat==6.||(world==1&&mat==8.);
    if((cabin||mat==7.)&&wall.a<.99){
      vec2 tile=floor(uv.xy*(cabin?vec2(2.,1.):vec2(4.,3.)));
      float dice=fract(shade.a+tile.x*.371+tile.y*.173+floor(tile.y*2.87)*.137);
      vec3 lamp=cabin?vec3(1.,.625,.315):mix(vec3(.57,.9,.76),vec3(1.,.85,.58),step(.095,dice));
      color+=lamp*(1.-wall.a)*step(dice,cabin?.31:.147)*1.16;
    }
  }
  if(mat!=1.){
    if(world==0){
      color*=vec3(.82,.72,.65);
      color+=vec3(.084,.019,.006)*max(0.,rel.z/max(.01,d))*smoothstep(2.,19.,P.y);
    }else if(world==1){
      vec3 s=vec3(st.x,P.y,st.y);
      float l=nearLamp(s-vec3(-3.92,4.,13.),.3)+nearLamp(s-vec3(-3.92,4.,-12.1),.3)+nearLamp(s-vec3(3.92,4.,-13.),.3)+nearLamp(s-vec3(3.92,4.,7.45),.3);
      color*=vec3(.69,.71,.81);color+=l*vec3(.42,.25,.126);
    }else{
      vec3 s=vec3(st.x,P.y,st.y);
      float l=nearLamp(s-vec3(-3.80,2.7,13.),.62)*(1.-smoothstep(3.56,3.95,P.y));
      float m=nearLamp(s-vec3(3.80,4.,9.),.72)+nearLamp(s-vec3(-3.80,4.,-10.),.72)+nearLamp(s-vec3(3.80,4.,-13.),.72);
      color*=vec3(.83,.9,.91);color+=vec3(.69,.055,.016)*l+vec3(.29,.58,.46)*m;
    }
  }
  vec3 face=cross(dFdx(P),dFdy(P));
  if(world>0&&mat!=1.&&d<57.){
    vec3 N=face/max(.00001,length(face));
    vec3 V=normalize(-rel);
    if(dot(N,V)<0.)N=-N;
    vec2 coord=P.xz+eye.xz;
    float line=abs(N.x)>abs(N.z)?coord.y:coord.x;
    vec2 at=vec2(line,P.y);
    float run=textureLod(atlas,vec3(at*vec2(.475,.025),12.),clamp(log2(1.+d*.10),0.,4.)).r;
    float broad=textureLod(atlas,vec3(at*vec2(.35,.08),12.),3.).r;
    float glaze=smoothstep(.33,.72,run*.52+broad*.68);
    float baseWet=1.-smoothstep(.08,1.47+glaze*.84,P.y);
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
    if(world==1){
      if(mat==5.){
        float powder=textureLod(atlas,vec3((coord+P.y*.2)*.6,12.),clamp(log2(1.+d*.14),0.,4.)).r;
        float cover=1.-smoothstep(.0,.24,P.y);
        float dirt=smoothstep(.02,.36,.27-P.y+.3*(powder-.5));
        // Use the interpolated irradiance across plough loads, not face normals.
        float crown=mix(.73,max(N.y,0.),smoothstep(.87,1.05,P.y));
        color*=.8+.36*powder+.132*crown-.13*cover;
        color=mix(color,vec3(.125,.106,.104),dirt*.38);
        color+=max(0.,powder-.68)*vec3(.14,.14,.21);
        color+=vec3(.022,.027,.036)*rim*smoothstep(.86,1.2,P.y);
      }else if(mat>1.){
        color*=1.-baseWet*(.17+.18*glaze);
        color+=vec3(.07,.093,.13)*baseWet*rim;
      }
    }else{
      // Local cross-section at each road. The underside of the lean-to
      // stays dry above the splash line. Rough plaster has a broad response.
      bool sheltered=st.x< -2.77&&st.y>9.84&&st.y<13.52&&P.y<3.64;
      float rain=sheltered?.06:1.;
      float wet=clamp(.08+.48*baseWet+rain*(.18+.58*glaze),0.,1.);
      float slope=max(0.,N.y);
      bool metal=mat==4.||mat==8.;
      float pane=mat==7.?1.-textureLod(atlas,uv,0.).a:0.;
      float spec=metal?.57:.17;
      float power=metal?22.:5.;
      spec=mix(spec,.97,pane);power=mix(power,57.,pane);
      vec3 local=vec3(st.x,P.y,st.y);
      vec3 light=vec3(-3.8,2.7,13.)-local;
      float neon=nearLamp(light,.16);
      vec3 glint=mix(vec3(.058,.16,.16),vec3(.69,.094,.041),neon);
      vec3 H=normalize(normalize(abs(pos.x)<abs(pos.y)?light:light.zyx)+V);
      float shine=pow(max(0.,dot(H,N)),power);
      float stain=(mat==10.?glaze*.34:.1)*rain;
      color*=1.-wet*(.14+stain);
      color+=glint*wet*(.061+spec*(1.24*rim+.82*slope+shine));
      if(mat==10.){
        float streak=smoothstep(.53,.75,run+.12*broad);
        color+=glint*rain*streak*(.046+.29*rim);
        color*=.63+.37*smoothstep(.11,.57,P.y);
      }
    }
  }
  float fac=world==0?.0078:world==1?.015:.012;
  float haze=1.-exp(-pow(d*fac,1.6));
  if(world!=0)haze=max(haze,smoothstep(56.,87.,d)*.96);
  vec3 mist=fog;
  if(world==0)mist=mix(fog*.53,fog,clamp(rel.z/d+.04,0.,1.));
  if(world==2)mist*=mix(1.,.3,smoothstep(10.,75.,P.y));
  color=mix(color,mist,haze*(mat==1.?.69:1.));
  if(world>0&&d>55.){
    vec3 ray=normalize(rel);
    vec2 dir=vec2(atan(ray.x,ray.z)*.15915494+.5,max(.0006,asin(clamp(ray.y,-1.,1.))*.63661977));
    color=mix(color,textureLod(dome,dir,0.).rgb,smoothstep(55.,93.,d));
  }
  fragment=vec4(color,1.);
}`;
const envVS=commonGL+`
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const envFS=commonGL+`
in vec2 uv;
uniform sampler2D dome,floorTex,mirror;
uniform sampler2DArray atlas;
out vec4 fragment;
vec3 sky(vec3 r){
  vec2 at=vec2(atan(r.x,r.z)*.15915494+.5,asin(clamp(r.y,-1.,1.))*.63661977);
  return textureLod(dome,vec2(at.x,max(.0006,at.y)),0.).rgb;
}
void main(){
  vec2 px=(2.*uv-1.)*lens;
  vec3 dir=frontV+rightV*px.x+upV*px.y;
  vec3 ray=normalize(dir);
  gl_FragDepth=1.;
  if(reflection||dir.y>=-.00001){
    if(reflection)ray.y=-ray.y;
    fragment=vec4(sky(ray),1.);return;
  }
  float z=eye.y/(-dir.y);
  gl_FragDepth=min(1.,.5*depthZ(z)+.5);
  vec2 pos=eye.xz+dir.xz*z;
  float d=length(dir)*z;
  float dist=min(150.,d);
  // Warp only the longitudinal road interior. Drain points and the lip
  // stay registered on their surveyed cross-section across block changes.
  vec2 roadPos=pos;
  if(world==2){
    vec2 edge=abs(mod(pos+20.,40.)-20.);
    float mask=(1.-smoothstep(1.4,2.67,min(edge.x,edge.y)))*smoothstep(3.6,5.7,max(edge.x,edge.y));
    if(edge.x<edge.y)roadPos.y+=mask*1.31*sin(.177*pos.y+.17*pos.x-1.23);
    else roadPos.x+=mask*1.31*sin(.177*pos.x+.17*pos.y-1.23);
  }
  vec4 base=texture(floorTex,roadPos*.025);
  vec3 color=base.rgb;
  vec3 grit=texture(atlas,vec3(pos*vec2(.36,.42),12.)).rgb;
  float glass=texture(atlas,vec3(pos*vec2(.27,1.52),12.)).x-.5;
  vec2 suv=uv+vec2(grit.r-.5,glass)*vec2(.032,.232);
  bool sea=world==0&&pos.x>6.6;
  if(sea){
    float wave=texture(atlas,vec3(pos*vec2(.106,.715)+vec2(t*.024,t*.08),12.)).x-.5;
    suv=uv+vec2(glass*.055,.143*wave+.009*sin(pos.y*8.+t*.9));
    color=vec3(.074,.034,.045)+wave*.07;
  }
  if(world>0){
    // Packed snow and dirty water share a planar reflection, but only the
    // local water fraction controls its sharpness. Rings live in road space.
    float pool=smoothstep(.22,.83,base.a);
    vec2 offsetV=vec2(grit.r-.5,glass);
    float fresnel=.031+.969*pow(1.-clamp(-ray.y,0.,1.),5.);
    vec2 ripple=vec2(0.);
    vec2 lane=mod(pos+20.,40.)-20.;
    if(abs(lane.x)>abs(lane.y))lane=lane.yx;
    bool covered=lane.x< -2.77&&lane.y>9.84&&lane.y<13.52;
    if(world==2&&t>=0.&&!covered&&pool>.06&&d<26.){
      vec2 grid=pos*2.5;
      vec2 cell=floor(grid);
      vec3 a=fract(cell.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      vec3 seed=fract((a.xxy+a.yzz)*a.zyx);
      float cycle=fract(t*(1.12+.49*seed.y)+seed.z);
      vec2 p=fract(grid)-.29-seed.xy*.42;
      float rr=length(p)-.267*cycle;
      ripple=p/max(.001,length(p))*sin(109.*rr)*exp(-1120.*rr*rr)*(1.-cycle)*(1.-smoothstep(13.,26.,d));
    }
    vec2 shift=offsetV*mix(vec2(.076,.235),vec2(.009,.028),pool)+ripple*vec2(.005,.019)*pool;
    float visibleMirror=1.;
    if(world==2){
      // Project world-space normal perturbations through this camera. Let
      // the rough wet base take over when any taps would leave the mirror.
      vec2 slope=offsetV*mix(.108,.012,pool)+ripple*.016*pool;
      vec3 tilt=vec3(slope.x,0.,slope.y);
      shift=vec2(dot(tilt,rightV),dot(tilt,upV-frontV*px.y))/(2.*lens);
      vec2 inset=min(uv,1.-uv)-abs(shift);
      visibleMirror=smoothstep(.013,.055,min(inset.x,inset.y));
    }
    vec2 mirrorUV=clamp(uv+shift,.001,.999);
    vec3 wet=texture(mirror,mirrorUV).rgb;
    float rough=.0009+.011*(1.-pool);
    vec2 taps=vec2(rough*.44,rough);
    wet=.48*wet+.26*(texture(mirror,mirrorUV+taps).rgb+texture(mirror,mirrorUV-taps).rgb);
    if(world==1){
      color+=wet*(.2+.59*fresnel)*base.a*pool;
      color+=vec3(.28,.31,.35)*smoothstep(.74,.94,grit.r+.4*glass)*pool*base.a;
      vec2 block=mod(pos+20.,40.)-20.;
      vec2 s=abs(block.x)<abs(block.y)?block.xy:block.yx;
      // An unbroken world-space gait down each street, fading at junctions.
      float along=abs(block.x)<abs(block.y)?pos.y:pos.x;
      float gait=along*1.57+.17*sin(along*1.93);
      float foot=mod(floor(gait),2.)*2.-1.;
      float f=fract(gait)-.5;
      float lateral=s.x+2.13-.23*sin(.58*along)-.11*sin(.97*along)-foot*.095+f*foot*.05;
      float printD=min(length(vec2(lateral*16.,(f+.059)*5.7)),length(vec2(lateral*20.,(f-.15)*12.)));
      float trail=smoothstep(4.7,6.1,abs(s.y))*(1.-smoothstep(10.,20.,d))*(.73+.27*cos(floor(gait)*.784));
      color+=trail*(.078*exp(-17.*(printD-1.16)*(printD-1.16))-.166*(1.-smoothstep(.57,1.1,printD)));
      float lampL=exp(-length((s-vec2(-3.92,13.))*vec2(.83,.28)))+exp(-length((s-vec2(-3.92,-12.1))*vec2(.83,.28)));
      float lampR=exp(-length((s-vec2(3.92,7.45))*vec2(.83,.28)))+exp(-length((s-vec2(3.92,-13.))*vec2(.83,.28)));
      float schist=smoothstep(.6,.82,grit.x+.4*glass);
      color+=vec3(1.,.79,.52)*(lampL+lampR)*(.31*base.a+schist*.14);
      color+=(schist-.16)*vec3(.036,.046,.062);
      color+=vec3(.075,.066,.057)*base.a*(1.-pool);
    }else{
      float film=smoothstep(.03,.31,base.a);
      float weight=(.035+.38*fresnel)*film+pool*(.153+.42*fresnel);
      float highlight=smoothstep(.22,.82,max(wet.r,wet.g));
      color=mix(color,wet,min(.92,weight+.37*highlight*pool)*visibleMirror);
      color+=vec3(.11,.164,.165)*pool*length(ripple);
      float red=exp(-length((lane-vec2(-3.8,13.))*vec2(1.32,.34)));
      color+=vec3(.44,.012,.004)*red*(.11+pool*.57);
    }
  }else{
    vec3 gloss=texture(mirror,clamp(suv,.001,.999)).rgb;
    float strength=.33+base.a*.40-.67*min(.93,-ray.y);
    strength=sea?.59:max(.13,strength);
    float shine=max(.0,dot(gloss,vec3(.44,.48,.08)));
    float sheen=smoothstep(.225,.81,base.a+glass*.26);
    if(world==0){
      color*=vec3(.77,.75,.84);
      color+=gloss*strength*(.24+shine*.62+sheen*.44)*(.95+grit.r*.25)*vec3(1.,.71,.55);
      color+=vec3(.45,.10,.01)*pow(max(ray.z,0.),17.)*sheen*.42;
    }
  }
  color+=(grit-.5)*(sea?.06:world==1?.073:world==2?mix(.142,.031,smoothstep(.21,.82,base.a)):.12);
  float k=world==0?.009:world==1?.018:.014;
  vec3 mist=fog;
  if(world==0)mist=mix(mist,sky(normalize(vec3(ray.x,.00001,ray.z))),smoothstep(28.,135.,d)*.91);
  if(world==1)color*=vec3(.81,.83,.89);
  color=mix(color,mist,1.-exp(-pow(dist*k,1.62)));
  fragment=vec4(color,1.);
}`;
function makeGPU(gl){
  function create(v,f){
    const program=gl.createProgram();
    for(const [text,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const obj={program};
    for(const key of 'rightV upV frontV eye fog lens world t reflection atlas dome floorTex mirror offset'.split(' '))obj[key]=gl.getUniformLocation(program,key);
    return obj;
  }
  const geom=create(cityVS,cityFS),env=create(envVS,envFS),T=gl.TEXTURE_2D,A=gl.TEXTURE_2D_ARRAY;
  const fb=gl.createFramebuffer(),depth=gl.createRenderbuffer(),tex=Array.from({length:4},()=>gl.createTexture());
  function bind(i,val=tex[i]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(i===2?A:T,val)}
  function params(type,wrap,mip=false){
    for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(type,a,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(type,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(type,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    if(mip)gl.generateMipmap(type);
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  let rw,rh;
  function size(){
    const dpi=Math.min(devicePixelRatio||1,1.55,2080/width,1500/height);
    canvas.width=Math.round(width*dpi);canvas.height=Math.round(height*dpi);
    rw=Math.ceil(canvas.width*.52);rh=Math.ceil(canvas.height*.52);
    bind(3);gl.texImage2D(T,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);params(T,false);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T,tex[3],0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,rw,rh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function set(){
    bind(0);gl.texImage2D(T,0,gl.RGBA,4096,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,bank.sky);params(T,true);gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    bind(1);gl.texImage2D(T,0,gl.RGBA,2048,2048,0,gl.RGBA,gl.UNSIGNED_BYTE,bank.paving);params(T,true,true);
    bind(2);gl.texImage3D(A,0,gl.RGBA8,512,512,13,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    bank.mats.forEach((mat,i)=>{if(mat)gl.texSubImage3D(A,0,0,0,i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,mat)});
    params(A,true,true);
  }
  function use(p,mirrorPass){
    gl.useProgram(p.program);
    gl.uniform3fv(p.rightV,cam.r);gl.uniform3fv(p.upV,cam.u);gl.uniform3fv(p.frontV,cam.d);
    gl.uniform2f(p.lens,width*.5/cam.f,height*.5/cam.f);gl.uniform3f(p.eye,view?cam.x:unit(cam.x,40),cam.y,view?cam.z:unit(cam.z,40));
    gl.uniform1i(p.world,view);gl.uniform1i(p.reflection,+mirrorPass);gl.uniform1f(p.t,view===2&&!prefs.motion?-1:film);
    gl.uniform3fv(p.fog,skyColors[view].map(k=>k/255));
    gl.uniform1i(p.dome,0);gl.uniform1i(p.floorTex,1);gl.uniform1i(p.atlas,2);gl.uniform1i(p.mirror,3);
  }
  function draw(mirrorPass){
    gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorPass?fb:null);bind(3,mirrorPass?tex[0]:tex[3]);
    gl.viewport(0,0,mirrorPass?rw:canvas.width,mirrorPass?rh:canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    use(env,mirrorPass);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
    use(geom,mirrorPass);
    for(const m of blocks.values()){
      if(!m.data.length||!visible(m))continue;
      if(!m.vao){
        m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
        m.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);
        for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12)}
      }else gl.bindVertexArray(m.vao);
      gl.uniform2f(geom.offset,m.ox-cam.x,m.oz-cam.z);
      gl.drawArrays(gl.TRIANGLES,0,m.data.length/10);
    }
  }
  return {gpu:true,size,set,drop(m){if(m.vao){gl.deleteBuffer(m.buf);gl.deleteVertexArray(m.vao)}},render(){
    draw(true);draw(false);
  }};
}
