const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');

const preview = process.argv.includes('--preview');
const fallbackOnly = process.argv.includes('--fallback');
const linksOnly = process.argv.includes('--links');
const introOnly = process.argv.includes('--intro');
const evidence = createEvidenceDirectory(process.argv[2]);
const site = path.resolve(__dirname, '../public');
const article = '/2026/01/28/qt-01-first-project/';
const pref = 'nobody-lab-ui';
const intent = 'nobody-lab-glass-passage-v2';
const introduced = 'nobody-lab-glass-aligned-v2';
const nav = name => `[data-optic-id="nav-${name}"]`;
const slice = `[data-scene-anchor="archive-slab"] h2 a[href="${article}"]`;

async function run() {
  const server = await serve([{ publicDir: site, prefix: '' }], { cacheControl: 'max-age=600' });
  const browser = await openChromium().catch(async error => { await server.close(); throw error; });
  const { send, on, evaluate, waitFor } = browser;
  const report = { browser: browser.version, startup: {}, transitions: [], measurements: [], lifecycle: {}, history: {}, performance: {} };
  const write = () => fs.writeFileSync(path.join(evidence, 'continuity.json'), JSON.stringify(report, null, 2));
  const expectPage = url => waitFor(url => location.pathname === url && window.opticalTest?.events &&
    !document.documentElement.hasAttribute('data-theme-pending'), [url], 'active Glass at ' + url);
  const field = () => waitFor(() => window.opticalTest?.environment?.snapshot(), [], 'painted field');
  const state = () => evaluate(() => {
    const { id, events } = window.opticalTest;
    const { current, stage, active, samples } = events.snapshot();
    return { id, path: location.pathname, scroll: scrollY, hash: location.hash, history: history.length,
      focus: document.activeElement?.tagName, wall: Date.now(), mono: current.clock.time - performance.timeOrigin,
      visible: document.visibilityState, referrer: document.referrer, navigation: performance.getEntriesByType('navigation')[0]?.type,
      origin: performance.timeOrigin, current, stage, active, samples, show: window.opticalPageShow };
  });
  const capture = async name => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(evidence, name + '.png'), Buffer.from(data, 'base64'));
  };
  const viewport = (width, height, mobile = false) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile
  });
  const media = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const visit = async url => { await send('Page.navigate', { url: server.origin + url }); await expectPage(url); };
  const metrics = () => evaluate(() => ({
    ...window.opticalPerf,
    network: performance.getEntriesByType('resource').filter(entry => new URL(entry.name).origin === location.origin)
      .map(entry => ({ path: new URL(entry.name).pathname, transfer: entry.transferSize, bytes: entry.encodedBodySize })),
    visible: document.visibilityState
  }));
  const coordinates = selector => evaluate(selector => {
    const node = document.querySelector(selector);
    node.scrollIntoView({ block: 'center', behavior: 'instant' });
    const rect = node.getBoundingClientRect();
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    return { x, y, hit: node.contains(document.elementFromPoint(x, y)) };
  }, selector);
  async function click(selector, options = {}) {
    const { x, y, hit } = await coordinates(selector);
    assert.ok(hit, 'Native pointer hits ' + selector);
    const { button = 'left', modifiers = 0, hold = 0 } = options;
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1, modifiers });
      if (hold && type === 'mousePressed') {
        await delay(hold);
        report.lifecycle.defocus = { current: await state(), field: await field() };
      }
    }
  }

  async function film(name, action) {
    const directory = path.join(evidence, name);
    fs.mkdirSync(directory);
    const frames = [];
    const off = on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      const file = String(frames.length).padStart(3, '0') + '.jpg';
      frames.push({ file, ...metadata });
      fs.writeFileSync(path.join(directory, file), Buffer.from(data, 'base64'));
      send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 1100, maxHeight: 820, everyNthFrame: 1 });
    let completed = false;
    try {
      const result = await action();
      completed = true;
      return result;
    }
    finally {
      await send('Page.stopScreencast');
      off();
      fs.writeFileSync(path.join(directory, 'frames.json'), JSON.stringify(frames, null, 2));
      if (completed) assert.ok(frames.length > 2, name + ' yielded live frames');
    }
  }

  async function phase() {
    const one = await state();
    if (one.stage) await capture('startup-' + one.stage);
    return one;
  }

  async function continuity(departure, arrival) {
    const start = departure.current;
    const end = arrival.world;
    assert.equal(end.id, start.id);
    assert.equal(end.version, start.version);
    const dt = end.clock.time - start.clock.time;
    assert.ok(dt >= 0 && dt < 4500, 'Native route arrived after ' + dt + ' ms');
    assert.ok(Math.abs(dt - (arrival.wall - departure.wall)) <= 100);
    const expectedPhase = (start.clock.phase + dt / 48000) % 1;
    const gap = Math.abs(expectedPhase - end.clock.phase);
    assert.ok(Math.min(gap, 1 - gap) <= 100 / 48000);
    const reference = await evaluate(async time => (await import('/glass/optics/world.js')).sampleWorld(time), end.clock.time);
    const compare = (expected, actual) => {
      if (typeof expected === 'number') assert.ok(Math.abs(expected - actual) <= .001);
      else if (expected && typeof expected === 'object') for (const key of Object.keys(expected)) compare(expected[key], actual[key]);
      else assert.equal(actual, expected);
    };
    compare(reference, end);
    return dt;
  }

  async function passage(name, url, family, action, { before } = {}) {
    let departure, end, elapsed, firstPaint;
    await film(name, async () => {
      await before?.();
      departure = await state();
      await action();
      await expectPage(url);
      firstPaint = await field();
      await waitFor(family => window.opticalTest.events.snapshot().samples.some(sample =>
        sample.name === 'passage-frame' && sample.side === 'arrival' && sample.family === family && sample.p >= .52), [family], name + ' optics');
      await capture(name);
      await delay(380);
      end = await state();
      const arrival = end.samples.findLast(sample => sample.name === 'arrival');
      assert.equal(arrival.family, family);
      elapsed = await continuity(departure, arrival);
      assert.equal(firstPaint.shared.id, departure.current.id);
      assert.ok(firstPaint.shared.clock.time >= arrival.world.clock.time);
      const sinceDeparture = firstPaint.shared.clock.time - departure.current.clock.time;
      const predicted = (departure.current.clock.phase + sinceDeparture / departure.current.period) % 1;
      const distance = Math.abs(predicted - firstPaint.shared.clock.phase);
      assert.ok(Math.min(distance, 1 - distance) <= 100 / 48000, 'First painted region retains the incoming phase');
      const optics = end.samples.filter(sample => sample.name === 'passage-frame' && sample.side === 'arrival' &&
        sample.family === family && sample.source === departure.path);
      assert.ok(optics.length >= 2, name + ' reached moving optical samples');
      assert.notDeepEqual(optics[0].pose, optics.at(-1).pose);
      assert.notDeepEqual(optics[0].hits, optics.at(-1).hits);
      assert.equal(end.path, url);
      assert.equal(end.focus, 'BODY', name + ' did not steal focus');
    });
    report.transitions.push({ name, departure, arrival: end, elapsed, paintedWorld: firstPaint.shared, performance: await metrics() });
    write();
  }

  async function fallbackCheck() {
    const fallback = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      Object.defineProperty(window, 'navigation', { value: undefined });
      Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('Test storage denial','SecurityError'); } });
    ` });
    await send('Page.reload');
    await expectPage('/');
    await passage('no-api-or-storage-fallback', '/about/', 'lens', () => click(nav('about')));
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: fallback.identifier });
  }

  async function checkNativeLinks() {
    await visit('/');
    await field();
    await waitFor(() => window.opticalTest.environment.snapshot().frames > 2, [], 'idle visibility baseline');
    await evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await delay(250);
    const before = await field();
    await delay(440);
    const stopped = await field();
    assert.equal(before.frames, stopped.frames);
    await evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await waitFor(count => window.opticalTest.environment.snapshot().frames > count, [stopped.frames], 'visibility handler resumes');
    report.lifecycle.visibility = { stopped: stopped.frames, resumed: (await field()).frames };

    const active = await state();
    const other = await browser.openTab();
    try {
      await other.send('Page.navigate', { url: server.origin + '/about/' });
      await other.waitFor(() => document.querySelector('#theme-root')?.dataset.activeTheme === 'glass' &&
        !document.documentElement.hasAttribute('data-theme-pending'), [], 'independent tab');
      const second = await other.evaluate(async () => {
        const { getGlassScene } = await import('/glass/theme.js');
        return getGlassScene(document.getElementById('theme-root')).events.snapshot();
      });
      assert.equal(second.samples.some(sample => sample.name === 'arrival'), false);
      const dt = second.current.clock.time - active.current.clock.time;
      const phase = (active.current.clock.phase + dt / active.current.period) % 1;
      assert.ok(Math.abs(phase - second.current.clock.phase) < .0021);
      assert.equal(active.current.id, second.current.id);
      report.history.independentTabs = { source: active.current, second };
    } finally { await other.close(); }
    await send('Page.bringToFront');

    const external = '.glass-footer a[href]';
    const differentOrigin = await serve([{ publicDir: site, prefix: '' }]);
    try {
      const url = differentOrigin.origin + '/about/';
      const liveLink = await evaluate((selector, url) => {
        const link = document.querySelector(selector);
        const data = { href: link.href, target: link.target, rel: link.rel };
        link.href = url;
        return data;
      }, external, url);
      assert.notEqual(new URL(liveLink.href).origin, server.origin);
      assert.equal(liveLink.target, '_blank');
      await click(external);
      let target;
      for (let i = 0; i < 35 && !target; i++) {
        const { targetInfos } = await send('Target.getTargets');
        target = targetInfos.find(entry => entry.url === url && entry.type === 'page');
        if (!target) await delay(60);
      }
      assert.ok(target, 'Native cross-origin link opened its target');
      await send('Target.closeTarget', { targetId: target.targetId });
      assert.equal((await state()).path, '/');
      report.history.external = { liveLink, testedWithOtherLoopbackOrigin: true };
    } finally { await differentOrigin.close(); }
    await send('Page.bringToFront');

    await evaluate(() => {
      const link = document.createElement('a');
      link.href = '/about/';
      link.download = 'navigation-verification.html';
      link.textContent = 'Download fixture';
      link.id = 'download-verification';
      document.querySelector('footer').append(link);
    });
    await send('Browser.setDownloadBehavior', { behavior: 'deny', eventsEnabled: true });
    const downloads = new Set();
    const handlers = ['Browser.downloadWillBegin', 'Page.downloadWillBegin'].map(name =>
      on(name, ({ guid }) => downloads.add(guid)));
    await click('#download-verification');
    await delay(250);
    handlers.forEach(remove => remove());
    assert.equal(downloads.size, 1);
    const unchanged = await state();
    assert.equal(unchanged.path, '/');
    assert.equal(unchanged.samples.some(sample => sample.name === 'defocus'), false);
    report.history.download = { downloadEvents: downloads.size, page: unchanged.path };
  }

  try {
    await viewport(1440, 900);
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.opticalPageShow = [];
      addEventListener('pageshow', event => opticalPageShow.push({ persisted:event.persisted, time:performance.now() }));
      const attach = new MutationObserver(() => {
        const root = document.getElementById('theme-root');
        if (root?.dataset.activeTheme !== 'glass' || document.documentElement.hasAttribute('data-theme-pending')) return;
        attach.disconnect();
        import('/glass/theme.js').then(module => { window.opticalTest = module.getGlassScene(root); });
      });
      attach.observe(document.documentElement || document, { subtree:true, attributes:true, childList:true });
      window.opticalPerf = { longTasks:[], events:[], paints:[], shifts:[] };
      for (const [type, key] of [['longtask','longTasks'], ['event','events'], ['largest-contentful-paint','paints'], ['layout-shift','shifts']]) {
        try { new PerformanceObserver(list => opticalPerf[key].push(...list.getEntries().map(entry => ({
          name:entry.name, start:entry.startTime, duration:entry.duration, target:entry.target?.tagName,
          interaction:entry.interactionId, source:entry.element?.tagName, value:entry.value, input:entry.hadRecentInput
        })))).observe({ type, buffered:true, durationThreshold:16 }); } catch {}
      }
    ` });
    await send('Page.navigate', { url: server.origin + '/about/' });
    await waitFor(() => document.querySelector('#theme-root')?.dataset.activeTheme === 'rupture' &&
      !document.documentElement.hasAttribute('data-theme-pending'), [], 'untouched default');
    assert.ok(browser.responses.every(response => !new URL(response.url).pathname.startsWith('/glass/')));
    await evaluate(key => localStorage.setItem(key, 'glass'), pref);
    if (fallbackOnly) { await visit('/'); await fallbackCheck(); return; }
    if (linksOnly) { await checkNativeLinks(); console.log('PASS native external and download links, tab isolation and visibility recovery'); return; }
    if (introOnly) {
      await visit('/');
      await field();
      await passage('navigation-during-first-entry', '/about/', 'lens', () => click(nav('about')));
      const stage = report.transitions[0].departure.stage;
      assert.ok(['field', 'placement', 'alignment'].includes(stage), 'Native link was activated before the world settled');
      console.log('PASS native link during first-entry stage', stage);
      return;
    }
    await send('Network.setCacheDisabled', { cacheDisabled: true });

    await film('startup-cold', async () => {
      await visit('/');
      const states = [];
      for (const stage of ['field', 'placement', 'alignment', 'stable']) {
        await waitFor(stage => window.opticalTest.events.snapshot().samples.some(entry => entry.name === stage), [stage], stage);
        states.push(await phase());
      }
      const completed = await state();
      assert.deepEqual(completed.samples.filter(x => ['field', 'placement', 'alignment', 'stable'].includes(x.name))
        .map(x => x.name), ['field', 'placement', 'alignment', 'stable']);
      report.startup.cold = { states, completed };
      await delay(170);
    });
    await send('Network.setCacheDisabled', { cacheDisabled: false });
    if (preview) {
      await passage('home-projects', '/projects/', 'prism', () => click(nav('projects')));
      await passage('projects-home', '/', 'prism', () => click(nav('home')));
      return;
    }
    await evaluate(key => sessionStorage.removeItem(key), introduced);
    await film('startup-warm', async () => {
      await send('Page.reload');
      await expectPage('/');
      await waitFor(() => window.opticalTest.events.snapshot().stage === 'stable', [], 'warm four stages');
      report.startup.warm = await state();
      await delay(170);
    });
    await media('reduce');
    await evaluate(key => sessionStorage.removeItem(key), introduced);
    await film('startup-reduced', async () => {
      await send('Page.reload');
      await expectPage('/');
      await field();
      await capture('reduced-startup');
      await delay(300);
      report.startup.reduced = await state();
      assert.equal(report.startup.reduced.stage, undefined);
      assert.equal(await evaluate(() => document.querySelector('[data-field-view]').closest('[data-optical-field]').dataset.fieldMode), 'static');
    });
    await media('no-preference');

    for (let i = 0; i < 3; i++) {
      if (i) await delay(2500);
      report.measurements.push(await state());
      await capture('field-phase-' + i);
    }
    assert.ok(report.measurements[2].current.clock.time - report.measurements[0].current.clock.time >= 5000);
    await passage('home-projects', '/projects/', 'prism', () => click(nav('projects'), { hold: 170 }));
    assert.ok(report.lifecycle.defocus.current.samples.some(sample => sample.name === 'defocus-preparation'));
    await passage('projects-archive', '/archives/', 'alignment', () => click(nav('archive')));
    await passage('archive-article', article, 'slab', () => click(slice), { before: () => coordinates(slice) });
    const quietStart = await field();
    await delay(6200);
    const quietEnd = await field();
    assert.equal(quietEnd.frames, quietStart.frames);
    report.lifecycle.quiet = { before: quietStart, after: quietEnd };
    const history = await send('Page.getNavigationHistory');
    await film('article-archive-history', async () => {
      await send('Page.navigateToHistoryEntry', { entryId: history.entries[history.currentIndex - 1].id });
      await expectPage('/archives/');
      await delay(660);
      const restored = await state();
      assert.ok(Math.abs(restored.scroll - report.transitions.at(-1).departure.scroll) <= 2);
      report.history.back = restored;
      assert.ok(restored.show.some(entry => entry.persisted), 'Chromium restored the archive from BFCache');
      await send('Page.navigateToHistoryEntry', { entryId: history.entries[history.currentIndex].id });
      await expectPage(article);
      await delay(600);
      report.history.forward = await state();
    });
    await passage('article-archive', '/archives/', 'slab', () => click('.reading-heading [data-optical-entry="archive"]'));
    assert.ok(report.transitions.at(-1).arrival.scroll > 100, 'Returning slab is the selected late article');
    await passage('archive-home', '/', 'prism', () => click(nav('home')));
    await passage('home-archive', '/archives/', 'prism', () => click(nav('archive')));
    await passage('archive-about', '/about/', 'alignment', () => click(nav('about')));
    await passage('about-home', '/', 'lens', () => click(nav('home')));
    await passage('home-about', '/about/', 'lens', () => click(nav('about')));
    await passage('about-projects', '/projects/', 'alignment', () => click(nav('projects')));
    await passage('projects-home', '/', 'prism', () => click(nav('home')));

    await film('click-through-arrival', async () => {
      await click(nav('projects'));
      await expectPage('/projects/');
      await waitFor(() => document.querySelector('[data-optical-passage="prism"]'), [], 'in-flight prism');
      await click('[data-project-toggle][data-category="solution"]');
      assert.equal(await evaluate(() => document.querySelector('[data-project-toggle][data-category="solution"]').getAttribute('aria-pressed')), 'true');
      await click(nav('about'));
      await expectPage('/about/');
      await waitFor(() => document.querySelector('[data-optical-passage="alignment"]'), [], 'replacement in-flight alignment');
      await media('reduce');
      await waitFor(() => !document.querySelector('[data-optical-passage]'), [], 'preference stops the live passage');
      report.lifecycle.reducedDuringPassage = await state();
      await media('no-preference');
      await delay(640);
      report.history.rapid = await state();
      report.performance.rapid = await metrics();
      assert.equal(await evaluate(() => document.querySelectorAll('[data-optical-passage]').length), 0);
    });

    await visit('/');
    await field();
    const tabBefore = new Set((await send('Target.getTargets')).targetInfos.map(target => target.targetId));
    for (const [link, settings, url] of [[nav('about'), { button: 'middle' }, '/about/'],
      [nav('archive'), { modifiers: 2 }, '/archives/']]) {
      await click(link, settings);
      let tab;
      for (let i = 0; i < 35 && !tab; i++) {
        const { targetInfos } = await send('Target.getTargets');
        tab = targetInfos.find(target => !tabBefore.has(target.targetId) && target.url === server.origin + url);
        if (!tab) await delay(60);
      }
      assert.ok(tab, 'Native independent tab ' + url);
      await send('Target.closeTarget', { targetId: tab.targetId });
      assert.equal(await evaluate(() => location.pathname), '/');
    }
    assert.equal((await state()).samples.some(sample => sample.name === 'defocus'), false);

    const paused = await film('pause-resume', async () => {
      await click('[data-field-controls] button');
      await delay(220);
      const before = await field();
      const world = await state();
      await delay(600);
      const stopped = await field();
      assert.equal(stopped.frames, before.frames);
      assert.ok((await state()).current.clock.time - world.current.clock.time >= 550);
      await click('[data-field-controls] button');
      const resumed = await waitFor(frames => {
        const snap = window.opticalTest.environment?.snapshot();
        return snap?.frames > frames && snap;
      }, [stopped.frames], 'field resumes');
      await delay(230);
      return { before, stopped, resumed };
    });
    report.lifecycle.paused = paused;
    await film('trim-and-caustic', async () => {
      const before = await field();
      const target = '[data-field-controls] input';
      await evaluate(target => document.querySelector(target).focus(), target);
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Home', code: 'Home', windowsVirtualKeyCode: 36 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Home', code: 'Home', windowsVirtualKeyCode: 36 });
      await delay(300);
      const moved = await field();
      assert.notDeepEqual(moved.angles, before.angles);
      report.lifecycle.optical = { before, moved, events: (await state()).samples };
    });
    await evaluate(() => {
      const footer = document.querySelector('.glass-footer');
      footer.style.minHeight = '120vh';
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await delay(550);
    const offscreen = await field();
    await delay(520);
    assert.equal((await field()).frames, offscreen.frames);
    await evaluate(() => window.scrollTo(0, 0));
    await waitFor(count => window.opticalTest.environment.snapshot().frames > count, [offscreen.frames], 'intersection resumes');
    report.lifecycle.offscreen = { stoppedAt: offscreen.frames, resumedAt: (await field()).frames };
    await fallbackCheck();

    await visit(article);
    const direct = await state();
    assert.equal(direct.samples.some(sample => sample.name === 'arrival'), false);
    await send('Page.reload');
    await expectPage(article);
    assert.equal((await state()).samples.some(sample => sample.name === 'arrival'), false);
    const anchor = await evaluate(() => document.querySelector('[data-prose] [id]').id);
    await send('Page.navigate', { url: server.origin + article + '#' + encodeURIComponent(anchor) });
    await waitFor(anchor => decodeURIComponent(location.hash.slice(1)) === anchor && !!document.getElementById(anchor), [anchor], 'native article anchor');
    report.lifecycle.deep = { direct, refreshed: await state(), anchor };

    await evaluate(key => sessionStorage.setItem(key, '{"version":1,"target":"/"}'), intent);
    await visit('/');
    assert.equal((await state()).samples.some(sample => sample.name === 'arrival'), false);
    await evaluate(target => document.querySelector(target).focus(), nav('about'));
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await expectPage('/about/');
    report.history.keyboard = await state();
    assert.equal(report.history.keyboard.focus, 'BODY');
    await send('Network.setBlockedURLs', { urls: ['*/glass/environment/passage.js'] });
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await click(nav('projects'));
    await expectPage('/projects/');
    await waitFor(() => !window.opticalTest.events.snapshot().active && !document.querySelector('[data-optical-passage]'), [], 'script failure opens native route');
    report.lifecycle.failedPassage = await state();
    await send('Network.setBlockedURLs', { urls: [] });
    await send('Network.setCacheDisabled', { cacheDisabled: false });

    await viewport(390, 844, true);
    await send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    const trace = [];
    const untrace = on('Tracing.dataCollected', ({ value }) => trace.push(...value));
    let complete;
    const traceFinished = new Promise(resolve => { complete = resolve; });
    const endTrace = on('Tracing.tracingComplete', complete);
    await send('Tracing.start', { categories: 'devtools.timeline,loading,blink.user_timing' });
    try {
      await film('mobile-cold', async () => {
        await visit('/');
        await field();
        await delay(2400);
        report.performance.mobile = await metrics();
        report.performance.mobileField = await field();
        await capture('mobile-cold');
      });
      await film('mobile-route-optics', async () => {
        const { x, y, hit } = await coordinates(nav('archive'));
        assert.ok(hit);
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expectPage('/archives/');
        await waitFor(() => window.opticalTest.events.snapshot().samples.some(event =>
          event.name === 'passage-end' && event.side === 'arrival'), [], 'cold mobile passage settles');
        report.performance.mobileRoute = { state: await state(), timings: await metrics() };
        assert.ok(report.performance.mobileRoute.state.samples.some(event => event.name === 'passage-frame'));
      });
    } finally {
      await send('Tracing.end');
      await Promise.race([traceFinished, delay(5000)]);
      endTrace();
      untrace();
      fs.writeFileSync(path.join(evidence, 'mobile-trace.json.gz'), gzipSync(JSON.stringify({ traceEvents: trace })));
    }
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await send('Network.setCacheDisabled', { cacheDisabled: false });

    await evaluate(key => localStorage.setItem(key, 'rupture'), pref);
    const start = browser.responses.length;
    await send('Page.reload');
    await waitFor(() => document.querySelector('#theme-root')?.dataset.activeTheme === 'rupture' &&
      !document.documentElement.hasAttribute('data-theme-pending'), [], 'preference returns to rupture');
    assert.ok(browser.responses.slice(start).every(response => !new URL(response.url).pathname.startsWith('/glass/')));
    report.lifecycle.ruptureRequests = browser.responses.slice(start).map(response => new URL(response.url).pathname);
    await evaluate(key => localStorage.setItem(key, 'glass'), pref);
    await visit('/');
    await field();
    await send('Page.setWebLifecycleState', { state: 'frozen' });
    await delay(410);
    await send('Page.setWebLifecycleState', { state: 'active' });
    await send('Page.bringToFront');
    report.lifecycle.freeze = await state();
    assert.equal(server.failures.length, 0);
    assert.equal(browser.exceptions.length, 0);
    console.log('PASS Glass absolute continuity, optical passages, native navigation and lifecycle');
  } catch (error) {
    report.failure = { error: String(error), state: await state().catch(() => null) };
    throw error;
  } finally {
    report.network = browser.responses.map(({ url, status, fromDiskCache }) => ({ path: new URL(url).pathname, status, fromDiskCache }));
    report.exceptions = browser.exceptions;
    report.networkErrors = browser.networkErrors;
    write();
    await browser.close();
    await server.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
