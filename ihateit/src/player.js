const icons={
 keys:'<rect x="1.8" y="5" width="20.4" height="14" rx="2"/><path d="M5.6 9h.15m3.05 0H9m3 0h.15m3.05 0h.15m3.05 0h.15m-13 3h.15m3.05 0H9m3 0h.15m3.05 0h.15m3.05 0h.15m-10 3h7"/>',
 book:'<path d="M4 5v15M9 3v17m4-15v15m3-15 5 14M9 7h4"/>',
 sliders:'<path d="M4 6h3m4 0h9M4 12h10m4 0h2M4 18h3m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
 wander:'<path d="M6 17C3 16 3 9 6 8c6-3 7 12 13 8 3-2 2-8-1-9-5-2-8 12-12 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 rain:'<path d="M6 14C.5 14 1 6 7 6c3-6 11-3 11 1 6 0 5 7 0 7ZM8 17l-1 3m5-3-1 5m6-5-1 3"/>',
 moon:'<path d="M20.8 14.2A9 9 0 0 1 9.7 3C-1 6 2 22 13 21a9 9 0 0 0 7.8-6.8ZM18 3v5m-2.5-2.5h5"/>',
 expand:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
 collapse:'<path d="M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v-5h5"/>',
 heart:'<path d="M12 20.6 4.1 13C-2.7 6.1 6.7-.6 12 6.1 17.3-.6 26.7 6.1 19.9 13Z"/>',
 again:'<path d="M4 5v6h6M4 11a8.2 8.2 0 1 1 2.2 7"/>',
 play:'<path fill="currentColor" d="M7.5 4.7q0-1.6 1.5-.8l12 7.3q1.1.8 0 1.6L9 20.1q-1.5.8-1.5-.8Z"/>',
 pause:'<path fill="currentColor" d="M6 5h3.5v14H6zM14.5 5H18v14h-3.5z"/>',
 next:'<path d="M5 5l10.5 7L5 19ZM19 5v14"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q5 6 0 12"/>',
 silent:'<path d="M3 9h4l5-5v16l-5-5H3zM17 10l5 5m0-5-5 5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.65 2.65 0 1 1 4.6 1.85c-.9 1.1-2 1.35-2 2.85m0 3v.1"/>',
 music:'<path d="M10 17V5l10-2v12M10 9l10-2"/><ellipse cx="7" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>'
};
const icon=name=>'<svg class="ico" style="vertical-align:middle" aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
const $=id=>document.getElementById(id);
const all=sel=>[...document.querySelectorAll(sel)];
all('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));

function toggle(b,val){b.setAttribute('aria-pressed',String(val))}
function label(b,text){b.title=text;b.setAttribute('aria-label',text)}
let tid;
function tell(s){
  const el=$('toast');i18n.notice(s);el.classList.add('show');
  clearTimeout(tid);tid=setTimeout(()=>el.classList.remove('show'),3000);
}
const memoryKey='ihateit_melodies_v1',prefsKey='ihateit_preferences_v1';
function read(key,fallback){
  try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}
  catch{$('storage').hidden=false;return fallback}
}
function write(key,o){
  try{localStorage.setItem(key,JSON.stringify(o))}
  catch{$('storage').hidden=false}
}
const prefs=Object.assign({volume:70,wind:76,gap:2,hide:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches},read(prefsKey,{}));
const savePrefs=()=>write(prefsKey,prefs);
const heard=read(memoryKey,[]);
const memories=Array.isArray(heard)?heard.filter(m=>m&&Array.isArray(m.notes)&&m.notes.length===10&&Array.isArray(m.t)&&m.t.length===10&&Number.isInteger(m.seed)&&typeof m.title==='string'):[];
function archive() {
  memories.sort((a,b)=>b.last-a.last);
  for(let i=memories.length-1;i>=32;i--)if(!memories[i].fav)memories.splice(i,1);
  write(memoryKey,memories);
  const count=memories.filter(x=>x.fav).length;
  $('total').hidden=!count;$('total').textContent=count;
}
function store(m,w){
  const old=memories.findIndex(x=>x.id===m.id);
  if(old!==-1)memories.splice(old,1);
  if(!m.count){m.first=Date.now();m.origin=w}
  m.last=Date.now();m.count++;m.world=w;
  memories.unshift(m);archive();
}
// Likes change the melody lottery only. No response is neutral.
// Always leave room to write something new, even with a single old melody.
const cooldown=8*60*1000;
function tickets(m,where){
  const scenery=m.origin===where?1.6:1;
  return (m.fav?4:1)*scenery;
}
function recall(excludeSeed,where,random=Math.random){
  if(random()<.35)return null;
  const now=Date.now();
  const cooling=new Set(memories.filter(m=>now-m.last<cooldown).map(m=>m.seed));
  const pool=memories.filter(m=>m.seed!==excludeSeed && !cooling.has(m.seed) && m.count>0);
  if(!pool.length)return null;
  // One new-composition ticket per eligible melody in the remaining draw.
  const weights=pool.map(m=>tickets(m,where));
  let x=random()*(pool.length+weights.reduce((a,b)=>a+b,0));
  for(let i=0;i<pool.length;i++)if((x-=weights[i])<0)return pool[i];
  return null;
}
const seed=()=>Math.floor(Math.random()*4294967296);
function fresh(){
  let m;
  for(let i=0;i<18;i++){
    m=makeTheme(seed());
    if(!memories.some(h=>m.title===h.title||m.id===h.id||m.notes.join()===h.notes.join()))break;
  }
  return m;
}
function bySeed(n){return memories.find(m=>m.id===n.toString(36))||makeTheme(n,n===321708)}
const shapes={vary:'变奏',drift:'低音',echo:'片段'};
function plan(m,w,kind,chain=1,span=2+Math.floor(3*Math.random())){
  const variation=!!shapes[kind];
  const base=variation?bySeed(m.seed):m;
  const s=arrange(base,w,kind,seed());
  if(variation){
    const id=base.id+'@'+kind+'@'+s.line.join('.');
    s.m=memories.find(old=>old.id===id)||{...base,id,notes:s.line,t:s.offsets,
      shape:shapes[kind],first:Date.now(),last:0,count:0,fav:false};
  }
  return Object.assign(s,{chain,span,opening:-1});
}
let mode=0;
function atBoundary(s){return s.chain>=s.span}
function beginEpisode(w,previous=null){
  const old=recall(previous,w);
  return plan(old||fresh(),w,old?'home':'new');
}
function successor(s){

  if(atBoundary(s)){
    const w=view;
    return beginEpisode(w,s.m.seed);
  }
  // A brief response within a piece is independent of any like.
  const choices=Object.keys(shapes).filter(k=>shapes[k]!==s.m.shape);
  return plan(s.m,mode>=0?mode:s.world,one(Math.random,choices),s.chain+1,s.span);
}
function gap(s){

  if(!prefs.gap)return 0;
  if(!atBoundary(s))return .25+Math.random()*1.8;
  return prefs.gap===2?120+600*Math.random()**1.6:8+Math.random()*32;
}
let focus=memories.length?beginEpisode(0):plan(bySeed(321708),0,'first');
let ctx=null,orch=null,playing=false,busy=false,live=null,queued=null,deadline=0,elapsedBase=0,rest=false;
let view=0,muted=false;

function showWorld(w){
  view=w;
  document.body.dataset.place=String(w);
  $('worldName').textContent=rest?i18n.t('rest'):i18n.scene(w);
  all('[data-s]').forEach(b=>toggle(b,+b.dataset.s===mode));
}
function showTheme(){
  const s=focus;
  toggle($('heart'),s.m.fav);label($('heart'),i18n.t(s.m.fav?'unlike':rest?'likePrevious':'likeCurrent'));
  $('worldName').textContent=rest?i18n.t('rest'):i18n.scene(view);
  $('title').title=i18n.fullTitle(s.m);$('title').textContent=i18n.title(s.m);
}
function bgChange(w,d=2){
  showWorld(w);
  if(!orch)return;
  const t=ctx.currentTime;
  orch.air.forEach((g,i)=>fade(g.gain,t,w===i?[.172,.155,.19][i]:0,d));
}
const fmt=s=>[Math.floor(s/3600),Math.floor(s%3600/60),Math.floor(s%60)].slice(s>=3600?0:1).map(n=>String(n).padStart(2,'0')).join(':');
function adopt(track){
  live=track;focus=track.score;queued=null;rest=false;
  deadline=live.end+gap(focus);

  store(focus.m,focus.world);showTheme();
  if($('library').open)listEntries();
}
function tick(){
  if(!playing||!live)return;
  const t=ctx.currentTime;
  if(!queued&&t>=deadline-6){
    const score=successor(focus);
    orch.prepare(score);
    queued=orch.play(score,Math.max(deadline,ctx.currentTime+.05));
  }

  if(queued&&t>=queued.start)adopt(queued);
  if(!rest&&deadline-live.end>4.5&&t>=live.end+1.65){rest=true;showTheme()}
  $('timer').textContent=fmt(Math.max(0,t-elapsedBase));
}
function launch(s){
  orch.prepare(s);
  const t=ctx.currentTime;
  if(live)live.release(t,.75);
  if(queued)queued.release(t,.4);
  const start=t+(live?.45:.12);
  if(!live)elapsedBase=start;
  bgChange(s.world,live?1.8:3);
  adopt(orch.play(s,start));
}
function levels(){
  for(const k of ['wind','volume']){
    const v=prefs[k];$(k).value=v;$(k).style.setProperty('--progress',v+'%');
  }
  if($("volumeAlt")){$("volumeAlt").value=prefs.volume;$("volumeAlt").style.setProperty("--progress",prefs.volume+"%")}
  const silence=muted||prefs.volume===0;
  $('mute').innerHTML=icon(silence?'silent':'sound');label($('mute'),i18n.t(silence?'unmute':'mute'));
  if(!orch)return;
  const t=ctx.currentTime;
  fade(orch.master.gain,t,silence?0:(prefs.volume/100)**1.35,.045);
  fade(orch.wind.gain,t,prefs.wind/88,.045);
}
async function perform(s=null){
  if(busy)return;
  busy=true;
  try{
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)throw Error('Web Audio unavailable');
      ctx=new Audio();
    }
    if(ctx.state!=='running')await ctx.resume();
    if(!orch){
      $('play').classList.add('warming');
      await new Promise(resolve=>setTimeout(resolve,20));
      orch=new Orchestra(ctx);levels();
    }
    if(!live||s)launch(s||focus);
    playing=true;tick();
  }catch(e){
    console.error(e);tell('audioError');
  }finally{busy=false;$('play').classList.remove('warming');showPlay()}
}
function showPlay(){
  body.classList.toggle('playing',playing);
  $('play').innerHTML=icon(playing?'pause':'play');
  if(playing)autoHide();else showControls();
  label($('play'),i18n.t(playing?'pause':'play'));
}
async function pauseOrPlay(){
  if(busy)return;
  if(!playing||ctx.state!=='running')return perform();
  busy=true;
  try{await ctx.suspend();playing=false}finally{busy=false;$('play').classList.remove('warming');showPlay()}
}
$('play').onclick=pauseOrPlay;
$('again').onclick=()=>perform(plan(focus.m,view,focus.m.count?'home':'new'));
$('next').onclick=()=>perform(plan(fresh(),view,'new'));
function selectScene(w){
  mode=w;
  if(queued){queued.release(ctx.currentTime,.08);queued=null}
  if(!live){
    focus=plan(focus.m,w,focus.m.count?'home':'new');
    rest=false;showWorld(w);showTheme();return;
  }
  // Keep the current melody in time. Its next phrase will use the new street's voicing.
  bgChange(w,1.85);showTheme();
}
function favorite(m){
  m.fav=!m.fav;
  if(!memories.includes(m)){m.world=view;m.last=Date.now();memories.unshift(m)}
  if(!m.fav&&!m.count)memories.splice(memories.indexOf(m),1);
  archive();showTheme();
}
$('heart').onclick=()=>{
  favorite(focus.m);tell(focus.m.fav?'saved':'removed');
};
for(const k of ['volume','wind'])$(k).oninput=()=>{prefs[k]=+$(k).value;if(k==='volume')muted=false;levels();savePrefs()};
$('mute').onclick=()=>{
  if(!prefs.volume){prefs.volume=45;muted=false;savePrefs()}else muted=!muted;
  levels();
};
function gaps(){
  all('[data-gap]').forEach(b=>toggle(b,+b.dataset.gap===prefs.gap));
  $('gapNote').textContent=i18n.t('gapNote'+([0,1,2].includes(prefs.gap)?prefs.gap:2));
}
function setGap(value){
  if(prefs.gap===value)return;
  prefs.gap=value;gaps();savePrefs();
  if(!live)return;
  const now=ctx.currentTime;
  if(queued){
    if(queued.start<=now+.12)return;
    queued.release(now,.08);queued=null;

  }
  deadline=Math.max(now+.18,live.end+gap(focus));
  tick();
}
all('[data-gap]').forEach(b=>b.onclick=()=>setGap(+b.dataset.gap));
$('motion').checked=prefs.motion;
$('motion').onchange=()=>{prefs.motion=$('motion').checked;if(view===2)refresh=true;savePrefs()};
let tabIndex=0;
const entryRecords=new WeakMap();
function listEntries(){
  all('[data-tab]').forEach(b=>toggle(b,+b.dataset.tab===tabIndex));
  const entries=$('entries');
  // Keep keyboard users on the same melody after a language or favorite change.
  const buttons=[...entries.querySelectorAll('button')];
  const active=buttons.indexOf(document.activeElement);
  const record=active<0?null:entryRecords.get(buttons[active]);
  entries.replaceChildren();
  const values=tabIndex?memories.filter(m=>m.fav):memories.slice(0,32);
  if(!values.length){
    const el=document.createElement('p');el.className='empty';el.textContent=i18n.t(tabIndex?'emptyLiked':'emptyRecent');entries.append(el);
  }
  for(const m of values){
    const el=document.createElement('div');el.className='journalEntry';
    const play=document.createElement('button');
    const mark=document.createElement('span');mark.className='dot';mark.style.background=colors[m.origin??m.world]||colors[0];
    const title=document.createElement('span'),name=document.createElement('b'),sub=document.createElement('small');
    name.textContent=i18n.fullTitle(m);
    sub.textContent=i18n.entry(m);
    title.append(name,sub);play.append(mark,title);
    play.title=i18n.t('replayHere');
    play.onclick=()=>{$('library').close();perform(plan(m,view,'home'))};
    const like=document.createElement('button');like.className='heart sq';like.innerHTML=icon('heart');toggle(like,m.fav);label(like,i18n.likeLabel(m));
    like.onclick=()=>{favorite(m);listEntries()};
    entryRecords.set(play,m);entryRecords.set(like,m);
    el.append(play,like);entries.append(el);
  }
  if(active>=0){
    const next=[...entries.querySelectorAll('button')];
    const same=next.find((button,i)=>i%2===active%2&&entryRecords.get(button)===record);
    (same||next[Math.min(active,next.length-1)]||all('[data-tab]')[tabIndex]).focus({preventScroll:true});
  }
}
all('[data-tab]').forEach(b=>b.onclick=()=>{tabIndex=+b.dataset.tab;listEntries()});
$('book').onclick=()=>{listEntries();$('library').showModal()};
$('settings').onclick=()=>$('options').showModal();
$('learn').onclick=()=>$('guide').showModal();
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
all('dialog').forEach(d=>d.addEventListener('click',e=>{
  if(e.target!==d)return;
  const b=d.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();
}));
