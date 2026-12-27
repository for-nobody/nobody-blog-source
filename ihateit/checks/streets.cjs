'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { setTimeout: delay } = require('node:timers/promises');
const { runCheck, candidate, instrument, sha } = require('./browser.cjs');
const snow = process.argv.includes('--snow'), scene = snow ? 1 : 2;
const before = process.argv.includes('--base');
const name = snow ? 'snow' : 'rain';
const task = process.argv.includes('10E') ? '10E' : snow ? '10C' : '10D';
const base = path.resolve(__dirname,'../reference/10A.html');
const files = before ? {base} : {candidate};
if(before)assert.equal(sha(fs.readFileSync(base)),'bb91581aabe6600325a89ffc596c4dc71df3413fa962acda2cc7cc477d8d3b69');

// The fixed cameras, clock and state inspection live only in disposable copies.
function probe() {
  const surface = document.createElement('canvas');
  surface.width=width; surface.height=height;
  const pen=surface.getContext('2d',{willReadFrequently:true});
  const digest = async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
    n=>n.toString(16).padStart(2,'0')).join('');
  function pose(){return [avatar.x,avatar.z,avatar.yaw,avatar.pitch,avatar.crouch];}
  function set(values) {
    stopMoving();
    [avatar.x,avatar.z,avatar.yaw,avatar.pitch,avatar.crouch=0]=values;
    avatar.y=avatar.vy=0;
    stream(); camera();
  }
  window.qa={
    rainChecks(){
      set([0,1,0,0]);
      const throughWall=blocked(-3.68,13);
      set([-9,1,0,0]);
      const occluded=blocked(-3.68,13);
      return {lineOfSight:!throughWall,occluded,wall:!exposedToRain(5,2,11),
        canopy:!exposedToRain(-3.2,2.2,11),outside:exposedToRain(-2.42,2.2,11),
        drips:[...blocks.values()].some(m=>m.drips?.length)};
    },
    pose,set,ready:n=>ready&&!opening&&!changing&&view===n,
    surface: async ()=>{
      const bins=[0,0,0,0], data=bank.paving;
      const regions={center:[0,0,0],wheel:[0,0,0],gutter:[0,0,0],pavement:[0,0,0]};
      for(let j=308;j<1740;j+=4)for(let i=0;i<2048;i+=2){
        const x=Math.min(i,2048-i)/51.2;
        const zone=x<.42?'center':x>.6&&x<1?'wheel':x>2.45&&x<3.16?'gutter':x>3.3&&x<3.92?'pavement':null;
        if(!zone)continue;
        const alpha=data[4*(j*2048+i)+3];
        const row=regions[zone];
        row[0]++; row[1]+=alpha; if(alpha>175)row[2]++;
      }
      const coverage={};
      for(const [key,[count,sum,deep]] of Object.entries(regions))
        coverage[key]={meanAlpha:+(sum/count).toFixed(2),deepFraction:+(deep/count).toFixed(4)};
      for(let j=0;j<2048;j+=4)for(let i=0;i<2048;i+=4){
        const x=Math.min(i,2048-i)/51.2,z=Math.min(j,2048-j)/51.2;
        if(Math.min(x,z)>3.19)continue;
        const gloss=data[(j*2048+i)*4+3];
        bins[gloss<32?0:gloss<96?1:gloss<175?2:3]++;
      }
      return {coverage,atlas10:await digest(bank.mats[10]),paving:await digest(data),bins};
    },
    async sample(values,time=2.25) {
      if(values)set(values);
      film=time;
      lastDraw='';
      const start=performance.now();
      renderScene(0);
      pen.drawImage(canvas,0,0,width,height);
      const raw=pen.getImageData(0,0,width,height).data;
      const ms=performance.now()-start;
      pen.drawImage(field,0,0,width,height);
      const all=pen.getImageData(0,0,width,height).data;
      const info={ms,pose:pose(),eye:[cam.x,cam.y,cam.z],time,cell,blocks:blocks.size,
        motion:prefs.motion,mode:engine.gpu?'WebGL2':'Canvas2D',
        triangles:[...blocks.values()].reduce((n,m)=>n+m.data.length/30,0),
        jpg:surface.toDataURL('image/jpeg',.94)};
      if(view===2&&engine.gpu){
        // Project the virtual red lamp into the actual ground pass. Measure
        // red excess about the predicted center before drawing any 2D halos.
        const p=project(-3.74,-2.58,13);
        if(p&&p[0]>30&&p[1]>30&&p[0]<width-30&&p[1]<height-30){
          const x=Math.round(p[0]),y=Math.round(p[1]);
          let red=0,total=0,sum=0;
          for(let j=y-12;j<=y+12;j++)for(let i=x-24;i<=x+24;i++){
            const k=(j*width+i)*4;
            const v=Math.max(0,raw[k]-raw[k+1]);
            red=Math.max(red,v);
            if(v>37){total+=v;sum+=i*v}
          }
          info.lamp={x,y,red,centroid:total?sum/total:null};
        }
      }
      return {...info,raw:await digest(raw),all:await digest(all)};
    },
    // Timings include readback (a synchronization point for SwiftShader).
    async frameCost(moving) {
      const ms=[];
      for(let i=0;i<9;i++){
        if(moving){avatar.z+=.092;avatar.yaw+=.011}
        camera();
        const start=performance.now();
        engine.render(moving);
        pen.drawImage(canvas,0,0,width,height);pen.getImageData(0,0,1,1);
        ms.push(performance.now()-start);
      }
      return ms;
    }
  };
}
async function test({file,run,save,visit,wait,key,evaluate,canvas}){
  save('street.html',instrument(file,probe));
  await visit(path.join(run,'street.html'));
  await key('Enter');
  const settled=w=>wait(n=>window.qa?.ready(n),'scene '+w,35000,w);
  await settled(0);
  const change=async n=>{
    await key('Digit'+(n+1));
    await settled(n);
  };
  const start=await evaluate(()=>qa.surface());
  await change(scene);
  const surface=await evaluate(()=>qa.surface());
  if(!before){
    const {center,wheel,gutter,pavement}=surface.coverage;
    assert.ok(gutter.deepFraction>0 && gutter.meanAlpha>center.meanAlpha);
    if(snow)assert.ok(wheel.meanAlpha>center.meanAlpha);
    else assert.ok(pavement.deepFraction===0&&center.meanAlpha<gutter.meanAlpha*.65);
  }
  const frames={};
  const sample=async (label,pose,time)=>{
    const {jpg,...r}=await evaluate((pose,time)=>qa.sample(pose,time),pose||null,time??2.25);
    assert.equal(r.mode,canvas?'Canvas2D':'WebGL2');
    assert.equal(r.blocks,25);
    save(label+'.jpg',Buffer.from(jpg.split(',')[1],'base64'));
    frames[label]=r;
    return r;
  };
  const front=[0,5,0,snow?.076:.14,0];
  const camera=await sample('front',front);
  assert.deepEqual(camera.eye,[0,1.67,5]);
  console.log('Front',camera.triangles,camera.mode);
  const moving=await sample('fall',front,2.63);
  assert.notEqual(moving.all,camera.all);
  if(!snow&&!canvas)assert.notEqual(moving.raw,camera.raw,'puddle ripples');
  const motion=()=>evaluate(()=>document.querySelector('#motion').click());
  await motion();
  const quiet=await sample('still',front);
  assert.equal(quiet.motion,false);
  await delay(220);
  const repeat=await evaluate(()=>qa.sample(null,2.25).then(x=>x.all));
  assert.equal(quiet.all,repeat);
  let rainVisibility;
  if(!snow&&!before){
    assert.equal(quiet.raw,await evaluate(()=>qa.sample(null,6.5).then(x=>x.raw)),'quiet water');
    rainVisibility=await evaluate(()=>qa.rainChecks());
    assert.ok(Object.values(rainVisibility).every(Boolean),JSON.stringify(rainVisibility));
    const mirror=await sample('mirror',[0,5,0,-.34,1]);
    const parallax=await sample('parallax',[.39,5,.066,-.34,1]);
    if(!canvas){
      for(const {lamp} of [mirror,parallax]){
        assert.ok(lamp.red>70 && Math.abs(lamp.centroid-lamp.x)<16,'reflected lamp');
      }
      const predicted=mirror.lamp.x-parallax.lamp.x;
      const measured=mirror.lamp.centroid-parallax.lamp.centroid;
      assert.ok(predicted>50&&Math.abs(measured-predicted)<7,'mirror parallax');
      console.log('Mirror',mirror.lamp,parallax.lamp);
    }
    await sample('edge',[0,5,.20,-.38,1]);
  }
  const angles=snow?{
    door:[3.01,8.9,1.34,.09],eaves:[4.85,9.47,1.54,1.12],
    tracks:[-.36,6.6,-.16,-.48,1],thaw:[-1.85,9.65,-.36,-.67,1],wallDrain:[-4.93,12.55,-.65,-.43,1],
    roof:[-1.2,22,2.73,.41],cross:[10,0,-.98,.16],distance:[.36,32.8,.02,.104]
  }:{
    wall:[.84,11.6,.9,.09],pipe:[1.45,14.8,1.51,-.44,1],
    canopy:[-3.14,11.21,-.48,1.01],gutter:[-2.39,10,-.21,-.39,1],
    sign:[-1.76,9.55,-.43,.19],cross:[8,.23,-1.21,.22],distance:[-.4,32.9,.12,.25]
  };
  for(const [label,pose] of Object.entries(angles))await sample(label,pose);
  if(snow){
    const road1=await sample('footsteps',[-1.88,10,0,-1.19,1]);
    const road2=await sample('next-block',[-1.88,50,0,-1.19,1]);
    if(!before)assert.notEqual(road1.raw,road2.raw,'world-positioned path');
  }
  await motion();
  await sample('active',snow?angles.tracks:angles.canopy);
  await motion();
  const set=pose=>evaluate(p=>qa.set(p),pose);
  const route=[];
  const walk=async (code,hold,label)=>{
    await key(code,hold);
    await delay(540);
    const r=await sample(label);
    route.push({code,hold,pose:r.pose,cell:r.cell});
    return r.pose;
  };
  if(snow){
    await set([2.1,9.48,Math.PI/2,.1]);
    const door=await walk('KeyW',1460,'threshold');
    if(!before)assert.ok(door[0]>5.1&&door[0]<=5.731,'door '+door[0]);
    await set([2.1,11.75,Math.PI/2,-.32]);
    const bank=await walk('KeyW',1250,'bank');
    if(!before)assert.ok(bank[0]>2.6&&bank[0]<4.8,'bank '+bank[0]);
  }else{
    await set([-1.84,11.45,-Math.PI/2,.38]);
    await walk('KeyW',510,'under');
    await walk('ArrowRight',445,'pivot');
    await walk('KeyS',550,'back');
    await walk('KeyD',420,'side');
  }
  await set([0,39.36,0,.08]);
  await sample('approach');
  const north=await walk('KeyW',690,'north');
  assert.ok(north[1]>40);
  const south=await walk('KeyS',1040,'south');
  assert.ok(south[1]<40);
  await set(front);
  const costs={};
  for(const mode of ['fixed','moving']){
    const samples=await evaluate(m=>qa.frameCost(m),mode==='moving');
    costs[mode]={samples,medianMs:samples.slice(1).sort((a,b)=>a-b)[4]};
  }
  await delay(460);
  await set(front);
  const via=snow?2:1;
  await change(via);
  const other=await evaluate(()=>qa.surface());
  assert.notEqual(other.atlas10,surface.atlas10);
  await sample(snow?'alley':'snow');
  await change(0);
  assert.deepEqual(await evaluate(()=>qa.surface()),start);
  await sample('sunset',[0,5,0,.115]);
  await change(scene);
  assert.deepEqual(await evaluate(()=>qa.surface()),surface);
  assert.deepEqual(await evaluate(()=>qa.pose()),front);
  await delay(250);
  const back=await sample('return');
  assert.equal(back.raw,quiet.raw);
  assert.equal(back.all,quiet.all);
  return {source:sha(fs.readFileSync(file)),rainVisibility,surface,other,start,order:[0,scene,via,0,scene],frames,route,costs};
}

runCheck((before?'base-':'')+name,{width:960,height:600},test,{task,files}).then(({report,save})=>{
  save(name+'.json',JSON.stringify(report,null,2)+'\n');
  console.log('PASS',name,'cameras, weather, walk, round trip and atlas');
}).catch(e=>{console.error(e);process.exitCode=1});
