// Northern timber houses and the city's service districts.
// A building may turn the corner; both visible faces must share the same
// roof and storeys. Street coordinates are (longitudinal, height, setback).
function cityBlock(b,scene,i,j,near) {
  const snow=scene===1, originX=i*40, originZ=j*40;
  const rand=key=>{
    let seed=(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(key+41,83492791))>>>0;
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  };
  const pick=(r,items)=>items[Math.floor(r()*items.length)];
  const aspect=rand(642);
  const pipe='#233235',iron='#101a20',lead='#11191d';
  const world=(x,y,z)=>[originX+x,y,originZ+z];
  function edge(axis,side){
    const m=u=>side>0?u:40-u;
    const p=(t,y,u)=>axis?world(t,y,m(u)):world(m(u),y,t);
    const wall=(l,r,lo,hi,u,c,mat=0,nu=1,nv=1)=>b.quad(p(l,hi,u),p(r,hi,u),p(r,lo,u),p(l,lo,u),c,mat,nu,nv);
    const box=(t,y,u,w,h,d,c,mat=0,solid=false)=>b.box(...p(t,y,u),axis?w:d,h,axis?d:w,c,mat,solid);
    const hit=(t,u,w,d)=>{const [x,,z]=p(t,0,u);b.hit(x,z,axis?w:d,axis?d:w)};
    const glow=(t,y,u,r,c,power)=>b.glow(...p(t,y,u),r,c,power);
    const rod=(a,d,w,c,mat=0,segments=5)=>b.rod(p(...a),p(...d),w,c,mat,segments);
    const q=(a,d,e,f,c,mat=0,nu=1,nv=1)=>b.quad(p(...a),p(...d),p(...e),p(...f),c,mat,nu,nv);
    const ribbon=(a,d,w1,w2,c,cross)=>{
      // Tapered bark, wire and handrails. Two sheets cross on their long axis.
      const [t,y,u]=a,[T,Y,U]=d;
      if(Math.abs(y-Y)>Math.abs(t-T)+Math.abs(u-U)){
        q([t-w1,y,u],[T-w2,Y,U],[T+w2,Y,U],[t+w1,y,u],c);
        if(cross)q([t,y,u-w1],[T,Y,U-w2],[T,Y,U+w2],[t,y,u+w1],c);
      }else{
        q([t,y+w1,u],[T,Y+w2,U],[T,Y-w2,U],[t,y-w1,u],c);
        if(cross){
          if(Math.abs(t-T)>Math.abs(u-U))q([t,y,u-w1],[T,Y,U-w2],[T,Y,U+w2],[t,y,u+w1],c);
          else q([t-w1,y,u],[T-w2,Y,U],[T+w2,Y,U],[t+w1,y,u],c);
        }
      }
    };
    return {p,wall,box,hit,glow,rod,q,ribbon,axis,side};
  }
  const edges=[edge(0,1),edge(0,-1),edge(1,1),edge(1,-1)];
  const n=snow?4:3, setback=snow?6:4;
  const spans=()=>Array.from({length:n+1},(_,k)=>setback+(40-2*setback)*k/n+(k===0||k===n?0:(aspect()-.5)*(snow?1.7:2.8)));
  const xs=spans(),zs=spans();
  // Every plot has its own joinery and snow load. Mesh detail never consumes
  // the stream used for the skyline, so changing LOD cannot move a chimney.
  // One local axis for the scupper, downpipes and low gutter grates.
  const drainsFor=side=>side<0?[7.83,14.21,26.1]:[10.49,16.16,31.32];
  const cleared=snow?[[],[],[],[]]:null;
  const outlets=[[],[],[],[]];
  const litWindows=[[],[],[],[]];
  const lampPosts=side=>side<0?[13,27.9]:[7.45,27];
  function snowShelf(e,t,y,u,w,h,d,c,mat){
    // Flat rear against the building. Avoid modelling buried rear faces.
    const {q,wall}=e,l=t-w*.5,r=t+w*.5,z=u-d;
    wall(l,r,y,y+h,z,c,mat,w/3,h/3);
    q([l,y+h,u],[r,y+h,u],[r,y+h,z],[l,y+h,z],c,mat,w/3,d/3);
    if(y>0&&mat!==5)q([l,y,u],[r,y,u],[r,y,z],[l,y,z],'#141a22');
    for(const x of [l,r])q([x,y+h,u],[x,y+h,z],[x,y,z],[x,y,u],c,mat,d/3,h/3);
  }
  function entry(e,t,u,r,trim){
    const {wall,q,ribbon}=e;
    const door=pick(r,['#292f3a','#4a262c','#102729','#222635','#203328']);
    const transom=r()<.23;
    // Granite threshold and a deep timber reveal, capped with snow.
    snowShelf(e,t,0,u,1.5,.23,.65,'#475168',3);
    wall(t-.65,t+.65,.21,2.59,u-.025,'#0c111a');
    wall(t-.51,t+.51,.24,2.28,u-.059,door,11,.22,.53);
    for(const a of [-1,1]){
      const x=t+a*.604;
      wall(x-.078,x+.078,.24,2.56,u-.122,trim,11,.03,.6);
      for(const j of [-1,1]){
        const at=x+j*.078;
        q([at,.24,u],[at,2.56,u],[at,2.56,u-.122],[at,.24,u-.122],'#252532',11,.03,.5);
      }
      for(const y of [.42,1.16]){
        const X=t+a*.23;
        wall(X-.184,X+.184,y,y+.59,u-.07,'#0f1620');
        wall(X-.155,X+.155,y+.035,y+.525,u-.075,door,11,.081,.17);
      }
    }
    wall(t-.43,t+.43,1.89,2.21,u-.089,transom?'#db9763':'#384052',transom?1:0);
    wall(t-.014,t+.014,1.88,2.22,u-.095,door);
    wall(t-.50,t-.31,1.05,1.10,u-.105,'#a39576',4);
    wall(t-.75,t+.75,2.33,2.58,u-.127,trim,11,.31,.143);
    snowShelf(e,t,2.558,u,1.71,.105,.43,'#1b222b',4);
    snowShelf(e,t,2.656,u,1.74,.133,.43,'#99abc4',5);
    const h=2.84+r()*.095;
    q([t-.86,2.78,u-.42],[t-.51,h,u-.457],[t+.41,h-.018,u-.445],[t+.86,2.78,u-.42],'#b2c1d2',5);
    q([t-.51,h,u-.457],[t-.51,2.78,u],[t+.41,2.78,u],[t+.41,h-.018,u-.445],'#adbbd4',5);
    for(const a of [-1,1]){
      const x=t+a*.597;
      ribbon([x,2.26,u-.121],[x,2.58,u-.404],.053,.041,trim,true);
    }
  }
  function ledge(e,t,y,u,w,r,trim){
    const {q,wall}=e;
    const a=t-w,c=t+w,z=u-.208;
    const cap=.065+.09*r();
    wall(a,c,y-.074,y,z,'#333949',4);
    q([a,y-.074,u],[c,y-.074,u],[c,y-.074,z],[a,y-.074,z],'#232936',4,1,.12);
    q([a,y,z],[a+.089,y+cap,z-.011],[c-.18,y+cap*.75,z-.021],[c,y,z],'#8d9bb1',5);
    q([a+.089,y+cap,z-.011],[a,y+.045,u],[c,y+.045,u],[c-.18,y+cap*.75,z-.021],'#c0cde1',5);
    for(const x of [a,c]){
      q([x,y-.074,u],[x,y-.074,z],[x,y,z],[x,y+.045,u],trim,11,.04,.05);
    }
    // The lintel snow is part of the boarded window texture. Close the
    // sloped ends of the projecting sill against its backing.
    for(const [x,dx,dh] of [[a,.089,cap],[c,-.18,cap*.75]]){
      b.tri(e.p(x,y,z),e.p(x+dx,y+dh,z-(dx>0?.011:.021)),e.p(x,y+.045,u),'#8698ad',5);
    }
  }
  function downpipe(e,t,h,u){
    const {ribbon}=e;
    // Zinc elbows, pipe straps and a small reflection of the cold sky.
    const p=[[t,h-.19,u-.328],[t,h-.59,u-.102],[t,.61,u-.102],[t,.43,u-.29]];
    for(let k=1;k<p.length;k++)ribbon(p[k-1],p[k],.061,.061,'#151f2b',true);
    e.wall(t-.041,t-.018,.60,h-.57,u-.112,'#596274',4);
    outlets[edges.indexOf(e)].push(t);
    // The surface is a shallow, irregular patch of thaw within the cleared
    // notch. Interpolate the slushy fringe into the darker reflected sky.
    const base=b.data.length;
    const rim=[[-.014,5.85],[.057,5.763],[.083,5.69],[.06,5.62],
      [.081,5.57],[.026,5.394],[.04,5.357],[-.021,5.164],[-.056,5.387],
      [-.08,5.43],[-.062,5.571],[-.092,5.7],[-.061,5.811]];
    const at=([dt,z])=>e.p(t+dt,.051,z);
    for(let k=0;k<rim.length;k++){
      b.tri(at([-.015,5.59]),at(rim[k]),at(rim[(k+1)%rim.length]),'#475a6e',5);
    }
    for(let n=base;n<b.data.length;n+=30){
      b.data[n+6]=27;b.data[n+7]=35;b.data[n+8]=51;
      for(const o of [n+10,n+20]){
        b.data[o+6]=63;b.data[o+7]=77;b.data[o+8]=92;
      }
    }
    for(const [dt,z,len] of [[-.028,5.24,.056],[-.044,5.472,.037],[.026,5.701,.052],[.018,5.777,.021]]){
      b.tri(e.p(t+dt,.052,z),e.p(t+dt+.01,.052,z+.004),e.p(t+dt+.017,.052,z+len),'#8797a9');
    }
    e.ribbon([t,.42,5.716],[t,.364,5.716],.012,.004,'#b9cfdf',true);
    for(const y of [.76,h*.56,h-.70])e.wall(t-.075,t+.075,y,y+.061,u-.123,'#818997',4);
  }
  // A closed, solid block. Doorways and street furniture sit in front.
  b.hit(originX+20,originZ+20,40-2*setback,40-2*setback);
  for(let ix=0;ix<n;ix++)for(let iz=0;iz<n;iz++){
    if(ix&&ix!==n-1&&iz&&iz!==n-1)continue;
    const x=xs[ix],z=zs[iz],X=xs[ix+1],Z=zs[iz+1],w=X-x,d=Z-z;
    const r=rand(1+ix+12*iz),sunny=r();
    const floors=snow?(sunny<.11?1:sunny>.93?3:2):3*(2+Math.floor(r()*5));
    const storey=snow?2.87+.34*sunny:3.11;
    const base=snow?.24:4.32,h=base+floors*storey;
    const centerX=(x+X)/2,centerZ=(z+Z)/2;
    const tint=snow?pick(r,['#b3bcc9','#915d57','#ff8b7b','#90897b','#968ba2','#60847e','#d1ced7','#9c675b','#849da8','#d4c9b4']):pick(r,['#91a7a0','#c4cec2','#bbcacb','#97bdba','#809c9e','#d6d0c9']);
    const ridgeAxis=r()<.5?0:1, rise=1.88+r()*1.55;
    const join=snow?rand(5400+ix+iz*8):null,depth=snow ? .30+.23*join() : 0;
    const trim=snow?pick(join,['#7b7975','#656364','#5b5753','#848285','#545967']):null;
    const lap=snow&&rand(635+ix+iz*8)()<.52;
    const siding=pick(r,['#342328','#302d2b','#2d3242','#1a282a']);
    for(let face=0;face<4;face++){
      const e=edges[face],{p,axis,side,wall,box}=e;
      const l=axis?x:z,rt=axis?X:Z,m=(l+rt)*.5;
      const u=axis?(side>0?z:40-Z):(side>0?x:40-X);
      const exposed=u===setback,rr=rand(88+ix+iz*8+face*23);
      const gable=ridgeAxis===axis;
      if(snow){
        if(exposed){
          const hasDoor=rr()<.84;
          if(hasDoor)cleared[face].push(m);
          wall(l,rt,0,base,u,'#263243',3,2,.24);
          const bays=lap?[.213,.787]:[.25,.75];
          const offset=b.data.length;
          wall(l,rt,base,h,u,tint,lap?8:6,1,floors);
          // The same per-room draw controls glazing, sill bounce and snow.
          const lower=floors-1,light=b.data[offset+9]+lower*.173+Math.floor(lower*2.87)*.137;
          for(let col=0;col<2;col++){
            if(frac(light+.371*col)<.31)litWindows[face].push(l+(rt-l)*bays[col]);
          }
          if(near){
            wall(l,rt,h-.147,h+.06,u-.025,'#121925',11);
            for(const x of [l+.072,rt-.072])wall(x-.07,x+.07,base,h,u-.053,trim,11,.04,1);
            // Dark splash zone, damp painted boards and the flashing above it.
            wall(l+.15,rt-.15,base,base+.18,u-.013,siding,11);
            wall(l+.14,rt-.14,base+.16,base+.207,u-.025,'#465064',4);
            for(let a=1;a<floors;a++){
              const y=base+a*storey;
              wall(l,rt,y-.107,y,u-.04,'#181c26',11);
              if(rr()<.41)wall(l+.1,rt-.11,y,y+.044,u-.044,trim,11,1,.02);
            }
            if(hasDoor)entry(e,m,u,rr,trim);
            for(const k of bays)for(let row=0;row<Math.min(2,floors);row++){
              const y=base+(row+.201)*storey;
              const at=l+(rt-l)*k,half=(rt-l)*(lap?.124:.139);
              ledge(e,at,y,u,half,rr,trim);
              if(row===0&&litWindows[face].includes(at)){
                e.glow(at,y+.84,u-.16,.98,'#ff9641',.16);
              }
            }
            if(!gable||rr()<.38)downpipe(e,l+.244,h,u);
          }
        }else wall(l,rt,.03,h,u+.018,siding,11,1,2);
        if(gable){
          const faceDepth=exposed?u:u+.018;
          b.tri(p(l,h,faceDepth),p(rt,h,faceDepth),p(m,h+rise,faceDepth),siding,11);
          if(near&&exposed){
            const lit=rr()<.17,bay=rise>2.45?.586:.39;
            wall(m-bay,m+bay,h+.18,h+1.32,u-.03,trim);
            wall(m-bay+.067,m+bay-.067,h+.24,h+1.26,u-.049,lit?'#be845d':'#10192a',lit?1:0);
            wall(m-.027,m+.027,h+.19,h+1.29,u-.06,trim);
            wall(m-bay,m+bay,h+.86,h+.91,u-.06,trim);
            wall(m-bay-.063,m+bay+.063,h+.18,h+.286,u-.111,'#97a7c2',5);
            for(const a of [l,rt])e.ribbon([a,h-.04,u-.053],[m,h+rise-.04,u-.053],.080,.092,trim,true);
          }
        }
      }else{
        if(exposed){
          // Break up runs of identical garages with weathered service walls.
          // Keep the red-lit loading bay in front of the arrival point.
          const bay=(rt-l)/2,arrival=axis===0&&j===0&&l===4;
          const layout=arrival&&i===-1&&side<0?1:arrival&&i===0&&side>0?2:Math.floor(rr()*4);
          for(let half=0;half<2;half++){
            const left=l+bay*half,right=left+bay;
            const shutter=layout===3||layout===half;
            if(shutter){
              wall(left,right,.015,base,u,'#bccbc4',8);
              if(near){
                const a=left+bay*.045,d=left+bay*.7;
                wall(a,d,3.48,3.61,u-.118,'#263730',4,1,.1);
                e.q([a,3.61,u-.118],[d,3.61,u-.118],[d,3.62,u],[a,3.62,u],'#59635a',4);
                for(const v of [a,d]){
                  e.q([v,.105,u],[v,3.49,u],[v,3.49,u-.091],[v,.105,u-.091],'#273334',4,.05,2);
                }
              }
            }else{
              const coat=pick(rr,['#c8cec5','#94a9a9','#d4bba1','#c0c2b7','#86a69e']);
              // A shifted patch of stucco per bay breaks up repeated scars.
              const first=b.data.length;
              wall(left,right,.015,base,u,coat,10,.83+rr()*.41);
              const patina=rand(2600+ix*37+iz*17+face*4+half)();
              for(let v=first;v<b.data.length;v+=10)b.data[v+3]+=patina;
              const t=left+bay*(.31+rr()*.37),y=2.36+rr()*.45,meter=rr()<.59;
              if(near){
                // The underside of the vent is protected, the bottom edge is wet.
                wall(t-.48,t+.48,y-.31,y+.33,u-.017,'#0c1717');
                for(let a=-2;a<=2;a++){
                  const h=y+a*.11;
                  e.q([t-.45,h+.06,u-.018],[t+.45,h+.06,u-.018],
                    [t+.45,h,u-.076],[t-.45,h,u-.076],'#42534c',4,1,.09);
                }
                for(const end of [t-.44,t+.44]){
                  const length=.18+.52*patina;
                  wall(end-.014,end+.009,y-.33-length,y-.3,u-.009,'#4c3022',4,.032,.41);
                  wall(end+.016,end+.026,y-.33-length*.58,y-.3,u-.008,'#643a23',4,.036,.21);
                }
                e.q([t-.51,y+.36,u],[t+.51,y+.36,u],[t+.51,y+.33,u-.19],[t-.51,y+.33,u-.19],'#42504a',4);
                wall(t-.51,t+.51,y+.305,y+.33,u-.19,'#526358',4);
                if(meter){
                  const x=t+1.04;
                  wall(x-.28,x+.28,.87,1.58,u-.082,'#243331',4);
                  wall(x-.24,x+.24,.92,1.5,u-.088,'#44514c',3);
                  wall(x-.18,x+.18,1.33,1.42,u-.097,'#1b2422');
                  wall(x-.03,x+.03,1.53,4.19,u-.09,pipe,4);
                }
              }
            }
          }
          wall(l,rt,base,h,u,tint,7,1,floors/3);
          if(near){
            wall(l,l+.2,.03,h,u-.034,'#344440',3,1,5);
            wall(rt-.22,rt,.03,h,u-.04,'#1a2f2f',4,1,5);
            wall(l,rt,base-.13,base+.08,u-.18,'#172625',3);
            e.q([l,base-.13,u],[rt,base-.13,u],[rt,base-.13,u-.18],[l,base-.13,u-.18],iron);
            e.q([l,base+.08,u],[rt,base+.08,u],[rt,base+.08,u-.18],[l,base+.08,u-.18],'#354e48',4);
            // Projecting sills on the lower floors match the four panes in the atlas.
            for(let level=0;level<3;level++){
              const y=base+level*3.11+.62;
              const k=Math.floor(rr()*4);
              for(const col of [k,(k+1)%4]){
                const t=l+(col+.5)*(rt-l)/4,a=(rt-l)*.091;
                e.q([t-a,y+.04,u],[t+a,y+.04,u],[t+a,y,u-.24],[t-a,y,u-.24],'#243a35',4,1,.13);
                wall(t-a,t+a,y-.07,y,u-.24,'#172520',4,1,.05);
              }
            }
            for(let a=1;a<floors/3;a++){
              const y=base+a*9.33;
              wall(l,rt,y-.11,y+.055,u-.09,iron,4);
            }
            wall(l,rt,h-.34,h+.04,u-.10,'#1b2b2b',3);
            e.q([l,h-.34,u],[rt,h-.34,u],[rt,h-.34,u-.1],[l,h-.34,u-.1],iron);
          }
        }else wall(l,rt,.13,h,u+.028,'#243431',3,1,floors/3);
      }
    }
    if(snow){
      const e=edges[2*ridgeAxis],{p,q}=e;
      const l=ridgeAxis?x:z,rt=ridgeAxis?X:Z,m=(l+rt)*.5;
      const first=ridgeAxis?z:x,last=ridgeAxis?Z:X;
      const f=first===6?first-.34:first+.004,k=last===34?last+.34:last-.004;
      // The ridge and overhanging eave share one extrusion; only an outside
      // eave extends beyond its footprint, so an adjacent roof never flickers.
      for(const sign of [-1,1]){
        const side=sign>0?rt:l;
        const end=side===6||side===34?side+sign*.31:side;
        const y=h-(Math.abs(end-side)*rise/(rt-l))*2;
        const c=sign>0?'#9aafc7':'#8da2bd',cap=depth+.025*sign;
        const top=h+rise+depth+.106;
        q([m,top,f],[m,top,k],[end,y+cap,k],[end,y+cap,f],c,5,1,1);
        if(!near){
          if(side===6||side===34)q([end,y+cap,f],[end,y+cap,k],[end,y,k],[end,y,f],'#8596ac',5);
          for(const a of [f,k])if(a<6||a>34)
            q([m,top,a],[end,y+cap,a],[end,y,a],[m,h+rise,a],'#96abc8',5);
          continue;
        }
        if(side===6||side===34){
          // Snow overhang with a rounded lip above a narrow, damp zinc gutter.
          const x2=end+.056*sign,lip=y+cap*.79;
          q([end,y+cap,f],[end,y+cap,k],[x2,lip,k],[x2,lip,f],'#aabbd3',5);
          q([x2,lip,f],[x2,lip,k],[end,y+.034,k],[end,y+.034,f],'#8090a9',5);
          q([end,y+.034,f],[end,y+.034,k],[end,y-.171,k],[end,y-.171,f],'#182532',4);
          q([end,y-.171,f],[end,y-.171,k],[side,h-.12,k],[side,h-.12,f],'#141821');
        }
        for(const a of [f,k])if(a<6||a>34){
          q([m,top,a],[end,y+cap,a],[end,y+.022,a],[m,h+rise+.022,a],'#96abc8',5);
          q([m,h+rise+.022,a],[end,y+.022,a],[end,y-.174,a],[m,h+rise-.174,a],'#26303c',11,1,.02);
          const wallZ=a<6?6:34;
          q([m,h+rise-.174,a],[end,y-.174,a],[end,y-.174,wallZ],[m,h+rise-.174,wallZ],'#141924');
        }
        if(side===6||side===34){
          // A small shed dormer set into the snow, on selected pitched roofs.
          if(rise>2.58&&join()<.58){
            const along=(first+last)/2,lo=along-.685,hi=along+.685;
            const facade=side-sign*.62,back=side-sign*(rt-l)*.47;
            const base=h+cap+.18,L=base+1.68,R=base+2.04;
            const dormer=(left,right,low,high,depth,color,mat=0)=>
              q([depth,high,left],[depth,high,right],[depth,low,right],[depth,low,left],color,mat);
            dormer(lo,hi,base,L,facade,siding,11);
            dormer(lo+.14,hi-.14,L-1.10,L-.094,facade+sign*.024,trim);
            dormer(lo+.21,hi-.21,L-1.06,L-.14,facade+sign*.038,'#182336');
            dormer(along-.026,along+.026,L-1.09,L-.11,facade+sign*.046,trim);
            for(const edge of [lo,hi])q([facade,L,edge],[back,R,edge],[back,base,edge],[facade,base,edge],siding,11);
            const over=facade+sign*.17;
            q([over,L+.19,lo-.09],[over,L+.19,hi+.09],[back,R+.19,hi+.09],[back,R+.19,lo-.09],'#adc0d6',5);
            dormer(lo-.09,hi+.09,L,L+.19,over,'#8293aa',5);
            q([over,L,lo-.09],[over,L,hi+.09],[back,R,hi+.09],[back,R,lo-.09],'#131b22');
            for(const edge of [lo-.09,hi+.09])q([over,L,edge],[over,L+.19,edge],[back,R+.19,edge],[back,R,edge],'#7d8da0',5);
          }
          for(let i=0;i<8;i++){
            const a=f+(k-f)*join(),s=.012+join()*.033;
            b.tri(p(end,y-.163,a-s),p(end,y-.163,a+s),p(end,y-.22-.24*join(),a),'#a6b7c9',5);
          }
        }
      }
      if(r()>.19){
        const cx=originX+centerX+(r()-.5)*1.75,cz=originZ+centerZ+(r()-.5)*1.75;
        b.box(cx,h+rise+.15,cz,.51,2.4,.56,'#40353b',10);
        if(near){
          b.box(cx,h+rise+1.31,cz,.68,.136,.72,'#232834',4);
          b.box(cx,h+rise+1.45,cz,.69,.163,.74,'#b1c3da',5);
        }
      }
    }else{
      b.quad(world(x,h,z),world(X,h,z),world(X,h,Z),world(x,h,Z),'#142927',3);
      if(r()<.8){
        b.box(originX+centerX,h+1.49,originZ+centerZ,w*.65,3,d*.69,'#233d39',3);
        if(near){
          const mast=[originX+centerX,h+3,originZ+centerZ];
          b.rod(mast,[mast[0],h+6+r()*6,mast[2]],.068,pipe,4,4);
        }
      }
    }
  }

  // Bare winter trees, branching in three dimensions rather than billboards.
  function tree(e,t,r){
    const u=4.68, bark='#131920', stem='#19202a';
    e.hit(t,u,.32,.36);
    const lean=r()-.5;
    const f=[t+lean,2.68,u-.13];
    if(!near){e.ribbon([t,.04,u],f,.20,.12,bark,true);e.ribbon(f,[t+lean,6.5,u-.8],.12,.03,bark,true);return}
    e.rod([t,.04,u],f,.161,bark,11,6);
    let angle=r()*3;
    for(let k=0;k<5;k++){
      angle+=2.38;
      const s=k/5;
      const root=[t+lean+.25*s,2.68+2.73*s,u-.13-.47*s];
      const end=[root[0]+Math.cos(angle)*2.1,root[1]+1.4+r(),root[2]-.5-Math.abs(Math.sin(angle))*1.99];
      const mid=[root[0]*.6+end[0]*.4,root[1]+.51,root[2]*.6+end[2]*.4];
      e.ribbon(root,[root[0]+.05,root[1]+.58,root[2]-.095],.14-.085*s,.14-.085*(s+.2),bark,true);
      e.ribbon(root,mid,.084,.06,stem,true);e.ribbon(mid,end,.06,.008,bark,true);
      const snowAt=(p,y)=>[p[0],p[1]+y,p[2]];
      e.ribbon(snowAt(root,.079),snowAt(mid,.06),.032,.022,'#8293ac',true);
      e.ribbon(snowAt(mid,.06),snowAt(end,.009),.022,.002,'#70829a',false);
      for(let h=0;h<4;h++){
        const a=h*.22;
        const start=mid.map((v,idx)=>v*(1-a)+end[idx]*a);
        const next=[start[0]+(r()-.52)*2.41,start[1]+.28+r()*1.62,Math.min(5.04,start[2]+(r()-.58)*1.88)];
        e.ribbon(start,next,.029,.004,bark,true);
        for(let m=0;m<2;m++){
          const t=.34+m*.36;
          const from=start.map((v,idx)=>v*(1-t)+next[idx]*t);
          e.ribbon(from,[from[0]+r()-.48,from[1]+.25+r()*.62,Math.min(5.24,from[2]+r()-.56)],.013,.003,stem,false);
        }
      }
    }
  }
  function lantern(e,t){
    const {box,wall,ribbon,glow,hit,q}=e;
    const u=4.85;
    hit(t,u,.18,.18);
    const arm=[[t,3.52,u],[t,4.27,u],[t,4.56,4.78],[t,4.73,4.54],[t,4.77,4.29],[t,4.7,4.09],[t,4.55,3.95],[t,4.31,3.92]];
    if(near){
      box(t,.66,u,.188,1.32,.188,'#1d212b',4);
      box(t,.2,u,.264,.4,.264,'#171d26',4);
      box(t,1.26,u,.24,.147,.24,'#677488',5);
      box(t,2.6,u,.094,2.66,.094,'#18232b',4);
      for(let a=1;a<arm.length;a++)ribbon(arm[a-1],arm[a],.033,.033,iron,true);
      ribbon([t,3.7,u],[t,4.21,4.02],.023,.023,iron,true);
      box(t,4.28,3.92,.21,.18,.21,'#29303a',4);
      for(let a=0;a<8;a++){
        const rim=(k,rad,y)=>[t+Math.cos(k*Math.PI/4)*rad,y,3.92+Math.sin(k*Math.PI/4)*rad];
        q(rim(a,.103,4.27),rim(a+1,.103,4.27),rim(a+1,.31,4.083),rim(a,.31,4.083),'#30313a',4);
      }
      box(t,4.054,3.92,.4,.068,.4,'#ffe1a6',1);
    }else{
      ribbon([t,0,u],[t,4.4,u],.078,.044,lead,true);
      ribbon([t,4.4,u],[t,4.14,3.92],.042,.042,lead,true);
      wall(t-.2,t+.2,4,4.11,3.92,'#ffdca6',1);
    }
    glow(t,4.014,3.92,1.34,'#ff9753',.72);
    glow(t,4.008,3.92,.37,'#ffe3a7',.94);
  }
  function snowdrifts(e,r,face){
    const {q,hit}=e;
    const doors=cleared[face],lamps=lampPosts(e.side),windows=litWindows[face];
    const phase=r()*12;
    const smooth=x=>{x=limit(x,0,1);return x*x*(3-2*x)};
    // Add enough samples to round the crest, with no discontinuity at
    // the end of the block. Only the near mesh needs a separate wall bank.
    const count=near?44:10;
    const cuts=Array.from({length:count+1},(_,i)=>6+28*i/count);
    if(near)for(const t of outlets[face])cuts.push(t-.107,t+.107);
    cuts.sort((a,b)=>a-b);
    let previous,colors,prevHeight=0;
    for(const t of cuts){
      const wave=.142*Math.sin(.87*t+phase)+.067*Math.cos(1.61*t-phase);
      const dist=Math.min(...doors.map(m=>Math.abs(m-t)));
      const corner=smooth(Math.min(t-6,34-t)/2.84);
      const cut=smooth((dist-.56)/1.52)*corner;
      const height=corner*.067+cut*(.49+wave+.029*r());
      const mid=4.01+.16*Math.sin(.66*t+phase)+wave*.32;
      const foot=3.19+.15*Math.cos(1.41*t+phase)-height*.59;
      const wet=outlets[face].some(x=>Math.abs(x-t)<.108);
      const back=wet?.048:corner*(.068+cut*(.14+.105*Math.sin(.83*t-phase)+r()*.062));
      const row=[
        [t,.001,foot],[t,height*.16,foot+.26],
        [t,height*.78,mid-.46],[t,height,mid-.035],
        [t,height*.87,mid+.38],[t,wet?.047:corner*(.074+.066*cut),5.09],
        [t,back,6.01]
      ];
      if(!near)row.splice(1,5,row[3]);
      const light=row.map(([,y,u],k)=>{
        const tone=(near?[.95,.84,.98,1.12,1.04,.81,.67][k]:[.86,1.09,.69][k]);
        if(wet&&k>=5)return [43,52,64];
        const amp=tone*(.93+.042*Math.sin(t*2.3+phase)+y*.092);
        let warm=0;
        for(const m of lamps)warm+=.68/(1+.46*square(m-t)+.58*square(u-3.92));
        for(const m of windows)warm+=.91/(1+1.18*square(m-t)+1.32*square(u-5.8));
        return [135*amp+94*warm,151*amp+48*warm,173*amp+6*warm];
      });
      if(previous){
        const length=t-previous[0][0];
        // The curb-side toe is traversable. Block the raised core on both
        // sides, leaving the threshold and cross street at walking height.
        if(near&&Math.max(height,prevHeight)>.23&&dist>.7&&doors.every(m=>Math.abs(previous[0][0]-m)>.7)){
          const start=Math.min(foot,previous[0][2])+.44;
          hit(t-length/2,(start+4.79)*.5,length,4.79-start);
        }
        for(let k=0;k<row.length-1;k++){
          const begin=b.data.length;
          q(previous[k],previous[k+1],row[k+1],row[k],'#ffffff',5,.21,.31);
          for(let o=begin;o<b.data.length;o+=10){
            const rgb=(b.data[o+4]>.1?light:colors)[k+(b.data[o+3]>.1?1:0)];
            b.data[o+6]=rgb[0];b.data[o+7]=rgb[1];b.data[o+8]=rgb[2];
          }
        }
      }
      previous=row;colors=light;prevHeight=height;
    }
  }
  function cables(e,r){
    if(e.side<0||!near)return;
    let count=snow?1:8;
    for(let n=0;n<count;n++){
      const cross=n<4,dep=snow?6.03:4.02;
      const start=(snow?14:11)+(n%3)*6+r()*4;
      const end=start+(r()-.5)*(snow?3:8);
      const y=snow?5.26+r()*.71:cross?6.61+r()*1.86:12.83+r()*7;
      const drop=(snow?.19:.36)+r()*(snow?.42:1.61);
      const w=snow?.016:.009+r()*.03;
      let a=[start,y,dep];
      for(let k=1;k<=6;k++){
        const t=k/6,c=[start+t*(end-start),y-drop*4*t*(1-t),dep*(1-2*t)];
        e.ribbon(a,c,w,w,'#111921',!snow);
        a=c;
      }
    }
  }
  function neon(e,t,red){
    const {box,ribbon,glow}=e;
    if(red){
      if(near){
        box(t,2.58,3.89,.219,1.94,.19,'#3f2320',4);
        box(t,2.58,3.77,.087,1.69,.062,'#ff3b20',1);
        box(t,2.58,3.73,.023,1.68,.025,'#ffe3bd',1);
        for(const y of [1.68,3.47])box(t,y,3.79,.19,.08,.19,iron,4);
        for(let k=-1;k<=1;k++)glow(t,2.57+k*.62,3.68,.84,'#ff1906',.59);
        // Red tube on a steel awning with angled braces.
        // Fall away from the wall. Narrow standing seams drain to the front lip.
        const under=(x,u)=>[t+x,3.83+(u-4)*.145,u];
        e.q(under(-3.16,4),under(.52,4),under(.52,2.78),under(-3.16,2.78),'#352922',4,1.5,.6);
        for(let n=0;n<=7;n++){
          const dt=-3.16+n*.525;
          ribbon(under(dt,4),under(dt,2.78),.022,.022,'#4f4234',false);
        }
        box(t-1.32,3.646,2.775,3.69,.091,.082,'#554634',4);
        e.wall(t-3.16,t+.52,3.586,3.609,2.727,'#90856f',4,2,.06);
        for(const dt of [-3.16,.52]){
          e.q(under(dt,4),under(dt,2.78),[t+dt,3.6,2.78],[t+dt,3.73,4],'#34251f',4);
        }
        // Visible wet seams end at the same world positions as the falling drops.
        b.drips??=[];
        for(const dt of [-3.08,-2.12,-1.59,-.53,.43]){
          const point=e.p(t+dt,3.588,2.723);
          b.drips.push(point);
          ribbon([t+dt,3.68,2.724],[t+dt,3.56,2.721],.018,.006,'#aa8874',false);
        }
        for(const dt of [-2.87,.17])ribbon([t+dt,3.22,3.98],under(dt,2.84),.027,.027,iron,true);
      }else ribbon([t,1.74,3.8],[t,3.4,3.8],.073,.073,'#ff3021',true);
      glow(t,2.58,3.55,2.35,'#ff1907',.41);
    }else{
      if(near){
        box(t,4.136,3.813,1.94,.145,.308,'#293c37',4);
        box(t,4.021,3.787,1.81,.072,.148,'#c0ffeb',1);
      }else ribbon([t-.85,4.04,3.8],[t+.85,4.04,3.8],.056,.056,'#aeffed',true);
      glow(t,3.927,3.685,1.86,'#75ffc5',.33);
      if(near)for(const k of [-.57,.12,.69])glow(t+k,4.016,3.654,.52,'#b1ffce',.41);
    }
  }
  function refuse(e,t,r){
    const {p,q,box,hit}=e;
    // Tied sacks with crinkled shoulders. Each fold reflects a sliver of sky.
    const bags=1+(r()<.68?1:0);
    for(let n=0;n<bags;n++){
      const x=t+n*.52,u=3.53+r()*.092,H=.39+r()*.42,W=.246+r()*.105;
      // Contact at the raised slab (top 0.111 m), under every sack.
      q([x-W,.113,u-W*.81],[x+W,.113,u-W*.81],[x+W,.113,u+W*.81],[x-W,.113,u+W*.81],'#0b1213',2);
      const tie=(n%2?-.095:.087),top=p(x+tie,H+.154,u+.027);
      const samples=[];
      for(let k=0;k<6;k++){
        const phi=k*1.04719755,dx=W*Math.cos(phi),dz=W*.85*Math.sin(phi);
        const fold=r(),shrink=.54+fold*.27;
        samples.push([[x+dx*.79,.098,u+dz*.79],[x+dx,.14+H*(.28+fold*.22),u+dz],
          [x+dx*shrink+tie*.48,.139+H*(.69+fold*.15),u+dz*shrink]]);
      }
      for(let k=0;k<6;k++){
        const [a,c,g]=samples[k],[d,f,h]=samples[(k+1)%6];
        q(a,c,f,d,k%2?'#081417':'#0b181a',2);
        q(c,g,h,f,k%2?'#061014':'#0e2020',2);
        b.tri(p(...g),p(...h),top,k%2?'#0f2421':'#172925',2);
        if(k===4||k===5){
          // Tapered gloss follows the upward-facing half of one fold.
          const a=g.map((v,j)=>v*.88+h[j]*.12),c=g.map((v,j)=>v*.94+h[j]*.06);
          a[2]-=.005;c[2]-=.005;
          b.tri(p(...a),p(...c),p(x+tie,H+.156,u+.023),'#7bb6ad');
        }
      }
      b.tri(top,p(x+tie+.09,H+.231,u+.04),p(x+tie-.04,H+.243,u-.011),'#162623',2);
      b.tri(top,p(x+tie+.02,H+.241,u+.08),p(x+tie-.08,H+.21,u-.05),'#385653',2);
    }
    const xx=t-.54;
    box(xx,.38,3.53,.56,.55,.55,'#4f4235',2);
    q([xx-.30,.113,3.219],[xx+.30,.113,3.219],[xx+.30,.113,3.84],[xx-.30,.113,3.84],'#0b1413',2);
    e.wall(xx-.28,xx+.28,.11,.24,3.251,'#342b21',2);
    e.wall(xx-.043,xx+.043,.113,.65,3.247,'#806d4f');
    q([xx-.28,.65,3.25],[xx+.28,.65,3.25],[xx+.27,.56,3.05],[xx-.28,.61,3.05],'#81684c',2);
    q([xx+.28,.65,3.25],[xx+.28,.65,3.79],[xx+.43,.71,3.76],[xx+.44,.755,3.29],'#796345',2);
    const hi=t+(bags-1)*.52+.29,lo=t-.82;
    hit((lo+hi)/2,3.53,hi-lo,.57);
  }
  function utilities(e,t,r){
    const {box,rod,wall,ribbon}=e;
    // Cast-iron riser and drain bend.
    const u=3.84,a=pick(r,[pipe,'#56392c','#525c4d','#353b3e']);
    const upper=19.6;
    // A rust bloom behind the joints, falling away from the bracket.
    for(const dx of [-.126,.119]){
      for(const y of [2.43,3.83]){
        wall(t+dx-.014,t+dx+.016,y-(dx<0?.61:1.4),y,3.985,'#38251f',4,.04,.42);
      }
    }
    rod([t,.4,u],[t,upper,u],.096,a,4,6);
    ribbon([t,upper,u],[t,upper+.3,4.01],.104,.10,a,true);
    rod([t,.4,u],[t,.2,u-.18],.096,a,4,6);
    wall(t-.084,t+.084,.14,.272,u-.191,'#081210');
    ribbon([t,.193,3.645],[t,.118,3.619],.036,.043,'#738179',false);
    for(const y of [.52,2.43,3.83,7.95]){
      wall(t-.116,t+.116,y-.045,y+.034,u-.106,'#574438',4);
      for(const d of [-.11,.11])ribbon([t+d,y,3.72],[t+d,y,4],.044,.044,'#493a31',false);
    }
    // A short open shoe empties into a stained channel in the pavement.
    const strip=(l,r,y,v,w,c)=>e.q([t-l,y,v],[t+l,y,v],[t+r,y,w],[t-r,y,w],c,4);
    strip(.11,.19,.117,3.83,3.2,'#0b1717');
    strip(.036,.094,.119,3.73,3.2,'#2a4844');
    wall(t-.088,t+.088,.004,.113,3.189,'#111c1c',4);
    wall(t-.028,t+.048,.004,.113,3.184,'#4a6359',4);
    // The cut in the curb opens onto the dirty apron below the shoe.
    strip(.087,.11,.005,3.195,3.081,'#242a25');
    strip(.029,.064,.007,3.195,3.064,'#283b36');
    e.q([t-.051,.008,3.064],[t+.064,.008,3.064],[t+.181,.008,3.039],
      [t+.038,.008,3.009],'#2b3832',4,.10,.04);
    e.hit(t,3.78,.22,.24);
    const x=t+.92,h=5.25+r()*1.7;
    box(x,h,3.67,1.34,.92,.65,'#53615a',3);
    wall(x-.57,x+.20,h-.341,h+.34,3.336,'#132523');
    for(let k=-3;k<=3;k++)wall(x-.57,x+.2,h+k*.081,h+k*.081+.023,3.322,'#5c6d61',4);
    for(const dt of [-.49,.49]){
      ribbon([x+dt,h-.98,3.98],[x+dt,h-.46,3.355],.035,.035,pipe,true);
      ribbon([x+dt,h-.46,4.01],[x+dt,h-.46,3.34],.044,.044,'#343e37',true);
    }
    ribbon([x+.62,h-.36,3.69],[x+.78,h-.56,3.936],.032,.032,lead,true);
    ribbon([x+.78,h-.56,3.936],[x+.78,4.27,3.936],.023,.023,lead,true);
  }
  function escape(e,at,r){
    const {box,ribbon,wall}=e;
    const levels=r()<.34?2:3;
    let step=r()<.5?1:-1;
    for(let floor=0;floor<levels;floor++){
      const y=4.6+floor*3.11;
      box(at,y,3.478,3.44,.127,1.04,'#16201f',4);
      const l=at-1.68,rt=at+1.68;
      wall(l,rt,y+.88,y+.955,2.963,iron);
      wall(l,rt,y+.43,y+.475,2.963,iron);
      for(let k=0;k<=6;k++)wall(l+.56*k,l+.56*k+.035,y+.04,y+.93,2.96,iron);
      for(const k of [l,rt]){
        ribbon([k,y-.81,3.992],[k,y,2.99],.047,.047,pipe,true);
        ribbon([k,y+.91,2.954],[k,y+.91,4.01],.041,.041,pipe,true);
      }
      if(floor<levels-1){
        ribbon([at-step*1.18,y,3.12],[at+step*1.18,y+3.11,3.12],.088,.088,iron,true);
        ribbon([at-step*1.18,y+.92,3.12],[at+step*1.18,y+4.03,3.12],.033,.033,pipe,false);
        for(let n=0;n<10;n++){
          const t=at+step*(-1.18+n*.236);
          wall(t-.14,t+.14,y+n*.311,y+n*.311+.095,3.129,lead);
        }
      }
      step=-step;
    }
  }
  function curbs(e,r){
    const {box,q}=e;
    box(20,.049,3.598,32,.124,.801,'#263430',3);
    if(!near)return;
    // Drain grates belong in the gutter, below the raised footpath.
    for(const t of drainsFor(e.side)){
      const flat=(x,dx,y,u,d,c,mat=0)=>q([x-dx,y,u],[x+dx,y,u],[x+dx,y,u+d],[x-dx,y,u+d],c,mat);
      flat(t,.56,.004,2.618,.57,'#241e18',2);
      flat(t,.52,.008,2.66,.51,'#3e4a41',4);
      flat(t,.49,.01,2.69,.45,'#050c0d');
      for(let k=-5;k<=5;k++)flat(t+k*.088,.015,.012,2.672,.49,'#4e5d53',4);
      flat(t,.5,.014,2.88,.036,'#3b4036',4);
      for(const sign of [-1,1]){
        const x=t+sign*.48;
        b.tri(e.p(x,.007,2.81),e.p(x+sign*.8,.007,3.07),e.p(x,.007,3.15),'#3d3429',2);
      }
    }
    e.wall(4,36,.006,.032,3.188,'#091410',2,8,.06);
    for(let k=0;k<13;k++){
      const x=4+k*2.46;
      q([x,.114,3.21],[x+.013,.114,3.21],[x+.018,.114,3.99],[x,.114,3.99],'#0e1817');
      e.wall(x+.025,x+2.42,.083,.109,3.19,k%3?'#415548':'#30473e',4,1.25,.05);
    }
    for(let k=0;k<8;k++){
      const x=4.22+r()*31;
      const u=2.59+r()*.58,sz=.046+r()*.17;
      q([x,.015,u],[x+sz,.018,u+.022],[x+sz,.013,u+sz*.65],[x-.035,.044,u+sz*.85],k%2?'#938575':'#604b36',2);
    }
  }
  const treeStart=Math.floor(aspect()*4);
  for(let face=0;face<4;face++){
    const e=edges[face],side=e.side,fr=rand(311+face);
    cables(e,rand(421+face));
    if(snow){
      snowdrifts(e,rand(550+face),face);
      if((treeStart+face)%2===0||(i===-1&&j===0&&face===1)||(i===0&&j===0&&face===0)){
        const treeAt=face===1?11.25:20+fr()*1.3;
        tree(e,treeAt,fr);
      }
      for(const t of lampPosts(side))lantern(e,t);
    }else{
      curbs(e,rand(790+face));
      neon(e,side<0?13:9,side<0);
      neon(e,side<0?30:27,false);
      if(near){
        const west=side<0,entry=i===-1&&j===0&&face===1;
        utilities(e,west?6.23:14.89,fr);
        utilities(e,west?25.35:30.29,fr);
        const trash=rand(8301+face);
        if(entry||trash()<.69)refuse(e,west?9.23+trash()*.39:11.36+trash()*1.39,trash);
        if(trash()<.78)refuse(e,west?20.94+trash()*1.96:21.36+trash()*2.46,trash);
        escape(e,west?(entry?12.16:14.83+fr()*3.91):17.3+fr()*3.78,fr);
        if(fr()<.78){
          const t=west?16.11+fr()*2.19:32.16+fr()*1.47;
          // The bin overhangs the curb. A plinth supports its lower road side.
          e.box(t,.057,3.027,1.83,.114,.276,'#101e1c',4);
          e.box(t,.706,3.4,1.88,1.19,1.019,'#223732',4,true);
          e.wall(t-.63,t+.63,.97,1.02,2.879,'#344943',4);
          e.box(t,1.298,3.4,2.022,.137,1.084,'#162825',4);
        }
      }
    }
  }
  // Church spires occasionally rise over the rooftops. Their length and
  // orientation are fixed by block coordinates, independent of walk direction.
  if(snow&&((i===-1&&j===1)||aspect()<.145)){
    const x=originX+20,y=14.3+aspect()*4,z=originZ+20;
    b.box(x,y*.5,z,5.41,y,5.41,'#45495b',10);
    b.box(x,y,z,5.71,.42,5.71,'#343b4b',9);
    for(let a=0;a<4;a++){
      const f=k=>[x+Math.cos(k*Math.PI*.5+.785398)*4.08,y+.21,z+Math.sin(k*Math.PI*.5+.785398)*4.08];
      b.tri(f(a),[x,y+10,z],f(a+1),a%2?'#263446':'#334359',9);
      const e=edges[a];
      e.wall(19.56,20.44,y-3.45,y-1.22,17.27,'#f7c274',1);
      e.wall(19.94,20.06,y-3.45,y-1.22,17.23,'#283949');
    }
    b.box(x,y+10,z,.114,2.29,.114,'#142230');
    b.box(x,y+10.52,z,1.04,.09,.08,'#142230');
    b.box(x,y+10.52,z,.08,.09,1.04,'#142230');
  }
}
