const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { JSDOM } = require('jsdom');
const { openChromium, serve } = require('./chromium.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');
const { buildFixture, singlePostPath } = require('./site-fixture.cjs');
const { faviconFiles, frameSizes } = require('../../art_resources/favicon-formats.cjs');

const publicDir = path.resolve(__dirname, '../public');
const [destination, baseline, legacy] = process.argv.slice(2).filter(arg => arg !== '--headless');
const headless = process.argv.includes('--headless');
assert.ok(destination && baseline, 'Supply a new evidence directory and a baseline build. Supply a pre-08 build as the third argument if the baseline already has the Rupture icons.');
const evidence = createEvidenceDirectory(destination);
const oldPublic = path.resolve(baseline);
const legacyPublic = legacy ? path.resolve(legacy) : oldPublic;
const active = 'nobody-lab';
const hidden = 'ERR_000 // NO OBSERVER';
const returning = 'OBSERVER DETECTED';
const firstPost = '/2026/01/28/qt-01-first-project/';
const iconPaths = new Set(faviconFiles.map(file => '/' + file.path));
const report = { checks: [], timelines: [], icons: {}, faults: [] };
const launch = ['--window-position=60,60', '--window-size=980,720'];

function record(id, fields = {}) {
  report.checks.push({ id, ...fields });
}

function head(route, directory = oldPublic) {
  const file = decodeURIComponent(route.slice(1)) + 'index.html';
  const previous = new JSDOM(fs.readFileSync(path.join(directory, file), 'utf8'));
  const { document } = previous.window;
  const title = document.title;
  const icons = [...document.querySelectorAll('link[rel="icon"]')].map(link => [
    link.getAttribute('href'), link.type, link.getAttribute('sizes')
  ]);
  previous.window.close();
  return { title, icons };
}

const legacyIcons = head('/', legacyPublic).icons;
assert.equal(legacyIcons.length, 1);
assert.match(legacyIcons[0][0], /^data:image\/svg\+xml/);

function ready(page, url, theme, after = 0) {
  return page.waitFor((url, theme, after) => location.href === url && performance.timeOrigin > after &&
    document.readyState === 'complete' && !document.documentElement.hasAttribute('data-theme-pending') &&
    document.getElementById('theme-root')?.dataset.activeTheme === theme, [url, theme, after], url + ' ready as ' + theme);
}

function state(page) {
  return page.evaluate(() => ({
    title: document.title, visibility: document.visibilityState, focus: document.hasFocus(),
    time: performance.now(), origin: performance.timeOrigin,
    heading: document.querySelector('#theme-root h1')?.textContent.trim(),
    icons: [...document.querySelectorAll('head link[rel="icon"]')].map(link => [
      link.getAttribute('href'), link.type, link.getAttribute('sizes')
    ]),
    metadata: ['meta[property="og:title"]', 'meta[name="twitter:title"]'].map(selector => document.querySelector(selector)?.content),
    assets: performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname)
  }));
}

async function watch(page) {
  await page.send('Page.enable');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.tabEvents = [];
    const noteTab = (event, persisted, trusted) => tabEvents.push({
      event, persisted, trusted, at: performance.now(), visible: document.visibilityState, title: document.title
    });
    document.addEventListener('visibilitychange', event => noteTab('visibilitychange', undefined, event.isTrusted));
    addEventListener('pagehide', event => noteTab('pagehide', event.persisted));
    addEventListener('pageshow', event => noteTab('pageshow', event.persisted));
    addEventListener('DOMContentLoaded', () => {
      const title = document.querySelector('title');
      if (title) new MutationObserver(() => noteTab('title')).observe(title, { childList: true, subtree: true, characterData: true });
    });
  ` });
}

function assertIcons(snapshot, prefix = '') {
  assert.deepEqual(snapshot.icons, faviconFiles.map(file => [prefix + '/' + file.path, file.type, file.sizes]));
}

async function verify(page, expectedTitle, original, options = {}) {
  const snapshot = await state(page);
  assert.equal(snapshot.title, expectedTitle, JSON.stringify(snapshot));
  assert.ok(snapshot.heading);
  assert.deepEqual(snapshot.metadata, [original.title, original.title]);
  if (options.glass) assert.deepEqual(snapshot.icons, legacyIcons);
  else assertIcons(snapshot, options.prefix);
  return snapshot;
}

function expectTitle(page, expected, visibility) {
  return page.waitFor((title, visibility) => document.title === title && document.visibilityState === visibility,
    [expected, visibility], expected + ' / ' + visibility);
}

async function checkRestore(page, original, label) {
  await expectTitle(page, returning, 'visible');
  await delay(2100);
  const during = await verify(page, returning, original);
  await expectTitle(page, active, 'visible');
  const events = await page.evaluate(() => tabEvents);
  const transition = events.findLast(event => event.event === 'visibilitychange' && event.trusted && event.visible === 'visible');
  assert.ok(transition, 'Expected a native visible event');
  const at = events.findLast(event => event.event === 'title' && event.title === active)?.at;
  const elapsed = at - transition.at;
  report.timelines.push({ label, elapsed, during: during.time - transition.at, events });
  assert.ok(elapsed >= 2995 && elapsed <= 4500, label + ' restoration time: ' + elapsed);
  await verify(page, active, original);
}

async function select(page, url, name) {
  const before = await state(page);
  const response = await page.send('Runtime.evaluate', {
    expression: 'nobodyLabTheme.set(' + JSON.stringify(name) + ')', returnByValue: true
  });
  assert.equal(response.result.value, true);
  await ready(page, url, name, before.origin);
}

async function testDecoding(page) {
  const formats = await page.evaluate(async (files, sizes) => {
    async function load(src) {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }
    const svg = await load('/rupture/assets/favicon.svg');
    const pixels = (image, size) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, size, size);
      return context.getImageData(0, 0, size, size).data;
    };
    const same = (left, right) => left.every((sample, index) => sample === right[index]);
    const http = [];
    let frames;
    for (const file of files) {
      const url = '/' + file.path;
      const response = await fetch(url);
      const image = await load(url);
      http.push({ url, mime: response.headers.get('content-type'), status: response.status,
        width: image.naturalWidth, height: image.naturalHeight,
        pixelMatch: file.pixels ? same(pixels(image, file.pixels), pixels(svg, file.pixels)) : null });
      if (file.format === 'ICO') {
        const buffer = await response.arrayBuffer();
        const bytes = new DataView(buffer);
        frames = [];
        for (const [index, size] of sizes.entries()) {
          const pos = 6 + 16 * index;
          const offset = bytes.getUint32(pos + 12, true);
          const length = bytes.getUint32(pos + 8, true);
          const uri = URL.createObjectURL(new Blob([buffer.slice(offset, offset + length)], { type: 'image/png' }));
          try {
            const frame = await load(uri);
            frames.push({ width: frame.naturalWidth, height: frame.naturalHeight,
              pixelMatch: same(pixels(frame, size), pixels(svg, size)) });
          } finally { URL.revokeObjectURL(uri); }
        }
      }
    }
    return { http, frames, dpr: devicePixelRatio };
  }, faviconFiles, frameSizes);
  assert.deepEqual(formats.http.map(({ status, mime }) => [status, mime]), faviconFiles.map(file => [200, file.type]));
  assert.ok(formats.http.every(file => file.width > 0 && file.height > 0 && file.pixelMatch !== false));
  assert.deepEqual(formats.frames, frameSizes.map(size => ({ width: size, height: size, pixelMatch: true })));
  return formats;
}

async function run() {
  const fixture = buildFixture(1, '/preview/blog', { genericPage: true });
  const site = { publicDir, prefix: '' };
  const requests = [];
  const server = await serve([fixture, site], { cacheControl: 'no-cache', onRequest: request => requests.push(request) });
  let browser;
  try {
    browser = await openChromium(launch, { headless });
    report.browser = browser.version;
    report.headless = headless;
    const { windowId } = headless ? {} : await browser.send('Browser.getWindowForTarget');
    if (!headless) await browser.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'maximized' } });
    await browser.send('Page.bringToFront');
    await watch(browser);
    const home = server.origin + '/';
    const article = server.origin + firstPost;
    const homeHead = head('/');
    const articleHead = head(firstPost);
    await browser.send('Page.navigate', { url: home });
    await ready(browser, home, 'rupture');
    const opening = await state(browser);
    if (opening.visibility === 'hidden') await browser.send('Page.bringToFront');
    await expectTitle(browser, active, 'visible');
    await verify(browser, active, homeHead);
    for (let attempts = 0; attempts < 30 && !requests.some(request => request.path === '/rupture/assets/favicon.svg'); attempts++) await delay(100);
    assert.ok(requests.some(request => request.path === '/rupture/assets/favicon.svg' && request.status === 200), 'Browser did not request the preferred SVG');
    report.icons.initial = requests.filter(request => iconPaths.has(request.path));
    const originalLoad = (await state(browser)).origin;
    await browser.send('Page.reload');
    await ready(browser, home, 'rupture', originalLoad);
    await verify(browser, active, homeHead);
    assert.equal(report.icons.initial[0]?.path, '/rupture/assets/favicon.svg');
    record('T01', { nativeFaviconRequests: report.icons.initial, openingVisibility: opening.visibility });

    const other = await browser.openTab({ background: true });
    await watch(other);
    await other.send('Page.navigate', { url: article });
    await ready(other, article, 'rupture');
    await expectTitle(other, hidden, 'hidden');
    await verify(other, hidden, articleHead);
    await verify(browser, active, homeHead);
    await other.send('Page.bringToFront');
    await expectTitle(browser, hidden, 'hidden');
    await expectTitle(other, returning, 'visible');
    await checkRestore(other, articleHead, 'background article first shown');
    await delay(200);
    const duringHidden = await verify(browser, hidden, homeHead);
    assert.equal(duringHidden.visibility, 'hidden');
    record('T02', { after: duringHidden.time, visibility: duringHidden.visibility });
    record('T06', { initiallyHidden: true, activeTabMaintained: true });

    await browser.send('Page.bringToFront');
    await checkRestore(browser, homeHead, 'home returning after tab switch');
    record('T03');

    await other.send('Page.bringToFront');
    await expectTitle(browser, hidden, 'hidden');
    await browser.send('Page.bringToFront');
    await expectTitle(browser, returning, 'visible');
    await delay(450);
    await other.send('Page.bringToFront');
    await expectTitle(browser, hidden, 'hidden');
    await delay(3100);
    await verify(browser, hidden, homeHead);
    record('T04', { crossPriorDeadline: true });
    await browser.send('Page.bringToFront');
    await expectTitle(browser, returning, 'visible');
    await delay(300);
    await other.send('Page.bringToFront');
    await expectTitle(browser, hidden, 'hidden');
    await delay(250);
    await browser.send('Page.bringToFront');
    await expectTitle(browser, returning, 'visible');
    await delay(200);
    await browser.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await checkRestore(browser, homeHead, 'rapid switches and duplicate visible notifications');
    record('T05');
    await other.close();

    await browser.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -10, y: -10 });
    await browser.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 3, y: 400, button: 'left', clickCount: 1 });
    await browser.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 3, y: 400, button: 'left', clickCount: 1 });
    await browser.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', windowsVirtualKeyCode: 9 });
    await verify(browser, active, homeHead);
    if (headless) {
      record('T07', { input: 'PASS', unfocusedWindow: 'NOT RUN in headless mode' });
      record('T08', { status: 'NOT RUN in headless mode' });
    } else {
      const window = await browser.openTab({ newWindow: true, left: 780, top: 120, width: 540, height: 480 });
      await window.send('Page.bringToFront');
      const unfocused = await verify(browser, active, homeHead);
      assert.equal(unfocused.visibility, 'visible');
      assert.equal(unfocused.focus, false);
      await window.close();
      await browser.send('Page.bringToFront');
      record('T07', { unfocusedVisible: true });

      await browser.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'minimized' } });
      await delay(500);
      const minimized = await state(browser);
      assert.equal(minimized.title, minimized.visibility === 'hidden' ? hidden : active);
      assertIcons(minimized);
      await browser.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
      await browser.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'maximized' } });
      await browser.send('Page.bringToFront');
      if (minimized.visibility === 'hidden') await checkRestore(browser, homeHead, 'window restore');
      else await verify(browser, active, homeHead);
      record('T08', { minimized: minimized.visibility, mobileAppSwitch: 'NOT RUN' });
    }

    const routes = fs.readdirSync(publicDir, { recursive: true }).filter(file => file.endsWith('index.html'))
      .map(file => '/' + file.replaceAll(path.sep, '/').replace(/index\.html$/, ''));
    for (const route of routes) {
      const url = server.origin + encodeURI(route);
      const before = (await state(browser)).origin;
      if (await browser.evaluate(() => location.href) === url) await browser.send('Page.reload');
      else await browser.send('Page.navigate', { url });
      await ready(browser, url, 'rupture', before);
      const current = await verify(browser, active, head(route));
      assert.ok(!current.assets.some(asset => asset.startsWith('/glass/')));
    }
    const historyUrl = home + '?tab-history=1';
    await browser.send('Page.navigate', { url: historyUrl });
    await ready(browser, historyUrl, 'rupture');
    const historyStart = (await state(browser)).origin;
    await browser.send('Page.navigate', { url: article });
    await ready(browser, article, 'rupture');
    const articleStart = (await state(browser)).origin;
    await browser.evaluate(() => history.back());
    await ready(browser, historyUrl, 'rupture');
    const restored = await state(browser);
    const back = await browser.evaluate(() => tabEvents.filter(item => item.event === 'pageshow'));
    assert.equal(back.at(-1)?.persisted, true, 'Expected real BFCache restoration on back');
    assert.equal(restored.origin, historyStart);
    if (restored.title === returning) await checkRestore(browser, homeHead, 'BFCache native return');
    else await verify(browser, active, homeHead);
    await browser.evaluate(() => history.forward());
    await ready(browser, article, 'rupture');
    const forwarded = await state(browser);
    const forward = await browser.evaluate(() => tabEvents.filter(item => item.event === 'pageshow'));
    assert.equal(forward.at(-1)?.persisted, true);
    assert.equal(forwarded.origin, articleStart);
    if (forwarded.title === returning) await checkRestore(browser, articleHead, 'BFCache forward');
    else await verify(browser, active, articleHead);
    record('T09', { routes, realBFCacheBack: back.at(-1), realBFCacheForward: forward.at(-1) });
    record('T12', { unchangedMetadataRoutes: routes.length });

    async function fault(label, { blocked, source, noScript, title = active, preference }) {
      const url = article + '?tab-fault=' + label;
      const start = browser.networkErrors.length;
      if (preference) await browser.evaluate(value => localStorage.setItem('nobody-lab-ui', value), preference);
      if (blocked) await browser.send('Network.setBlockedURLs', { urls: [blocked] });
      const script = source && await browser.send('Page.addScriptToEvaluateOnNewDocument', { source });
      if (noScript) await browser.send('Emulation.setScriptExecutionDisabled', { value: true });
      await browser.send('Page.navigate', { url });
      await ready(browser, url, 'rupture');
      const snapshot = await verify(browser, title, articleHead);
      report.faults.push({ case: label, ...snapshot, intercepted: browser.networkErrors.slice(start)
        .map(error => error.url && new URL(error.url).pathname) });
      if (blocked) await browser.send('Network.setBlockedURLs', { urls: [] });
      if (script) await browser.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: script.identifier });
      if (noScript) await browser.send('Emulation.setScriptExecutionDisabled', { value: false });
    }
    await fault('no-js', { noScript: true, title: articleHead.title });
    await fault('rupture-module-blocked', { blocked: '*/rupture/theme.js', title: articleHead.title });
    await fault('invalid-preference', { preference: 'invalid' });
    await fault('storage-denied', { source: 'Object.defineProperty(window, "localStorage", { get() { throw Error("denied"); } });' });
    record('T10');
    await browser.send('Page.navigate', { url: home });
    await ready(browser, home, 'rupture');

    for (const [label, blocked] of [['glass-css', '*/glass/theme.css'], ['glass-js', '*/glass/theme.js']]) {
      await fault(label, { blocked, preference: 'glass' });
    }
    await fault('glass-template', { preference: 'glass',
      source: 'addEventListener("DOMContentLoaded", () => document.getElementById("glass-template").remove());' });
    await browser.evaluate(() => localStorage.setItem('nobody-lab-ui', 'rupture'));
    await browser.send('Page.navigate', { url: article });
    await ready(browser, article, 'rupture');
    await select(browser, article, 'glass');
    let glassState = await verify(browser, articleHead.title, articleHead, { glass: true });
    assert.ok(!glassState.assets.includes('/rupture/tab-identity.js'));
    await browser.send('Page.reload');
    await ready(browser, article, 'glass', glassState.origin);
    await verify(browser, articleHead.title, articleHead, { glass: true });
    const cover = await browser.openTab();
    await cover.send('Page.bringToFront');
    await browser.waitFor(() => document.visibilityState === 'hidden', [], 'Glass background');
    await verify(browser, articleHead.title, articleHead, { glass: true });
    await browser.send('Page.bringToFront');
    await cover.close();
    await verify(browser, articleHead.title, articleHead, { glass: true });
    await browser.send('Page.navigate', { url: server.origin + '/about/' });
    await ready(browser, server.origin + '/about/', 'glass');
    await verify(browser, head('/about/').title, head('/about/'), { glass: true });
    await select(browser, server.origin + '/about/', 'rupture');
    await verify(browser, active, head('/about/'));
    record('T11', { consoleBothWays: true, visibilityPreservedStatic: true });

    const prefix = fixture.prefix;
    const nested = server.origin + prefix + singlePostPath;
    await browser.send('Page.navigate', { url: nested });
    await ready(browser, nested, 'rupture');
    const nestedTitle = '单篇测试文章 | nobody-lab';
    await verify(browser, active, { title: nestedTitle }, { prefix });
    await browser.send('Emulation.setScriptExecutionDisabled', { value: true });
    const nestedOrigin = (await state(browser)).origin;
    await browser.send('Page.reload');
    await ready(browser, nested, 'rupture', nestedOrigin);
    await verify(browser, nestedTitle, { title: nestedTitle }, { prefix });
    await browser.send('Emulation.setScriptExecutionDisabled', { value: false });
    await browser.send('Page.navigate', { url: home });
    await ready(browser, home, 'rupture');
    report.icons.decoded = await testDecoding(browser);
    await browser.send('Emulation.setDeviceMetricsOverride', { width: 440, height: 890, deviceScaleFactor: 2, mobile: false });
    report.icons.highDpi = await testDecoding(browser);
    record('T13', { subpath: prefix, resourceFormats: report.icons.decoded.http.length, icoFrames: report.icons.decoded.frames.length });
    await browser.close();
    browser = undefined;

    site.publicDir = legacyPublic;
    browser = await openChromium();
    await browser.send('Page.navigate', { url: home });
    await ready(browser, home, 'rupture');
    const oldState = await state(browser);
    assert.deepEqual(oldState.icons, legacyIcons);
    site.publicDir = publicDir;
    const upgradeStart = requests.length;
    await browser.send('Page.reload');
    await ready(browser, home, 'rupture', oldState.origin);
    const fresh = await verify(browser, active, homeHead);
    for (let attempts = 0; attempts < 30 && !requests.slice(upgradeStart).some(request => request.path === '/rupture/assets/favicon.svg'); attempts++) await delay(100);
    assert.ok(requests.slice(upgradeStart).some(request => request.path === '/rupture/assets/favicon.svg' && request.status === 200), 'Upgrade did not request the new SVG');
    await browser.send('Page.reload');
    await ready(browser, home, 'rupture', fresh.origin);
    await verify(browser, active, homeHead);
    record('T14', { oldIcon: 'purple data URI', upgradedIcon: '/rupture/assets/favicon.svg', sameBrowserProfile: true });
    assert.deepEqual(server.failures, []);
    report.icons.network = requests.filter(request => request.path.includes('/favicon'));
    report.local404s = server.failures;
    console.log('PASS actual Chromium tab switching, timing, controls, BFCache, fallback, and favicon decoding');
  } finally {
    fs.writeFileSync(path.join(evidence, 'tab-states.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    await browser?.close();
    await server.close();
    fixture.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
