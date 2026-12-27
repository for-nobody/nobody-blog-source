#!/usr/bin/env node
// Run on the trusted, locally assembled single-file build. No browser or dependencies needed.
'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), vm=require('node:vm');
if(!process.argv[2])throw new Error('node check-locale.cjs <assembled-city.html>');
const input=fs.readFileSync(process.argv[2],'utf8').replace(/\r\n/g,'\n');
const [html,body]=input.split('<script>');
const js=body.split('</script>')[0];
new vm.Script(js);
const section=(a,b)=>{
  const i=js.indexOf(a),j=js.indexOf(b,i);
  assert(i>=0&&j>i,'Missing integration marker '+a);
  return js.slice(i,j);
};
const data=['worlds','colors','namesA','namesB','words'].map(k=>section('const '+k+'=','];')+'];').join('\n');
const logic=[section('function toggle(b,val)','let tid;'),section('function showTheme(){','function bgChange('),
             section('function gaps(){','function setGap('),section('const entryRecords=',"all('[data-tab]').forEach(b=>b.onclick"),
             section('const i18n=(()=>{','levels();gaps();showPlay();showWorld(focus.world);showTheme();')].join('\n');
assert(js.includes('i18n.init();'));
assert(js.includes('i18n.verse(view,b.word)'));
assert(js.includes('i18n.heading(Math.round(bearing/45)%8)'));
assert(html.includes('<noscript>')&&html.includes('Enable JavaScript'));
const noHan=s=>assert(typeof s==='string'&&s.length>0&&!/\p{Script=Han}|undefined|NaN/u.test(s),'Unexpected English output: '+s);
function simulate(languages,initial,blocked=false){
  const nodes=[],byID=new Map(),handlers={},writes=[];
  const createElement=tag=>({
    tag,dataset:{},attrs:{},children:[],style:{},scrollTop:0,
    querySelectorAll(){return []},
    setAttribute(k,v){this.attrs[k]=v;},
    append(...c){this.children.push(...c);},
    replaceChildren(...c){this.children=c;},
    get childElementCount(){return this.children.length;}
  });
  for(const [,tag,attrs] of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/gi)){
    const node=createElement(tag);nodes.push(node);
    for(const [,k,v] of attrs.matchAll(/\b([a-z-]+)="([^"]*)"/gi)){
      if(k==='id')byID.set(v,node);
      if(k.startsWith('data-'))node.dataset[k.slice(5)]=v;
      node.attrs[k]=v;
    }
  }
  const $=id=>{assert(byID.has(id),'Missing #'+id);return byID.get(id);};
  const all=selector=>nodes.filter(node=>selector.slice(6,-1) in node.dataset);
  const document={documentElement:{},createElement,title:"I hate it. So let's get ().",querySelector:()=>({})};
  const navigator={languages},window={addEventListener:(id,fn)=>handlers[id]=fn};
  const localStorage={getItem:()=>{if(blocked)throw Error('denied');return initial;},setItem(k,v){if(blocked)throw Error('denied');writes.push([k,v]);}};
  const melody={title:'灰烬落在海面',shape:'变奏',count:1,fav:true,origin:0,first:Date.now(),seed:321708};
  const state={document,window,navigator,localStorage,$,all,icon:()=>'',updateHeading:()=>{},
               muted:false,playing:true,view:1,rest:false,prefs:{volume:65,gap:2},focus:{m:melody},memories:[melody],tabIndex:0};
  const old=JSON.stringify(melody);
  vm.createContext(state);
  vm.runInContext(data+'\n'+logic+'\ni18n.init(); this.api=i18n; this.data={words,namesA,namesB};',state);
  const set=value=>$('language').onchange({target:{value}});
  return {state,api:state.api,$,all,handlers,writes,navigator,lang:()=>document.documentElement.lang,set,unchanged:()=>assert.equal(JSON.stringify(melody),old)};
}
assert.equal(simulate(['en-AU'],'zh-CN').lang(),'zh-CN');
assert.equal(simulate(['zh-Hans'],'en').lang(),'en');
assert.equal(simulate(['de','zh-TW'],'broken').lang(),'zh-CN');
assert.equal(simulate(['de'],'auto').lang(),'en');
const denied=simulate(['en-GB'],'zh-CN',true);
assert.equal(denied.lang(),'en');denied.set('zh-CN');assert.equal(denied.lang(),'zh-CN');
const {state,api,$,all,handlers,writes,navigator,lang,set,unchanged}=simulate(['zh-CN','en'],'auto');
assert.equal(lang(),'zh-CN');assert.deepEqual(writes,[]);
assert.equal($('title').textContent,'灰烬落在海面');
api.notice('saved');api.verse(0,0);
$('localeToggle').onclick();
assert.equal(lang(),'en');assert.equal($('title').textContent,'Ashes on the Sea');
assert.equal($('play').title,'Pause (P)');assert.equal($('heart').title,'Unlike');
assert.equal($('worldName').textContent,'Northern Snow');assert.equal($('mute').title,'Mute');
assert.equal($('gapNote').textContent.includes('2 to 12'),true);
assert.equal($('toast').textContent,'I’ll remember this one.');noHan($('fragment').textContent);
for(const node of all('[data-copy]'))noHan(node.textContent);
for(const node of all('[data-aria]'))noHan(node.attrs['aria-label']);
for(const node of all('[data-label]'))noHan(node.title);
assert.equal(all('[data-s]').length,3);
for(const node of all('[data-s]'))noHan(node.textContent);
for(const i of Array.from({length:8},(_,i)=>i))noHan(api.heading(i));
const titles=new Set();
for(const a of state.data.namesA)for(const b of state.data.namesB){const x=api.title({title:a+b});noHan(x);titles.add(x);}
assert.equal(titles.size,480);
for (const a of ['河对岸', '潮湿走廊', '空房间', '深蓝窗格', '旧站台', '雾中', '桥洞下', '外廊', '回廊尽头', '北岸', '楼梯间', '屋檐下', '旧楼', '玻璃背后', '长巷', '深夜', '灯下', '雨幕里', '天桥下', '空街', '门外', '转角', '旧码头', '雨棚下']) for (const b of ['的余温', '的回音', '的灯影', '的水迹', '的脚步', '的白雾', '的低语', '的告别', '的微光', '的倒影', '的长夜', '的风声', '的来信', '的细雨', '的叹息', '的旧梦', '的灰蓝', '的停顿', '的冷光', '的过客', '的涟漪', '的暗影']) noHan(api.title({title:a+b}));
assert.equal(api.title({title:'那扇窗还亮着'}),'That Window Is Still Lit');
assert.equal(api.title({title:'深蓝窗格的回音'}),'Echoes at the Blue Window');
assert.equal(api.title({title:'屋檐下的停顿'}),'A Pause under the Eaves');
assert.equal(api.title({title:'An old title'}),'An old title');
for(const [w,row] of state.data.words.entries())for(let i=0;i<row.length;i++){api.verse(w,i);noHan($('fragment').textContent);}
for(const id of ['lockHint','lockError','sceneError','audioError','removed','saved']){api.notice(id);noHan($('toast').textContent);}
state.listEntries();
const entry=()=>$('entries').children[0];
assert.equal(entry().children[0].children[1].children[0].textContent,'Ashes on the Sea · Variation');
assert.match(entry().children[1].title,/^Unlike Ashes/);
assert.match(entry().children[0].children[1].children[1].textContent,/After Sunset · 1 play$/);
assert.match(api.entry({count:2,world:2,first:Date.now()}),/Back Alley · 2 plays$/);
state.rest=true;state.playing=false;state.muted=true;set('zh-CN');
assert.equal($('worldName').textContent,'间奏');assert.equal($('title').textContent,'灰烬落在海面');
assert.equal($('fragment').textContent,state.data.words[2][4]);
assert.equal($('toast').textContent,'记住了这一句。');
navigator.languages=['en-AU'];handlers.languagechange();assert.equal(lang(),'zh-CN');
set('auto');assert.equal(lang(),'en');assert.equal($('worldName').textContent,'Interlude');
assert.equal($('play').title,'Play (P)');assert.equal($('mute').title,'Unmute');
navigator.languages=['zh-HK'];handlers.languagechange();assert.equal(lang(),'zh-CN');
assert.deepEqual(writes,[['ihateit_locale_v1','en'],['ihateit_locale_v1','zh-CN'],['ihateit_locale_v1','auto']]);
unchanged();
console.log('OK: syntax, language priority, overrides, fallback, denied storage, controls, ARIA, 481 current + 529 legacy title cases, 15 verses, library, interlude and 8 compass points.');
