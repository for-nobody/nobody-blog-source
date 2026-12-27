// The old coast road runs north along x=0. Each pier, gate and yard is anchored
// in the survey grid, including the spans that cross from one block to the next.
function harborBlock(b,i,j,near){
  const X=i*40,Z=j*40,pi=Math.PI,seed=b.rand()*4294967296>>>0;
  const n='#120e0e',iron='#281b19',steel='#45302a',soot='#1b1413',oxide='#603125';
  function dice(k){let t=seed^Math.imul(k,2654435761);return ()=>{
    t+=0x6D2B79F5;t|=0;let h=Math.imul(t^t>>>15,1|t);
    h^=h+Math.imul(h^h>>>7,61|h);return ((h^h>>>14)>>>0)/4294967296;
  }}
  const pick=(r,a)=>a[Math.floor(r()*a.length)];
  // Thin steel stock. A pair of crossed ribbons keeps cables visible from any yaw.
  function line(p,q,d,c=n,both=true){
    let A=[0,d,0],B=[d,0,0];
    if(Math.abs(q[1]-p[1])>Math.max(Math.abs(q[2]-p[2]),Math.abs(q[0]-p[0])))A=[0,0,d];
    if(Math.abs(q[0]-p[0])>Math.abs(q[2]-p[2]))B=[0,0,d];
    if(A[2]===d)B=[d,0,0];
    function edge(t){
      b.quad([p[0]-t[0],p[1]-t[1],p[2]-t[2]],[p[0]+t[0],p[1]+t[1],p[2]+t[2]],
        [q[0]+t[0],q[1]+t[1],q[2]+t[2]],[q[0]-t[0],q[1]-t[1],q[2]-t[2]],c);
    }
    edge(A);if(both)edge(B);
  }
  function cable(p,q,sag,d,segments){
    let a=p;
    for(let k=1;k<=segments;k++){
      const t=k/segments;
      const w=[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])-4*t*(1-t)*sag,p[2]+t*(q[2]-p[2])];
      line(a,w,d,n,near);a=w;
    }
  }
  function shaft(x,z,base,h,r,s,c,mat=4,N=near?9:6){
    let xx=1,zz=0;
    for(let k=1;k<=N;k++){
      const a=2*pi*k/N,dx=Math.cos(a),dz=Math.sin(a);
      const ta=[x+xx*s,base+h,z+zz*s],tb=[x+dx*s,base+h,z+dz*s];
      b.quad(ta,tb,[x+r*dx,base,z+r*dz],[x+r*xx,base,z+r*zz],c,mat,1,Math.max(1,h/3));
      if(near&&h<5)b.tri(ta,tb,[x,base+h,z],c,mat);
      xx=dx;zz=dz;
    }
  }
  function signal(x,y,z,col='#ff4021',radius=.54){
    b.box(x,y,z,.092,.12,.092,col,1);
    b.glow(x,y,z,radius,col,.55);
  }
  // Porcelain insulators, drop lines and the service transformer on every second pole.
  function pole(x,z,span,transformer,coast){
    const h=coast?8.62:7.35;
    shaft(x,z,-.06,h+.36,.175,.094,'#211716',4,near?8:5);
    b.hit(x,z,.31,.31);
    b.box(x,h,z,2.06,.12,.13,soot,4);
    if(near){
      for(const s of [-1,1]){
        line([x,h-.65,z],[x+s*.74,h,z],.028,iron);
        b.box(x+s*.89,h+.14,z,.106,.158,.11,steel,4);
        b.box(x+s*.89,h+.215,z,.135,.063,.13,n);
      }
      for(const y of [1.05,4.95,6.45])shaft(x,z,y,.09,.18-y*.007,.18-y*.007,n,4,6);
      b.box(x,5.14,z,.67,.107,.14,iron,4);
      b.box(x-.045,1.53,z-.179,.17,.24,.015,'#84533a',4);
      line([x-.125,.2,z+.11],[x-.1,6,z+.1],.022,'#372623');
      if(transformer){
        shaft(x+.445,z-.024,5.84,.91,.268,.269,iron);
        for(const v of [5.86,6.69])shaft(x+.445,z-.024,v,.052,.297,.297,n,4,7);
        b.box(x+.36,5.79,z,.77,.098,.45,n);
        for(let s=-1;s<2;s++){
          const p=[x+.44+s*.12,6.93,z];
          b.box(p[0],6.82,z,.084,.235,.09,n);
          cable([x+s*.89,h+.2,z],p,1.05+s*.23,.012,5);
        }
        cable([x-.23,5.19,z],[x+.5,5.87,z],.63,.022,5);
        cable([x-.2,7.52,z],[x+.54,6.87,z],.85,.015,6);
        b.box(x-.22,6.86,z,.27,.41,.25,soot,4);
        line([x-.26,6.86,z],[x-.22,5.17,z],.012,n);
      }
    }else if(transformer)b.box(x+.4,6.26,z,.53,.97,.48,n);
    const wires=[[-.89,h+.22,.058,.014],[.89,h+.22,.043,.012],[-.23,5.18,.058,.028],[.2,5.35,.042,.019],[0,h+.27,.062,.01]];
    for(let w=0;w<(near&&coast?5:near?4:3);w++){
      const [dx,v,s,d]=wires[w];
      cable([x+dx,v,z],[x+dx,v,z+span],span*s,near?d:d*1.7,near?9:4);
    }
  }
  function guard(x,z,len,sea){
    const h=sea?.79:.59,dx=sea?-.069:.069,L=z+len/2,N=Math.ceil(len/(sea?2.36:3.15));
    b.hit(x,L,.18,len);
    if(sea)b.box(x+.54,.049,L,1.31,.098,len,'#30211e',3);
    if(near){
      b.box(x+dx,h-.061,L,.094,.12,len,'#291a18',4);
      b.box(x+dx,h-.277,L,.087,.148,len,'#241815',4);
      b.box(x+dx*1.48,h+.002,L,.044,.012,len,sea?'#72402d':'#a14c2c',4);
    }else{
      b.quad([x,h,z],[x,h,z+len],[x,h-.14,z+len],[x,h-.14,z],n);
      b.quad([x,h-.22,z],[x,h-.22,z+len],[x,h-.37,z+len],[x,h-.37,z],n);
    }
    for(let k=0;k<N;k++){
      const t=z+(k+.32)*len/N;
      if(near){
        b.box(x,h*.52,t,.155,h*1.04,.116,soot,4);
        if(k%4===1){
          b.box(x,h*.87,t-.065,.13,.102,.021,oxide,4);
          b.box(x,h*.87,t-.078,.092,.052,.012,'#d2763d',1);
        }
      }else line([x,0,t],[x,h,t],.068,n);
    }
  }
  function verge(x,z){
    const r=dice(6);
    const colors=['#271817','#44251a','#181110','#201313','#613526','#382118'];
    for(let k=0;k<56;k++){
      const t=z+r()*27,xx=x-.16-r()*3.75,ht=.21+r()*.85;
      const long=(k%4===0);
      const tufts=near?8:1;
      for(let a=0;a<tufts;a++){
        const x0=xx+(r()-.5)*.32,z0=t+(r()-.5)*.5;
        const h=ht*(.42+r()*.83),dx=(r()-.29)*h*.89,dz=(r()-.5)*h*.98;
        const w=near?.012+.022*r():.09,px=x0+dx*.32,py=h*.73,pz=z0+dz*.34;
        const col=pick(r,colors);
        if(!near){
          b.tri([x0-w,0,z0],[x0+w,0,z0+w],[x0+dx,h,z0+dz],col);continue;
        }
        b.quad([px-w*.55,py,pz],[px+w*.55,py,pz+w],[x0+w,0,z0+w*1.3],[x0-w,0,z0],col);
        b.tri([px-w*.55,py,pz],[px+w*.55,py,pz+w],[x0+dx,h,z0+dz],a===0&&long?'#875338':col);
      }
    }
  }
  // Weathered manufacturing blocks. Buildings alternate between two short rows
  // with a service lane and a split yard with a second crossing.
  function shed(x,z,w,h,d,key,salt){
    const r=dice(32+salt),a=x-w*.5,A=x+w*.5,q=z-d*.5,Q=z+d*.5;
    const wall=pick(r,['#4a322c','#362628','#594135','#38282a','#533934','#472a21']);
    const tilt=key?1.15:1.92,top=h+tilt,roof=pick(r,['#281919','#392622','#302020']);
    b.box(x,h*.5,z,w,h,d,wall,key?10:2,true);
    for(const s of [-1,1]){
      b.tri([a,h,z+s*d/2],[x,top,z+s*d/2],[A,h,z+s*d/2],wall,2);
      b.quad([x,top+.04,q-.24],[x,top+.04,Q+.24],[x+s*(w/2+.24),h-.04,Q+.24],[x+s*(w/2+.24),h-.04,q-.24],roof,4,Math.ceil(d*.6),2);
    }
    const vents=key?1:2;
    for(let m=0;m<vents;m++){
      const vz=z+(m-.5*(vents-1))*d*.47;
      b.box(x,top+.245,vz,1.26,.89,1.93,soot,4);
      if(near)b.box(x,top+.72,vz,1.55,.116,2.1,steel,4);
    }
    if(!near)return;
    b.box(x,.35,z,w+.084,.7,d+.084,'#2c201c',3);
    for(const s of [-1,1]){
      const xx=x+s*(w*.5+.052),zz=z+s*(d*.5+.065);
      const v=Math.max(.78,d/6),panels=Math.max(1,Math.round(v));
      const high=Math.min(4.03,h-.59);
      b.quad([xx,high,q],[xx,high,Q],[xx,.03,Q],[xx,.03,q],'#aba096',8,panels,1);
      b.box(xx,high+.062,z,.37,.114,d+.22,steel,4);
      const door=Math.min(5.92,w*.73)/2,doorH=Math.min(h-.38,3.75);
      b.quad([x-door,doorH,zz],[x+door,doorH,zz],[x+door,.02,zz],[x-door,.02,zz],'#af9586',8);
      b.box(x,doorH+.15,zz,door*2+.36,.13,.85,iron,4);
      b.box(x,h-.18,zz,w+.28,.15,.21,iron,4);
      for(let p=0;p<=panels;p++){
        const z0=q+p*d/panels;
        b.box(xx,h*.5,z0,.154,h,.152,'#30211e',4);
        if(p===panels||h<5)continue;
        const zc=z0+d/(2*panels),rev=xx+s*.015;
        b.box(rev,high+.55,zc,.075,.72,d/panels-.36,'#181619',4);
        if(r()<.35){
          b.box(rev+s*.05,high+.54,zc,.034,.62,1.47,'#9d6239',1);
          b.glow(rev+s*.15,high+.5,zc,1.95,'#f28a3c',.13);
        }
        for(let y=1;y<4;y++){
          const rz=z0+y*d/(panels*4);
          b.quad([rev+s*.061,high+.96,rz-.043],[rev+s*.061,high+.96,rz+.043],[rev+s*.061,high+.16,rz+.043],[rev+s*.061,high+.16,rz-.043],wall,4);
        }
      }
      if(s>0&&r()>.37){
        b.box(x,doorH+.035,zz+s*.33,.78,.064,.2,'#ed9958',1);
        b.glow(x,doorH,zz+s*.39,2.32,'#fd712c',.26);
      }
    }
  }
  function chimney(x,z,h,width,salt){
    const v=dice(91+salt),stackColor=pick(v,['#34201b','#382a26','#251a19']);
    b.hit(x,z,2*width,2*width);
    shaft(x,z,-.03,h,width,width*.63,stackColor,10,near?11:7);
    shaft(x,z,h-.71,.78,width*.685,width*.685,iron);
    if(near){
      const r=width*.8;
      for(const f of [.43,.71,.9])shaft(x,z,f*h,.113,width*(1.061-f*.36),width*(1.061-f*.36),soot,4,8);
      for(const sx of [-1,1])line([x+sx*.23,.22,z-width],[x+sx*.23,h-.58,z-width*.67],.034,iron);
      for(let y=.84;y<h;y+=.59)line([x-.23,y,z-width*(1-y/h*.33)],[x+.23,y,z-width*(1-y/h*.33)],.021,iron,false);
      b.box(x,h-1.6,z-r,r*1.94,.123,.76,soot,4);
    }
    signal(x,h+.13,z,'#ff3214',.83);
  }
  function reservoir(x,z,r,h){
    shaft(x,z,0,h,r,r,'#4c3831',4,near?14:8);b.hit(x,z,r*1.85,r*1.85);
    shaft(x,z,h,.65,r,.45,'#392523',4,near?14:8);
    b.box(x,h+.77,z,1.1,.28,1.1,iron,4);
    if(!near)return;
    for(const y of [.14,h-.28])shaft(x,z,y,.16,r+.047,r+.047,iron,4,14);
    line([x-r-.16,0,z],[x-r-.16,h+.5,z],.089,iron);
    line([x-r-.16,h+.5,z],[x-r+.91,h+.5,z],.089,iron);
  }
  function plant(){
    const r=dice(4),coast=i===-1;
    const west=X+6.55+r()*.95,east=X+(coast?27.8:33.4)+r()*.5;
    const za=Z+6.55,zb=Z+33.55,split=r()<.5?1:-1,mainZ=Z+20+split*6.91;
    const secondaryZ=Z+20-split*8.54;
    const type=coast?(j===0?0:j===1?1:Math.floor(r()*2)):Math.floor(r()*3);
    const height=coast?4.3+r()*1.7:5.5+r()*5.2;
    const ctr=(west+east)/2,W=east-west;
    if(type===2){
      const gap=3.2+r()*1.72,w=(W-gap)/2;
      for(let k=0;k<4;k++){
        const x=k%2===0?west+w/2:east-w/2,z=k<2?za+5.53:zb-5.53;
        if(k===3)reservoir(x,z,Math.min(4.3,w*.4),height+1.7);
        else shed(x,z,w,k===0?height:3.95+r()*2.2,10.95,k!==0,k);
      }
      chimney(west+1.15,Z+20,height+10.7,.81,3);
    }else{
      const side=type===1?-1:1;
      const w=W*(.47+r()*.12),centre=ctr+side*(W-w)*.5;
      shed(ctr,mainZ,W,height,12.51,false,0);
      shed(centre,secondaryZ,w,3.85+r()*1.02,9.46,true,1);
      const centerPlant=ctr-side*w*.5,stackH=(coast&&j===0?12.6:16.5)+r()*8.6;
      if(type===0&&(!coast||j!==0)){
        reservoir(centerPlant,secondaryZ,Math.min(3.95,(W-w)*.4),5.5+r()*5.5);
      }else{
        b.box(centerPlant,1.88,secondaryZ,W-w-1.58,3.76,6.63,'#462c25',3,true);
        const rS=coast?.69:1.04;
        for(const dir of [-1,1])chimney(centerPlant+dir*1.95,secondaryZ+dir*1.23,stackH+dir*.31,rS,dir);
      }
      // Steel process piping bridges the service lane at head-safe height.
      const pipeX=centre-side*(w*.5-1.45),roofY=4.69;
      for(const dir of [-1,1]){
        const xx=pipeX+dir*.33;
        b.rod([xx,roofY,mainZ],[xx,roofY,secondaryZ],.173,dir===1?'#50362b':'#3b2724',4,near?8:4);
        if(near)b.rod([xx,roofY,secondaryZ],[xx,2,secondaryZ],.169,steel,4,6);
      }
    }
    if(coast){
      guard(-5.14,Z+6.25,27.5,false);
      verge(-5.1,Z+6.27);
      // Open gates into service yards. Heavy wire and posts, never across the cross streets.
      for(const v of [Z+6.12,Z+23.72]){
        const x=-9.7;
        b.hit(x,v+5,.115,10);
        for(let t=0;t<=10;t+=2.5){
          if(near)b.box(x,1,v+t,.089,2.06,.089,iron,4);
          else line([x,0,v+t],[x,2,v+t],.046,n,false);
        }
        for(const h of [.25,1.58,1.91])line([x,h,v],[x,h,v+10],.023,iron,near);
        if(near)for(let t=0;t<9;t+=.45){
          line([x,.25,v+t],[x,1.58,v+t+.93],.009,'#3d2822',false);
          line([x,1.58,v+t],[x,.25,v+t+.93],.009,'#301f1b',false);
        }
      }
    }
    if((!coast&&i%2===0)||coast){
      const x=coast?-5.43:X+34.57;
      if(coast){
        pole(x,Z+16,17,true,true);pole(x,Z+33,23,false,true);
      }else pole(x,Z+20,40,true,false);
    }
  }
  // Harbour cranes. The open truss sits on four splayed legs above the rails.
  function crane(x,z,s,angle){
    const u=Math.cos(angle),v=Math.sin(angle);
    function at(p,y,l){return [x+s*(u*p+v*l),.55+s*y,z+s*(u*l-v*p)]}
    const beam=(a,d,w,c=soot)=>line(at(...a),at(...d),w*s,c);
    for(const k of [-1,1]){
      for(const q of [-1,1])beam([q*2.92,0,k*2.25],[q*1.38,6.76,k*1.48],.29);
      beam([-2.3,2.58,k*2.04],[2.3,2.58,k*2.04],.174);
      beam([0,6.6,k*1.42],[.65,10.9,k*.63],.151);
      beam([.65,10.9,k*.63],[5,7.29,k*.43],.064);
      beam([.65,10.9,k*.63],[-6.8,16.45,k*.18],.052);
      beam([-1,6.41,k*1.2],[-7.22,17.02,k*.22],.182);
      beam([1,6.47,k*1.34],[-7.22,17.02,k*.22],.099);
      for(let h=0;h<6;h++){
        const t=h/6,p=(h+1)/6,dir=(h%2===0?-1:1);
        beam([dir*(1-t)-7.22*t,6.47+t*10.55,k*(1.22-t)],[-dir*(1-p)-7.22*p,6.47+p*10.55,k*(1.22-p)],.043);
      }
    }
    beam([-2.88,6.63,0],[5.03,6.63,0],.37);
    const P=at(2.17,7.29,0);
    b.box(...P,s*3.83,s*1.49,s*2.85,iron,4);
    b.box(x,.55+s*6.48,z,4.65*s,.64*s,3.67*s,soot,4);
    const H=at(-7.17,3.76,0);
    line(at(-7.17,17.02,0),H,.033*s,n);
    b.box(...H,.55*s,.51*s,.55*s,soot,4);
    const top=at(-7.21,17.16,0);signal(...top,'#fd301c',1.15);
  }
  function docks(){
    const r=dice(13);
    if(i===0){
      guard(5.35,Z,40,true);
      b.box(6.46,-.44,Z+20,.28,1.054,40,'#38231c',3);
      if(near){
        for(let k=0;k<10;k++){
          const z=Z+1.02+4*k;
          b.box(5.73,.102,z,.75,.012,.065,'#17100e');
          b.box(4.94,.009,z,1.32,.013,.036,'#1d1513');
        }
      }
      return;
    }
    if(i===1){
      const jetty=j===1||j===2||j===-2||r()>.46;
      const q=jetty?31.8+r()*5.18:50.1+r()*6.32;
      const z=Z+16+r()*6.64;
      b.box(69.36,-.29,Z+20,21.28,2.056,40,'#392521',3);
      b.box((58.81+q)/2,.23,z,58.81-q,.66,19.5,'#36221d',3);
      for(let k=0;k<4;k++){
        const p=z+5*k-7.5;
        b.box(q+.45,-.36,p,.75,1.34,.82,soot,4);
        b.box(q+.34,.75,p,.51,.46,.46,iron,4);
        if(k===0)signal(q+.34,1.12,p,'#fc823c',1.17);
      }
      crane(q+4.48,z-1.1,.79+r()*.37,.44+r()*.55);
      if(j===1||j===-1||r()>.77)crane(62.35,Z+5.14,.65+r()*.39,.53+r()*.52);
      for(let k=0;k<3;k++){
        const a=3.53+2.34*r(),zz=Z+8.84+9.48*k;
        b.box(71.17,.74+a*.5,zz,13.33,a,8.72,pick(r,['#482d24','#231716','#3e2825']),4);
        if(k!==1)b.glow(64.35,a,zz,1.15,'#ffb06d',.4);
      }
    }else{
      b.box(X+20,-.54,Z+20,40,2.42,40,'#34201c',3);
      b.box(X+18,3.52,Z+20,33,6.53,34,'#3b2a26',4);
      for(const q of [8,23])reservoir(X+7,Z+q,4,7.21+r()*5.64);
    }
  }
  if(i<0)plant();else docks();
}
