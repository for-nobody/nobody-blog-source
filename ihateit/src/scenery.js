// Sample the original illustrations as materials. No scene is projected
// onto the camera. Even the ground marks have fixed world coordinates.
function canvasPixels(surface){
  return surface.getContext('2d',{willReadFrequently:true}).getImageData(0,0,surface.width,surface.height).data;
}
function scatterSky(w,src,grit){
  const W=4096,H=1024,dst=new Uint8ClampedArray(W*H*4);
  const stop=[[21,9,15],[17,25,44],[5,15,19]][w];
  for(let ix=0;ix<W;ix++){
    const az=(ix/W-.5)*tau;
    const mag=Math.abs(az);
    const side=az>0?1:0;
    const shadow=.43+.57*Math.pow(Math.cos(az*.5),4);
    const skew=Math.sin(az*4)*20+Math.cos(az*8)*15;
    for(let iy=0;iy<H;iy++){
      const e=iy/H*Math.PI/2,kk=(iy*W+ix)*4;
      const num=grit[4*((iy&511)*512+(ix&511))];
      const p=num/255-.5;
      let r=0,g=0,b=0;
      if(w===0){
        // Mask out the close telephone poles. The horizon stays at infinity.
        const y=572-e*846,primary=835+az*846;
        const pole=limit(508+y*.43,537,775);
        const width=limit(190-.343*y,16,180);
        const u0=limit((primary-pole)/width,0,1),u=u0*u0*(3-2*u0);
        const use=Math.min(u,limit((1660-primary)/60,0,1));
        const layer=974+Math.acos(Math.cos((mag-.122)*3.52+.15))*208;
        const arc=limit((mag-.13)*3,0,1);
        const x=Math.floor(layer),sy=limit(Math.round(y+arc*(skew-32)),0,574);
        const a=4*(sy*1672+x),b0=4*(Math.max(0,Math.round(y))*1672+limit(Math.floor(primary),0,1671));
        const color=shadow*(1-.38*arc);
        r=((1-use)*src[a]+use*src[b0])*color;
        g=((1-use)*src[a+1]+use*src[b0+1])*color;
        b=((1-use)*src[a+2]+use*src[b0+2])*color;
        const hue=limit((.64-e)*2,0,1)*(1-use);
        r+=16*hue;g+=6*hue;b+=8*hue;
      }else{
        const t=Math.exp(-e*(w===1?2.55:2.0)),mist=skyColors[w];
        const cloud=grit[4*((((iy*.75)|0)&511)*512+((ix>>1)&511))]*.047-5+p*7;
        r=stop[0]+(mist[0]-stop[0])*t+cloud;
        g=stop[1]+(mist[1]-stop[1])*t+cloud;
        b=stop[2]+(mist[2]-stop[2])*t+cloud;
      }
      const k=limit((e-.52)*1.7,0,1),grain=(num-127)*.039;
      dst[kk]=r*(1-k)+stop[0]*k+grain;
      dst[kk+1]=g*(1-k)+stop[1]*k+grain;
      dst[kk+2]=b*(1-k)+stop[2]*k+grain;
      dst[kk+3]=255;
    }
  }
  return dst;
}
const sat=v=>Math.max(0,Math.min(1,v));
function makeStreetSurface(w,src,n){
  const size=2048,out=new Uint8ClampedArray(size*size*4);
  const horizon=[574,646,608][w],u=[813,839,848][w],near=1672/(938-horizon);
  const rand=rng(w+27311),lane=[4.6,4.7,3.23][w];
  const lamp=(x,z,a,b)=>1/(1+(.16*square(x-a)+.102*square(z-b))**2);
  const fac=[.462,.721,1.04][w];
  // Periodic value noise. Every feature is baked into pavement coordinates,
  // so turning, frame rate and longitudinal streaming cannot move a puddle.
  const field=new Float32Array(65536),jitter=rng(w+571);
  if(w)for(let i=0;i<field.length;i++)field[i]=jitter()-.5;
  function frost(x,y,fx,fy){
    let p=x*fx/size,q=y*fy/size;
    const l=p|0,m=q|0,a=l,b=(l+1)%fx,h=m*256,j=(m+1)%fy*256;
    p-=l;q-=m;p=p*p*(3-2*p);q=q*q*(3-2*q);
    return (field[h+a]*(1-p)+field[h+b]*p)*(1-q)+(field[j+a]*(1-p)+field[j+b]*p)*q;
  }
  const bend=new Float32Array(size);
  if(w===1)for(let i=0;i<size;i++)bend[i]=.111*Math.sin(tau*i/size)+.047*Math.cos(tau*3*i/size);
  for(let y=0;y<size;y++){
    const Z=y*40/size;
    for(let x=0,k=y*size*4;x<size;x++,k+=4){
      const X=x*40/size,dx=X>20?X-40:X,dz=Z>20?Z-40:Z;
      const west=Math.abs(dz)<Math.abs(dx);
      const line=west?dz:dx,dist=Math.abs(line),along=west?X:Z;
      const f=near+unit(along-5-near,10),f2=f+10;
      const pct=sat((f-near)/2.7);
      const tx=limit(line,-lane,lane)*fac;
      const ia=4*(Math.floor(horizon+1672/f)*1672+Math.floor(u+995*tx/f));
      const ib=4*(Math.floor(horizon+1672/f2)*1672+Math.floor(u+995*tx/f2));
      const a=src[ia]*pct+src[ib]*(1-pct),b=src[ia+1]*pct+src[ib+1]*(1-pct),c=src[ia+2]*pct+src[ib+2]*(1-pct);
      const detail=n[4*((y&511)*512+(x&511))]/255;
      const lo=n[4*((y>>2)*512+(x>>2))]/255;
      const noise=(detail-.51)*39+(lo-.5)*16+(rand()-.5)*9;
      const road=sat((lane+.16-dist)*1.42),intersection=sat((Math.abs(Math.abs(dz)-Math.abs(dx))-.3)*.48);
      let r,g,bv;
      if(w===0){
        const texture=(.6*a+.32*b+.08*c);
        const value=(texture-30)*(.48+.38*detail)*road*intersection;
        r=23+value+noise*.79;g=15+value*.56+noise*.68;bv=16+value*.37+noise*.56;
        const dash=(dist<.075&&along%4.2<2.7&&Math.min(along,40-along)>4.6&&detail>.285);
        if(dash){r+=53;g+=38;bv+=24}
        if(dist>4.37&&dist<4.44&&detail>.44){r+=15;g+=10;bv+=8}
      }else if(w===1){
        const light=lamp(line,along,-3.92,13)+lamp(line,along,-3.92,27.9)+lamp(line,along,3.92,7.45)+lamp(line,along,3.92,27);
        const layer=frost(x,y,27,27),crust=frost(x,y,122,122);
        // Twin wheel ruts overlap at intersections. Tyres compact snow,
        // broken snow along the edges has less gloss than the two channels.
        const gap=Math.min(Math.abs(Math.abs(dx-bend[y])-.785),Math.abs(Math.abs(dz-bend[x])-.785));
        const wear=sat((.24-gap+layer*.086+crust*.12+(detail-.5)*.10)*6.2);
        const edge=sat((.161-Math.abs(gap-.204))*6.3);
        const slush=sat(.47+1.47*layer+crust*.46+frost(x,y,9,9)*.69);
        const gutter=sat(1-Math.abs(dist-2.68+layer*.53+crust*.17)*3.85)*intersection;
        const melt=sat((wear*.68+gutter*1.32)*sat((slush-.41)*2.45));
        const rim=sat((dist-2.50)*1.8+layer*.22);
        const rutLine=sat(1-Math.abs(gap-.061)*72);
        // Chevron grooves cross both ways, including the crown at junctions.
        const tread=(pos,offset)=>sat((.19-Math.abs(unit(pos*6.9-offset*3.6,1)-.5))*9);
        const cutX=Math.abs(Math.abs(dx-bend[y])-.785),cutZ=Math.abs(Math.abs(dz-bend[x])-.785);
        const treadMask=tread(cutX<cutZ?Z:X,gap)*wear*(.54+crust*.84);
        const dirty=sat(.38*wear+gutter*.78+.11*rim+layer*.57)*slush;
        const snow=limit((b-95)*.28,-15,10)*road*intersection+noise*.72+
          layer*21+crust*19+edge*12+rim*9-21*wear-31*melt-24*dirty+rutLine*wear*9+treadMask*22;
        r=111+snow+89*light+dirty*9;g=124+snow+61*light+dirty*4;bv=146+snow+31*light-dirty*13;
        out[k+3]=255*sat(.014+melt*.78+wear*.095+dirty*.052+(detail-.5)*.04);
      }else{
        const red=lamp(line,along,-3.8,13),mint=lamp(line,along,3.8,9)+lamp(line,along,-3.8,30)+lamp(line,along,3.8,27);
        const large=frost(x,y,17,17),pits=frost(x,y,52,52),broken=frost(x,y,170,170);
        const offCorner=sat((Math.min(along,40-along)-3.9)*.85);
        const curb=sat((dist-2.05)*1.44)*sat((3.19-dist)*12)*offCorner;
        const crown=sat((1.79-dist)*.72);
        const covered=sat((-line-2.78)*4.6)*sat((along-9.84)*2)*sat((13.52-along)*2);
        // Gutter forms the lowest band, broken up by islands of aggregate.
        // The grates drain the surrounding film, leaving a stain at the rim.
        const drain=line<0?Math.min(Math.abs(along-7.83),Math.abs(along-14.21),Math.abs(along-26.1)):
          Math.min(Math.abs(along-10.49),Math.abs(along-16.16),Math.abs(along-31.32));
        const port=curb*sat(1.3-drain*.81);
        const spill=line<0?Math.min(Math.abs(along-6.23),Math.abs(along-25.35)):
          Math.min(Math.abs(along-14.89),Math.abs(along-30.29));
        const channel=curb*sat(1-Math.abs(dist-2.956+pits*.19)*7.3)*sat(1.55-spill*.59);
        const strip=sat(1-Math.abs(line+2.68+.19*pits)*4.2)*sat((along-9.64)*4)*sat((13.69-along)*4);
        // Worn depressions by the two loading bays collect runoff some
        // distance from the curb. Keep their outlines broken and shallow.
        const rut=sat(1-square((line+1.55)*.81)-square((along-8.45)*.33))
          +sat(1-square((line-.98)*.91)-square((along-15.8)*.45));
        const hollow=large*.69+pits*.44+broken*.186+(detail-.5)*.166+
          .225*curb-.153*crown-.14*port+.23*channel+strip*(.23+broken*.32)-covered*.33+rut*.55;
        const pool=sat((hollow-.116)*7.1)*sat((3.19-dist)*9);
        const ring=sat(1-Math.abs(hollow-.128)*15)*road;
        const silt=curb*sat(.49+large+broken)+ring*.51+port*.29;
        const val=limit((a+b+c)*.031,0,26)*road*intersection+noise*.71+11*broken;
        const dark=1-pool*.62;
        const pebble=detail>.78&&broken>.24?17:0;
        r=11+(val*.81+pebble)*dark+39*red+5*mint+16*silt;
        g=17+(val+pebble)*dark+3*red+22*mint+10*silt;
        bv=18+(val*.96+pebble)*dark+4*red+18*mint+4*silt;
        out[k+3]=255*sat(.035+pool*.81+.043*curb+detail*.118+channel*.12+strip*.08);
      }
      out[k]=r;out[k+1]=g;out[k+2]=bv;
      if(w===0)out[k+3]=limit(255*(.16+detail*.55+lo*.15),15,245);
    }
  }
  return out;
}
function bake(w){
  const pic=document.createElement('canvas');pic.width=1672;pic.height=941;
  const q=pic.getContext('2d',{willReadFrequently:true});q.drawImage(plates[w],0,0,1672,941);
  const src=canvasPixels(pic);
  const mats=[];
  for(let i=0;i<=12;i++){
    if(i<2||i===6&&w!==1||i===7&&w!==2)continue;
    mats[i]=canvasPixels(makeMaterial(i,w));
  }
  const sky=scatterSky(w,src,mats[12]),paving=makeStreetSurface(w,src,mats[12]);
  return {mats,sky,paving,sky32:new Uint32Array(sky.buffer),road32:new Uint32Array(paving.buffer)};
}
