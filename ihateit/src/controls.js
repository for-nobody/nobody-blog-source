let physicsTime=performance.now(),tabFocus=false,pad=null,turn=null,stillTimer,tipTimer;
let softAim=false,edgeTurn=0,edgeTime=0,waitingForLock=false,hideUI=false,locked=false,lastTap=0,lastInput=0,walked=0,announced=false;
const ink=window.makeInk($('hand'));
$('volumeAlt').value=prefs.volume;
$('volumeAlt').style.setProperty('--progress',prefs.volume+'%');
$('volumeAlt').oninput=()=>{$('volume').value=$('volumeAlt').value;$('volume').oninput()};

const dialogOpen=()=>!!document.querySelector('dialog[open]');
const down=(...keys)=>keys.some(k=>held.has(k));
const isTouch=matchMedia('(pointer: coarse)').matches;
function autoHide(){
  clearTimeout(stillTimer);
  if(locked||hideUI||!playing||!prefs.hide||dialogOpen()||opening)return;
  stillTimer=setTimeout(()=>{if(!dialogOpen()&&!locked)body.classList.add('quiet')},15000);
}
function showControls(){
  if(hideUI||locked)return;
  body.classList.remove('quiet');autoHide();
}
function manualHide(v){
  hideUI=v;clearTimeout(stillTimer);
  if(v){document.activeElement?.blur();body.classList.add('quiet')}
  else showControls();
}
$('expand').onclick=()=>manualHide(true);
$('hide').checked=prefs.hide;
$('hide').onchange=()=>{prefs.hide=$('hide').checked;savePrefs();showControls()};
let sensitivity=Number(prefs.sensitivity)||50;
$('sense').value=sensitivity;
function sensitivityStyle(){$('sense').style.setProperty('--progress',sensitivity+'%')}
sensitivityStyle();
$('sense').oninput=()=>{prefs.sensitivity=sensitivity=+$('sense').value;sensitivityStyle();savePrefs()};
function stopMoving(){
  physicsTime=performance.now();held.clear();turn=null;pad=null;drag.x=drag.z=0;
  avatar.vx=avatar.vz=0;$('touchpad').style.display='none';
}
function leave(){
  waitingForLock=false;edgeTurn=0;
  if(document.pointerLockElement===street)document.exitPointerLock();
  else if(softAim){softAim=false;setLooking(false)}
  body.classList.remove('still');
  stopMoving();hideUI=false;showControls();
}
for(const d of all('dialog')){
  d.addEventListener('close',showControls);
  d.addEventListener('focusin',()=>{stopMoving();clearTimeout(stillTimer)});
}
window.addEventListener('blur',()=>{if(softAim)leave();else stopMoving()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMoving()});
function prologue(){
  leave();clearTimeout(tipTimer);
  body.classList.remove('arrived','guided');body.classList.add('opening');
  $('ghost').classList.remove('visible');opening=true;
  ink.play(()=>{
    opening=false;body.classList.remove('opening');body.classList.add('arrived');
    tipTimer=setTimeout(()=>body.classList.add('guided'),17500);
    showControls();
  });
}
$('intro').onclick=()=>ink.finish();
$('replay').onclick=prologue;
$('credits').onclick=()=>{$('guide').close();prologue()};
function beginMove(){
  if(opening)ink.finish();
  body.classList.add('guided');
  if(!ctx&&!busy)perform();
}
function lockFailed(){
  if(locked||!waitingForLock||!document.hasFocus())return;
  waitingForLock=false;softAim=true;setLooking(true);
  tell('lockError');
}
function enter(){
  if(locked||opening||changing||!ready)return;
  manualHide(false);waitingForLock=true;
  if(!street.requestPointerLock){lockFailed();beginMove();return}
  try{
    const promise=street.requestPointerLock();if(promise)promise.catch(lockFailed);
  }catch{lockFailed()}
  beginMove();
}
$('tip').onclick=()=>{if(isTouch)$('guide').showModal();else enter()};
document.addEventListener('pointerlockerror',lockFailed);
document.addEventListener('pointerlockchange',()=>{
  softAim=false;waitingForLock=false;edgeTurn=0;setLooking(document.pointerLockElement===street);
});
function setLooking(value){
  locked=value;
  body.classList.toggle('looking',locked);body.classList.remove('still');turn=null;hideUI=false;
  if(locked){
    document.activeElement?.blur();clearTimeout(stillTimer);body.classList.remove('quiet');
    if(!announced&&!softAim){tell('lockHint');announced=true}
  }else{stopMoving();showControls()}
}
function goScene(w){
  if(changing||opening||!ready||view===w)return;
  changing=true;stopMoving();clearTimeout(wordTimer);
  $('wipe').classList.add('smear');$('ghost').classList.remove('visible');
  slots[view]={x:avatar.x,z:avatar.z,yaw:avatar.yaw,pitch:avatar.pitch};
  setTimeout(()=>{
    Object.assign(avatar,{x:0,z:5,yaw:0,pitch:w===2?.14:w===1?.076:.115,y:0,vy:0,crouch:0,stride:0,fast:false},slots[w]);
    particles.length=0;selectScene(w);rebuild();renderScene(performance.now());
    $('wipe').classList.add('uncover');
    setTimeout(()=>{physicsTime=performance.now();changing=false;$('wipe').classList.remove('smear','uncover')},485);
  },395);
}
all('[data-s]').forEach(b=>b.onclick=()=>goScene(+b.dataset.s));
function jump(){
  if(changing||avatar.y>0||avatar.vy>0)return;
  avatar.vy=3.68;
}
function look(dx,dy,touch=false){
  const v=touch?.0061:.00234,rate=v*(.28+sensitivity*.0144);
  avatar.yaw=unit(avatar.yaw+dx*rate+Math.PI,tau)-Math.PI;
  avatar.pitch=limit(avatar.pitch-dy*rate,-1.526,1.526);
}
const commands=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight','KeyR','Space'];
window.addEventListener('keydown',e=>{
  if(dialogOpen()||e.altKey||e.metaKey)return;
  const k=e.code;
  if(k==='Escape'||k==='Enter'&&opening){if(opening)ink.finish();else leave();return}
  if(k==='Tab'){tabFocus=true;if(locked)leave();manualHide(false);return}
  if(k==='Enter'&&!opening&&e.target===body){enter();return}
  if(e.target.matches('input')&&k.startsWith('Arrow'))return;
  if(!e.ctrlKey&&!e.repeat){
    if(k==='KeyH'&&!opening){
      if(locked)body.classList.toggle('still');else manualHide(!body.classList.contains('quiet'));
      return;
    }
    if(k==='KeyP'){if(opening)ink.finish();pauseOrPlay();return}
    if(k==='KeyL'&&!opening){$('heart').click();return}
    if(k==='KeyN'&&!opening){$('next').click();return}
    if(k==='KeyM'&&!opening){$('mute').click();return}
    if(/^Digit[123]$/.test(k)){goScene(+k.slice(-1)-1);return}
  }
  if(!commands.includes(k)||e.ctrlKey&&k==='KeyR')return;
  if(k==='Space'&&tabFocus&&e.target.matches('button:focus-visible'))return;
  if(!k.startsWith('Control')&&!k.startsWith('Shift'))e.preventDefault();
  if(e.repeat)return;
  syncPhysics();held.add(k);
  if(k.startsWith('Control')||k.startsWith('Shift')||k==='KeyR')return;
  beginMove();if(k==='Space')jump();
});
window.addEventListener('keyup',e=>{
  if(!held.has(e.code))return;
  syncPhysics();held.delete(e.code);
});
document.addEventListener('mousemove',e=>{
  if(locked){
    syncPhysics();look(e.movementX,e.movementY);
    // Embedded viewers may refuse relative capture. The real cursor still
    // belongs to the browser, so let the outer margin continue a long turn.
    if(softAim){
      edgeTurn=e.clientX<22?-(22-e.clientX)/22:e.clientX>width-22?(e.clientX-width+22)/22:0;
      edgeTime=performance.now();
    }
  }
  else if(!hideUI&&!turn&&performance.now()-lastInput>80){lastInput=performance.now();showControls()}
});
document.documentElement.addEventListener('mouseleave',()=>{edgeTurn=0});
window.addEventListener('pointerdown',e=>{
  tabFocus=false;
  if(!locked&&!hideUI)showControls();
});
street.addEventListener('pointerdown',e=>{
  if(locked||changing||e.button!==0)return;
  if(body.classList.contains('quiet')){manualHide(false);return}
  const touch=e.pointerType!=='mouse',p={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now(),active:false,touch};
  if(touch&&e.clientX<width*.42&&!pad)pad=p;else if(!turn)turn=p;else return;
  street.setPointerCapture(e.pointerId);
});
street.addEventListener('pointermove',e=>{
  const p=turn?.id===e.pointerId?turn:pad?.id===e.pointerId?pad:null;
  if(!p||locked)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y,distance=Math.hypot(dx,dy);
  if(!p.active&&distance<4)return;
  syncPhysics();
  if(!p.active){p.active=true;beginMove()}
  if(p===turn){look(-dx,-dy,p.touch);p.x=e.clientX;p.y=e.clientY;return}
  const a=$('touchpad'),k=Math.max(50,distance);
  a.style.display='block';a.style.left=p.x+'px';a.style.top=p.y+'px';
  drag.x=dx/k;drag.z=-dy/k;
  a.firstElementChild.style.transform='translate('+drag.x*36+'px,'+(-drag.z*36)+'px)';
});
function releasePad(e){
  const p=turn?.id===e.pointerId?turn:pad?.id===e.pointerId?pad:null;
  if(!p)return;
  syncPhysics();
  if(p===turn)turn=null;
  else{pad=null;drag.x=drag.z=0;$('touchpad').style.display='none'}
  if(e.type!=='pointerup'||p.active)return;
  if(p.touch){
    const now=performance.now();
    if(now-lastTap<335){beginMove();jump();lastTap=0}else lastTap=now;
  }else enter();
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])street.addEventListener(ev,releasePad);
function syncPhysics(){
  const now=performance.now();
  let delta=limit((now-physicsTime)/1000,0,2.5);
  physicsTime=now;
  if(changing||opening||!ready||document.hidden||dialogOpen())return;
  while(delta>0){
    const part=Math.min(1/60,delta);
    step(part);delta-=part;
  }
}
function step(dt){
  const p=avatar;
  const sideways=+down('KeyD')-down('KeyA')+drag.x;
  const forward=+down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+drag.z;
  p.yaw+=(+down('ArrowRight')-down('ArrowLeft'))*1.63*dt;
  if(softAim&&edgeTurn&&performance.now()-edgeTime<2600)p.yaw+=edgeTurn*dt*1.76;
  const low=down('ShiftLeft','ShiftRight');
  p.fast=!low&&down('ControlLeft','ControlRight','KeyR');
  const speed=(low?.93:p.fast?5.22:2.53)/Math.max(1,Math.hypot(sideways,forward));
  const ease=1-Math.exp(-dt*14);
  const dx=sideways*Math.cos(p.yaw)+forward*Math.sin(p.yaw),dz=forward*Math.cos(p.yaw)-sideways*Math.sin(p.yaw);
  p.crouch+=(+low-p.crouch)*ease;
  p.vx+=(dx*speed-p.vx)*ease;p.vz+=(dz*speed-p.vz)*ease;
  if(Math.abs(p.vx)<.001)p.vx=0;if(Math.abs(p.vz)<.001)p.vz=0;
  if(p.vx||p.vz){
    const x=p.x,z=p.z;
    if(p.vx)moveAxis(p,p.vx*dt,0);
    if(p.vz)moveAxis(p,0,p.vz*dt);
    const len=Math.hypot(p.x-x,p.z-z);
    walked+=len;
    if(!p.y)p.stride+=len*3.5;
    stream();discover();
  }
  p.y+=p.vy*dt-4.905*dt*dt;p.vy-=9.81*dt;
  if(p.y<0)p.vy=p.y=0;
}
function updateHeading(){
  const bearing=Math.round(unit(avatar.yaw*180/Math.PI,360))%360;
  $('heading').textContent=i18n.heading(Math.round(bearing/45)%8)+'  '+String(bearing).padStart(3,'0')+'°';
  $('needle').style.transform='rotate('+(-avatar.yaw)+'rad)';
  if(walked>0)$('distance').textContent=walked>=1000?(walked/1000).toFixed(2)+' km':Math.floor(walked)+' m';
}
const pattern=[4,8,12,7,4,9,14,6,13,21,9,5,12,18,24,9,13,6,3,8,14,7,4,9,16,13,7,10,18,8,4,12,9,6,3];
const bars=pattern.map(h=>{const e=document.createElement('i');$('waves').append(e);e.style.height=h+'px';return e});
let lastFrame=0,lastBars=0;
function levelsFrame(now){
  if(now-lastBars<125)return;
  lastBars=now;
  let force=0;
  if(live&&playing){
    const t=ctx.currentTime-live.start;
    for(const e of live.score.ev){
      const d=t-e.at;if(d>=0&&d<3)force+=e.velocity*Math.exp(-1.9*d);
    }
  }
  for(let i=0;i<bars.length;i++){
    const k=playing?.18+(.54+Math.min(.8,force*2))*(.5+.5*Math.cos(now*.006+i*4.21)):1;
    bars[i].style.height=Math.round(playing&&(muted||!prefs.volume)?2:limit(k*pattern[i],2,25))+'px';
  }
  updateHeading();
}
function frame(now){
  requestAnimationFrame(frame);
  const active=held.size||pad||turn||avatar.y||Math.abs(avatar.vz)+Math.abs(avatar.vx)>.01||avatar.crouch>.01||locked;
  if(!active&&now-lastFrame<(opening?60:36))return;
  const dt=Math.min(.6,(now-lastFrame)/1000);lastFrame=now;
  if(prefs.motion)film+=dt;
  syncPhysics();
  if(ready)renderScene(now);
  levelsFrame(now);
}
window.addEventListener('resize',fit);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;stopMoving();body.classList.remove('built')});
canvas.addEventListener('webglcontextrestored',()=>{clearWorld();initialise()});
