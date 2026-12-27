// Tiled surfaces for the city. Integer periods let the wall stains, paving and
// wood grain wrap over both axes without a border. Each map is baked once.
function makeMaterial(index,scene=0){
  const N=512,Q=N*N,cache=makeMaterial.tiles||(makeMaterial.tiles={});
  const id=index===8||index===10?index+':'+scene:index;
  if(cache[id])return cache[id];
  function sheet(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=N;return canvas;
  }
  const tile=cache[id]=sheet(),c=tile.getContext('2d',{willReadFrequently:true});
  // Layer 8 is the shutter outside snow. In snow it is painted lap siding.
  const lap=index===8&&scene===1;
  const pane=index===6||index===7||lap?sheet().getContext('2d',{willReadFrequently:true}):null;
  let s=106913781;
  const random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)>>>8)/16777216;
  function rect(x,y,w,h,col,alpha=1,ctx=c){
    ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.fillRect(x,y,w,h);
  }
  function shade(x,y,w,h,a,b,vertical=true,ctx=c){
    const gr=ctx.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);
    gr.addColorStop(0,a);gr.addColorStop(1,b);rect(x,y,w,h,gr,1,ctx);
  }
  const dark='#060b0d',white='#fff';
  if(index<2){rect(0,0,N,N,white);return tile}
  if(!makeMaterial.noise){
    const field=new Float32Array(Q),streak=new Float32Array(Q),grit=new Float32Array(Q);
    function octave(dst,m,n,gain){
      const seed=new Float32Array(m*n);
      for(let i=0;i<seed.length;i++)seed[i]=(random()*2-1)*gain;
      for(let y=0,p=0;y<N;y++){
        const q=y*n/N,j=(q|0)*m,k=((q+1|0)%n)*m;
        const r=q-(q|0),t=r*r*(3-2*r);
        for(let x=0;x<N;x++){
          const u=x*m/N,l=u|0,h=(l+1)&(m-1),f=u-l,v=f*f*(3-2*f);
          const a=seed[j+l]+(seed[j+h]-seed[j+l])*v,b=seed[k+l]+(seed[k+h]-seed[k+l])*v;
          dst[p++]+=a+(b-a)*t;
        }
      }
    }
    for(let i=0;i<7;i++){
      octave(field,4<<i,4<<i,.68**i);
      octave(streak,4<<i,Math.max(2,1<<i>>2),.8**i);
    }
    for(let i=0;i<Q;i++)grit[i]=random()*2-1;
    makeMaterial.noise={field,streak,grit};
  }
  s=33107131+index*3713;
  const {field,streak,grit}=makeMaterial.noise;
  function bolt(x,y,r=2,brightness=.5){
    c.globalAlpha=brightness;c.fillStyle=white;
    c.beginPath();c.arc(x,y+1,r+.35,0,6.29);c.fill();
    c.fillStyle=dark;c.globalAlpha=.75;
    c.beginPath();c.arc(x,y,r,0,6.29);c.fill();
  }
  function grime(x,y,w,h,n){
    for(let i=0;i<n;i++){
      const u=x+random()*w,v=y+random()*h*.14;
      shade(u,v,1+random()**3*9,h*(.4+random()*.45),'#05070566','#05070500');
    }
  }
  function cracks(count){
    // Draw the same jagged split and its wet upper lip on both sides of a seam.
    const path=[];
    for(let i=0;i<count;i++){
      let x=random()*N,y=random()*N,a=random()*Math.PI*2;
      const len=8+random()*39;
      for(let j=0;j<len;j++){
        const u=x+(random()-.5)*6+Math.cos(a)*4,v=y+(random()-.5)*6+Math.sin(a)*4;
        path.push([x,y,u,v]);x=u;y=v;a+=(random()-.5)*1.1;
      }
    }
    for(let l=0;l<2;l++){
      c.beginPath();
      for(const [x,y,u,v] of path){
        for(let dy=-N;dy<=N;dy+=N){
          if(y+dy< -10||y+dy>N+10)continue;
          for(let dx=-N;dx<=N;dx+=N){
            if(x+dx< -10||x+dx>N+10)continue;
            c.moveTo(x+dx,y+dy+1-l);c.lineTo(u+dx,v+dy+1-l);
          }
        }
      }
      c.strokeStyle=l?dark:white;c.globalAlpha=l?.51:.32;c.lineWidth=l?1.22:1;c.stroke();
    }
  }
  function snowcap(x,y,w,h){
    for(let i=0;i<w;i+=1.2){
      const a=Math.sin(i/w*Math.PI);
      const v=a*h*(.75+.1*Math.cos(.13*i)+.18*random());
      rect(x+i,y-v,1.4,v+2,'#8a9aab');
      rect(x+i,y-v,1.4,1.5+random()*2,'#bac3ce');
    }
  }
  function houseWindow(x,y,w,h){
    // Simple sash with crown, warm worn timber, cold snow and a deep interior.
    rect(x-13,y-26,w+26,h+63,dark,.64);
    rect(x-10,y-20,w+20,h+42,'#726e66');
    rect(x-8,y-20,w+16,h+42,'#585951');
    rect(x-6,y-19,w+12,h+39,'#77736e');
    rect(x-4,y-9,w+8,h+19,'#282725');
    rect(x-2,y-4,w+4,h+8,'#84837d');
    shade(x-14,y-28,w+28,13,'#979791','#373a3c');
    rect(x-14,y-16,w+28,4,'#22221f');
    shade(x-16,y+h+11,w+32,18,'#999b9b','#3b4145');
    shade(x-13,y+h+29,w+26,23,'#090e11aa','#090e1100');
    snowcap(x-16,y+h+10,w+32,10);
    snowcap(x-14,y-29,w+28,7);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const px=x+col*(w/2+2),py=y+(row?h*.29+6:0);
      const pw=w/2-2,ph=(row?h*.71:h*.29)-6;
      shade(px,py,pw,ph,'#11202a','#2c3a48');
      rect(px,py,pw,ph,'#d6d7d3',.035*random());
      shade(px,py,pw,ph,'#a6a6a6','#ededed',true,pane);
      for(let n=0;n<5;n++){
        const tx=px+random()*(pw-6);
        rect(tx,py,3,ph,'#090a0e',random()*.35);
        rect(tx,py,3,ph,'#090a0e',random()*.35,pane);
      }
      for(let k=0;k<2;k++){
        const sign=col===0?1:-1,ex=col===0?px:px+pw;
        const v=sign*(7+random()*4);
        rect(ex,py,v,ph,'#10191b',.42);
        rect(ex,py,v,ph,dark,.25,pane);
      }
      rect(px,py,pw,ph*.04,dark,.42);
      rect(px,py,pw,ph*.04,dark,.42,pane);
      shade(px,py,3,ph,'#111012cc','#11101233',false);
      if(row){
        const cross=py+ph*.47;
        rect(px,cross,pw,3,'#797873');rect(px,cross,pw,3,'#000',1,pane);
        rect(px,cross+3,pw,1,'#232322');
        if(random()<.55){
          const tx=px+7+random()*(pw-24),end=py+ph;
          for(const ct of [c,pane]){
            rect(tx,end-16,14,16,dark,.92,ct);
            rect(tx+6,end-42,1,28,dark,.9,ct);
            for(let k=0;k<8;k++){
              const cx=tx+7+Math.sin(k*3.6)*5;
              ct.fillStyle=dark;ct.globalAlpha=.87;
              ct.beginPath();ct.ellipse(cx,end-18-k*3,5,2.2,k%2?-.62:.62,0,6.29);ct.fill();
            }
          }
        }
      }
    }
  }
  function towerWindow(x,y,w,h){
    const q=random();
    rect(x-3,y-4,w+6,h+8,'#101b18',.85);
    rect(x-2,y-3,w+4,h+5,'#455851');
    rect(x,y,w,h,'#081516');
    const border='#344944',inner='#0a1514';
    for(let j=0;j<2;j++){
      const px=x+3+j*(w*.5),py=y+3,pw=w*.5-5,ph=h-7;
      shade(px,py,pw,ph,random()>.4?'#051010':'#0b1e1d',q<.4?'#142c29':'#203a36');
      shade(px,py,pw,ph,'#c5c5c5','#888888',true,pane);
      const h0=ph*(.13+random()**2*.53);
      rect(px,py,pw,h0,'#38433e',.55);
      rect(px,py,pw,h0,'#222',.55,pane);
      for(let row=py+2;row<py+h0-1;row+=3){
        rect(px,row,pw,1,dark,.48);
        rect(px,row,pw,1,dark,.49,pane);
      }
      for(let l=0;l<3;l++){
        const d=random()*13+5,u=random()*(pw-8);
        rect(px+u,py+ph-d,8,d,inner,.7);rect(px+u,py+ph-d,8,d,inner,.7,pane);
      }
      rect(px,y+h*.4,pw,4,border);rect(px,y+h*.4,pw,4,'#000',1,pane);
      rect(px,y+h*.4+3,pw,2,inner);
      if(random()<.53)rect(px+1,py+1,pw-2,ph,'#010908',.70,pane);
    }
    rect(x-5,y+h+2,w+10,3,'#5c726c');rect(x-5,y+h+5,w+10,3,'#142423');
    shade(x-4,y+h+8,w+8,9,'#000000aa','#00000000');
    grime(x-4,y+h+8,w+8,12,6);
    if(q<.14){
      const bx=x+w-40,by=y+h-14;
      rect(bx-2,by-1,46,25,dark,.8);rect(bx,by,42,21,'#657469');
      rect(bx-2,by-1,46,25,'#000',1,pane);
      for(let n=0;n<6;n++)rect(bx+4,by+3+n*2.6,28,1.7,dark,.9);
      rect(bx+37,by+4,2,3,'#604433');
    }
  }
  function shutter(){
    const night=scene===2;
    const rust=night?'#795238':'#763d2a',steel=night?'#465b54':'#473e3d';
    shade(0,0,N,N,night?'#52675c':'#564740',night?'#152926':'#221818');
    for(let i=0;i<240;i++){
      const x=random()*510,y=random()*N;
      rect(x,y,1+random()*2,random()*Math.min(130,N-y),random()>.33?dark:rust,.25);
    }
    for(let i=0;i<10;i++)bolt(12,24+i*50,2,.18);
    rect(23,89,335,423,dark,.89);
    shade(28,92,322,420,steel,'#14201e');
    const shutterY=105;
    for(let j=0;j<33;j++){
      const y=shutterY+j*12;
      rect(44,y,290,12,night?'#34463e':'#3b3331');
      rect(44,y+1,290,3,'#060f0c',.55+random()*.35);
      rect(44,y+5,290,1,white,.18);
      rect(44,y+7,290,5,dark,random()*.20);
      if(random()<.5)rect(44+random()*209,y+6,55,1,rust,.95);
      if(j%5===0){bolt(35,y+5,1.6,.33);bolt(342,y+5,1.6,.30)}
    }
    if(night){
      // The compressed underside stays comparatively dry. Rust starts at
      // the side tracks and is washed down over the splashed bottom slats.
      for(let n=0;n<37;n++){
        const x=(n%2?44:335)+(n%2?1:-1)*random()**2*57;
        const y=104+random()*365;
        shade(x,y,1+random()*3,22+random()*81,'#8e421d9e','#28180700');
      }
      shade(44,411,290,99,'#0a110e00','#100904ac');
      for(let n=0;n<470;n++){
        const t=random();
        rect(45+random()*286,497-t*t*68,random()*3,1+random()*3,n%4?dark:'#986a44',.38);
      }
    }
    shade(43,105,45,400,'#020403bd','#06070500',false);
    shade(335,105,-51,400,'#020403bc','#01030500',false);
    shade(44,105,290,99,'#040904cc','#06070500');
    rect(44,496,290,16,'#0b1816');
    shade(44,494,290,10,steel,dark);
    grime(28,95,315,260,46);
    shade(25,80,333,26,steel,'#09110f');
    rect(22,77,337,4,'#78837a');rect(22,81,337,3,dark);
    rect(381,183,108,329,dark);
    shade(388,188,94,324,steel,'#101717');
    rect(397,204,76,116,'#10211e');
    for(let j=0;j<22;j++){
      rect(399,205+j*5,72,2,steel);
      rect(399,206+j*5,72,1,'#80948d',.54);
    }
    rect(460,345,12,29,dark);
    rect(452,349,18,4,'#72817b');rect(452,353,18,2,dark);
    shade(391,189,89,32,'#080d0dcc','#00000000');
    for(let j=0;j<5;j++)bolt(393,208+j*68,1.4,.25);
    rect(367,54,130,83,'#102025');rect(369,56,126,79,steel);
    rect(373,61,117,69,'#071313');
    for(let i=0;i<9;i++)shade(374,61+7*i,115,5,steel,'#1a2824');
    grime(372,136,121,41,17);
    grime(11,0,484,76,65);
    for(let x of [13,364,494]){
      rect(x,0,7,N,dark,.65);rect(x+1,0,4,N,steel);
      rect(x+1,0,1,N,'#869087',.63);
      for(let i=0;i<5;i++){
        const y=i*102+18;
        rect(x-2,y,10,7,dark);rect(x-1,y,10,3,steel);
      }
    }
    shade(0,N-62,N,62,'#05060600','#000404bb');
    shade(0,0,N,48,'#050606cc','#00040400');
  }
  switch(index){
    case 2:
      rect(0,0,N,N,'#e3e3e1');cracks(5);break;
    case 3:
      rect(0,0,N,N,'#dfdfdd');
      for(let row=0;row<2;row++){
        const top=row*256;
        rect(0,top,N,3,dark,.34);
        rect(0,top+3,N,2,white,.88);
        for(let i=0;i<4;i++)for(let j=0;j<2;j++)bolt(64+i*128,top+46+j*164,3.4);
        grime(0,top+5,N,106,23);
      }
      rect(0,0,2,N,dark,.3);rect(2,0,1,N,white);
      cracks(2);break;
    case 4:
      rect(0,0,N,N,'#e4e2df');
      for(let i=0;i<2;i++){
        rect(256*i,0,3,N,dark,.63);rect(256*i+3,0,3,N,white);
        for(let j=0;j<6;j++)bolt(256*i+12,31+j*84,2.85);
      }
      break;
    case 5:rect(0,0,N,N,'#e4e5e6');break;
    case 6:
    case 11:
      for(let j=0;j<32;j++){
        const x=j*16;
        rect(x,0,16,N,index===11?'#eaeae8':'#505359');
        rect(x,0,16,N,dark,random()*.12);
        rect(x,0,2,N,dark,.71);
        rect(x+2,0,2,N,dark,.28);
        rect(x+15,0,1,N,white,index===11?.65:.115);
        for(let k=0;k<17;k++){
          const y=random()*N;
          rect(x+4+random()*9,y,random()*1.7,.5+Math.min(N-y,random()*160),random()<.74?dark:white,.04+random()*.1);
        }
        if(index===6)for(let y of [41,452])bolt(x+10,y,1.25,.13);
      }
      if(index===6){
        shade(0,0,N,41,'#070611aa','#0a0a0a00');
        shade(0,479,N,33,'#05070800','#090d1144');
        houseWindow(73,106,110,293);
        houseWindow(329,106,110,293);
      }
      break;
    case 7:
      rect(0,0,N,N,'#344b47');
      for(let j=0;j<3;j++){
        const y=Math.round(j*N/3);
        shade(0,y,N,30,'#070a0bc9','#0b0b0800');
        rect(0,y,N,2,'#64746b');
        for(let k=0;k<4;k++){
          const x=k*128;
          rect(x,y,3,171,'#05111a',.62);rect(x+3,y,1,171,'#91a08f',.65);
          rect(x+10,y,2,170,'#0d191b',.45);
          grime(x+4,y,120,105,12);
          towerWindow(x+23,y+34,82,99);
        }
      }
      break;
    case 8:
      if(!lap){shutter();break}
      for(let j=0;j<16;j++){
        const y=j*32;
        shade(0,y,N,32,'#35373b','#65635e');
        rect(0,y,N,2,dark,.76);
        rect(0,y+29,N,2,white,.16);
        for(let x=10;x<N;x+=77)bolt(x,y+23,1.1,.18);
        for(let k=0;k<23;k++)rect(random()*N,y+3+random()*24,4+random()*67,1,random()>.4?dark:white,.11);
      }
      houseWindow(61,123,96,276);
      houseWindow(355,123,96,276);
      grime(0,2,N,126,28);
      break;
    case 9:
    case 10:{
      if(index===10&&scene===2){
        // In the alley this slot holds damp cement render. A broken paint edge
        // exposes aggregate; lifted flakes catch light only on the skyward lip.
        const coat=c.createImageData(N,N),rgba=coat.data;
        const film=new Float32Array(Q);
        for(let k=0;k<Q;k++){
          const t=(k>>9)/N;
          film[k]=field[k]+.39*streak[k]+.42*field[(k*2)&(Q-1)]+.11*grit[k]-.9*t*t;
        }
        for(let k=0;k<Q;k++){
          const t=(k>>9)/N,d=k*4,a=film[k],f=field[k],z=streak[k],p=grit[k];
          const runoff=Math.max(0,.5-z*.62+.35*streak[(k+2912)&(Q-1)]);
          const damp=Math.min(1,Math.max(0,(t-.67)*3.56-.35*f));
          const edge=(a<-.71)!==(film[(k+512)&(Q-1)]<-.71);
          const base=a<-.71?39+9*f+15*p:76+9*f+8*p;
          const y=(base+(edge?(a<-.71?44:-33):0)-14*runoff+6*z)*(1-.61*damp);
          const rust=Math.max(0,(-streak[(k+2193)&(Q-1)]-.81)*28)*(1-.48*t);
          const lime=Math.max(0,p-.42)*damp*31;
          const salt=Math.max(0,1-Math.abs(damp-.59)*9)*6;
          rgba[d]=y*.89+rust+lime+salt;rgba[d+1]=y+8-rust*.34+lime*.89+salt;rgba[d+2]=y*.93+7-rust*.64+lime*.63+salt;rgba[d+3]=255;
        }
        c.putImageData(coat,0,0);
        grime(0,0,N,410,129);cracks(9);
        shade(0,0,N,57,'#04080790','#00000000');
        shade(0,455,N,57,'#00000000','#03090899');
        break;
      }
      const brick=index===10,w=brick?64:32,h=brick?32:32;
      rect(0,0,N,N,brick?'#a8a7a2':'#696866');
      for(let i=0;i<N/h;i++)for(let j=0;j<N/w;j++){
        const y=i*h,x=j*w-(i%2)*w/2,b=random();
        for(let a=x;a<N;a+=N){
          rect(a+1,y+2,w-2,h-2,brick?'#faeee1':'#f3f4f1');
          rect(a+1,y+2,w-2,h-2,dark,b*(brick?.17:.13));
          rect(a+1,y+2,w-2,1,white,.93);
          rect(a+1,y+h-2,w-2,2,dark,.23);
          if(!brick)shade(a+1,y+2,w-2,12,'#2021266e','#20151400');
        }
      }
      break;
    }
    case 12:
      rect(0,0,N,N,'#858585');cracks(16);break;
    default:rect(0,0,N,N,white);
  }
  const pix=c.getImageData(0,0,N,N),px=pix.data;
  const lamps=pane?pane.getImageData(0,0,N,N).data:null;
  // The alpha channel on glazed façades stores light transmission (inverted).
  // The renderer chooses which rooms have their lights on in this block.
  const off=index*93*N;
  for(let p=0,d=0;p<Q;p++,d+=4){
    const k=(p+off)&(Q-1),v=field[k],z=streak[k],g=grit[k],f=grit[(k+10931)&(Q-1)];
    let level=0,oxide=0;
    if(index===12){
      const dry=v+.11*z;
      const rough=dry<-.39?.26:1;
      level=(dry*.48+g+f*.68)*38*rough;
      if(dry<-.39)level-=27;
      else if(dry<-.32)level+=23;
      if(g>.86&&f>.5)level+=31;
    }else if(index===5){
      level=v*6+(f+g)*9;
      if(g>.944&&f>.83)level+=27;
    }else if(index===6||lap){
      level=g*4+f*2.2+z*3.5+v*4.6;
    }else if(index===7||index===8){
      const t=v+.56*z+.29*g;
      level=v*5+z*3+g*6+f*4;
      if(t<-.81)level-=7;
      if(t>1.22){level+=10;oxide=5}
      if(index===8&&t< -1.06)oxide=20;
    }else if(index===2||index===4){
      const t=v+z*.44+g*.19+f*.11;
      level=g*15+v*10+z*7+f*9;
      if(t<-.95){
        oxide=index===4?68:5;level-=index===4?70:48;
      }else if(t<-.86){level+=20;oxide=index===4?15:0}
    }else if(index===10&&scene===2){
      level=f*3.8;
    }else if(index===11){
      level=z*8+g*7+v*4+27;
    }else level=v*11+z*4+g*15+f*8+(index===9?25:index===10?8:0);
    if(lamps){
      const lit=lamps[d];
      if(lit){px[d+3]=Math.max(32,255-lit);level*=.56}
    }
    px[d]+=level+oxide*.6;px[d+1]+=level-oxide*.35;px[d+2]+=level-oxide*.83;
  }
  c.putImageData(pix,0,0);
  return tile;
}
