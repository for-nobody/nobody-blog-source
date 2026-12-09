const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium } = require('./chromium.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');

const fixture = path.join(__dirname, 'glass-prototype');
const files = new Map([
  ['/', 'index.html'], ['/index.html', 'index.html'], ['/quiet.html', 'index.html'],
  ...['world.js', 'materials.js', 'transport.js']
    .map(name => ['/shared/' + name, '../../themes/nobody-lab/source/glass/optics/' + name]),
  ...['prototype.css', 'calibration.svg', 'app.mjs', 'world.mjs', 'optics.mjs', 'render.mjs', 'render-probes.mjs']
    .map(name => ['/' + name, name])
]);
const types = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.mjs': 'text/javascript', '.js': 'text/javascript' };
const fixedTime = Date.UTC(2026, 0, 1);
const centers = { convex: [215, 249], prism: [414, 247], sphere: [634, 289], clear: [364, 465],
  tinted: [497, 465], frosted: [630, 465], screen: [872, 317] };
const fullNetwork = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
const mobileNetwork = { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 };

async function startServer() {
  const server = http.createServer((request, response) => {
    const route = new URL(request.url, 'http://127.0.0.1').pathname;
    const file = files.get(route);
    if (!file) return response.writeHead(route === '/favicon.ico' ? 204 : 404).end();
    response.setHeader('Content-Type', types[path.extname(file)] + '; charset=utf-8');
    response.setHeader('Cache-Control', 'public, max-age=600');
    response.end(fs.readFileSync(path.join(fixture, file)));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { origin: 'http://127.0.0.1:' + server.address().port,
    close() { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); } };
}

function percentile(values, percentile) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.ceil(sorted.length * percentile) - 1] : null;
}

async function run() {
  const preview = process.argv.includes('--preview');
  assert.ok(preview || process.env.GLASS_PROTOTYPE_EVIDENCE, 'Set GLASS_PROTOTYPE_EVIDENCE to a new evidence directory.');
  const web = await startServer();
  if (preview) {
    console.log(web.origin + '/index.html');
    return;
  }
  const evidence = createEvidenceDirectory(process.env.GLASS_PROTOTYPE_EVIDENCE);
  const save = (name, data) => fs.writeFileSync(path.join(evidence, name + '.json'), JSON.stringify(data, null, 2) + '\n');
  const screenshotDir = path.join(evidence, 'pages');
  fs.mkdirSync(screenshotDir);
  const browser = await openChromium(['--use-angle=swiftshader', '--enable-unsafe-swiftshader']).catch(async error => {
    await web.close();
    throw error;
  });
  const { evaluate, waitFor, send } = browser;
  const report = { browser: browser.version, results: {}, screenshots: [] };
  const bfcache = [];
  browser.on('Page.backForwardCacheNotUsed', event => bfcache.push(event.notRestoredExplanations));

  const inspect = () => evaluate(() => prototypeProbe.inspect());
  const check = async (name, test) => {
    try {
      report.results[name] = { status: 'PASS', data: await test() };
      console.log('PASS ' + name);
    } catch (error) {
      report.results[name] = { status: 'FAIL', message: String(error.stack ?? error) };
      console.error('FAIL ' + name, error);
    } finally {
      save('checks', report);
    }
  };

  async function viewport(width, height, mobile = false, deviceScaleFactor = mobile ? 2 : 1) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  }

  async function visit(route, script = true) {
    const url = web.origin + route;
    const previous = await evaluate(() => performance.timeOrigin);
    const navigation = await send('Page.navigate', { url });
    assert.ok(!navigation.errorText, navigation.errorText);
    await waitFor((url, previous, script) => location.href === url && performance.timeOrigin > previous &&
      document.readyState === 'complete' && (!script || globalThis.prototypeProbe?.inspect().optical), [url, previous, script], route);
  }

  async function configure(config) {
    const before = await evaluate(config => {
      const previous = prototypeProbe.inspect().loop.draws;
      prototypeProbe.configure(config);
      return previous;
    }, config);
    await waitFor(before => prototypeProbe.inspect().loop.draws > before, [before], 'optical redraw');
    return inspect();
  }

  async function capture(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(screenshotDir, name + '.png'), Buffer.from(data, 'base64'));
    report.screenshots.push('pages/' + name + '.png');
  }

  async function recordMotion() {
    await visit('/index.html?filmstrip');
    const directory = path.join(evidence, 'filmstrip');
    fs.mkdirSync(directory);
    const frames = [];
    const unlisten = browser.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      const file = String(frames.length).padStart(3, '0') + '.jpg';
      fs.writeFileSync(path.join(directory, file), Buffer.from(data, 'base64'));
      frames.push({ file: 'filmstrip/' + file, ...metadata });
      send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    try {
      await send('Page.startScreencast', { format: 'jpeg', quality: 83, maxWidth: 1040, maxHeight: 660, everyNthFrame: 2 });
      const start = await evaluate(() => { prototypeProbe.trace(true); return performance.timeOrigin; });
      for (const [offset, dwell] of [[-130, 95], [-77, 100], [-37, 300], [-72, 30], [-122, 380]]) {
        await move(215, 249 + offset);
        await delay(dwell);
      }
      const motion = await evaluate(() => prototypeProbe.trace(false));
      assert.ok(frames.length > 8 && motion.some(frame => frame.devices.convex.motion.state === 'retention'));
      save('motion-filmstrip', { timeOrigin: start, frames, motion });
      return { frames: frames.length, traceFrames: motion.length };
    } finally {
      await send('Page.stopScreencast');
      unlisten();
    }
  }

  async function point(x, y) {
    return evaluate((x, y) => {
      const bounds = document.querySelector('.scene').getBoundingClientRect();
      return { x: Math.round(bounds.left + x / 1000 * bounds.width), y: Math.round(bounds.top + y / 590 * bounds.height) };
    }, x, y);
  }

  async function move(x, y, buttons = 0) {
    const at = await point(x, y);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at, buttons });
  }

  async function click(selector) {
    const coordinates = await evaluate(selector => {
      const element = document.querySelector(selector);
      const bounds = element.getBoundingClientRect();
      return { x: Math.round(bounds.x + bounds.width / 2), y: Math.round(bounds.y + bounds.height / 2) };
    }, selector);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...coordinates, button: 'left', buttons: 1, clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...coordinates, button: 'left', buttons: 0, clickCount: 1 });
  }

  async function pixels(x, y, width, height) {
    return evaluate((x, y, width, height) => {
      const canvas = document.querySelector('canvas');
      const scale = canvas.width / 1000;
      const cols = Math.round(width * scale);
      const rows = Math.round(height * scale);
      const data = canvas.getContext('2d').getImageData(Math.round(x * scale), Math.round(y * scale), cols, rows).data;
      let edge = 0;
      let hash = 2166136261;
      for (let index = 0; index < data.length; index += 4) {
        hash = Math.imul(hash ^ data[index], 16777619);
        if (index % (cols * 4) >= 4) edge += Math.abs(data[index] - data[index - 4]);
      }
      return { hash: hash >>> 0, edge: edge / (cols * rows), cols, rows };
    }, x, y, width, height);
  }

  try {
    await viewport(1440, 900);
    await visit('/index.html');
    const automatic = await inspect();
    await delay(350);
    const evolved = await inspect();
    assert.notEqual(automatic.optical.light.direction, evolved.optical.light.direction);
    await capture('desktop-live');
    await check('world-and-optics', async () => {
      const a = await configure({ time: fixedTime, angle: 0, view: 0, intensity: 1, blocked: null, focal: 172 });
      await capture('chain-aligned');
      const clear = await pixels(328, 431, 68, 62);
      const displaced = await configure({ material: { id: 'clear', value: 'flint' }, pose: { id: 'clear', values: { angle: .30 } } });
      const refractory = await pixels(328, 431, 68, 62);
      assert.notEqual(clear.hash, refractory.hash);
      assert.notEqual(a.optical.surfaces.clear.displacement, displaced.optical.surfaces.clear.displacement);
      await capture('refraction-pose');
      const frosted = await configure({ material: { id: 'clear', value: 'frosted' }, pose: { id: 'clear', values: { angle: 0 } } });
      const diffusePixels = await pixels(328, 431, 68, 62);
      assert.ok(diffusePixels.edge < clear.edge * .70, JSON.stringify({ clear, diffusePixels }));
      assert.ok(frosted.optical.surfaces.clear.roughness > .5);
      await capture('diffusion-same-plate');
      const grazing = await configure({ material: { id: 'clear', value: 'clear' }, view: 1.57 });
      const reflected = await pixels(328, 431, 68, 62);
      assert.ok(grazing.optical.surfaces.clear.reflection > a.optical.surfaces.clear.reflection * 4);
      assert.notEqual(reflected.hash, clear.hash);
      await capture('fresnel-grazing');
      const originalCausticPixels = await pixels(855, 240, 35, 170);
      const tilted = await configure({ view: 0, angle: -.085 });
      const movedCausticPixels = await pixels(855, 240, 35, 170);
      await capture('chain-light-tilted');
      const fan = a.optical.dispersionFan.map(sample => sample.angle);
      assert.ok(fan.every((value, index) => index === 0 || value < fan[index - 1]));
      assert.ok(fan[0] - fan.at(-1) > .015);
      const tiltedFan = tilted.optical.dispersionFan.map(sample => sample.angle);
      assert.ok(Math.abs(tiltedFan[0] - fan[0]) > .06);
      assert.ok(a.optical.main.power > 1 && Math.abs(a.optical.main.bands[3].center - tilted.optical.main.bands[3].center) > 4);
      assert.notEqual(movedCausticPixels.hash, originalCausticPixels.hash);
      const moved = await configure({ angle: 0, pose: { id: 'giant', values: { y: 502, angle: .18 } } });
      assert.ok(Math.abs(a.optical.branch.power - moved.optical.branch.power) > .05);
      assert.deepEqual(moved.devices.find(item => item.id === 'bust').pose, a.devices.find(item => item.id === 'bust').pose);
      assert.ok(Object.keys(a.optical.parts).every(part => a.optical.parts[part].flux > 0));
      assert.ok(Object.keys(a.optical.parts).every(part => Math.abs(a.optical.parts[part].landing - tilted.optical.parts[part].landing) > 2));
      await capture('giant-and-bust');
      const blocked = await configure({ blocked: 'prism' });
      assert.equal(blocked.optical.main.power, 0);
      assert.ok(blocked.optical.branch.power > 0);
      await capture('prism-occluded');
      const focus = await evaluate(() => [172, -135].map(focal => prototypeProbe.measureFocus(focal, [0, 85, 172, 242])));
      assert.ok(focus[0][2].spread < .01 && focus[1][2].spread > 160);
      const divergent = await configure({ angle: 0, blocked: null, focal: -135 });
      assert.ok(divergent.optical.main.power < a.optical.main.power * .55);
      await capture('concave-in-chain');
      const optical = ({ optical }) => ({ ...optical, pointer: undefined });
      return { clock: [automatic.clock, evolved.clock], clear, refractory, diffusePixels, reflected, displaced: displaced.optical.surfaces.clear,
        originalCausticPixels, movedCausticPixels, a: optical(a), grazing: grazing.optical.surfaces.clear,
        tilted: optical(tilted), moved: optical(moved), blocked: optical(blocked), focus, divergent: optical(divergent) };
    });

    await check('pointer-lens', async () => {
      await visit('/index.html?pointer');
      await configure({ time: fixedTime, angle: 0, intensity: 1 });
      const samples = {};
      for (const id of ['clear', 'tinted', 'frosted', 'prism']) {
        await move(...centers[id]);
        await waitFor(id => prototypeProbe.inspect().optical.pointer.object === id, [id], id + ' pointer');
        const state = await inspect();
        samples[id] = state.optical.pointer;
        assert.ok(samples[id].strength > 0);
        await capture('pointer-' + id);
      }
      assert.ok(samples.clear.strength > samples.frosted.strength);
      assert.notDeepEqual(samples.clear.rays[0].rgb, samples.tinted.rays[0].rgb);
      const span = lens => Math.abs(lens.rays[0].from.y - lens.rays.at(-1).from.y);
      assert.ok(span(samples.prism) > span(samples.clear) * 2);
      const beforeDark = (await inspect()).pointer;
      const dark = await configure({ intensity: 0 });
      assert.equal(dark.optical.pointer.strength, 0);
      assert.equal(dark.optical.main.power, 0);
      assert.deepEqual([dark.pointer.x, dark.pointer.y], [beforeDark.x, beforeDark.y]);
      await capture('pointer-no-incident-light');
      await configure({ intensity: 1 });
      await move(810, 130);
      await waitFor(() => prototypeProbe.inspect().optical.pointer.strength === 0, [], 'blank scene');
      await visit('/quiet.html?pointer');
      await move(...centers.clear);
      await delay(70);
      const quiet = await inspect();
      assert.equal(quiet.region, 'quiet');
      assert.equal(quiet.optical.pointer.strength, 0);
      const selection = await evaluate(() => {
        const paragraph = document.querySelector('.reading p');
        const selection = getSelection();
        selection.selectAllChildren(paragraph);
        return selection.toString();
      });
      assert.ok(selection.length > 20);
      return { samples, dark: { pointer: dark.pointer, local: dark.optical.pointer }, quiet: { region: quiet.region, selection } };
    });

    await check('rigid-attraction', async () => {
      await visit('/index.html?rigid');
      await configure({ time: fixedTime, angle: 0, intensity: 1 });
      const results = [];
      for (const id of ['convex', 'prism', 'sphere', 'screen']) {
        const [x, y] = centers[id];
        const before = await inspect();
        const stable = id === 'screen' ? null : await evaluate(id => {
          const { x, y, width, height } = document.querySelector('[data-object="' + id + '"]').getBoundingClientRect();
          return [x, y, width, height];
        }, id);
        await evaluate(() => prototypeProbe.trace(true));
        for (const [offset, dwell] of [[-125, 50], [-81, 50], [-42, 290], [-74, 32], [-124, 250]]) {
          await move(x, y + offset);
          await delay(dwell);
        }
        const samples = await evaluate(() => prototypeProbe.trace(false));
        save('motion-' + id, samples);
        await delay(1400);
        const end = await inspect();
        const object = end.devices.find(device => device.id === id);
        const states = samples.flatMap(item => item.devices[id]?.motion.state ?? []);
        const retention = samples.filter(item => item.devices[id]?.motion.state === 'retention');
        const peak = Math.max(0, ...samples.map(item => Math.abs(item.devices[id]?.motion.y ?? 0)));
        const directed = retention.length ? retention[0].devices[id].motion.y - Math.min(...retention.map(item => item.devices[id].motion.y)) : 0;
        assert.ok(Math.abs(object.pose.y - y) < .65, JSON.stringify(object));
        if (stable) {
          assert.ok(states.includes('hover') && states.includes('retention') && states.includes('recovery'), [...new Set(states)].join(','));
          assert.ok(directed > .25, id + ' directed retention: ' + directed);
          assert.ok(peak <= object.config.limit && peak > 0);
          assert.ok(samples.some(sample => sample.local.object === id && sample.local.strength > 0));
          assert.ok(retention.some(sample => Math.abs(sample.receiver.bands[3].center - before.optical.main.bands[3].center) > .12 ||
            Math.abs(sample.receiver.power - before.optical.main.power) > .04), id + ' receiver change');
          assert.deepEqual(await evaluate(id => {
            const { x, y, width, height } = document.querySelector('[data-object="' + id + '"]').getBoundingClientRect();
            return [x, y, width, height];
          }, id), stable);
        } else assert.equal(peak, 0);
        results.push({ id, config: object.config, initial: before.devices.find(device => device.id === id).pose,
          recovered: object.pose, states: [...new Set(states)], directed, peak, sampleCount: samples.length, stable });
      }
      assert.ok(results[0].peak > results[1].peak && results[1].peak > results[2].peak);
      const at = await point(...centers.convex);
      await move(...centers.convex);
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: 'left', buttons: 1, clickCount: 1 });
      await delay(140);
      const press = (await inspect()).devices.find(device => device.id === 'convex');
      assert.equal(press.motion.state, 'press');
      assert.ok(press.pose.z < press.anchor.z);
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at, button: 'left', clickCount: 1 });
      assert.equal((await inspect()).selected, 'convex');
      for (const id of ['prism', 'sphere', 'convex', 'prism']) {
        await move(...centers[id]);
        await delay(23);
        assert.equal((await inspect()).primary, id);
      }
      const disabled = await configure({ disabled: { id: 'prism', value: true } });
      assert.ok(disabled.devices.find(device => device.id === 'prism').disabled);
      await waitFor(() => prototypeProbe.inspect().primary !== 'prism', [], 'disabled target drops attraction');
      await capture('stable-hit-targets');
      return { results, press, filmstrip: await recordMotion() };
    });

    await check('continuity-and-lifecycle', async () => {
      await visit('/index.html?history');
      await evaluate(() => document.querySelector('#direction').focus());
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await waitFor(() => prototypeProbe.inspect().settings.angle > 0, [], 'native range updates light');
      const origin = await inspect();
      await delay(650);
      await click('.intro a[href="/quiet.html"]');
      await waitFor(() => location.pathname === '/quiet.html' && globalThis.prototypeProbe?.inspect().optical, [], 'native link to quiet');
      const arrival = await inspect();
      assert.deepEqual(arrival.settings, origin.settings);
      const wrapped = (later, earlier) => (later - earlier + 1) % 1;
      assert.ok(Math.abs(wrapped(arrival.clock.phase, origin.clock.phase) - (arrival.clock.time - origin.clock.time) / 48000) < .001);
      const history = await send('Page.getNavigationHistory');
      await send('Page.navigateToHistoryEntry', { entryId: history.entries[history.currentIndex - 1].id });
      await waitFor(() => location.search === '?history' && globalThis.prototypeProbe?.inspect().optical, [], 'native back');
      await delay(130);
      const back = await inspect();
      assert.ok(back.pages.some(item => item.restored), JSON.stringify({ pages: back.pages, bfcache }));
      assert.ok(back.clock.time >= arrival.clock.time);
      const prior = await evaluate(() => performance.timeOrigin);
      await send('Page.reload');
      await waitFor(prior => performance.timeOrigin > prior && globalThis.prototypeProbe?.inspect().optical, [prior], 'refresh');
      const reload = await inspect();
      assert.ok(reload.clock.time > back.clock.time);
      const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', {
        source: 'Object.defineProperty(window,"sessionStorage",{get(){throw new Error("storage disabled")}})'
      });
      await visit('/quiet.html?denied');
      const denied = await inspect();
      await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      assert.equal(denied.settings.intensity, 1);
      assert.equal(denied.settings.angle, 0);
      assert.ok(denied.clock.time > reload.clock.time);
      await visit('/index.html?lifecycle');
      await click('#pause');
      await delay(90);
      const paused = await inspect();
      await delay(180);
      assert.equal((await inspect()).loop.draws, paused.loop.draws);
      await click('#pause');
      await waitFor(draws => prototypeProbe.inspect().loop.draws > draws + 2, [paused.loop.draws], 'resume draws');
      await viewport(1440, 460);
      await evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await waitFor(() => !prototypeProbe.inspect().visible, [], 'offscreen');
      const offscreen = await inspect();
      await delay(150);
      assert.equal((await inspect()).loop.draws, offscreen.loop.draws);
      await viewport(1440, 900);
      await evaluate(() => window.scrollTo(0, 0));
      await waitFor(() => prototypeProbe.inspect().visible, [], 'back onscreen');
      await send('Page.bringToFront');
      await move(...centers.convex);
      await click('[data-object="convex"]');
      await delay(80);
      const focusedBeforeSwitch = await evaluate(() => document.hasFocus());
      const second = await browser.openTab();
      await second.send('Page.bringToFront');
      await waitFor(() => document.hidden && !prototypeProbe.inspect().pointer.visible, [], 'background tab pauses');
      const hidden = await inspect();
      await delay(180);
      assert.equal((await inspect()).loop.draws, hidden.loop.draws);
      await second.close();
      await send('Page.bringToFront');
      await waitFor(draws => !document.hidden && prototypeProbe.inspect().loop.draws > draws + 1, [hidden.loop.draws], 'visible tab resumes');
      await move(...centers.convex);
      await waitFor(() => prototypeProbe.inspect().pointer.visible, [], 'pointer restored before blur probe');
      await evaluate(() => window.dispatchEvent(new FocusEvent('blur')));
      const blurProbe = await inspect();
      assert.ok(!blurProbe.pointer.visible && blurProbe.events.blurs > hidden.events.blurs);
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
      await waitFor(() => prototypeProbe.inspect().reduced, [], 'reduced motion');
      await move(...centers.convex);
      const reduced = await inspect();
      assert.equal(reduced.optical.pointer.strength, 0);
      assert.ok(reduced.devices.every(item => item.pose.x === item.anchor.x && item.pose.y === item.anchor.y));
      await evaluate(() => document.querySelector('[data-object="prism"]').focus());
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', windowsVirtualKeyCode: 13 });
      const key = await inspect();
      assert.equal(key.selected, 'prism');
      assert.ok(key.devices.find(item => item.id === 'prism').focus);
      await capture('reduced-keyboard');
      await viewport(390, 844, true);
      const positions = await point(...centers.convex);
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [positions] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const touch = await inspect();
      assert.equal(touch.selected, 'convex');
      assert.ok(!touch.pointer.visible && touch.optical.pointer.strength === 0);
      assert.ok(touch.events.resizes > 1 && touch.events.scrolls > 0);
      await capture('mobile-touch');
      await evaluate(() => { for (let i = 0; i < 3; i++) prototypeProbe.remount(); });
      await waitFor(() => prototypeProbe.inspect().loop.draws > 0, [], 'remounted');
      await click('[data-object="convex"]');
      const remounted = await inspect();
      assert.equal(remounted.events.clicks, 1);
      assert.equal(await evaluate(() => document.querySelectorAll('.target').length), 3);
      await evaluate(() => prototypeProbe.dispose());
      const disposed = await inspect();
      await delay(100);
      assert.equal((await inspect()).loop.draws, disposed.loop.draws);
      assert.equal(await evaluate(() => document.querySelectorAll('.target').length), 0);
      return { origin: origin.clock, arrival: arrival.clock, settings: arrival.settings, back: back.clock, pages: back.pages, reload: reload.clock,
        denied: denied.clock, bfcache, paused: paused.loop, offscreen: offscreen.loop, hidden: hidden.loop, reduced: reduced.loop,
        focusLoss: { focusedBeforeSwitch, observedWindowBlur: hidden.events.blurs, probe: blurProbe.events.blurs },
        focus: key.selected, touch: touch.selected, events: touch.events, remounted: remounted.events, disposed: disposed.loop };
    });

    await check('fallback-and-render-options', async () => {
      await viewport(1440, 900);
      await visit('/index.html?options');
      await evaluate(() => document.querySelector('canvas').dispatchEvent(new Event('contextlost', { cancelable: true })));
      const loss = await inspect();
      assert.ok(!loss.rendered && !loss.loop.pending);
      await capture('context-fallback');
      await evaluate(() => document.querySelector('canvas').dispatchEvent(new Event('contextrestored')));
      await waitFor(() => prototypeProbe.inspect().rendered && prototypeProbe.inspect().loop.restorations === 1, [], 'rebuild drawing surface');
      await evaluate(() => prototypeProbe.remount(true));
      assert.equal((await inspect()).rendered, false);
      assert.ok(await evaluate(() => !document.querySelector('.scene').hasAttribute('data-rendering') && document.querySelector('nav a[href="/quiet.html"]')));
      await send('Network.setBlockedURLs', { urls: ['*/calibration.svg'] });
      await visit('/index.html?image-fault');
      const blockedImage = browser.networkErrors.some(item => item.url?.endsWith('/calibration.svg')) ||
        browser.responses.some(item => item.url.endsWith('/calibration.svg') && item.status >= 400);
      assert.ok(blockedImage);
      assert.ok((await inspect()).optical.main.power > 0);
      await send('Network.setBlockedURLs', { urls: ['*/app.mjs'] });
      await visit('/index.html?script-fault', false);
      assert.ok(await evaluate(() => !window.prototypeProbe && document.querySelector('canvas').hidden &&
        document.querySelector('.fallback').getClientRects().length && document.querySelector('.reading a').href));
      await capture('module-fallback');
      await click('.intro a[href="/quiet.html"]');
      await waitFor(() => location.pathname === '/quiet.html', [], 'static native navigation');
      await send('Network.setBlockedURLs', { urls: [] });
      await visit('/index.html?render-options');
      const comparison = await evaluate(async () => (await import('/render-probes.mjs')).compareLocalRendering());
      assert.ok(comparison.absoluteError > 1);
      assert.ok(comparison.gpuStatus.supported && comparison.gpuStatus.loss && comparison.gpuStatus.return,
        JSON.stringify(comparison.gpuStatus));
      await capture('renderer-comparison');
      return { loss: loss.loop, blockedImage, comparison };
    });

    await check('performance', async () => {
      const runs = [];
      const eventObserver = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
        window.marks = [];
        for (const spec of [{ type: 'longtask' }, { type: 'event', durationThreshold: 16 }])
          new PerformanceObserver(list => marks.push(...list.getEntries().map(({name, duration, startTime}) =>
            ({type: spec.type, name, duration, startTime})))).observe({...spec, buffered:true});
      ` });
      const traceEvents = [];
      const stopTrace = browser.on('Tracing.dataCollected', ({ value }) => traceEvents.push(...value));
      const ended = new Promise(resolve => browser.on('Tracing.tracingComplete', resolve));
      await send('Tracing.start', { categories: 'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline.frame' });
      try {
        for (const profile of [
          { name: 'desktop', width: 1440, height: 900, mobile: false, cpu: 1, network: fullNetwork },
          { name: 'mobile', width: 390, height: 844, mobile: true, cpu: 4, network: mobileNetwork }
        ]) {
          await viewport(profile.width, profile.height, profile.mobile);
          await send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
          await send('Network.emulateNetworkConditions', profile.network);
          await send('Network.setCacheDisabled', { cacheDisabled: true });
          await visit('/index.html?perf=' + profile.name);
          const cold = await evaluate(() => ({
            navigation: performance.getEntriesByType('navigation').map(({ responseStart, domContentLoadedEventEnd, loadEventEnd, transferSize }) =>
              ({ responseStart, domContentLoadedEventEnd, loadEventEnd, transferSize }))[0],
            resources: performance.getEntriesByType('resource').map(({ name, transferSize, duration }) => ({ name: new URL(name).pathname, transferSize, duration })),
            firstRenderAt: prototypeProbe.inspect(true).frames[0]?.at
          }));
          assert.ok(cold.firstRenderAt > 0 && cold.resources.some(item => item.name === '/app.mjs' && item.transferSize > 0));
          await send('Network.setCacheDisabled', { cacheDisabled: false });
          const cases = [];
          for (const extra of [0, 24, 48]) {
            await evaluate(extra => prototypeProbe.scale(extra), extra);
            await configure({ clearFrames: true });
            await evaluate(() => { marks.length = 0; });
            await click('#occlude');
            await delay(80);
            await click('#occlude');
            await delay(1520);
            const measurement = await evaluate(() => {
              const { frames, backingBytes, optical, devices, quality } = prototypeProbe.inspect(true);
              return { frames, backingBytes, objects: devices.length, power: optical.main.power, quality,
                marks, heapBytes: performance.memory?.usedJSHeapSize ?? null };
            });
            const gaps = measurement.frames.map(frame => frame.interval).filter(Boolean);
            const cost = measurement.frames.map(frame => frame.total);
            const threshold = profile.mobile ? 44 : 24;
            cases.push({ extra, ...measurement, gapP50: percentile(gaps, .5), gapP95: percentile(gaps, .95),
              totalP50: percentile(cost, .5), totalP95: percentile(cost, .95), missedIntervals: gaps.filter(gap => gap > threshold).length, threshold });
            assert.ok(measurement.frames.length > 20 && measurement.power > 0);
          }
          const adaptive = [];
          if (profile.mobile) {
            await evaluate(() => prototypeProbe.scale(0));
            for (const quality of [1, .65]) {
              await configure({ time: fixedTime, angle: 0, quality, clearFrames: true });
              await delay(1200);
              const probe = await evaluate(() => {
                const state = prototypeProbe.inspect(true);
                return { frames: state.frames, main: state.optical.main, dispersion: state.optical.dispersionFan,
                  branch: state.optical.branch, segments: state.optical.segmentCount };
              });
              adaptive.push({ quality, ...probe, totalP95: percentile(probe.frames.map(frame => frame.total), .95) });
            }
            assert.deepEqual(adaptive[0].dispersion, adaptive[1].dispersion);
            assert.equal(adaptive[0].branch.power, adaptive[1].branch.power);
            assert.ok(Math.abs(adaptive[0].main.power - adaptive[1].main.power) / adaptive[0].main.power < .15);
            assert.ok(adaptive[1].frames.length < adaptive[0].frames.length && adaptive[1].segments < adaptive[0].segments);
          }
          save('performance-' + profile.name, { profile, cold, cases, adaptive });
          runs.push({ profile, cold, cases: cases.map(({ frames, ...data }) => ({ frames: frames.length, ...data })),
            adaptive: adaptive.map(({ frames, ...data }) => ({ frames: frames.length, ...data })) });
        }
      } finally {
        await send('Tracing.end');
        await ended;
        save('browser-trace', { traceEvents });
        await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: eventObserver.identifier });
        await send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await send('Network.emulateNetworkConditions', fullNetwork);
      }
      assert.ok(runs[0].cases[0].gapP95 < 35 && runs[1].cases[0].gapP95 < 58);
      return runs;
    });
    save('network', { responses: browser.responses.map(({ url, status }) => [url.replace(web.origin, ''), status]),
      failures: browser.networkErrors.map(({ url, error }) => [url?.replace(web.origin, ''), error]),
      exceptions: browser.exceptions, consoleErrors: browser.consoleErrors });
    assert.deepEqual(browser.responses.filter(response => response.status >= 400), []);
    assert.deepEqual(browser.exceptions, []);
    assert.deepEqual(Object.values(report.results).map(item => item.status), Array(6).fill('PASS'));
  } finally {
    await browser.close();
    await web.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
