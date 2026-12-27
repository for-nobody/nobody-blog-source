'use strict';
// Run with --canvas. Use only the temporary profile's own fresh, disposable data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { runCheck, original, candidate, instrument } = require('./browser.cjs');

function probe() {
  window.qa = {
    ready: () => ready && !opening,
    pose: () => [avatar.x, avatar.z, avatar.yaw, avatar.pitch],
    playing: () => playing && ctx.state === 'running' && !busy,
    continuity(forceRest) {
      if (forceRest) {
        // Compress only the waiting period in this disposable document.
        live.end = ctx.currentTime - 2;
        deadline = ctx.currentTime + 36;
        tick();
      }
      const same = [ctx, live, focus, queued, deadline, elapsedBase, rest, view, walked, ...this.pose()];
      const time = ctx.currentTime;
      const data = () => [memoryKey,prefsKey].map(k => localStorage.getItem(k)).join('|');
      const before = data();
      const writes = [];
      const save = Storage.prototype.setItem;
      Storage.prototype.setItem = function(k,v) { writes.push(k); save.call(this,k,v); };
      try {
        for (let i=0;i<2;i++) {
          $('localeToggle').click();
          const current = [ctx, live, focus, queued, deadline, elapsedBase, rest, view, walked, ...this.pose()];
          if (!current.every((x,j) => x === same[j]) || before !== data()) throw Error('Continuity');
          if (rest && !['间奏','Interlude'].includes($('worldName').textContent)) throw Error('Rest');
        }
      } finally { Storage.prototype.setItem = save; }
      return { rest, time, stable: writes.join() === 'ihateit_locale_v1,ihateit_locale_v1' };
    },
    time: () => ctx.currentTime,
    lottery() {
      const saved = memories.splice(0);
      try {
        const m = {count:1,seed:1,origin:0,last:Date.now()};
        memories.push(m);
        const regular = tickets(m,0);
        m.fav = true;
        const ratio = tickets(m,0)/regular;
        const draw = (a,b) => { const q = [a,b]; return recall(2,0,()=>q.shift()); };
        const blocked = draw(.5,0) === null;
        m.last -= 480001;
        return {ratio, blocked, cooldown, eligible:draw(.5,0)===m, chance:!draw(.349,0)&&!draw(.7,.999)};
      } finally { memories.splice(0, memories.length, ...saved); }
    },
    strings() {
      const en = document.documentElement.lang === 'en';
      const valid = text => text && /\p{Script=Han}/u.test(text) !== en;
      for(const node of all('[data-copy]')) if(!valid(node.textContent)) throw Error(node.dataset.copy);
      for(const node of all('[data-label],[data-aria],#play,#mute,#heart'))
        if(!valid(node.ariaLabel) || node.title && node.title !== node.ariaLabel) throw Error('Label '+node.id);
      for(const id of ['sceneError','audioError','lockError','lockHint','removed','saved']) {
        i18n.notice(id);
        if(!valid($('toast').textContent)) throw Error(id);
      }
      for(let w=0;w<3;w++)for(let n=0;n<5;n++){
        i18n.verse(w,n);
        if(!valid($('fragment').textContent)) throw Error('Verse');
      }
      for(let i=0;i<8;i++) if(!valid(i18n.heading(i))) throw Error('Heading');
      return true;
    }
  };
}

async function test({run,save,visit,send,wait,key,evaluate}) {
  const file = path.join(run,'upgrade.html');
  const result = {};
  const locale = () => evaluate(() => document.documentElement.lang);
  const click = id => evaluate(id => document.querySelector(id).click(), id);
  const init = async () => {
    await key('Enter');
    await wait(() => window.qa?.ready(), 'ready');
  };
  const reload = async () => {
    const time = await evaluate(() => performance.timeOrigin);
    await send('Page.reload',{ignoreCache:true});
    await wait(t => performance.timeOrigin !== t && document.readyState==='complete','reload',20000,time);
    await init();
  };
  const detect = list => evaluate(list => {
    Object.defineProperty(navigator,'languages',{value:list,configurable:true});
    window.dispatchEvent(new Event('languagechange'));
    return document.documentElement.lang;
  },list);
  const select = option => evaluate(value => {
    const field=document.querySelector('#language');
    field.value=value;
    field.dispatchEvent(new Event('change'));
  },option);
  await send('Page.addScriptToEvaluateOnNewDocument',{source:
    "Object.defineProperty(navigator,'languages',{value:['fr','zh-Hant','en'],configurable:true})"});
  save('upgrade.html',instrument(candidate,probe));
  await visit(file);
  await init();
  assert.equal(await locale(),'zh-CN');
  await click('#book');
  assert.ok(await evaluate(()=>!!document.querySelector('#entries .empty')));
  await click('[data-tab="1"]');
  assert.match(await evaluate(()=>document.querySelector('#entries').innerText),/爱心/);
  await key('Escape');
  await wait(()=>!document.querySelector('dialog[open]'),'escape');
  for (const lang of ['zh-CN','en']) {
    await select(lang);
    assert.equal(await evaluate(()=>qa.strings()),true);
    for (let i=0;i<3;i++) {
      await click('[data-gap="'+i+'"]');
      const note = await evaluate(()=>document.querySelector('#gapNote').textContent);
      assert.equal(/\p{Script=Han}/u.test(note),lang!=='en');
      if(i)assert.match(note,i===1?/8.*40/:/2.*12/);
    }
    await key('KeyM');
    assert.equal(await evaluate(()=>document.querySelector('#mute').title), lang==='en'?'Unmute':'恢复声音');
    await key('KeyM');
  }
  await reload();
  assert.equal(await locale(),'en');
  assert.equal(await detect(['zh-HK']),'en');
  await select('auto');
  assert.equal(await locale(),'zh-CN');
  assert.equal(await detect(['es','en-AU','zh']),'en');
  assert.equal(await detect(['fr']),'en');
  await evaluate(()=>{localStorage.setItem('ihateit_locale_v1','invalid')});
  await reload();
  assert.equal(await locale(),'zh-CN');
  await evaluate(()=>{
    document.querySelector('#world').requestPointerLock = undefined;
    document.querySelector('#tip').click();
  });
  assert.match(await evaluate(()=>document.querySelector('#toast').textContent),/锁定/);
  await click('#localeToggle');
  assert.match(await evaluate(()=>document.querySelector('#toast').textContent),/Pointer lock/);
  await key('Escape');
  await evaluate(()=>localStorage.clear());
  result.locale = 'fresh, override, reload, auto, languagechange, fallback, invalid, pointer lock denied';
  // Generate an actual favorite and play in the pre-10A document at the same URL.
  fs.copyFileSync(original,file);
  await send('Page.reload',{ignoreCache:true});
  await wait(()=>!window.qa && document.body?.classList.contains('built'),'original');
  await key('Enter');
  await key('KeyP');
  await wait(()=>document.body.classList.contains('playing'),'original play');
  await key('KeyL');
  await key('KeyP');
  await wait(()=>!document.body.classList.contains('playing'),'original pause');
  assert.equal(await evaluate(()=>{
    const k='ihateit_melodies_v1', [m]=JSON.parse(localStorage.getItem(k));
    if(!m.fav || m.count!==1)return false;
    const temp=['深蓝窗格的回音','那扇窗还亮着','屋檐下的停顿','A'.repeat(92)];
    const rows=[m,...temp.map((title,i)=>({...m,title,shape:'变奏',count:i+1,seed:i+100,
      id:'test-'+i,last:m.last-i-1,fav:i===0}))];
    localStorage.setItem(k,JSON.stringify(rows));
    sessionStorage.setItem('expected',localStorage.getItem(k));
    return true;
  }),true);
  fs.writeFileSync(file,instrument(candidate,probe));
  await reload();
  await click('#book');
  const intact = () => evaluate(()=>localStorage.ihateit_melodies_v1===sessionStorage.expected);
  assert.ok(await intact());
  await evaluate(()=>document.querySelectorAll('#entries .heart')[1].focus());
  assert.equal(await detect(['en-NZ']),'en');
  result.focus = await evaluate(()=>document.activeElement===document.querySelectorAll('#entries .heart')[1]);
  assert.ok(await evaluate(()=>{
    const titles=Array.from(document.querySelectorAll('#entries b'),el=>el.textContent);
    return ['Ashes on the Sea','Echoes at the Blue Window · Variation','That Window Is Still Lit · Variation',
      'A Pause under the Eaves · Variation','A'.repeat(92)+' · Variation'].every((t,i)=>titles[i]===t)
      && /^[A-Za-z]{3} \d{1,2} · /.test(document.querySelector('#entries small').textContent)
      && /1 play$/.test(document.querySelector('#entries small').textContent)
      && /2 plays$/.test(document.querySelectorAll('#entries small')[2].textContent);
  }));
  assert.equal(await detect(['zh-TW']),'zh-CN');
  assert.ok(await evaluate(()=>JSON.parse(sessionStorage.expected).every((m,i)=>
    document.querySelectorAll('#entries b')[i].textContent===m.title+(m.shape?' · '+m.shape:''))));
  assert.ok(await intact());
  result.upgrade = 'same URL, original play + favorite, 4 synthetic variants, byte-identical journal';
  console.log(result);
  await key('Escape');
  await key('KeyW',480);
  await key('ArrowRight',300);
  await delay(450);
  const pose = await evaluate(()=>qa.pose());
  assert.ok(pose[1]>5 && pose[2]>0);
  await wait(()=>qa.playing(),'auto-play on first walk');
  for (const rest of [false,true]) {
    const r=await evaluate(value=>qa.continuity(value),rest);
    assert.equal(r.rest,rest);
    assert.ok(r.stable);
    await wait(t=>qa.time()>t+.18,'clock',5000,r.time);
    result[rest?'acceleratedRest':'playing']={clockContinued:true,stable:true};
  }
  await key('KeyP');
  await wait(()=>!qa.playing(),'pause');
  result.lottery=await evaluate(()=>qa.lottery());
  assert.deepEqual(result.lottery,{ratio:4,blocked:true,cooldown:480000,eligible:true,chance:true});
  const shot = async name=>{
    await delay(380);
    const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:88});
    save(name+'.jpg',Buffer.from(data,'base64'));
  };
  const sizes = [[1366,768,1],[844,390,1],[683,384,2],[390,844,1]];
  const failures=[];
  const audit = async (label, selector) => {
    const problems=await evaluate(selector=>{
      const issues=[];
      const visible = node=>node.getClientRects().length && getComputedStyle(node).visibility==='visible';
      const nodes = [...document.querySelectorAll(selector)].filter(visible);
      const rect = node=>node.getBoundingClientRect();
      for (const [i,a] of nodes.entries()){
        const box=rect(a);
        if(box.left<-.6||box.right>innerWidth+.6)issues.push('viewport '+a.id);
        if(a.scrollWidth>a.clientWidth+1&&a.matches('dialog,#entries,.cmd,.switch'))issues.push('overflow '+(a.id||a.className));
        for(const b of nodes.slice(i+1)){
          if(a.contains(b)||b.contains(a))continue;
          const r=rect(b);
          if(Math.min(box.right,r.right)-Math.max(box.left,r.left)>1 && Math.min(box.bottom,r.bottom)-Math.max(box.top,r.top)>1)
            issues.push('overlap '+(a.id||a.dataset.s||a.className)+' '+(b.id||b.dataset.s||b.className));
        }
      }
      return issues;
    },selector);
    if(problems.length)failures.push({label,problems});
  };
  await evaluate(()=>{
    document.querySelector('#book').click();
    [...document.querySelectorAll('.journalEntry button:first-child')].at(-1).click();
  });
  await wait(()=>qa.playing(),'replay');
  await key('KeyP');
  await wait(()=>!qa.playing(),'pause');
  await evaluate(()=>document.querySelector('#localeToggle').focus());
  await key('Tab');
  assert.equal(await evaluate(()=>document.activeElement.id),'book');
  for(const [width,height,deviceScaleFactor] of sizes){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false});
    for(const lang of ['en','zh-CN']){
      await select(lang);
      const prefix=lang+'-'+width;
      await delay(300);
      await audit(prefix,'.hud button,.hud input,#title,.meta');
      if(width===390){
        await evaluate(()=>{
          document.querySelector('#book').click();
          [...document.querySelectorAll('.journalEntry button:first-child')].find(b=>b.textContent.startsWith('A'.repeat(92))).click();
        });
        await wait(()=>qa.playing(),'stress replay');
        await key('KeyP');
        await wait(()=>!qa.playing(),'pause stress');
        await audit(prefix+'stress','.hud button,.hud input,#title,.meta');
        await shot(prefix+'-stress');
      }
      if(width===390)await evaluate(()=>{
        document.querySelector('#book').click();
        [...document.querySelectorAll('.journalEntry button:first-child')].find(b=>b.textContent.includes('窗格')||b.textContent.includes('Blue Window')).click();
      });
      if(width===390){
        await wait(()=>qa.playing(),'legacy replay');
        await key('KeyP');
        await wait(()=>!qa.playing(),'pause legacy');
      }
      await shot(prefix);
      for(const id of ['settings','book','learn']){
        await click('#'+id);
        await delay(280);
        await audit(prefix+id,'dialog[open],dialog[open] :is(#entries,.switch,.cmd,button,input,select)');
        if(width===390 || (width===844&&id==='settings'))await shot(prefix+'-'+id);
        const {nodes}=await send('Accessibility.getFullAXTree');
        const active=nodes.filter(n=>!n.ignored&&['dialog','button','combobox','slider','checkbox'].includes(n.role.value));
        assert.ok(active.some(n=>n.role.value==='dialog') && active.every(n=>n.name?.value?.trim()),'Accessible names '+prefix+id);
        await key('Escape');
        await wait(()=>!document.querySelector('dialog[open]'),'Esc');
      }
    }
  }
  result.sizes=sizes;
  console.log('Layout',JSON.stringify(failures));
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const touch = (type,x,y)=>send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
  const tap = async selector => {
    const [x,y]=await evaluate(selector=>{
      const r=document.querySelector(selector).getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2];
    },selector);
    await touch('touchStart',x,y);
    await touch('touchEnd');
  };
  await tap('#settings');
  await wait(()=>document.querySelector('#options').open,'touch settings');
  await delay(360);
  await tap('[data-gap="1"]');
  await wait(()=>document.querySelector('[data-gap="1"]').ariaPressed==='true','touch gap');
  await tap('#options [data-close]');
  await wait(()=>!document.querySelector('dialog[open]'),'close settings');
  const start=await evaluate(()=>qa.pose());
  for(const [x,y,tx,ty] of [[70,410,70,332],[320,422,244,420]]){
    await touch('touchStart',x,y);
    await touch('touchMove',tx,ty);
    await delay(430);
    await touch('touchEnd');
  }
  const end=await evaluate(()=>qa.pose());
  assert.ok(Math.hypot(end[0]-start[0],end[1]-start[1])>.1 && Math.abs(end[2]-start[2])>.1);
  result.touch = 'settings, gap, close, walk, turn';
  await send('Page.addScriptToEvaluateOnNewDocument',{source:
    "Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}})"});
  await reload();
  assert.equal(await locale(),'zh-CN');
  await click('#localeToggle');
  assert.equal(await locale(),'en');
  assert.ok(await evaluate(()=>!document.querySelector('#storage').hidden));
  result.denied = true;
  // Capture only the two errors we induce. All unanticipated errors are
  // forwarded to Chrome and still fail the shared browser guard.
  await send('Page.addScriptToEvaluateOnNewDocument',{source:[
    'window.injectedFailures=[];',
    'const forward=console.error.bind(console);',
    'console.error=(e,...args)=>{if(["fixture image","Web Audio unavailable"].includes(e?.message))',
    'window.injectedFailures.push(e.message);else forward(e,...args)};',
    'HTMLImageElement.prototype.decode=async()=>{throw Error("fixture image")};',
    'window.AudioContext=window.webkitAudioContext=undefined;'
  ].join('\n')});
  await send('Page.reload',{ignoreCache:true});
  await wait(()=>window.injectedFailures?.length===1,'decoder failure');
  const notice = ()=>evaluate(()=>document.querySelector('#toast').textContent);
  assert.match(await notice(),/街景加载失败/);
  await click('#localeToggle');
  assert.match(await notice(),/street couldn’t load/);
  await key('Enter');
  await key('KeyP');
  await wait(()=>window.injectedFailures.length===2,'audio failure');
  assert.match(await notice(),/Audio couldn’t start/);
  await click('#localeToggle');
  assert.match(await notice(),/无法启动声音/);
  result.inducedErrors = await evaluate(()=>window.injectedFailures);
  assert.deepEqual(result.inducedErrors,['fixture image','Web Audio unavailable']);
  assert.deepEqual(failures,[]);
  assert.ok(result.focus,'keyboard focus preserved');
  return result;
}
runCheck('language',{width:1366,height:768},test,{task:process.argv.includes('10E')?'10E':'10B',files:{candidate}}).then(({report,save})=>{
  save('language.json',JSON.stringify(report,null,2)+'\n');
  console.log('PASS bilingual continuity, upgrade, names, layout and input');
}).catch(error=>{console.error(error);process.exitCode=1});
