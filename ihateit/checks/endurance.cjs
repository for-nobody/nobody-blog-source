'use strict';
// Only the two disposable local documents receive telemetry. Real requestAnimationFrame,
// Web Audio and CDP keyboard events run at wall-clock speed without timeline overrides.
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { runCheck, instrument, candidate, sha } = require('./browser.cjs');

function observe() {
  let start, previous, intervals, costs, crossings, breaks, previousAudio;
  let active = false, switchTime, switchMs, created=0, released=0;
  let lost=0;
  canvas.addEventListener('webglcontextlost',()=>{lost++});
  const gl = canvas.getContext('webgl2');
  if(gl){
    const create = gl.createBuffer.bind(gl), drop = gl.deleteBuffer.bind(gl);
    gl.createBuffer = () => { created++;return create(); };
    gl.deleteBuffer = buf => { if(buf)released++;drop(buf); };
  }
  const ext=gl?.getExtension('WEBGL_debug_renderer_info');
  const audio=()=>ctx?.currentTime??0;
  const render=renderScene, load=stream, changeScene=goScene;
  goScene=function(w){
    switchTime=performance.now();switchMs=null;changeScene(w);
  };
  stream=function(...args){
    const before=cell,t0=performance.now();
    load(...args);
    if(active&&before!==cell)crossings.push({from:before,to:cell,ms:performance.now()-t0});
  };
  renderScene=function(now){
    const t0=performance.now();
    render(now);
    if(switchTime&&!changing){
      switchMs=performance.now()-switchTime;
      switchTime=0;
    }
    if(!active)return;
    if(previous!==null)intervals.push(t0-previous);
    previous=t0;costs.push(performance.now()-t0);
    if(ctx.state!=='running'||!playing||audio()<previousAudio)breaks++;
    previousAudio=audio();
  };
  const stats=a=>{
    const ordered=a.slice().sort((l,r)=>l-r);
    const at=p=>+(ordered[Math.ceil(a.length*p)-1]||0).toFixed(2);
    return {n:a.length,median:at(.5),p95:at(.95),max:at(1)};
  };
  const pose=()=>[avatar.x,avatar.z,avatar.yaw];
  window.qa={
    ready:w=>ready&&!opening&&!changing&&view===w&&!switchTime,
    audio:()=>playing&&ctx?.state==='running'&&audio()>0,
    backend:()=>({renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
      engine:engine.gpu?'WebGL2':'Canvas2D',viewport:[width,height],buffer:[canvas.width,canvas.height],dpr:devicePixelRatio}),
    reset(){
      stopMoving();
      Object.assign(avatar,{x:0,z:5,yaw:0,pitch:[.115,.076,.14][view]});
      stream();camera();
    },
    begin(){
      start=performance.now();previous=null;intervals=[];costs=[];crossings=[];breaks=0;
      previousAudio=audio();active=true;
      return {pose:pose(),audio:previousAudio};
    },
    end(){
      active=false;
      return {duration:performance.now()-start,pose:pose(),held:[...held],hidden:document.hidden,view,lost,audio:audio(),breaks,
        intervals:stats(intervals),render:stats(costs),crossings};
    },
    status:()=>({view,switchMs,audio:audio(),state:ctx.state,playing,blocks:blocks.size,
      buffers:created-released,created,released,bound:[...blocks.values()].filter(m=>m.buf).length})
  };
}

async function check({label,file,save,run,send,key,visit,evaluate,wait,canvas}){
  const smoke=process.argv.includes('--smoke');
  const name=label+'-endurance.html';
  const source = sha(require('node:fs').readFileSync(file));
  save(name,instrument(file,observe));
  await visit(path.join(run,name));
  await key('Enter');
  const ready=w=>wait(n=>window.qa?.ready(n),'settle '+w,30000,w);
  await ready(0);
  const backend=await evaluate(()=>qa.backend());
  console.log(label,backend);
  assert.equal(backend.engine,canvas?'Canvas2D':'WebGL2');
  await key('KeyP');
  await wait(()=>qa.audio(),'running audio');
  const samples=[],rounds=[];
  const state=async collect=>{
    if(collect)await send('HeapProfiler.collectGarbage');
    const heap=await send('Runtime.getHeapUsage');
    const data=await evaluate(()=>qa.status());
    assert.ok(data.playing&&data.state==='running'&&data.blocks===25);
    if(!canvas)assert.equal(data.buffers,data.bound,'GPU buffer lifetime');
    return {...data,heap:heap.usedSize,external:heap.backingStorageSize};
  };
  const change=async w=>{
    await key('Digit'+(w+1));await ready(w);
    return state(false);
  };
  const push=(code,down)=>send('Input.dispatchKeyEvent',{code,type:down?'keyDown':'keyUp'});
  for(const w of [0,1,2]){
    const arrival=w?await change(w):await state(false);
    const timings={};
    for(const [mode,seconds,keys] of [['still',smoke?1:15,[]],['turn',smoke?2:15,['ArrowRight']],['run',smoke?3:60,['KeyR','KeyW']]]){
      await evaluate(()=>qa.reset());
      await delay(400);
      for(const code of keys)await push(code,true);
      const start=await evaluate(()=>qa.begin());
      await delay(seconds*1000);
      const end=await evaluate(()=>qa.end());
      for(const code of keys)await push(code,false);
      const elapsed=end.audio-start.audio;
      console.log(label,w,mode,end.intervals,'audio seconds',elapsed.toFixed(2),'crossings',end.crossings.length,end.pose,end.held,end.hidden,end.view,end.lost);
      assert.equal(end.lost,0);
      assert.ok(end.intervals.n>5 && elapsed>=seconds*.95 && end.breaks===0);
      if(mode==='run')assert.ok(end.pose[1]>seconds*4.6 && (smoke||end.crossings.length>=7));
      if(mode==='turn')assert.ok(Math.abs(end.pose[2]-start.pose[2])>seconds);
      timings[mode]={start,...end,memory:await state(false)};
    }
    samples.push({w,arrival,timings});
    save(label+'-'+w+'.json',JSON.stringify(samples.at(-1),null,2));
  }
  // One round includes all three destinations. Sample retained heap at the same
  // scene after collection, separately from switch and frame measurements.
  for(let i=0;i<(smoke?1:10);i++){
    const times=[];
    for(const w of [0,1,2])times.push((await change(w)).switchMs);
    const round={times,retained:await state(true)};
    rounds.push(round);
    save(label+'-cycle-'+(i+1)+'.json',JSON.stringify(round));
    console.log(label,'cycle',i+1,times.map(Math.round),round.retained.heap,round.retained.external);
  }
  return {source,backend,samples,rounds};
}
const files = process.argv.includes('--candidate') ? { candidate } : undefined;
runCheck('endurance',{width:1280,height:720},check,{task:'10E',files}).then(({report,save})=>{
  assert.equal(report.results.candidate.source, report.hashes.candidate);
  save('endurance.json',JSON.stringify(report,null,2)+'\n');
  console.log('PASS frame sampling, real audio clocks, movement and scene cycles');
}).catch(e=>{console.error(e);process.exitCode=1});
