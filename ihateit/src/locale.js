// UI only. Never persist translated titles or alter a melody, a scene, or the scheduler.
const i18n=(()=>{
  const key='ihateit_locale_v1';
  const choices=['auto','zh-CN','en'];
  const copy={
    description:['走过最后一次日落、被雪掩埋的街道和大楼背面的暗巷。在这里，音乐会记住你。','Walk through the last sunset, snowbound streets and alleys behind the towers. Here, the music remembers you.'],
    replay:['重放开场','Replay intro'],
    scene:['切换街景','Change scene'],
    book:['旋律簿','Melodies'],
    settings:['调音','Settings'],
    guide:['行走指南','Walking guide'],
    again:['重奏','Replay melody'],
    newTune:['新旋律','New melody'],
    next:['新旋律（N）','New melody (N)'],
    volume:['总音量','Volume'],
    expand:['隐去界面（H）','Hide controls (H)'],
    enter:['进入漫游','Start walking'],
    desktop:['点击街景，开始漫游','Click the street to walk'],
    mobile:['左手行走，右手转向','Walk on the left · Look on the right'],
    storage:['本次离开后浏览器会忘记旋律。','Your browser can’t save melodies for your next visit.'],
    skip:['跳过开场','Skip intro'],
    close:['关闭','Close'],
    instructions:['点击街景锁定鼠标，移动鼠标环顾四周。按 Esc 返回播放器。每座城市都会沿街道延伸，只有你能决定什么时候离开。','Click the street to lock the pointer. Move the mouse to look around. Press Esc to return to the player. The streets go on for as long as you choose to stay.'],
    move:['移动','Move'],
    jump:['跳跃','Jump'],
    space:['空格','Space'],
    crouch:['按住蹲行','Crouch (hold)'],
    fast:['按住快走','Walk faster (hold)'],
    or:['或','or'],
    turn:['转身','Turn'],
    directions:['鼠标或左右方向键','Mouse or ← / →'],
    favorite:['喜欢旋律','Like melody'],
    hide:['隐去界面','Hide controls'],
    toggle:['播放或暂停','Play or pause'],
    help:['浏览器可能把 Ctrl + W 当成关闭标签页，按住 R 也能快走。浏览器不允许锁定时，移到左右边缘可持续转身。也可以在漫游外按住拖动画面。触屏左侧滑动行走、右侧滑动转向，双击跳跃。','Ctrl + W may close this tab. Hold R instead to walk faster. If pointer lock is unavailable, move to either edge to keep turning. Outside walking mode, drag to look around. On a touchscreen, drag on the left to walk and on the right to look around. Double-tap to jump.'],
    credits:['再看一次开场','Watch the intro again'],
    language:['语言','Language'],
    auto:['跟随浏览器','Browser default'],
    wind:['环境声','Ambience'],
    sense:['视角灵敏度','Look sensitivity'],
    gaps:['乐段间的留白','Silence between pieces'],
    gap2:['偶遇','Sparse'],gap1:['短歇','Short rests'],gap0:['连奏','Continuous'],
    motion:['风雪、雨幕与镜头起伏','Snow, rain and camera motion'],
    autoHide:['播放时自动隐去界面','Hide controls during playback'],
    settingsHelp:['漫游时按 Esc 唤回播放器。点击左上角的手写字可以再看一次开场。','Press Esc to bring back the player. Click the handwriting in the upper left to replay the intro.'],
    recent:['最近的回声','Recent echoes'],liked:['喜欢的旋律','Favorites'],
    libraryHelp:['点击歌名，在此刻的街景里重奏。喜欢的那一句被抽中的权重会变为四倍。浏览器只在本地记住最近的 32 句和所有喜欢的旋律。','Click a title to hear it again in this scene. Liking a melody gives it four times the weight in future draws. Your last 32 melodies and all your favorites stay in this browser.'],
    rest:['间奏','Interlude'],
    unlike:['取消点赞','Unlike'],
    likePrevious:['为刚才的旋律点赞','Like the last melody'],
    likeCurrent:['为这段旋律点赞','Like this melody'],
    unmute:['恢复声音','Unmute'],mute:['静音','Mute'],
    pause:['暂停（P）','Pause (P)'],play:['开始演奏（P）','Play (P)'],
    audioError:['暂时无法启动声音，请下载后用 Chrome 或 Edge 打开。','Audio couldn’t start. Try opening the downloaded page in Chrome or Edge.'],
    sceneError:['街景加载失败，请重新打开页面。','The street couldn’t load. Reopen this page to try again.'],
    saved:['记住了这一句。','I’ll remember this one.'],removed:['已取消喜欢。','Removed from favorites.'],
    gapNote0:['每段之间直接衔接。','Each piece flows into the next.'],
    gapNote1:['每段结束会安静约 8 到 40 秒。','The music rests for 8 to 40 seconds between pieces.'],
    gapNote2:['琴声停后，会有 2 到 12 分钟只听得见环境声。','When the piano falls quiet, the street is all you hear for 2 to 12 minutes.'],
    emptyLiked:['点亮爱心，喜欢的旋律会留在这里。','Tap the heart to keep a melody here.'],
    emptyRecent:['开始演奏后，旋律会自动记在这里。','Your melodies will appear here when the music starts.'],
    replayHere:['在这里重奏','Replay in this scene'],
    lockError:['浏览器未允许锁定。移到画面边缘可持续转向，Esc 退出。','Pointer lock is unavailable. Move to either edge to turn. Press Esc to leave.'],
    lockHint:['WASD 行走　·　Esc 松开鼠标','WASD to walk · Esc to release the pointer']
  };
  const scenes=['After Sunset','Northern Snow','Back Alley'];
  const compass=[['北','东北','东','东南','南','西南','西','西北'],['N','NE','E','SE','S','SW','W','NW']];
  const verses=[
    ['The sun took its time setting that day.','Even the streetlights gave up waiting.','The sea rose and drew back again.','Half a summer still lies at the end of the tracks.','The wind carried the ship’s horn far out to sea.'],
    ['I know the way home.','Only the light in that window has changed.','Snow has covered the old footprints again.','A folded umbrella under a streetlight.','Each winter, night comes a little earlier.'],
    ['Upstairs, they fell asleep one light at a time.','One more street before dawn.','The rain stopped on the twelfth floor.','The radio behind the door is still on.','The last bus turned the corner, its tail lights lost in rain.']
  ];
  // The original title and shape are part of the saved record. Keep their keys stable.
  const places=['at Dusk','at Low Tide','in the Wind','under the Bridge','at Twilight','on a Snowy Night','by the Sea','in Deep Blue','on the Long Road','under the Lamp','in the North','at the Old Port','in Late Winter','in Night Rain','on the Far Shore','in the Fog','on the Corner','on an Empty Platform','under the Eaves','in the Long Night','on the Return Trip','in the Old Town','on the Way Home','outside the Window'];
  const pieces=['Warmth','Whispers','Echoes','Letters','A Glimmer','Old Dreams','A Stranger','Footsteps','Silence','Farewells','Lamplight','A Sigh','A Figure','Blank Pages','Cold Light','Reflections','A Monologue','Fragments','Slate Blue','A Faint Whistle'];
  const titles=new Map([['灰烬落在海面','Ashes on the Sea']]);
  namesA.forEach((a,i)=>namesB.forEach((b,j)=>titles.set(a+b,pieces[j]+' '+places[i])));
  // Earlier offline room builds used the same storage namespace.
  // Translate for display only. The current catalogue takes priority on overlap.
  const oldA=['河对岸', '潮湿走廊', '空房间', '深蓝窗格', '旧站台', '雾中', '桥洞下', '外廊', '回廊尽头', '北岸', '楼梯间', '屋檐下', '旧楼', '玻璃背后', '长巷', '深夜', '灯下', '雨幕里', '天桥下', '空街', '门外', '转角', '旧码头', '雨棚下'];
  const oldB=['的余温', '的回音', '的灯影', '的水迹', '的脚步', '的白雾', '的低语', '的告别', '的微光', '的倒影', '的长夜', '的风声', '的来信', '的细雨', '的叹息', '的旧梦', '的灰蓝', '的停顿', '的冷光', '的过客', '的涟漪', '的暗影'];
  const oldPlace=['across the River','in the Damp Hall','in the Empty Room','at the Blue Window','on the Old Platform','in the Fog','beneath the Arch','on the Veranda','at the End of the Hall','on the North Bank','in the Stairwell','under the Eaves','in the Old Building','behind the Glass','in the Long Alley','Late at Night','under the Lamp','in the Rain','under the Overpass','on the Empty Street','outside the Door','around the Corner','on the Old Pier','under the Awning'];
  const oldPiece=['Warmth','Echoes','Lamplight','Watermarks','Footsteps','White Mist','Whispers','Farewells','A Glimmer','Reflections','A Long Night','Wind','Letters','Drizzle','A Sigh','Old Dreams','Slate Blue','A Pause','Cold Light','A Passerby','Ripples','Shadows'];
  titles.set('那扇窗还亮着','That Window Is Still Lit');
  oldA.forEach((a,i)=>oldB.forEach((b,j)=>{
    if(!titles.has(a+b))titles.set(a+b,oldPiece[j]+' '+oldPlace[i]);
  }));
  const shapesEN=new Map([['变奏','Variation'],['低音','Bass'],['片段','Fragment']]);
  const monthDay=new Intl.DateTimeFormat('en',{month:'short',day:'numeric'});
  function detect(list){
    for(const locale of list){
      const code=String(locale).toLowerCase().split(/[-_]/)[0];
      if(code==='zh')return 'zh-CN';
      if(code==='en')return 'en';
    }
    return 'en';
  }
  let option='auto',en=false,lastMessage='',lastVerse=null;
  const t=id=>copy[id][+en];
  const scene=i=>(en?scenes:worlds)[i]??(en?scenes:worlds)[0];
  const title=m=>en?(titles.get(m.title)??m.title):m.title;
  function fullTitle(m){
    const shape=en?(shapesEN.get(m.shape)??m.shape):m.shape;
    return title(m)+(shape?' · '+shape:'');
  }
  function entry(m){
    const day=new Date(m.first);
    const date=Number.isNaN(+day)?'—':en?monthDay.format(day):(day.getMonth()+1)+' 月 '+day.getDate()+' 日';
    const count=Number.isFinite(m.count)?m.count:0;
    return date+' · '+scene(m.origin??m.world??0)+' · '+count+(en?(count===1?' play':' plays'):' 次');
  }
  function likeLabel(m){
    return (en?(m.fav?'Unlike ':'Like '):(m.fav?'取消点赞':'点赞'))+fullTitle(m);
  }
  function verse(w,n){
    lastVerse=[w,n];
    $('fragment').textContent=(en?verses:words)[w][n];
  }
  function notice(id){
    lastMessage=id;
    $('toast').textContent=t(id);
  }
  function render(){
    const locale=option==='auto'?detect(navigator.languages?.length?navigator.languages:[navigator.language]):option;
    en=locale==='en';
    document.documentElement.lang=locale;
    document.querySelector('meta[name="description"]').content=t('description');
    for(const node of all('[data-copy]'))node.textContent=t(node.dataset.copy);
    for(const node of all('[data-aria]'))node.setAttribute('aria-label',t(node.dataset.aria));
    for(const node of all('[data-label]'))label(node,t(node.dataset.label));
    all('[data-s]').forEach(b=>b.textContent=scene(+b.dataset.s));
    $('replay').title=t('replay');
    $('replay').setAttribute('aria-label',document.title+' '+t('replay'));
    const lang=$('localeToggle');
    lang.textContent=en?'中文':'EN';
    lang.lang=en?'zh-CN':'en';
    label(lang,en?'切换到简体中文':'Switch to English');
    $('language').value=option;
    label($('play'),t(playing?'pause':'play'));
    label($('mute'),t(muted||prefs.volume===0?'unmute':'mute'));
    if(lastVerse)verse(...lastVerse);
    if(lastMessage)notice(lastMessage);
    showTheme();gaps();updateHeading();
    const entries=$('entries');
    if($('library').open||entries.childElementCount){
      const top=entries.scrollTop;
      listEntries();entries.scrollTop=top;
    }
  }
  function choose(value){
    if(!choices.includes(value))return;
    option=value;
    render();
    try{localStorage.setItem(key,option)}catch{/* This visit can still change language. */}
  }
  function init(){
    try{
      const saved=localStorage.getItem(key);
      if(choices.includes(saved))option=saved;
    }catch{/* Private or locked-down browser. */}
    $('localeToggle').onclick=()=>choose(en?'zh-CN':'en');
    $('language').onchange=e=>choose(e.target.value);
    window.addEventListener('languagechange',()=>{if(option==='auto')render()});
    render();
  }
  return {t,scene,title,fullTitle,entry,likeLabel,verse,notice,heading:i=>compass[+en][i],init};
})();
