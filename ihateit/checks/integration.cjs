'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('../../hexo-core/tests/chromium.cjs');
const { createEvidenceDirectory } = require('../../hexo-core/tests/evidence-directory.cjs');
const { sha, instrument } = require('./browser.cjs');
const { cityPath, checkCity } = require('../../hexo-core/tests/ihateit-page.cjs');

// Read-only observation points in a separate disposable copy. No seed, title,
// audio data or journal is exported. Navigation and capture use the real build.
function observe() {
  window.probe = {
    audioTime: () => ctx?.currentTime,
    motion: () => ({ x: avatar.x, z: avatar.z, yaw: avatar.yaw, height: avatar.y,
      crouch: avatar.crouch, fast: avatar.fast, held: held.size, view, changing }),
    playing: () => playing && !busy && ctx?.state === 'running',
    mark() {
      const melody = focus.m, phrase = live;
      this.changed = () => ({ melody: melody !== focus.m, phrase: phrase !== live });
    }
  };
}

async function main() {
  const canvas = process.argv.includes('--canvas');
  const run = createEvidenceDirectory(path.resolve(__dirname, '../../artifacts/runs/10E',
    'http-' + new Date().toISOString().replace(/[-:.]/g, '')));
  console.log(run);
  const publicDir = path.resolve(__dirname, '../../hexo-core/public');
  const page = path.join(publicDir, cityPath);
  const bytes = fs.readFileSync(page);
  checkCity(bytes);
  const copy = path.join(run, 'probe');
  fs.mkdirSync(copy);
  fs.writeFileSync(path.join(copy, 'index.html'), instrument(page, observe));
  const report = { start: new Date().toISOString(), canvas, sha256: sha(bytes), documents: [] };
  const web = await serve([{ publicDir: copy, prefix: '/probe' }, { publicDir, prefix: '' }],
    { onRequest: e => report.documents.push(e.path), cacheControl: 'no-store' });
  let browser;
  try {
    browser = await openChromium([canvas ? '--disable-webgl' : '--use-angle=d3d11', '--mute-audio'], { hardware: !canvas });
    const { evaluate, send, waitFor, on } = browser;
    report.version = browser.version;
    let external = 0;
    on('Network.requestWillBeSent', e => {
      if (/^https?:/.test(e.request.url) && new URL(e.request.url).origin !== web.origin) external++;
    });
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const press = (code, down) => send('Input.dispatchKeyEvent', {
      type: down ? 'keyDown' : 'keyUp', code, key: code,
      windowsVirtualKeyCode: { Escape: 27, Enter: 13, Space: 32 }[code] || 0
    });
    const key = async code => { await press(code, true); await press(code, false); };
    const click = async () => {
      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, x: 640, y: 360, button: 'left', clickCount: 1 });
      }
    };
    const enter = async (route, previous = 0) => {
      await waitFor((url, last) => location.href === url && performance.timeOrigin !== last &&
        document.readyState === 'complete' && document.body.classList.contains('built'), [web.origin + route, previous], 'load ' + route);
      assert.equal(await evaluate(() => document.body.dataset.place), '0');
      if (await evaluate(() => document.body.classList.contains('opening'))) await key('Enter');
      await waitFor(() => document.body.classList.contains('arrived'), [], 'intro');
    };
    const go = async route => {
      assert.ok(!(await send('Page.navigate', { url: web.origin + route })).errorText);
      await enter(route);
    };
    await go('/ihateit/');
    const first = await evaluate(() => performance.timeOrigin);
    await send('Page.reload', { ignoreCache: true });
    await enter('/ihateit/', first);
    await go('/ihateit/index.html');
    const history = await send('Page.getNavigationHistory');
    await send('Page.navigateToHistoryEntry', { entryId: history.entries[history.currentIndex - 1].id });
    await enter('/ihateit/');
    report.navigation = ['directory', 'reload', 'explicit index', 'back'];
    console.log('PASS navigation');
    await send('Page.bringToFront');
    await delay(850);
    for (const rejected of [false, true]) {
      if (rejected) await evaluate(() => {
        document.getElementById('world').requestPointerLock = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
      });
      await click();
      await waitFor(() => document.body.classList.contains('looking') &&
        +getComputedStyle(document.querySelector('.reticle')).opacity > .9, [], 'reticle');
      const lock = await evaluate(() => {
        const rect = document.querySelector('.reticle').getBoundingClientRect();
        return { native: document.pointerLockElement?.id === 'world',
          dx: rect.x + rect.width / 2 - innerWidth / 2, dy: rect.y + rect.height / 2 - innerHeight / 2 };
      });
      console.log('Capture', lock);
      assert.equal(lock.native, !rejected);
      assert.ok(Math.abs(lock.dx) <= 1 && Math.abs(lock.dy) <= 1);
      report[rejected ? 'denied' : 'granted'] = lock;
      await key('Escape');
      await waitFor(() => !document.pointerLockElement && !document.body.classList.contains('looking'), [], 'release mouse');
    }
    for (const id of ['replay', 'skip']) await evaluate(id => document.getElementById(id).click(), id);
    await waitFor(() => document.body.classList.contains('arrived'), [], 'replay and skip');
    await go('/probe/');
    const motion = () => evaluate(() => probe.motion());
    await key('KeyP');
    await waitFor(() => probe.playing(), [], 'audio');
    await key('KeyL');
    assert.equal(await evaluate(() => document.getElementById('heart').getAttribute('aria-pressed')), 'true');
    const mute = () => evaluate(() => document.getElementById('mute').getAttribute('aria-label'));
    const sound = await mute();
    await key('KeyM');
    assert.notEqual(await mute(), sound);
    await key('KeyM');
    assert.equal(await mute(), sound);
    for (const hidden of [true, false]) {
      await key('KeyH');
      assert.equal(await evaluate(() => document.body.classList.contains('quiet')), hidden);
    }
    for (const next of [false, true]) {
      await evaluate(() => probe.mark());
      if (next) await key('KeyN');
      else await evaluate(() => document.getElementById('again').click());
      await waitFor(() => probe.playing() && probe.changed().phrase, [], 'new phrase');
      assert.equal(await evaluate(() => probe.changed().melody), next);
      assert.equal((await motion()).view, 0);
    }
    await key('KeyP');
    await waitFor(() => !document.body.classList.contains('playing'), [], 'pause');
    await key('KeyP');
    await waitFor(() => probe.playing(), [], 'resume');
    await key('Space');
    await waitFor(() => probe.motion().height > .15, [], 'jump');
    await press('ShiftLeft', true);
    await waitFor(() => probe.motion().crouch > .9, [], 'crouch');
    await press('ShiftLeft', false);
    await press('KeyR', true);
    await press('KeyW', true);
    await waitFor(() => probe.motion().fast && probe.motion().z > 7, [], 'run');
    const tab = await browser.openTab();
    try {
      await tab.send('Page.bringToFront');
      await waitFor(() => document.hidden && !probe.motion().held, [], 'background key release');
    } finally {
      await tab.close();
    }
    await send('Page.bringToFront');
    await press('KeyW', false);
    await press('KeyR', false);
    const stopped = await motion();
    await delay(500);
    assert.equal((await motion()).z, stopped.z);
    for (const n of [1, 2, 0]) {
      await key('Digit' + (n + 1));
      await waitFor(n => probe.motion().view === n && !probe.motion().changing, [n], 'scene ' + n);
    }
    assert.equal((await motion()).z, stopped.z);
    report.input = ['replay', 'P/L/N/M/H', 'repeat', 'jump', 'crouch', 'run', 'background', 'position'];
    if (!canvas) {
      await press('KeyW', true);
      await waitFor(z => probe.motion().z > z + .5, [stopped.z], 'walking before context loss');
      const start = await evaluate(() => {
        window.loss = document.getElementById('scene').getContext('webgl2').getExtension('WEBGL_lose_context');
        window.loss.loseContext();
        return { time: performance.now(), audio: probe.audioTime() };
      });
      await waitFor(() => !document.body.classList.contains('built') && !probe.motion().held, [], 'context lost');
      const before = await motion();
      await press('KeyW', false);
      await evaluate(() => window.loss.restoreContext());
      await waitFor(() => document.body.classList.contains('built') && probe.playing(), [], 'context restored');
      const after = await motion();
      assert.equal(after.z, before.z);
      assert.equal(after.view, before.view);
      report.contextRecovery = await evaluate(start => ({
        elapsedMs: Math.round(performance.now() - start.time), audioSeconds: probe.audioTime() - start.audio
      }), start);
      assert.ok(report.contextRecovery.audioSeconds > 0);
      await press('KeyW', true);
      await waitFor(z => probe.motion().z > z + .5, [before.z], 'walking after context recovery');
      await press('KeyW', false);
    }
    report.end = new Date().toISOString();
    report.errors = { external, console: browser.consoleErrors.length, exceptions: browser.exceptions.length,
      network: browser.networkErrors.length, missing: web.failures.length };
    assert.ok(Object.values(report.errors).every(count => count === 0), JSON.stringify(report.errors));
    assert.ok(report.documents.every(name => ['/ihateit/', '/ihateit/index.html', '/probe/'].includes(name)));
    fs.writeFileSync(path.join(run, 'http.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('PASS', report);
  } finally {
    await browser?.close();
    await web.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
