/* Two original hand-lettered lines, in a 1000 × 460 em box. No font files. */
(() => {
  const W=1000,H=460,ivory='#fcf5e7',vermilion='#ed241f';
  // Each pen lift has its own pressure, followed by a starting point and curves.
  const pen={
    I:[[11, -19,-129, [1,-138,64,-150,113,-159]],[21,57,-147,[43,-124,42,-69,14,5]],[13,-37,18,[-22,7,42,-10,88,-26]]],
    h:[[15,41,-161,[30,-136,4,-55,-1,6],[11,-22,49,-95,65,-83],[74,-73,38,1,55,1],[58,2,70,-10,83,-23]]],
    a:[[13,57,-64,[48,-96,1,-61,1,-10],[2,13,40,-30,60,-81]],[14,62,-86,[55,-74,34,-10,52,-1],[56,3,65,-5,79,-19]]],
    t:[[15,52,-138,[41,-103,-4,-9,12,2],[19,9,38,-10,57,-30]],[9,-15,-73,[2,-81,40,-88,91,-94]]],
    e:[[13,1,-32,[20,-31,57,-58,50,-76],[42,-93,4,-54,4,-20],[4,12,28,5,73,-30]]],
    i:[[15,25,-81,[18,-61,-2,-14,6,1],[11,6,22,-4,39,-24]],[18,36,-126,[33,-122,30,-117,29,-110]]],
    '.':[[20,10,-15,[6,-12,2,-3,4,2],[7,3,16,-11,16,-15]]],
    S:[[16,81,-111,[106,-173,0,-112,8,-82],[15,-56,91,-51,77,-24],[58,12,-16,11,-6,-7],[0,-18,18,-23,44,-27]]],
    o:[[14,39,-79,[23,-81,-2,-45,3,-16],[9,18,57,-13,56,-64],[55,-87,30,-78,21,-61],[20,-49,54,-52,76,-75]]],
    l:[[14,45,-162,[44,-141,-4,-12,5,2],[9,6,24,-4,41,-27]]],
    "'":[[13,18,-135,[17,-125,11,-112,-1,-103]]],
    s:[[13,48,-69,[58,-98,6,-75,7,-53],[11,-39,56,-34,42,-14],[30,3,-8,5,-5,-6],[0,-14,13,-16,20,-17]]],
    g:[[13,58,-64,[46,-103,1,-56,2,-14],[4,14,40,-33,61,-83]],[15,63,-82,[49,-30,33,58,-7,61],[-30,59,8,19,73,-13]]],
    '(':[[11,54,-141,[9,-110,-16,-19,7,24]]],
    ')':[[11,35,-141,[56,-97,47,-37,-17,23]]]
  };
  function randomSource(n){
    return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  }
  // Bristle tips are sampled by distance along the path. A scratch is
  // shared across adjacent segments, rather than redrawn at each frame.
  function trace(){
    const rng=randomSource(643553),result=[],dust=[];
    function stroke(plan,transform,start,end,red=false){
      const [width,x,y,...curves]=plan;let u=x,v=y,previous=transform(u,v),path=[previous],total=0;
      for(const [a,b,c,d,e,f] of curves){
        let n=Math.ceil((Math.hypot(a-u,b-v)+Math.hypot(c-a,d-b)+Math.hypot(e-c,f-d))/2);
        for(let j=1;j<=n;j++){
          const t=j/n,q=1-t;
          let pt=transform(q*q*q*u+3*q*q*t*a+3*q*t*t*c+t*t*t*e,q*q*q*v+3*q*q*t*b+3*q*t*t*d+t*t*t*f);
          let r=Math.hypot(pt[0]-previous[0],pt[1]-previous[1]);
          total+=r;pt.push(total);path.push(pt);previous=pt;
        }
        u=e;v=f
      }
      let b0=(rng()-.5)*1.2,drift=0;
      const a0=.09+rng()*.43,a1=.02+rng()*.25,phase=rng()*4;
      for(let j=1;j<path.length;j++){
        const [px,py]=path[j-1], [qx,qy,len]=path[j], t=len/total;
        if(Math.hypot(qx-px,qy-py)<.02)continue;
        const angle=Math.atan2(qy-py,qx-px),nx=-Math.sin(angle),ny=Math.cos(angle);
        const nib=.56+.51*Math.abs(Math.sin(angle-.28));
        const pressure=(.98+.18*Math.sin(12*t+phase)+.075*Math.cos(28*t+phase))
          *Math.min(1,t*8+a0,(1-t)*6+a1);
        const z=(red?.9:.78)*width*nib*pressure*(.74+.45*rng());
        drift=drift*.86+(rng()-.5)*1.1;
        const dx=drift*nx,dy=drift*ny;
        let marks=[[px+dx,py+dy,qx+dx,qy+dy,z,red?.85:.91]];
        if(rng()<.42){
          let offset=(rng()-.5)*z*.68;
          let ax=dx+offset*nx,ay=dy+offset*ny;
          marks.push([px+ax,py+ay,px+ax+4*(qx-px),py+ay+4*(qy-py),.3+rng()*.68,-.28*rng()])
        }
        // Sparse, almost detached filaments left by the metal ferrule.
        for(let k=-2;k<=2;k++){
          if(k===0||rng()<.13)continue;
          const offset=(Math.sign(k)*(.33+.125*Math.abs(k))+b0*.085)*width*nib*Math.max(.35,pressure);
          const ax=dx+offset*nx,ay=dy+offset*ny,span=.6+rng()*2.2;
          marks.push([px+ax,py+ay,px+ax+span*(qx-px),py+ay+span*(qy-py),.35+rng()*1.3,.38+rng()*.55])
        }
        if(rng()<.10){
          const m=(rng()-.5)*width*2.7;
          marks.push([px+m*nx,py+m*ny,qx+m*nx,qy+m*ny,.25+rng()*1.9,.2+rng()*.7])
        }
        result.push({at:start+t*(end-start),red,marks});
        if(rng()<.33)dust.push([px+dx,py+dy,red]);
      }
    }
    function letter(g,x,y,sx,sy,skew,time,duration){
      const glyph=pen[g],ts=duration/glyph.length;
      for(let j=0;j<glyph.length;j++){
        const [w,...rest]=glyph[j];
        stroke([w*Math.sqrt(sx*sy),...rest],(u,v)=>[x+u*sx-skew*v,y+v*sy-u*.135],time+ts*j,time+ts*(j+.96))
      }
    }
    // Large headline. Baselines and lean vary deliberately, even between the two t's.
    letter('I',125,221,1.25,1.22,.017,0,174);
    letter('h',311,217,1.45,1.17,-.052,164,151);
    letter('a',420,211,1.31,1.42,.025,310,98);
    letter('t',518,198,1.29,1.19,.085,403,103);
    letter('e',603,194,1.29,1.42,-.04,485,88);
    letter('i',742,176,1.14,1.2,.02,577,70);
    letter('t',795,171,1.36,1.10,-.02,644,114);
    letter('.',895,161,1.15,1.12,.016,751,38);
    const row=[
      ['S',48,401,1.02,.92,.037,102],['o',125,382,.94,1.06,-.014,68],
      ['l',226,369,.9,.89,.051,52],['e',264,365,.93,1,.061,58],
      ['t',321,364,.77,.96,.028,58],["'",402,354,.92,.925,.024,23],
      ['s',381,361,1.03,1.01,.028,64],['g',472,349,.93,1.03,.08,99],
      ['e',539,345,.92,.97,.04,63],['t',600,341,.89,.95,-.01,62],
      ['(',690,336,.85,.95,.018,42],['l',726,329,.83,.76,.01,40],
      ['o',760,324,.8,.86,.035,48],['s',808,320,.8,.83,.01,43],
      ['t',848,318,.8,.79,.01,45],[')',897,312,.96,.94,.02,43],
      ['.',955,310,.95,.97,.018,33]
    ];
    let tm=868;
    for(let [g,x,y,sx,sy,skew,dt] of row){letter(g,x,y,sx,sy,skew,tm,dt);tm+=dt}
    const slash=(w,a,b,c,d,t,dt,dip=0)=>{
      stroke([w,a,b,[a+(c-a)*.28,b+(d-b)*.33+dip,a+(c-a)*.8,b+(d-b)*.7+dip,c,d]],(x,y)=>[x,y],t,t+dt,true)
    };
    // Violently overpaint just the forbidden word. Each slash changes direction.
    slash(24,710,313,923,224,1930,63,-6);
    slash(32,901,239,724,330,1981,56,15);
    slash(41,717,327,932,253,2031,59,-16);
    slash(33,909,278,718,307,2082,61,8);
    slash(31,716,281,910,301,2139,36,-3);
    slash(30,910,300,713,254,2171,52,-21);
    slash(46,729,255,917,263,2210,57,18);
    slash(27,895,292,728,333,2258,34,-15);
    slash(19,719,340,930,217,2288,45,2);
    slash(14,895,229,751,345,2321,50,5);
    slash(9,689,330,964,258,2360,31,-26);
    slash(10,918,311,715,230,2378,37,14);
    slash(8,728,250,922,198,2404,23,4);
    slash(7,924,213,685,308,2422,17,4);
    slash(5,726,228,891,331,2435,16,15);
    slash(8,914,231,730,357,2445,22,13);
    result.sort((a,b)=>a.at-b.at);
    return {result,dust};
  }
  function write(ctx,strokes,from,to){
    ctx.lineCap='round';
    for(let i=from;i<to;i++){
      const {red,marks}=strokes[i];
      ctx.strokeStyle=red?(strokes[i].at>2350?'#fc3932':strokes[i].at>2250?'#d91719':vermilion):ivory;
      for(const [x0,y0,x1,y1,w,alpha] of marks){
        if(alpha<0){ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=-alpha}
        else ctx.globalAlpha=alpha;
        ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
        if(alpha<0)ctx.globalCompositeOperation='source-over';
      }
    }
    ctx.globalAlpha=1
  }
  window.makeInk=function makeInk(canvas){
    const {result,dust}=trace(),rng=randomSource(8664);
    const flecks=dust.map(([x,y,r])=>({x,y,r,
      t:.32*x/W+.21*rng(),dx:22+145*rng(),dy:-(15+119*rng()),w:.35+3.35*rng()**2,swirl:rng()*6.28
    }));
    const layer=document.createElement('canvas'),ref=document.createElement('canvas');
    let n=0,req=0,done=null,started=null,last=-100,visible=false;
    let dw=0,dh=0,left=0,top=0,scale=1;
    function stamp(target){
      const w=Math.max(360,Math.min(2200,Math.ceil((target.clientWidth||target.width||200)*Math.min(3,window.devicePixelRatio||1)*1.35)));
      target.width=w;target.height=Math.round(w*H/W);
      const c=target.getContext('2d');c.setTransform(w/W,0,0,w/W,0,0);write(c,result,0,result.length);
    }
    function resize(){
      const cw=canvas.clientWidth||window.innerWidth,ch=canvas.clientHeight||window.innerHeight;
      const ratio=Math.min(window.devicePixelRatio||1,2.5,2700/cw,2200/ch);
      const w=Math.round(cw*ratio),h=Math.round(ch*ratio);
      if(dw===w&&dh===h&&visible)return;
      dw=w;dh=h;canvas.width=w;canvas.height=h;
      scale=Math.min((cw<740?.946:.708)*w/W,.85*h/H);
      layer.width=ref.width=Math.round(W*scale);layer.height=ref.height=Math.round(H*scale);
      left=Math.round((w-layer.width)/2);top=Math.round((h-layer.height)/2);
      n=0;visible=true
    }
    function finish(){
      cancelAnimationFrame(req);req=0;
      if(visible)canvas.getContext('2d').clearRect(0,0,dw,dh);
      visible=false;n=0;const fn=done;done=null;if(fn)fn()
    }
    function frame(now){
      if(started===null)started=now;
      const elapsed=now-started;
      if(elapsed>=4640){finish();return}
      req=requestAnimationFrame(frame);
      if(elapsed-last<22)return;
      last=elapsed;
      resize();
      if(n===result.length&&elapsed<3710)return;
      const ctx=canvas.getContext('2d'),brush=layer.getContext('2d');
      let end=n;while(end<result.length&&result[end].at<=elapsed)end++;
      if(n<end){
        brush.setTransform(scale,0,0,scale,0,0);write(brush,result,n,end);n=end;
      }
      const p=Math.max(0,(elapsed-3710)/930);
      ctx.clearRect(left,Math.max(0,top-Math.ceil(180*scale)),Math.ceil(1180*scale),Math.ceil(680*scale));
      if(p===0){ctx.drawImage(layer,left,top);return}
      // A traveling, torn edge, followed by flecks of the same two pigments.
      const erode=ref.getContext('2d');
      erode.setTransform(1,0,0,1,0,0);erode.clearRect(0,0,ref.width,ref.height);erode.drawImage(layer,0,0);
      erode.globalCompositeOperation='destination-out';erode.setTransform(scale,0,0,scale,0,0);
      for(let {x,y,t,swirl} of flecks){
        const k=(p-t)/.34;
        if(k<=0)continue;
        const radius=Math.min(1,k)*(3+10*Math.abs(Math.sin(swirl)));
        erode.beginPath();erode.moveTo(x-1.6*radius,y+radius*.42);erode.lineTo(x+.1*radius,y-radius);erode.lineTo(x+1.5*radius,y-radius*.5);erode.lineTo(x+.32*radius,y+radius);erode.fill()
      }
      erode.globalCompositeOperation='source-over';
      ctx.globalAlpha=Math.min(1,Math.max(0,1.7-2*p));ctx.drawImage(ref,left,top);
      ctx.setTransform(scale,0,0,scale,left,top);
      for(let {x,y,r,t,dx,dy,w,swirl} of flecks){
        const k=(p-t)/.56;
        if(k<=0||k>=1)continue;
        ctx.fillStyle=r?vermilion:ivory;
        ctx.globalAlpha=Math.min(1,k*15,(1-k)*1.75,5*(1-p));
        ctx.fillRect(x+dx*k*k+11*k*Math.cos(swirl+7*k),y+dy*k+16*k*Math.sin(swirl+5*k),w*(1+k),w);
      }
      ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1
    }
    function play(onEnd){
      cancelAnimationFrame(req);done=typeof onEnd==='function'?onEnd:null;visible=false;started=null;last=-100;
      req=requestAnimationFrame(frame);
    }
    return {play,finish,stamp}
  }
})();
