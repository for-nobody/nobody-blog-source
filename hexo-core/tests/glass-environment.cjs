const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');

const evidence = path.resolve(process.argv[2] ?? '');
const roots = Object.fromEntries(['07D', '07E', '07F', '07G', '07G-A'].map(task =>
  [task, path.resolve(__dirname, '../../artifacts/runs', task) + path.sep]));
assert.ok(Object.values(roots).some(root => evidence.startsWith(root)), 'Choose a new 07D, 07E, 07F, 07G, or 07G-A evidence directory');
const releaseReview = evidence.startsWith(roots['07G']) || evidence.startsWith(roots['07G-A']);
const publicDir = path.resolve(__dirname, '../public');
const report = { screenshots: [], checks: {}, performance: [], warm: [] };
const p95 = numbers => [...numbers].sort((a, b) => a - b)[Math.ceil(numbers.length * .95) - 1];

async function run() {
  fs.mkdirSync(evidence);
  const web = await serve([{ prefix: '', publicDir }], { cacheControl: releaseReview ? 'public, max-age=600' : undefined });
  const browser = await openChromium().catch(async error => { await web.close(); throw error; });
  const { evaluate, send, waitFor } = browser;
  report.browser = browser.version;
  let navigation = 0;
  async function visit(page = '/') {
    await send('Page.navigate', { url: web.origin + page + '?environment=' + ++navigation });
    await waitFor(id => location.search === `?environment=${id}` && document.querySelector('main') &&
      !document.documentElement.hasAttribute('data-theme-pending') && document.readyState !== 'loading', [navigation], 'mounted document');
  }
  const mode = () => evaluate(() => document.querySelector('[data-optical-field]')?.dataset.fieldMode);
  const state = () => evaluate(() => window.environment.snapshot());
  const waitLive = () => waitFor(() => document.querySelector('[data-optical-field]')?.dataset.fieldMode === 'live', [], 'live field');
  const waitPortrait = () => waitFor(() => document.querySelector('[data-portrait-live]') !== null &&
    document.querySelector('[data-field-rim]').naturalWidth > 0, [], 'both source textures');
  const viewport = (width, height, deviceScaleFactor = 1, mobile = false) => send('Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor, mobile });
  const media = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const resources = () => evaluate(() => performance.getEntriesByType('resource').map(entry => ({
    path: new URL(entry.name).pathname, transfer: entry.transferSize, bytes: entry.encodedBodySize,
    initiator: entry.initiatorType, start: Math.round(entry.startTime), end: Math.round(entry.responseEnd)
  })));
  async function attach() {
    await evaluate(async () => {
      const { mountEnvironment } = await import('/glass/environment/runtime.js');
      window.environment = mountEnvironment(document.querySelector('[data-optical-field]'));
    });
  }
  async function capture(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = name + '.png';
    fs.writeFileSync(path.join(evidence, file), Buffer.from(data, 'base64'));
    report.screenshots.push(file);
    return data;
  }
  async function mouse({ x, y }, type = 'mouseMoved') { await send('Input.dispatchMouseEvent', { type, x, y, button: 'none' }); }
  async function key(name, code) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: code,
      ...(name === 'Enter' ? { text: '\r' } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code });
  }
  async function pixels(a, b, box) {
    return evaluate(async ([a, b, box]) => {
      async function extract(sample) {
        const image = new Image();
        image.src = 'data:image/png;base64,' + sample;
        await image.decode();
        const target = document.createElement('canvas');
        target.width = image.width;
        target.height = image.height;
        const context = target.getContext('2d');
        context.drawImage(image, 0, 0);
        return context.getImageData(...box).data;
      }
      const [one, two] = await Promise.all([extract(a), extract(b)]);
      let changed = 0;
      let saturated = 0;
      let bright = 0;
      for (let i = 0; i < one.length; i += 4) {
        const rgb = [one[i], one[i + 1], one[i + 2]];
        const delta = Math.max(...rgb.map((n, c) => Math.abs(n - two[i + c])));
        changed += delta >= 9 ? 1 : 0;
        saturated += Math.max(...rgb) - Math.min(...rgb) >= 76 ? 1 : 0;
        bright += rgb.reduce((sum, n) => sum + n) / 3 > 195 ? 1 : 0;
      }
      return { changed, saturated, bright, count: one.length / 4, box };
    }, [a, b, box]);
  }
  try {
    await send('Emulation.setScrollbarsHidden', { hidden: true });
    await viewport(1440, 900);
    await visit();
    assert.deepEqual((await resources()).filter(entry => entry.path.startsWith('/glass/')), []);
    await evaluate(() => localStorage.setItem('nobody-lab-ui', 'glass'));
    await visit();
    await waitLive();
    await waitPortrait();
    await attach();
    const desktop = await capture('desktop-live');
    const initial = await state();
    assert.equal(initial.renderThread, 'worker');
    await delay(720);
    const evolved = await state();
    assert.ok(evolved.frames > initial.frames && evolved.pose.angle !== initial.pose.angle);
    assert.equal(initial.materials.length, 8);

    // Pause the clock, then adjust the surviving native control using real key events.
    await evaluate(() => document.querySelector('[data-field-controls] button').focus());
    await key('Enter', 13);
    await waitFor(() => document.querySelector('[data-optical-field]').dataset.fieldMode === 'static', [], 'pause control');
    await evaluate(() => { document.querySelector('[data-field-controls] input').focus(); });
    await key('Home', 36);
    await delay(100);
    const linearA = await state();
    const chainA = await capture('linear-input-left');
    await key('End', 35);
    await delay(100);
    const linearB = await state();
    const chainB = await capture('linear-input-right');
    assert.equal(linearA.clock.phase, linearB.clock.phase);
    assert.equal(linearA.light.direction, linearB.light.direction);
    const shift = linearA.hits.flat().reduce((sum, hit) => sum + hit.y, 0) / linearA.hits.flat().length -
      linearB.hits.flat().reduce((sum, hit) => sum + hit.y, 0) / linearB.hits.flat().length;
    assert.ok(Number.isFinite(shift) && Math.abs(shift) > 9, JSON.stringify({ shift, linearA: linearA.hits, linearB: linearB.hits }));
    const chainPixels = await pixels(chainA, chainB, [155, 510, 700, 252]);
    assert.ok(chainPixels.changed > 1000, JSON.stringify(chainPixels));
    report.checks.linear = { shift, chainPixels, first: linearA, second: linearB };

    // Change only the area/key direction at the paused time. Then remove the incoming energy entirely.
    await evaluate(() => window.environment.setLighting({ angle: -.24 }));
    await delay(100);
    const cold = await state();
    const coldPicture = await capture('david-light-left');
    await evaluate(() => window.environment.setLighting({ angle: .30 }));
    await delay(100);
    const warm = await state();
    const warmPicture = await capture('david-light-right');
    await evaluate(() => window.environment.setLighting({ intensity: 0 }));
    await delay(100);
    const dark = await state();
    await capture('source-occluded');
    assert.ok(dark.materials.every(material => material.projected.every(band => band.energy === 0 && band.reflected === 0)));
    assert.ok(Math.abs(cold.secondary[3].ray[2].y - warm.secondary[3].ray[2].y) > 10);
    assert.ok(Math.abs(cold.materials[0].projected[3].y - warm.materials[0].projected[3].y) > 10);
    const bustPixels = await pixels(coldPicture, warmPicture, [840, 160, 350, 560]);
    const receiverPixels = await pixels(coldPicture, warmPicture, [1055, 670, 360, 214]);
    const brightness = await pixels(desktop, desktop, [0, 0, 1440, 900]);
    assert.ok(bustPixels.changed > 1500 && receiverPixels.changed > 550 && brightness.bright / brightness.count > .64 &&
      brightness.saturated > 4500, JSON.stringify({ bustPixels, receiverPixels, brightness }));
    report.checks.branch = { bustPixels, receiverPixels, brightness, cold, warm, dark };

    await evaluate(() => {
      window.environment.setLighting({ angle: 0, intensity: 1 });
      document.querySelector('[data-field-controls] button').click();
    });
    await waitLive();
    const beforeCoupler = await state();
    const ring = beforeCoupler.layers.find(layer => layer.id === 'coupler').pose;
    await mouse({ x: ring.x + 46, y: ring.y + 4 });
    await delay(450);
    const afterCoupler = await state();
    const ringAfter = afterCoupler.layers.find(layer => layer.id === 'coupler').pose;
    const couplerHit = [beforeCoupler, afterCoupler].map(sample => sample.secondary[3].ray[2]);
    assert.ok(ringAfter.x - ring.x > 2 && Math.abs(couplerHit[1].x - couplerHit[0].x) > 2);
    report.checks.coupler = { ring, ringAfter, couplerHit };
    const pointer = [];
    for (const target of ['face', 'crown', 'shoulder-right']) {
      const current = await state();
      const origin = current.materials.find(entry => entry.id === target).origin;
      await mouse({ x: origin.x, y: origin.y });
      await delay(180);
      const after = await state();
      assert.ok(after.materials.find(entry => entry.id === target).focus > .64);
      assert.ok(Math.hypot(after.motion.x, after.motion.y) <= 2.51);
      await capture('david-pointer-' + target);
      pointer.push({ target, after });
    }
    const poseIsolation = await evaluate(async time => {
      const { createField, homeRegion, solveField } = await import('/glass/environment/field.js');
      const { sculptureFrame, sculptureGeometry } = await import('/glass/environment/sculpture.js');
      const field = createField(homeRegion, 1440, 900, time);
      const frame = solveField(field, 0, time, .032, 0, { angle: 0, intensity: 1 }, true);
      const patches = sculptureGeometry();
      const pose = field.world.objects.get('bust').pose;
      const baseline = sculptureFrame(field, frame, patches);
      pose.angle += .043;
      pose.y += 7;
      const tilted = sculptureFrame(field, frame, patches);
      return tilted.map((patch, i) => ({ patch: patch.surface.id,
        distance: Math.hypot(patch.projected[3].x - baseline[i].projected[3].x, patch.projected[3].y - baseline[i].projected[3].y) }));
    }, initial.clock.time);
    assert.ok(poseIsolation.every(entry => entry.distance > .5), JSON.stringify(poseIsolation));
    await mouse({ x: 1230, y: 445 });
    await waitFor(() => window.environment.snapshot().motion.state === 'attraction', [], 'sculpture attraction');
    await delay(220);
    const approach = (await state()).motion;
    await mouse({ x: 1234, y: 445 });
    await delay(34);
    await mouse({ x: 1380, y: 445 });
    await waitFor(() => window.environment.snapshot().motion.state === 'retention', [], 'sculpture retention');
    await delay(130);
    const retention = (await state()).motion;
    assert.ok(retention.x > approach.x && Math.hypot(retention.x, retention.y) <= 2.51);
    report.checks.sculpture = { initial, evolved, pointer, poseIsolation, approach, retention };

    await evaluate(() => document.querySelector('#theme-root').setAttribute('data-art-off', ''));
    const beforeOff = (await state()).frames;
    await delay(230);
    assert.equal((await state()).frames, beforeOff);
    assert.equal(await evaluate(() => getComputedStyle(document.querySelector('[data-optical-field]')).display), 'none');
    assert.equal(await evaluate(() => document.querySelectorAll('nav [data-optic-view] canvas').length), 5);
    await capture('art-off');
    await evaluate(() => document.querySelector('#theme-root').removeAttribute('data-art-off'));
    await media('reduce');
    await waitFor(() => document.querySelector('[data-optical-field]').dataset.fieldMode === 'static', [], 'reduced-motion field');
    const stopped = await state();
    await mouse({ x: 1250, y: 350 });
    await delay(270);
    assert.equal((await state()).frames, stopped.frames);
    await capture('desktop-reduced');
    await media('no-preference');

    await evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const beforeHidden = (await state()).frames;
    await delay(250);
    assert.equal((await state()).frames, beforeHidden);
    await evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await waitFor(count => window.environment.snapshot().frames > count, [beforeHidden], 'hidden field resumes');
    const beforeContext = (await state()).frames;
    await evaluate(() => document.querySelector('[data-field-view]').dispatchEvent(new Event('contextlost', { cancelable: true })));
    assert.equal(await mode(), 'fallback');
    await capture('context-fallback');
    await evaluate(() => document.querySelector('[data-field-view]').dispatchEvent(new Event('contextrestored')));
    await waitLive();
    assert.ok((await state()).frames > beforeContext);

    await send('Network.setBlockedURLs', { urls: ['*/glass/assets/*.webp'] });
    await visit();
    await waitLive();
    await attach();
    const unavailable = await state();
    assert.equal(unavailable.materials.length, 0);
    assert.ok(unavailable.hits.flat().length >= 7);
    assert.equal(await evaluate(() => document.querySelectorAll('nav a').length), 4);
    await capture('assets-blocked');
    await send('Network.setBlockedURLs', { urls: [] });
    const { identifier: failCanvas } = await send('Page.addScriptToEvaluateOnNewDocument', { source:
      'HTMLCanvasElement.prototype.getContext = () => null;' });
    await visit();
    await waitFor(() => document.querySelector('[data-optical-field]').dataset.fieldMode === 'fallback' &&
      document.querySelector('[data-field-bust]').naturalWidth > 0, [], 'no-canvas picture fallback');
    assert.equal(await evaluate(() => document.querySelector('[data-field-controls]').hidden), true);
    await capture('no-canvas');
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: failCanvas });
    const { identifier: failWorker } = await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.OffscreenCanvas = undefined;' });
    await visit();
    await waitLive();
    await waitPortrait();
    await attach();
    const mainThread = await state();
    assert.equal(mainThread.renderThread, 'window');
    assert.ok(mainThread.materials.length === 8 && mainThread.hits.flat().length >= 7);
    await capture('no-worker');
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: failWorker });
    report.checks.fallbacks = { beforeOff, beforeHidden, context: 'restored', blocked: unavailable,
      noCanvas: 'static textures', noWorker: mainThread.renderThread };

    const { identifier: samples } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function () {
      window.fieldPerformance = { lcp: null, cls: 0, longTasks: [], shifts: [] };
      for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (type === 'largest-contentful-paint') {
              window.fieldPerformance.lcp = Math.round(entry.startTime);
              window.fieldPerformance.lcpElement = entry.element?.className || entry.element?.tagName || null;
              window.fieldPerformance.lcpUrl = entry.url ? new URL(entry.url).pathname : null;
            }
            if (type === 'layout-shift' && !entry.hadRecentInput) {
              window.fieldPerformance.cls += entry.value;
              window.fieldPerformance.shifts.push({ time: entry.startTime, value: entry.value,
                elements: entry.sources.map(source => source.node?.className || source.node?.nodeName) });
            }
            if (type === 'longtask') window.fieldPerformance.longTasks.push({ time: entry.startTime, duration: entry.duration });
          }
        }).observe({ type, buffered: true });
      }
    }.toString() + ')()' });
    for (const profile of ['desktop', 'mobile']) {
      const mobile = profile === 'mobile';
      await viewport(...(mobile ? [390, 844, 2, true] : [1440, 900, 1, false]));
      await send('Network.setCacheDisabled', { cacheDisabled: true });
      await send('Emulation.setCPUThrottlingRate', { rate: mobile ? 4 : 1 });
      await send('Network.emulateNetworkConditions', { offline: false, latency: mobile ? 150 : 0,
        downloadThroughput: mobile ? 200000 : -1, uploadThroughput: mobile ? 93750 : -1 });
      async function measure(sample) {
        await visit();
        await waitLive();
        await waitPortrait();
        const times = await evaluate(() => new Promise(resolve => {
          const samples = [];
          let last;
          function tick(now) {
            if (last !== undefined) samples.push(now - last);
            last = now;
            if (samples.length < 55) requestAnimationFrame(tick);
            else resolve(samples);
          }
          requestAnimationFrame(tick);
        }));
        const metrics = await evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          return { ...window.fieldPerformance, scrollWidth: document.documentElement.scrollWidth,
            width: document.documentElement.clientWidth, document: { path: new URL(nav.name).pathname,
              transfer: nav.transferSize, bytes: nav.encodedBodySize, start: nav.responseStart, end: nav.responseEnd } };
        });
        const requests = await resources();
        await attach();
        const rendering = await state();
        const art = requests.filter(entry => /\/glass\/(assets|environment|optics|components)\//.test(entry.path));
        const bytes = art.reduce((total, entry) => total + entry.transfer, 0);
        assert.equal(art.filter(entry => entry.path.endsWith('.webp')).length, 2);
        assert.ok(!requests.some(entry => entry.path.startsWith('/rupture/')));
        assert.ok((sample === 'warm' || bytes > 0) && bytes <= 1_000_000 && metrics.scrollWidth <= metrics.width + 1);
        return { profile, sample, ...metrics, frameP95: p95(times), frames: times, paintP95: p95(rendering.paintTime),
          artBytes: bytes, requests };
      }
      for (let sample = 0; sample < 3; sample++) report.performance.push(await measure(sample));
      await capture(profile + '-cold');
      if (releaseReview) {
        await send('Network.setCacheDisabled', { cacheDisabled: false });
        await visit();
        await waitPortrait();
        report.warm.push(await measure('warm'));
        await capture(profile + '-warm');
      }
    }
    for (const profile of ['desktop', 'mobile']) {
      const group = report.performance.filter(sample => sample.profile === profile);
      const median = group.map(sample => sample.lcp).sort((a, b) => a - b)[1];
      assert.ok(group.every(sample => sample.lcp > 0 && sample.cls <= .1), JSON.stringify(group));
      assert.ok(median <= 2500, `${profile} median LCP ${median}`);
    }
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: samples });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await media('reduce');
    report.checks.layouts = [];
    for (const bounds of [[320, 740], [844, 390], [768, 1024], [2560, 1440]]) {
      await viewport(...bounds, 1, bounds[0] < 1000);
      await visit();
      await waitPortrait();
      const observed = await evaluate(() => {
        const root = document.documentElement;
        const headline = document.querySelector('h1').getBoundingClientRect();
        const nav = [...document.querySelectorAll('nav a')].map(anchor => {
          const { x, y, width, height } = anchor.getBoundingClientRect();
          return { width, height, hit: document.elementFromPoint(x + width / 2, y + height / 2)?.closest('a') === anchor };
        });
        return { overflow: root.scrollWidth - root.clientWidth, heading: { left: headline.left, right: headline.right },
          width: root.clientWidth, nav };
      });
      assert.ok(observed.overflow <= 1 && observed.heading.left >= 0 && observed.heading.right <= observed.width + 1 &&
        observed.nav.length === 4 && observed.nav.every(link => link.height >= 44 && link.width >= 44 && link.hit), JSON.stringify(observed));
      await capture(`width-${bounds[0]}`);
      report.checks.layouts.push(observed);
    }
    await visit('/about/');
    const nonHome = (await resources()).map(entry => entry.path);
    assert.ok(!nonHome.some(route => /\/glass\/assets\/|\/environment\/(home\.css|runtime\.js|paint-worker\.js|typography\.js)/.test(route)));
    assert.deepEqual(web.failures, []);
    assert.deepEqual(browser.exceptions, []);
    console.log('PASS real homepage: linear and nonlinear transport, bust materials, layer composition, fallback and cold budgets');
  } finally {
    fs.writeFileSync(path.join(evidence, 'scene.json'), JSON.stringify({ ...report, network: browser.responses,
      failures: web.failures, exceptions: browser.exceptions }, null, 2));
    await browser.close();
    await web.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
