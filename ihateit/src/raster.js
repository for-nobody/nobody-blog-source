// Software backend for browsers without WebGL 2. Same meshes, textures,
// physics and cameras, clipped at the near plane, perspective-correct UVs
// with a reciprocal depth buffer. Skip static frames while music plays.
function softwareRenderer(c){
  const pen=c.getContext('2d',{alpha:false});
  let W,H,frame,pixel,depth,focal,quality,sky,road,materials,FR,FG,FB,far,haste=0;
  let xscale,yscale,lastMotion=0;
  const vertices=Array.from({length:7},()=>new Float64Array(8));
  function resize(low){
    quality=low;
    const k=Math.min(1,Math.sqrt((low?300000:1270000)/(width*height)));
    W=c.width=Math.round(width*k);H=c.height=Math.round(height*k);
    frame=pen.createImageData(W,H);pixel=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);
    focal=cam.f*W/width;xscale=W*.5/focal;yscale=H*.5/focal;
  }
  function set(){
    sky=bank.sky32;road=bank.road32;
    materials=bank.mats;
    [FR,FG,FB]=skyColors[view];far=[.008,.016,.013][view];
  }
  function backdrop(){
    const sx=cam.sy,cx=cam.cy,s=cam.sp,c0=cam.cp;
    const rd=materials[12],N=1/focal;
    let k=0;
    for(let row=0;row<H;row++){
      const v=(H*.5-row-.5)*N,y=s+v*c0,h=c0-v*s;
      const skyward=y>=-.00005,Z=skyward?1:cam.y/-y;
      let x=-W*.5*N*cx+sx*h,z=W*.5*N*sx+cx*h;
      const dx=cx*N,dz=-sx*N;
      let a=0,b=0,da=0,db=0;
      for(let col=0;col<W;col++,k++,x+=dx,z+=dz){
        if((col&7)===0){
          a=2048+Math.atan2(x,z)*651.89865;b=Math.atan2(Math.abs(y),Math.sqrt(x*x+z*z))*651.89865;
          da=(2048+Math.atan2(x+8*dx,z+8*dz)*651.89865-a)*.125;
          if(da>256)da-=512;if(da< -256)da+=512;
          db=(Math.atan2(Math.abs(y),Math.hypot(x+8*dx,z+8*dz))*651.89865-b)*.125;
        }
        const sample=sky[(a&4095)+((b|0)<<12)];a+=da;b+=db;
        if(skyward){pixel[k]=sample;continue}
        const px=cam.x+x*Z,pz=cam.z+z*Z;
        let uRoad=px,vRoad=pz;
        if(view===2){
          const sx=Math.abs(px-40*Math.round(px/40)),sz=Math.abs(pz-40*Math.round(pz/40));
          const cross=Math.min(sx,sz),along=Math.max(sx,sz);
          if(cross<2.67&&along>3.6){
            const a=sat((2.67-cross)/1.27),b=sat((along-3.6)/2.1);
            const strength=1.31*a*a*(3-2*a)*b*b*(3-2*b);
            if(sx<sz)vRoad+=strength*Math.sin(.177*pz+.17*px-1.23);
            else uRoad+=strength*Math.sin(.177*px+.17*pz-1.23);
          }
        }
        const m=road[(((uRoad+163840)*51.2)&2047)+((((vRoad+163840)*51.2)&2047)<<11)];
        const d=Z*Math.sqrt(x*x+z*z+y*y);
        const u=d*far;
        const fog=Math.min(1,u*u/(.87+u*u)*1.22);
        let r=m&255,g=m>>8&255,bv=m>>16&255;
        const grain=rd[4*((((px*183.2)|0)&511)+((((pz*200.5)|0)&511)<<9))]-127;
        const sheen=(m>>>24)*.0037;
        if(!view){
          const sea=px>6.6;
          const off=grain*(sea?.94:.8);
          const gloss=sky[((a+grain*.12)&4095)+(Math.min(1023,Math.max(0,(b+off)|0))<<12)];
          const k=sea?.24+sheen*.5:Math.max(.07,sheen*.78-1.03/d);
          if(sea){r=21;g=12;bv=14}
          r=r*.84+(gloss&255)*k+grain*.16;g=g*.79+((gloss>>8)&255)*k*.74+grain*.11;bv=bv*.83+(gloss>>16&255)*k*.62+grain*.11;
        }else if(view===2){
          const ax=unit(px+20,40)-20,az=unit(pz+20,40)-20,L=Math.abs(ax)<Math.abs(az)?ax:az,M=L===ax?az:ax;
          const wet=sheen*sheen,edge=Math.max(0,1-cam.y/d);
          const rough=grain*(.135-.081*wet);
          const red=wet*(.64+grain*.007)*111/(.64+square(L+2.32)+square((M-12.2)*.29));
          const white=wet*(.68+grain*.006)*91/(.84+square(L-2.5)+square((M-9)*.3));
          const mist=wet*edge;
          r+=red+rough+mist*16+white*.43;
          g+=rough+sheen*11+mist*33+white;
          bv+=rough+sheen*9+mist*29+white*.81;
        }else{
          let thaw=sheen*sheen*(14+Math.min(26,d));
          if(d<20){
            const X=px-40*Math.round(px/40),Z=pz-40*Math.round(pz/40);
            const side=Math.abs(X)<Math.abs(Z),line=side?X:Z;
            if(line< -1.56&&line> -2.71&&Math.abs(side?Z:X)>4.7){
              const at=side?pz:px,step=at*1.57+.17*Math.sin(at*1.93),n=Math.floor(step),f=step-n-.5;
              const foot=(n&1)?1:-1;
              const l=line+2.13-.23*Math.sin(.58*at)-.11*Math.sin(.97*at)-foot*.095+f*foot*.05;
              const stamp=Math.min(square(l*16)+square((f+.059)*5.7),square(l*20)+square((f-.15)*12));
              thaw+=((stamp<1?-32:stamp<1.69?12:0)*Math.min(1,(20-d)*.1))*(.73+.27*Math.cos(n*.784));
            }
          }
          r=r*.85+grain*.063+thaw;g=g*.87+grain*.063+thaw;bv=bv*.9+grain*.063+thaw*.96}
        let fr=FR,fg=FG,fb=FB;
        if(!view&&d>32){
          const K=Math.min(1,(d-32)/110),edge=sky[a&4095];
          fr+=( (edge&255)-fr )*K;fg+=((edge>>8&255)-fg)*K;fb+=((edge>>16&255)-fb)*K;
        }
        r=limit(r+(fr-r)*fog,0,255);g=limit(g+(fg-g)*fog,0,255);bv=limit(bv+(fb-bv)*fog,0,255);
        pixel[k]=0xff000000|(bv<<16)|(g<<8)|r;
        depth[k]=1/Z;
      }
    }
  }
  const clipZ=.065;
  function cut(A,B,C){
    const t=(clipZ-A[2])/(B[2]-A[2]);
    for(let i=0;i<8;i++)C[i]=A[i]+(B[i]-A[i])*t;
    C[2]=clipZ;return C;
  }
  let R,G,B,mat,dice,red,blue,green;
  function triangle(a,b,c){
    const w0=1/a[2],w1=1/b[2],w2=1/c[2];
    const x0=W*.5+a[0]*w0*focal,x1=W*.5+b[0]*w1*focal,x2=W*.5+c[0]*w2*focal;
    const y0=H*.5-a[1]*w0*focal,y1=H*.5-b[1]*w1*focal,y2=H*.5-c[1]*w2*focal;
    const minx=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),maxx=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)));
    if(minx>maxx)return;
    const miny=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),maxy=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)));
    if(miny>maxy)return;
    const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0;
    const area=ax*by-ay*bx;if(Math.abs(area)<.075)return;
    const Fx=by/area,Gx=-ay/area,Fy=-bx/area,Gy=ax/area;
    const dW1=w1-w0,dW2=w2-w0,wx=dW1*Fx+dW2*Gx;
    const u0=a[3]*w0,v0=a[4]*w0,ua=b[3]*w1-u0,ub=c[3]*w2-u0;
    const va=b[4]*w1-v0,vb=c[4]*w2-v0,ux=ua*Fx+ub*Gx,vx=va*Fx+vb*Gx;
    const cabin=mat===6||view===1&&mat===8;
    const tex=materials[mat],glow=cabin||mat===7;
    const blend=view===1&&mat===5&&(a[5]!==b[5]||a[5]!==c[5]);
    const fEnd=mat===1?.65:1;
    const range=far*far;
    for(let y=miny;y<=maxy;y++){
      const ya=y-y0;
      let lo=minx,hi=maxx;
      // Clip each horizontal run against all three triangle edges.
      const f0=ya*Fy-x0*Fx,g0=ya*Gy-x0*Gx;
      if(Fx>0)lo=Math.max(lo,Math.ceil((-f0-1e-7)/Fx));else if(Fx<0)hi=Math.min(hi,Math.floor((-f0-1e-7)/Fx));else if(f0<0)continue;
      if(Gx>0)lo=Math.max(lo,Math.ceil((-g0-1e-7)/Gx));else if(Gx<0)hi=Math.min(hi,Math.floor((-g0-1e-7)/Gx));else if(g0<0)continue;
      const h=1.0000001-f0-g0,hx=Fx+Gx;
      if(hx>0)hi=Math.min(hi,Math.floor(h/hx));else if(hx<0)lo=Math.max(lo,Math.ceil(h/hx));else if(h<0)continue;
      if(lo>hi)continue;
      const f=f0+Fx*lo,q=g0+Gx*lo;
      let inv=w0+f*dW1+q*dW2,uu=u0+f*ua+q*ub,vv=v0+f*va+q*vb;
      for(let x=lo,l=y*W+lo;x<=hi;x++,l++,inv+=wx,uu+=ux,vv+=vx){
        if(inv<depth[l])continue;
        depth[l]=inv;
        let r=R,g=G,bv=B;
        if(blend){
          const p=(f0+Fx*x)*w1/inv,q=(g0+Gx*x)*w2/inv;
          r=.72*(a[5]+p*(b[5]-a[5])+q*(c[5]-a[5]));
          g=.77*(a[6]+p*(b[6]-a[6])+q*(c[6]-a[6]));
          bv=.87*(a[7]+p*(b[7]-a[7])+q*(c[7]-a[7]));
        }
        if(tex){
          const u=uu/inv,v=vv/inv;
          const ix=4*((((u*512)|0)&511)+((((v*512)|0)&511)<<9));
          r*=tex[ix]*.00392157;g*=tex[ix+1]*.00392157;bv*=tex[ix+2]*.00392157;
          if(glow&&tex[ix+3]<255){
            const a=Math.floor(u*(cabin?2:4)),b=Math.floor(v*(cabin?1:3));
            const value=frac(dice+a*.371+b*.173+Math.floor(b*2.87)*.137);
            if(value<(cabin?.31:.147)){
              const m=(255-tex[ix+3])*1.16;
              if(cabin){r+=m;g+=m*.625;bv+=m*.315}
              else{r+=m*(value<.095?.57:1);g+=m*.9;bv+=m*.74}
            }
          }
        }
        if(mat!==1&&view&&inv>.033){
          const hor=(x-W*.5)/focal,vert=(H*.5-y)/focal;
          const dir=cam.cp-vert*cam.sp,Y=cam.y+(cam.sp+vert*cam.cp)/inv;
          const X=cam.x+(hor*cam.cy+dir*cam.sy)/inv,Z=cam.z+(dir*cam.cy-hor*cam.sy)/inv;
          const dx=X-40*Math.round(X/40),dz=Z-40*Math.round(Z/40);
          const L=Math.abs(dx)<Math.abs(dz)?dx:dz,M=L===dx?dz:dx;
          if(view===1){
            const warm=96/(1+.28*(square(Math.abs(L)-3.9)+square(Y-4)+Math.min(square(M-(L>0?7.45:13)),square(M-(L>0?-13:-12.1)))));
            r+=warm;g+=warm*.55;bv+=warm*.28;
          }else{
            const covered=L< -2.77&&M>9.84&&M<13.52&&Y<3.64;
            const damp=Math.max(0,1-Y*.84);
            if(mat===10||mat===8||mat===4){
              const shade=1-damp*.31-(covered?.02:mat===10?.16:.08);
              r*=shade;g*=shade;bv*=shade;
            }
            const warm=164*sat((3.95-Y)*2.56)/(1+.54*(square(L+3.8)+square(M-13)+square(Y-2.7)));
            const white=124/(1+.68*(square(Math.abs(L)-3.8)+square(Y-4)+Math.min(square(M-(L>0?9:-10)),square(M-(L>0?-13:-10)))));
            r+=warm+.44*white;g+=white+warm*.08;bv+=white*.78;
          }
        }
        const fog=Math.min(1,1.24*range/(range+.84*inv*inv))*fEnd;
        const lit=view===2?1/(1+Math.max(0,(H*.5-y)/focal+cam.sp)*1.98):1;
        r=Math.min(255,r+(FR*lit-r)*fog);g=Math.min(255,g+(FG*lit-g)*fog);bv=Math.min(255,bv+(FB*lit-bv)*fog);
        pixel[l]=0xff000000|(bv<<16)|(g<<8)|r;
      }
    }
  }
  function batch(m){
    const v=m.data,x=m.ox-cam.x,y=-cam.y,z=m.oz-cam.z;
    const {sy,cy,sp,cp}=cam,A=vertices[0],B0=vertices[1],C=vertices[2];
    for(let i=0;i<v.length;i+=30){
      let mask=0,outside=31;
      for(let j=0;j<3;j++){
        const p=i+j*10,X=v[p]+x,Y=v[p+1]+y,Z=v[p+2]+z;
        const fwd=X*sy+Z*cy,V=vertices[j];
        const ax=V[0]=X*cy-Z*sy,ay=V[1]=Y*cp-fwd*sp,d=V[2]=fwd*cp+Y*sp;
        V[3]=v[p+3];V[4]=v[p+4];
        if(view===1){V[5]=v[p+6];V[6]=v[p+7];V[7]=v[p+8]}
        if(d<clipZ)mask|=1<<j;
        outside&=(ax< -d*xscale?1:0)|(ax>d*xscale?2:0)|(ay< -d*yscale?4:0)|(ay>d*yscale?8:0)|(d>153?16:0);
      }
      if(outside||mask===7)continue;
      mat=v[i+5];dice=v[i+9];
      R=(v[i+6]+v[i+16]+v[i+26])/3;G=(v[i+7]+v[i+17]+v[i+27])/3;B=(v[i+8]+v[i+18]+v[i+28])/3;
      red=green=blue=0;
      if(mat!==1){
        if(!view){G*=.72;B*=.65;R*=.82}
        else if(view===1){R*=.72;G*=.77;B*=.87}
        else{R*=.83;G*=.9;B*=.91}
      }
      if(!mask){triangle(A,B0,C);continue}
      const aa=mask&1?A:mask&2?B0:C,bb=mask&1?B0:mask&2?C:A,cc=mask&1?C:mask&2?A:B0;
      if(bb[2]<clipZ)triangle(cc,cut(aa,cc,vertices[3]),cut(bb,cc,vertices[4]));
      else if(cc[2]<clipZ)triangle(bb,cut(aa,bb,vertices[3]),cut(cc,bb,vertices[4]));
      else{
        const D=cut(aa,bb,vertices[3]),E=cut(aa,cc,vertices[4]);
        triangle(bb,cc,D);triangle(cc,E,D);
      }
    }
  }
  return {gpu:false,set,drop(){},size(){resize(false)},render(moving){
    const now=performance.now();if(moving)lastMotion=now;
    const low=now-lastMotion<160;
    if(quality!==low)resize(low);
    depth.fill(0);backdrop();
    for(const m of blocks.values())if(visible(m))batch(m);
    pen.putImageData(frame,0,0);
    return low;
  }};
}
