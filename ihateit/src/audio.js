/* All instruments, the room and the outdoor sounds are synthesized locally.
   Cache the finite pitch vocabulary, never an entire performance. */
function gainNode(ctx,output,value=1){
  const g=ctx.createGain();
  g.gain.value=value;
  if(output)g.connect(output);
  return g;
}
function fade(param,t,v,d){
  const val=param.value;
  if(param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
  else {param.cancelScheduledValues(t);param.setValueAtTime(val,t);}
  param.linearRampToValueAtTime(v,t+d);
}
const tau=Math.PI*2;
function room(ctx) {
  const sr=ctx.sampleRate,n=Math.floor(sr*5.95);
  const ir=ctx.createBuffer(2,n,sr),r=rng(77421);
  for(let ear=0;ear<2;ear++){
    const x=ir.getChannelData(ear);
    let prev=0;
    for(let i=0;i<n;i++){
      const t=i/sr;
      prev+=(1-Math.exp(-tau*(4100/(1+1.65*t))/sr))*(r()*2-1-prev);
      x[i]=prev*Math.exp(-t*1.16)*Math.min(1,Math.max(0,(t-.039)*13))*Math.sqrt(26/sr);
    }
    for(const sec of [.037,.049,.069,.105,.133,.19]) x[Math.floor((sec+.007*r())*sr)]+=.126-r()*.23;
  }
  return ir;
}
// Keep the score and its memory untouched. A different soundboard is
// rendered for each location. Untagged calls retain the old alley timbre.
function tone(ctx,voice,midi,scene=2){
  const coast=scene===0,snow=scene===1;
  const sr=24000;
  const f=440*(2**((midi-69)/12));
  const air=voice==='air', felt=voice==='felt', dew=voice==='dew';
  const dur=air?11.6:felt?(midi<49?10:8.4):8.2;
  const buf=ctx.createBuffer(1,Math.ceil(sr*dur),sr),x=buf.getChannelData(0);
  const r=rng(1131+midi);
  // Each partial is a damped oscillator with a slightly different decay.
  // Paired near-unisons give the sustained notes a slow natural beat.
  function add(mult,amp,life,cents=0,phase=0){
    const freq=mult*f*2**(cents/1200);
    if(freq>9300)return;
    const w=tau*freq/sr, damping=Math.exp(-1/(sr*life));
    const a=2*damping*Math.cos(w),b=damping*damping;
    let last=amp*Math.sin(phase-w)/damping,now=amp*Math.sin(phase);
    const end=Math.min(x.length,Math.ceil(8*life*sr));
    for(let i=0;i<end;i++){x[i]+=now;const next=a*now-b*last;last=now;now=next}
  }
  if(felt){
    const life=limit(2.23*(225/f)**.26,1.44,3.42);
    const low=midi<49;
    add(1,.59,life,-.3);add(1,.25,life*.87,low?1.95:1.45,.26);add(1,.15,life*.56,-1.65,.33);
    add(2.0008,low?.468:.263,life*.60,.4,1.21);add(2.0012,.09,life*.42,1.7,.54);
    add(3.003,low?.204:.113,life*.43,-.4,2.12);
    add(4.008,.051,life*.31,1,2.62);add(5.017,.035,life*.23,.6,1.49);
    add(6.03,.018,.255,.2,.88);add(7.049,.011,.19,0,2.35);
    add(8.06,.008,.13,0,1.8);add(1.002,.132,.18,1,1.15);
  }else if(air){
    add(1,.42,17,0,.13);add(1,.29,16,-4.2,1.25);add(1,.29,16,3.3,.3);
    add(2,.16,9,2.1,.4);add(2,.12,9,-2.6);
    add(3,.062,8,1.7);add(4,.039,5,-1.5);add(.5,.172,14,.8,1.7);
  }else if(dew){
    add(1,.52,3.3,-3.6);add(1,.38,3.75,2.45,.65);add(2,.089,1.6,-.2,1.3);
    add(3,.044,1.24,0,1.8);
  }else{
    add(1,.67,2.63);add(1,.26,2.4,1.77,.29);
    add(2,.177,1.35,0,.33);add(3,.047,.72);add(4,.039,.52,0,1.21);
    add(5.005,.017,.19,0,.6);
  }
  // A weathered, slowly beating resonator by the sea. In the snow only
  // the wood and the lower string course make it through the felt.
  if(coast){
    if(air){
      add(.5,.187,9.83,-2.8,.16);add(1,.107,8.35,4.5,2.06);
      add(2.006,.031,2.3,-1.21,1.36);
    }else if(felt&&midi<49){
      add(1,.166,3.5,-3.8,.31);add(2.001,.088,2.8,3.9,1.24);
    }else if(midi>=53){
      add(.5,.136,2.52,-.8,.14);add(1,.082,3.6,3.24,2.32);
    }
  }else if(snow){
    if(felt&&midi>=53){
      add(.5,.149,1.78,-.7,.36);add(1,.054,2.02,-1.25,.8);
    }
    if(air)add(.5,.108,9.6,-.55,.9);
  }
  let noise=0,warm=0,soft=0;
  const rise=air?(snow?2.78:2.16):dew?.41:felt?(snow?.034:coast?.019:.012):.067;
  const cut=1-Math.exp(-tau*(snow?Math.max(890,f*2.22):coast?Math.max(1320,f*2.8):3800)/sr);
  const lag1=Math.round(sr*(midi<49?.708:.465));
  const lag2=Math.round(sr*(midi<49?1.48:1.071));
  let echoA=0,echoB=0;
  const vol=air?.87:felt?(midi<49?.88:.97):dew?.81:1;
  for(let i=0;i<x.length;i++){
    const t=i/sr;
    if(felt && t<.15){
      noise+=.35*(2*r()-1-noise);
      x[i]+=(.135*noise+.095*Math.sin(tau*118*t))*Math.exp(-t*49);
    }
    const ramp=Math.min(1,t/rise);
    const env=air?.5-.5*Math.cos(Math.PI*ramp):ramp*(2-ramp);
    let direct=x[i]*env*vol;
    if(snow||coast){
      warm+=cut*(direct-warm);soft+=cut*(warm-soft);
      direct=snow?(.94*soft+.046*direct):(.755*soft+.086*direct);
      if(coast&&!air){
        // Two diffuse seawall returns. The input already includes the
        // attack, so a reflected note can never click in on its own.
        if(i>=lag1)echoA+=.166*(x[i-lag1]-echoA);
        if(i>=lag2)echoB+=.091*(x[i-lag2]-echoB);
        direct+=midi<49?.232*echoA+.113*echoB:.124*echoA+.047*echoB;
      }
    }
    x[i]=direct*Math.min(1,(dur-t)*2.4);
  }
  return buf;
}
// A sheltered diffuse bed, near drops and resonances of wet surfaces.
// Overlap both ends at equal power, avoiding a hole at the loop boundary.
function outdoors(ctx,scene){
  if(scene===0||scene===1)return openWeather(ctx,scene);
  const sr=22050,n=Math.round(sr*[18.17,21.23,24.41][scene]),over=Math.round(sr*1.13);
  const buf=ctx.createBuffer(2,n,sr),r=rng(962403+scene);
  const x=[new Float32Array(n+over),new Float32Array(n+over)];
  const diffuse=[.24,.345,.385][scene],rumble=[.78,.54,1.02][scene];
  const windowCut=[.30,.63,.455][scene];
  for(let ch=0;ch<2;ch++){
    let surface=0,mid=0,low=0,sub=0,slow=0;
    const q=x[ch];
    for(let i=0;i<q.length;i++){
      surface+=windowCut*(2*r()-1-surface);
      mid+=.31*(surface-mid);
      low+=.091*(mid-low);
      sub+=.033*(low-sub);
      slow+=.011*(sub-slow);
      const t=i/sr;
      const gust=.81+.095*Math.sin(.615*t+ch*.11)+.079*Math.sin(1.44*t-.37)+.046*Math.sin(t*2.2+ch);
      q[i]=gust*(diffuse*(.66*mid+.34*surface-.55*sub)+rumble*(sub-slow)+.105*(low-sub));
    }
  }
  const count=Math.round((n+over)/sr*[41,88,122][scene]);
  for(let i=0;i<count;i++){
    const at=Math.floor(r()*(n+over-.12*sr));
    const wide=r(),gain=(.045+.3*r()**3)*[.65,1,.89][scene];
    const left=gain*Math.sqrt(1-wide),right=gain*Math.sqrt(wide);
    const lag=Math.round(8*(wide-.5));
    const f=(360+2020*r()**1.8)*[.73,1,.84][scene];
    const w=tau*f/sr,a=2*Math.cos(w),damp=Math.exp(-(47+117*r())/sr);
    const kmax=Math.min(Math.floor(.11*sr),Math.ceil(-5.6/Math.log(damp)));
    let prev=-Math.sin(w),osc=0,amp=1,noise=0;
    for(let k=0;k<kmax;k++){
      const next=a*osc-prev;prev=osc;osc=next;
      noise+=windowCut*(2*r()-1-noise);
      const v=amp*Math.min(1,k*.086)*(.34*osc+1.65*noise);
      amp*=damp;
      x[0][at+k+4+lag]+=left*v;
      x[1][at+k+4-lag]+=right*v;
    }
  }
  for(let ch=0;ch<2;ch++){
    const out=buf.getChannelData(ch);
    out.set(x[ch].subarray(0,n));
    for(let i=0;i<over;i++){
      const angle=i*Math.PI*.5/over;
      out[i]=x[ch][n+i]*Math.cos(angle)+x[ch][i]*Math.sin(angle);
    }
  }
  return buf;
}
// Long, independent stereo tides and slow eddies. Nothing is streamed.
// A shared crest envelope reaches each ear at a slightly different time.
// Each layer goes through its own poles, leaving the upper treble empty.
function openWeather(ctx,scene){
  const sea=scene===0,sr=16000;
  const n=Math.round((sea?37.63:33.57)*sr),over=Math.round(2.143*sr);
  const buf=ctx.createBuffer(2,n,sr),r=rng(sea?728631:215009);
  const frames=n+over;
  const ease=z=>z<=0?0:z>=1?1:z*z*(3-2*z);
  for(let ear=0;ear<2;ear++){
    const out=buf.getChannelData(ear),q=new Float32Array(frames);
    const pulses=new Float32Array(frames),mist=new Float32Array(frames);
    const p=rng(sea?762906:27212);
    for(let at=-6;at<frames/sr+1;){
      const weight=.62+.38*p(),tilt=p()-.5;
      const rise=sea?1.1+p()*1.6:1.7+p()*2.85;
      const fall=sea?2.8+p()*2.95:3.1+p()*4.8;
      const shift=(ear-.5)*tilt*.5;
      const a=(at+shift)*sr,peak=a+rise*sr,tail=peak+fall*sr;
      for(let i=Math.max(0,Math.floor(a));i<Math.min(frames,tail);i++){
        const front=ease((i-a)/(peak-a));
        const back=1-ease((i-peak)/(tail-peak));
        pulses[i]+=front*back*weight;
        if(sea){
          const foam=ease((i-peak)/(.43*sr))*(1-ease((i-peak-.63*sr)/(2.42*sr)));
          mist[i]+=foam*weight;
        }
      }
      at+=sea?4.83+3.63*p():4.52+5.71*p();
    }
    let fine=0,hiss=0,mid=0,howl=0,body=0,sub=0,slow=0,undertow=0,breeze=0;
    for(let i=0;i<frames;i++){
      const w=pulses[i],spray=mist[i];
      const white=2*r()-1;
      fine+=.556*(white-fine);
      hiss+=.376*(fine-hiss);
      mid+=.163*(hiss-mid);
      howl+=.077*(mid-howl);
      body+=.044*(howl-body);
      sub+=.019*(body-sub);
      slow+=.012*(sub-slow);
      undertow+=.005*(slow-undertow);
      breeze+=.00036*(white-breeze);
      // Open water: first the bass swell, then the breaker's hiss, then
      // the gravel wash recedes. Low air remains between the waves.
      if(sea){
        const depth=(1.13+1.13*w)*(sub-undertow);
        const surf=(.225+.288*w+.172*spray)*(mid-sub);
        const foam=(.024+.21*spray)*(.80*hiss+.20*fine-mid);
        q[i]=(.93+1.55*breeze)*(depth+surf+foam+.19*(body-sub));
      }else{
        // Snow softens the street. Wide gusts drift around the buildings
        // without a whistle, a fixed drone or a percussive transient.
        const low=(1.03+.79*w)*(sub-undertow);
        const wind=(.336+.33*w)*(howl-sub);
        const ice=(.038+.056*w)*(mid-howl);
        q[i]=(.96+2.65*breeze)*(low+wind+ice);
      }
    }
    out.set(q.subarray(0,n));
    for(let i=0;i<over;i++){
      const angle=i*Math.PI*.5/over;
      out[i]=q[n+i]*Math.cos(angle)+q[i]*Math.sin(angle);
    }
  }
  return buf;
}
class Orchestra{
  constructor(ctx,out=ctx.destination){
    this.ctx=ctx;this.bank=new Map();
    this.master=gainNode(ctx,out,1);
    const filter=ctx.createBiquadFilter();
    filter.type='highpass'; filter.frequency.value=36; filter.Q.value=-2.25;
    filter.connect(this.master);
    this.dry=gainNode(ctx,filter,.296);
    const wet=gainNode(ctx,filter,.139);
    const verb=ctx.createConvolver();
    verb.normalize=false;verb.buffer=room(ctx);verb.connect(wet);
    this.space=verb;
    this.wind=gainNode(ctx,this.master,.75);
    this.air=[0,1,2].map(i=>{
      const g=gainNode(ctx,this.wind,0),src=ctx.createBufferSource();
      src.buffer=outdoors(ctx,i);src.loop=true;
      src.connect(gainNode(ctx,g,.884));src.start(0);
      // Drift two copies against one another over long breaks.
      const far=ctx.createBufferSource();
      far.buffer=src.buffer;far.loop=true;
      if(far.playbackRate)far.playbackRate.value=.80713+i*.01247;
      far.connect(gainNode(ctx,g,.438));far.start(0,6.3+i*1.27);
      return g;
    });
  }
  prepare(score){
    // Promote active voices. A source already scheduled owns its buffer,
    // so retiring old cache entries never truncates a note or its tail.
    const keep=new Set();
    for(const e of score.ev){
      const k=score.world+e.voice+e.key;
      if(keep.has(k))continue;
      keep.add(k);
      const voice=this.bank.get(k)||tone(this.ctx,e.voice,e.key,score.world);
      this.bank.delete(k);this.bank.set(k,voice);
    }
    while(this.bank.size>Math.max(56,keep.size))this.bank.delete(this.bank.keys().next().value);
  }
  play(score,start){
    const c=this.ctx;
    this.prepare(score);
    const bus=gainNode(c,this.dry,1);
    bus.connect(this.space);
    const nodes=[];
    for(const e of score.ev){
      const t=start+e.at,src=c.createBufferSource();
      src.buffer=this.bank.get(score.world+e.voice+e.key);
      const amp=c.createGain(),pan=c.createStereoPanner();
      pan.pan.value=e.pan;
      src.connect(amp);amp.connect(pan);pan.connect(bus);
      const g=amp.gain,vol=e.velocity,d=e.duration;
      const release=e.voice==='air'?2.2:1.5;
      g.setValueAtTime(vol,t);
      g.setValueAtTime(vol,t+d);
      g.exponentialRampToValueAtTime(.00015,t+d+release);
      src.start(t);src.stop(t+d+release+.025);nodes.push(src);
    }
    return {start,score,end:start+score.duration,release(t,d=.65){
      fade(bus.gain,t,0,d);
      for(const src of nodes)try{src.stop(t+d+.05)}catch{}
    }};
  }
}
