/* Three nights: the score is a collection of phrases, not recorded tracks.
   A memory stores scale degrees + timing. Its arrangement is ephemeral. */
'use strict';
function rng(seed) {
  let s = seed>>>0;
  return () => {
    s=(s+0x6d2b79f5)|0;
    let x = Math.imul(s^(s>>>15),1|s);
    x^=x+Math.imul(x^(x>>>7),61|x);
    return ((x^(x>>>14))>>>0)/4294967296;
  };
}
const one=(r,arr)=>arr[Math.floor(r()*arr.length)];
const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const worlds=['日落之后','北境积雪','楼间污巷'];
const colors=['#bc6756','#9eafc4','#697f8c'];
const namesA=['黄昏','退潮','风中','桥下','暮色','雪夜','海岸','深蓝','长街','灯下','北方','旧港','暮冬','夜雨','远岸','雾中','街角','无人站台','屋檐下','长夜','回程','旧城','归途','窗外'];
const namesB=['的余温','的低语','的回音','的信','的微光','的旧梦','的来客','的脚步','的沉默','的告别','的灯影','的叹息','的背影','的空白','的冷光','的倒影','的独白','的碎片','的灰蓝','的风声'];
function makeTheme(seed, debut=false) {
  const r=rng(seed);
  const pick=xs=>one(r,xs);
  const start=pick([0,1,1,2,3,3]);
  const crest=limit(start+pick([2,3,3,4]),3,6);
  const up=pick([true,true,false,false,false]);
  const pivot=limit(crest-pick([1,2,3]),1,5);
  let call=up ? [start,pick([crest-1,start+1]),crest,pivot,pick([pivot-1,pivot-2,2])] :
     [crest,crest-2,crest-1,start,Math.max(-1,start-1)];
  let answer=[call[0],call[1],pick([pivot,pivot+1,crest-1]),pick([1,2,3]),pick([0,1,2,3,-1])];
  const times=[
    [0.48,2.20,2.96,4.50,6.34],[0.22,1.53,3.40,4.10,5.72],
    [0.83,1.92,2.46,4.05,6.70],[0.35,1.08,2.88,4.68,5.52],
    [0.65,2.56,3.32,4.04,6.06],[0.15,1.60,2.35,4.50,6.25]];
  let a=pick(times), b=pick([a,a,...times]);
  let notes=call.concat(answer), t=a.concat(b.map(x=>x+8));
  for(let i=1;i<notes.length;i++)if(notes[i]===notes[i-1])notes[i]+=notes[i]<3?1:-1;
  const title=pick(namesA)+pick(namesB);
  if(debut){
    notes=[3,5,4,1,2,3,5,4,2,1];
    t=[.73,2.35,3.21,4.75,6.16,8.51,10.11,10.93,12.75,14.56];
  }
  return {id:seed.toString(36),seed,notes,t,title:debut?'灰烬落在海面':title,first:Date.now(),last:0,count:0,fav:false};
}
// B minor pentatonic. The steady upper voices move independently of
// the low roots. Phrases often close on an open fifth or a suspension.
const pitch=d=>59+12*Math.floor(d/5)+[0,3,5,7,10][(d%5+5)%5];
const chords={
 B:[35,42,50,54,57,61], E:[40,47,50,54,55,62], G:[31,43,50,54,59,62],
 F:[42,49,52,57,59,64], A:[33,40,47,50,52,59], D:[38,45,52,54,59,64],
 C:[37,45,52,57,59,64], H:[43,50,54,57,59,62], T:[35,47,52,54,57,62]
};
const palettes=[
 ['TBHE','GFBA','BHET','DEGF','EDTB','TGFA'],
 ['BGAE','ETGF','HBCA','TFHE','DFBG','EHBT'],
 ['BTGE','EGTF','GFTE','TBFA','BHGF','FBGE']
];
function arrange(m,world,kind,nonce) {
  const r=rng(nonce);
  const pick=a=>one(r,a);
  const intro=kind==='first', returning=kind==='home', echo=kind==='echo';
  const barset=intro?'BGEF':pick(palettes[world]);
  const spb=(intro?1.31:[1.34,1.265,1.46][world]*(.959+.078*r()));
  let ev=[];
  function put(voice,beat,key,duration,velocity,pan=0,lead=false){
    ev.push({voice,at:Math.max(0,beat*spb+(r()-.5)*.042),key,
      duration:duration*spb,velocity:velocity*(.94+.10*r()),pan,lead});
  }
  const thin=echo||kind==='drift';
  const leadVoice=world===0 && thin?'bloom':'felt';
  const baseSide=r()>.5?1:-1;
  const haze=pick([0,1,2]);
  for(let bar=0;bar<4;bar++){
    const ch=chords[barset[bar]], on=4*bar;
    if(!thin || bar%2===0 || (bar===3&&r()<.35)){
      put('felt',on+.092,ch[0],4.7,world===2?.403:.376,-.102);
      if(!thin && r()<.77)put('felt',on+pick([.29,.71,1.48]),ch[1],3.97,.213,-.195);
    }
    if(!thin && (bar!==haze || bar===0)){
      put(world===0?'bloom':'felt',on+pick([.43,1.66,2.43]),ch[2],3.28,.218,.22);
      if(r()<.43)put('felt',on+pick([1.69,2.73,3.14]),ch[3],2.88,.163,.16);
    }
    if(bar%2===0 || (!thin && r()<.54)){
      put('air',on+.16,ch[2],5.47,.188,baseSide*.325);
      put('air',on+.35,ch[4],5.24,.128,-baseSide*.37);
      if(world===2)put('air',on+.08,ch[1],5.72,.114,.028);
    }
    // A blurred reflection in another room, never a bright bell.
    if(bar%2===1&&r()<(thin?.22:.47))
      put('dew',on+pick([1.7,2.68,3.52]),ch[5],3.84,.091,-baseSide*.45);
  }
  // The exact melodic line has its own identity, even for a variation.
  // A null degree is a rest. Recalling it keeps pitches and offsets and
  // lets the current setting supply the tempo and instrumentation.
  const change=pick([1,-1]),line=Array(10).fill(null),offsets=m.t.slice();
  for(let i=0;i<m.notes.length;i++){
    if(m.notes[i]===null)continue;
    if(echo && [1,4,5,7,8].includes(i))continue;
    if(kind==='drift' && [0,2,6].includes(i))continue;
    let d=m.notes[i], beat=m.t[i];
    if(kind==='vary'){
      if(i===3||i===7||i===8)d=limit(d+change,-2,7);
      if(i===4||i===9)beat+=.30;
    }
    if(kind==='drift')d=limit(d-2,-3,6);
    line[i]=d;offsets[i]=beat;
    const nextGap=i===9?2.5:(m.t[i+1]-beat);
    const emphasis=[.78,.58,.71,.69,.55,.71,.56,.70,.61,.64][i];
    put(leadVoice,beat,pitch(d),Math.max(1.18,nextGap+1.46),emphasis*(thin?.70:.885),baseSide*.07,true);
    if((returning||world===0)&&[0,4,9].includes(i))
      put('dew',beat+.39,pitch(d),3.97,.085,-baseSide*.38);
    if((world===2&&i===4)||(echo&&i===9))
      put('bloom',beat+.86,pitch(d)-12,3.52,.10,baseSide*.48);
  }
  return {m,world,kind,nonce,line,offsets,ev:ev.sort((a,b)=>a.at-b.at),duration:16*spb};
}
