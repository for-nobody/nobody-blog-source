'use strict';

// Public release smoke test. Only disposable profiles. No injector, host override,
// saved audio, user profile, journal content or screenshots of the melody book.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { checkCity: checkMarkup } = require('../../hexo-core/tests/ihateit-page.cjs');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium } = require('../../hexo-core/tests/chromium.cjs');
const { createEvidenceDirectory } = require('../../hexo-core/tests/evidence-directory.cjs');
const run = createEvidenceDirectory(path.resolve(__dirname, '../../artifacts/runs/10G',
  'chrome-' + new Date().toISOString().replace(/[-:.]/g, '')));
const city = 'https://ihateit.for-nobody.com/';
const blog = 'https://lab.for-nobody.com/';
const report = { start: new Date().toISOString(), city: {}, blog: {} };

async function check(url, result, test) {
  const b = await openChromium(['--mute-audio', '--use-angle=d3d11'], { hardware: true });
  const { send, evaluate, waitFor } = b;
  const nav = result.navigation = [];
  let documentId;
  b.on('Network.responseReceived', e => {
    if (e.type === 'Document' && e.response.url === city) documentId = e.requestId;
  });
  result.browser = b.version;
  result.offsite = result.redirects = result.extraRequests = 0;
  b.on('Network.requestWillBeSent', e => {
    if (!/^https?:/.test(e.request.url)) return;
    if (!e.request.url.startsWith(url)) result.offsite++;
    if (e.redirectResponse && e.type === 'Document') result.redirects++;
    if (url === city && (e.request.url !== city || e.type !== 'Document')) result.extraRequests++;
  });
  b.on('Page.frameNavigated', ({ frame }) => {
    if (!frame.parentId) nav.push(frame.url.startsWith(url) ? new URL(frame.url).pathname : 'other');
  });
  async function visit(route, reload = false) {
    const href = new URL(route, url).href;
    const before = await evaluate(() => performance.timeOrigin);
    if (reload) await send('Page.reload', { ignoreCache: true });
    else {
      const { errorText } = await send('Page.navigate', { url: href });
      assert.ok(!errorText, errorText);
    }
    await waitFor((u, t) => document.readyState === 'complete' && performance.timeOrigin !== t &&
      location.href === u && isSecureContext, [href, before], 'secure document on expected host');
    const response = b.responses.findLast(r => r.url === href);
    assert.equal(response?.status, route === '/missing-ihateit-10g/' ? 404 : 200);
    assert.equal(response.securityState, 'secure');
    if (href === city) {
      const body = await send('Network.getResponseBody', { requestId: documentId });
      const bytes = Buffer.from(body.body, body.base64Encoded ? 'base64' : 'utf8');
      checkMarkup(bytes);
      result.sha256 = createHash('sha256').update(bytes).digest('hex');
    }
  }
  try {
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await test(b, result, visit);
    assert.ok(nav.length && !nav.includes('other'));
    for (const key of ['offsite', 'redirects', 'extraRequests']) assert.equal(result[key], 0, key);
    for (const key of ['exceptions', 'consoleErrors', 'networkErrors']) {
      result[key] = b[key].length;
      assert.equal(result[key], 0, key);
    }
    result.passed = true;
  } catch (error) {
    result.failure = { exceptions: b.exceptions.length, consoleErrors: b.consoleErrors.length,
      networkErrors: b.networkErrors.length };
    if (url === city) {
      result.failure.state = await evaluate(() => ({
        place: document.body?.dataset.place, classes: document.body?.className, hidden: document.hidden,
        focused: document.hasFocus(), selected: document.querySelector('nav [aria-pressed=true]')?.dataset.s,
        modal: !!document.querySelector('dialog[open]'), transition: document.getElementById('wipe')?.className,
        contextLost: document.getElementById('scene')?.getContext('webgl2')?.isContextLost()
      })).catch(() => null);
    }
    throw error;
  } finally {
    await b.close();
  }
}

async function checkBlog({ evaluate, waitFor }, result, visit) {
  result.pages = [];
  for (const [route, selector] of [
    ['/', 'main.rupture-home'], ['/archives/', 'main[data-article-archive]'],
    ['/2026/01/28/qt-01-first-project/', 'main.rupture-post'], ['/missing-ihateit-10g/', 'main.rupture-post']
  ]) {
    await visit(route);
    await waitFor(s => document.querySelector(s + ' h1')?.textContent.trim().length > 0, [selector], 'blog page content');
    assert.ok(await evaluate(() => !document.getElementById('world') && !document.querySelector('#localeToggle')));
    if (route.includes('missing')) assert.ok(await evaluate(() => document.body.innerText.includes('404')));
    result.pages.push(route);
  }
  console.log('Blog rendered', result.pages.length);
}

async function checkCity(b, result, visit) {
  const { send, evaluate, waitFor } = b;
  const press = (code, down) => {
    const key = code.replace(/^(Key|Digit)/, '').toLowerCase();
    const special = { Enter: 13, Escape: 27, Space: 32 }[code];
    return send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code,
      key: special ? code : key, windowsVirtualKeyCode: special || key.toUpperCase().charCodeAt(0) });
  };
  const key = async code => { await press(code, true); await press(code, false); };
  async function click(selector) {
    const { x, y } = await evaluate(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, selector);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    }
  }
  const enter = async reload => {
    await visit('/', reload);
    await send('Page.bringToFront');
    await waitFor(() => document.body.classList.contains('built') && document.body.dataset.place === '0'
      && [...document.querySelectorAll('#plates img')].filter(x => x.complete && x.naturalWidth).length === 3,
    [], 'initial sunset and embedded artwork');
    if (await evaluate(() => document.body.classList.contains('opening'))) await key('Enter');
    await waitFor(() => document.body.classList.contains('arrived'), [], 'finish intro');
    await delay(900);
    assert.ok(await evaluate(() => !!document.getElementById('scene').getContext('webgl2')));
  };
  const language = () => evaluate(() => document.documentElement.lang);
  const labels = () => evaluate(() => [...document.querySelectorAll('nav [data-s]')].map(n => n.textContent));
  const playing = () => waitFor(() => document.body.classList.contains('playing'), [], 'start playback');
  let context, sources = 0;
  b.on('WebAudio.contextCreated', e => { if (e.context.contextType === 'realtime') context = e.context.contextId; });
  b.on('WebAudio.audioNodeCreated', e => { if (/Oscillator|BufferSource/.test(e.node.nodeType)) sources++; });
  await send('WebAudio.enable');
  await enter(false);
  result.webgl2 = true;
  result.languages = [await language()];
  for (let i = 0; i < 2; i++) {
    const next = await language() === 'en' ? 'zh-CN' : 'en';
    await click('#localeToggle');
    await waitFor(l => document.documentElement.lang === l, [next], 'toggle language');
    assert.deepEqual(await labels(), next === 'en' ? ['After Sunset', 'Northern Snow', 'Back Alley'] :
      ['日落之后', '北境积雪', '楼间污巷']);
    result.languages.push(next);
    if (i === 0) {
      await enter(true);
      assert.equal(await language(), next);
    }
  }
  console.log('WebGL2, artwork, language and reload passed');
  assert.ok(await evaluate(() => !localStorage.getItem('ihateit_melodies_v1')));
  await key('KeyP');
  await playing();
  assert.ok(context, 'running WebAudio context');
  const clock = async () => (await send('WebAudio.getRealtimeData', { contextId: context })).realtimeData.currentTime;
  const start = await clock();
  await delay(1150);
  result.audioSeconds = Math.round((await clock() - start) * 100) / 100;
  assert.ok(result.audioSeconds > 0.5 && sources > 0, 'WebAudio processing');
  await key('KeyL');
  await waitFor(() => document.getElementById('heart').getAttribute('aria-pressed') === 'true'
    && JSON.parse(localStorage.ihateit_melodies_v1).filter(m => m.fav).length === 1, [], 'like');
  await key('KeyN');
  await waitFor(() => {
    const rows = JSON.parse(localStorage.ihateit_melodies_v1);
    return rows.length >= 2 && rows[0].id !== rows[1].id && !rows[0].fav && rows[1].fav;
  }, [], 'new generated melody');
  result.generated = true;
  const muteLabel = () => evaluate(() => document.getElementById('mute').getAttribute('aria-label'));
  const sound = await muteLabel();
  for (const muted of [true, false]) {
    await key('KeyM');
    assert.equal((await muteLabel()) !== sound, muted);
  }
  await key('KeyP');
  await waitFor(() => !document.body.classList.contains('playing'), [], 'pause');
  await key('KeyP');
  await playing();
  result.audioSources = sources;
  console.log('Audio clock, like, new melody, mute, pause and resume passed');
  await click('#world');
  await waitFor(() => document.pointerLockElement?.id === 'world' && document.body.classList.contains('looking'),
    [], 'native pointer lock');
  await key('Escape');
  await waitFor(() => !document.pointerLockElement && !document.body.classList.contains('looking'), [], 'release pointer');
  result.pointerLockAndEsc = true;
  await key('KeyH');
  await waitFor(() => getComputedStyle(document.querySelector('.hud')).visibility === 'hidden', [], 'hide player');
  const metres = () => evaluate(() => parseInt(document.querySelector('#distance').textContent, 10) || 0);
  result.walks = [];
  for (const place of [0, 1, 2, 0]) {
    if (result.walks.length) await key('Digit' + (place + 1));
    await waitFor(n => document.body.dataset.place === String(n) && !document.getElementById('wipe').classList.contains('smear')
      && document.querySelector('nav [aria-pressed=true]').dataset.s === String(n), [place], 'scene ' + place);
    const previous = await metres();
    await press('KeyW', true);
    try {
      await waitFor(v => parseInt(document.getElementById('distance').textContent, 10) > v, [previous], 'walk ' + place);
    } finally { await press('KeyW', false); }
    await delay(350);
    const distance = await metres();
    result.walks.push({ place, distance });
    console.log('Scene', place, 'metres', distance);
    if (result.walks.length <= 3) {
      await waitFor(() => ['.hud', '#toast', '#ghost'].every(s =>
        Number(getComputedStyle(document.querySelector(s)).opacity) === 0), [], 'unobstructed street view');
      const frame = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      fs.writeFileSync(path.join(run, 'scene-' + place + '.jpg'), Buffer.from(frame.data, 'base64'), { flag: 'wx' });
    }
  }
  await key('KeyH');
  await waitFor(() => !document.body.classList.contains('quiet'), [], 'show player');
  result.hideAndRestore = true;
  await enter(true);
  assert.equal(await language(), result.languages.at(-1));
  assert.ok(await evaluate(() => {
    const rows = JSON.parse(localStorage.ihateit_melodies_v1);
    return rows.length >= 2 && rows.filter(m => m.fav).length === 1;
  }));
  await click('#book');
  await waitFor(() => document.getElementById('library').open, [], 'book');
  await delay(320);
  await click('[data-tab="1"]');
  await waitFor(() => document.querySelectorAll('#entries .heart').length === 1 &&
    document.querySelector('#entries .heart').getAttribute('aria-pressed') === 'true', [], 'liked entry');
  await click('#entries button:not(.heart)');
  await playing();
  await waitFor(() => JSON.parse(localStorage.ihateit_melodies_v1).some(m => m.fav && m.count >= 2)
    && document.getElementById('heart').getAttribute('aria-pressed') === 'true', [], 'replay favorite');
  await key('KeyL');
  await waitFor(() => !JSON.parse(localStorage.ihateit_melodies_v1).some(m => m.fav), [], 'unlike');
  await key('KeyL');
  await waitFor(() => JSON.parse(localStorage.ihateit_melodies_v1).some(m => m.fav), [], 'like again');
  result.journalReloadReplayUnlikeRelike = true;
  assert.equal(await evaluate(() => location.href), city);
  assert.deepEqual(result.navigation, ['/', '/', '/']);
  console.log('Book, favorite replay and toggles passed');
}

async function main() {
  console.log(run);
  const checks = await Promise.allSettled([check(city, report.city, checkCity), check(blog, report.blog, checkBlog)]);
  for (const [i, result] of checks.entries()) {
    if (result.status === 'rejected') {
      const error = result.reason;
      console.error(i ? 'blog' : 'city', error.name, error.message.slice(0, 180),
        error.stack.split('\n').find(s => s.includes('live-browser.cjs'))?.trim());
      process.exitCode = 1;
    }
  }
  report.end = new Date().toISOString();
  fs.writeFileSync(path.join(run, 'browser.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
}
main().catch(error => { console.error(error.name); process.exitCode = 1; });
