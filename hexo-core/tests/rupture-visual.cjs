const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');
const { resolveEvidenceDirectory } = require('./evidence-directory.cjs');

const routes = { home: '/', about: '/about/', archive: '/archives/', article: '/2026/01/28/qt-01-first-project/', projects: '/projects/' };
const baseline = process.argv.includes('--baseline');
assert.ok(process.env.RUPTURE_EVIDENCE, 'Set RUPTURE_EVIDENCE to a dedicated acceptance run directory.');
const runPath = resolveEvidenceDirectory(process.env.RUPTURE_EVIDENCE);
const directory = path.resolve(runPath, 'rupture-visual');

async function run() {
  fs.mkdirSync(runPath, { recursive: true });
  fs.mkdirSync(directory);
  const web = await serve([{ publicDir: path.resolve(__dirname, '../public'), prefix: '' }], { cacheControl: 'public, max-age=600' });
  const browser = await openChromium().catch(async error => {
    await web.close();
    throw error;
  });
  const { send, evaluate, waitFor } = browser;
  const report = { browser: browser.version, baseline, snapshots: [], startup: [], interactions: [] };

  async function viewport(width, height, mobile, dpr = 1) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  }

  async function media(motion) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: motion }] });
  }

  async function startupScript(source) {
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source });
    return () => send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }

  async function visit(route, theme) {
    const old = await evaluate(() => performance.timeOrigin);
    const target = new URL(route, web.origin).href;
    const nav = await send('Page.navigate', { url: target });
    assert.ok(!nav.errorText, nav.errorText);
    await waitFor((old, theme, target) => location.href === target && performance.timeOrigin > old &&
      document.readyState === 'complete' && document.getElementById('theme-root')?.dataset.activeTheme === theme &&
      !document.documentElement.hasAttribute('data-theme-pending'), [old, theme, target], target + ' ' + theme);
  }

  async function screenshot(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(directory, name + '.png'), Buffer.from(data, 'base64'));
  }

  async function capturePages(theme, artOff) {
    const remove = await startupScript(`localStorage.setItem('nobody-lab-ui', ${JSON.stringify(theme)});
      if (${artOff}) document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = '#theme-root [data-background], #theme-root [data-rupture-ambient] { display:none!important } * { animation:none!important; transition:none!important }';
        document.head.append(style);
      }, { once: true });`);
    const requestStart = browser.responses.length;
    await send('Network.setBlockedURLs', { urls: artOff ? ['*/rupture/assets/*'] : ['*cdnjs.cloudflare.com/*'] });
    try {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        await viewport(width, height, width < 768);
        for (const [page, route] of Object.entries(routes)) {
          await visit(route, theme);
          if (page === 'projects') await evaluate(() => document.querySelector('[data-project-toggle][data-category="solution"]').click());
          const observed = await evaluate(async artOff => {
            await document.fonts.ready;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const root = document.querySelector('#theme-root');
            const heading = root.querySelector('h1');
            const main = root.querySelector('main');
            const navigation = root.querySelector('[aria-label="主导航"]');
            const data = el => {
              const box = el.getBoundingClientRect();
              const style = getComputedStyle(el);
              return [box.x, box.y, box.width, box.height, style.color, style.backgroundColor, style.fontSize, style.clipPath];
            };
            return { title: heading.textContent.replace(/\s+/g, '').trim(), main: data(main), heading: data(heading),
              navigation: [...navigation.querySelectorAll('a')].map(data), scroll: window.scrollY,
              links: [...main.querySelectorAll('a')].filter(link => !link.closest('[hidden],[inert]')).map(link => link.getAttribute('href')),
              artVisible: [...root.querySelectorAll('[data-background], [data-rupture-ambient]')].filter(el => getComputedStyle(el).display !== 'none').length,
              overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              requests: performance.getEntriesByType('resource').filter(entry => /\/rupture\/assets\//.test(entry.name) && entry.transferSize > 0).length,
              artOff };
          }, artOff);
          assert.ok(observed.title && observed.overflow <= 1 && observed.navigation.length === 4, JSON.stringify(observed));
          if (artOff) assert.equal(observed.artVisible + observed.requests, 0, page);
          const name = [theme, page, width, artOff ? 'art-off' : 'static'].join('-');
          await screenshot(name);
          report.snapshots.push({ theme, page, width, height, image: name + '.png', ...observed });
        }
      }
      if (artOff) assert.ok(!browser.responses.slice(requestStart).some(response => response.url.includes('/rupture/assets/')));
    } finally {
      await remove();
      await send('Network.setBlockedURLs', { urls: [] });
    }
  }

  async function filmstrip({ profile, width, height, cold, reduced, page = 'home', artOff = false }) {
    await viewport(width, height, width < 768, width < 768 ? 2 : 1);
    await media(reduced ? 'reduce' : 'no-preference');
    await send('Network.setCacheDisabled', { cacheDisabled: cold });
    if (cold) await send('Network.clearBrowserCache');
    const requestStart = browser.responses.length;
    if (artOff) await send('Network.setBlockedURLs', { urls: ['*/rupture/assets/*'] });
    const frames = [];
    const stop = browser.on('Page.screencastFrame', frame => {
      send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
      if (frames.length < 180) frames.push(frame);
    });
    const remove = await startupScript(`localStorage.setItem('nobody-lab-ui','rupture');
      if (${artOff}) document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = '#theme-root [data-background] { display:none!important }';
        document.head.append(style);
      }, { once: true });
      window.ruptureSamples = [];
      const measured = new Set();
      function frame(at) {
        const root = document.getElementById('theme-root');
        if (root && !root.inert && !document.documentElement.hasAttribute('data-theme-pending')) {
          const effects = document.getAnimations().filter(animation => animation.animationName?.startsWith('rupture-') &&
            !animation.animationName.startsWith('rupture-idle-')).map(animation => {
              const {duration,delay} = animation.effect.getTiming();
              return [animation.animationName, animation.playState, Math.round(animation.currentTime || 0), delay, duration];
            });
          const sample = {at:Math.round(at), effects};
          if (!measured.has('assembly') && effects.some(([name, state, time, start]) => name === 'rupture-assemble' && state === 'running' && time >= start)) {
            measured.add('assembly');
            sample.headingTransform = getComputedStyle(root.querySelector('h1')).transform;
          }
          ruptureSamples.push(sample);
        }
        if (at < 4400) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);`);
    await send('Page.startScreencast', { format: 'jpeg', quality: 76, maxWidth: 1000, maxHeight: 850, everyNthFrame: 1 });
    try {
      await visit(routes[page] + '?visual=' + profile, 'rupture');
      await delay(baseline && !reduced ? 2900 : 720);
      if (!baseline) await waitFor(() => document.querySelector('.rupture-shell').hasAttribute('data-motion-settled'), [], profile + ' cleanup');
      await screenshot(page + '-' + profile + '-settled');
      const { origin, samples, settled } = await evaluate(() => {
        const entry = document.querySelector('.rupture-entry');
        return { origin: performance.timeOrigin, samples: window.ruptureSamples,
          settled: { heading: getComputedStyle(document.querySelector('h1')).transform,
            entry: entry ? getComputedStyle(entry).display : null,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth } };
      });
      const output = path.join(directory, 'frames', profile);
      fs.mkdirSync(output, { recursive: true });
      const relativeFrames = [];
      for (const [index, frame] of frames.entries()) {
        const at = Math.round(frame.metadata.timestamp * 1000 - origin);
        if (at < 0) continue;
        const file = `${String(at).padStart(5, '0')}-${index}.jpg`;
        fs.writeFileSync(path.join(output, file), Buffer.from(frame.data, 'base64'));
        relativeFrames.push({ at, file: `frames/${profile}/${file}` });
      }
      const visibleAt = samples[0]?.at;
      assert.ok(relativeFrames.length && Number.isFinite(visibleAt), profile + ' first visible frames');
      if (!baseline) {
        assert.equal(settled.heading, 'none', profile + ' title alignment');
        assert.equal(settled.entry, page === 'article' ? null : 'none', profile + ' removes the overlay');
        assert.ok(settled.overflow <= 1, profile + ' viewport width');
      }
      if (!baseline && !reduced) {
        const phases = page === 'article' ? ['rupture-assemble'] : ['rupture-space-cut', 'rupture-assemble', 'rupture-signal-recover'];
        const activePhases = samples.map(({ effects }) => effects.filter(([, , elapsed, start, duration]) =>
          elapsed >= start && elapsed < start + duration).map(([name]) => name));
        for (const phase of phases) assert.ok(activePhases.some(active => active.includes(phase)), profile + ' ' + phase);
        const expectedEffects = page === 'article' ? phases : [...phases, 'rupture-open-seam'];
        if (page === 'home') expectedEffects.push('rupture-wordmark-cut');
        assert.ok(activePhases.flat().every(phase => expectedEffects.includes(phase)), profile + ' page-specific phases');
        if (page !== 'article') {
          assert.ok(activePhases.some(active => phases.every(phase => active.includes(phase))), profile + ' phases overlap');
          assert.ok(activePhases.some(active => active.includes('rupture-open-seam')), profile + ' a structural seam opens');
          assert.ok(samples.some(sample => sample.headingTransform && sample.headingTransform !== 'none'), profile + ' title moves during assembly');
        }
        if (page === 'home') {
          assert.ok(activePhases.some(active => active.includes('rupture-wordmark-cut') && active.includes('rupture-space-cut')),
            profile + ' the temporary white slices participate in the cut');
          assert.ok(activePhases.some(active => active.includes('rupture-wordmark-cut') && active.includes('rupture-signal-recover')),
            profile + ' the slices retreat during signal recovery');
          for (const [phase, start, finish] of [['rupture-space-cut', 0, 280], ['rupture-assemble', 70, 420], ['rupture-signal-recover', 160, 450]]) {
            const windows = samples.flatMap(sample => sample.effects.filter(([name]) => name === phase));
            assert.equal(Math.min(...windows.map(effect => effect[3])), start, profile + ' ' + phase + ' start');
            assert.equal(Math.max(...windows.map(effect => effect[3] + effect[4])), finish, profile + ' ' + phase + ' finish');
          }
        }
        assert.ok(samples.at(-1).effects.every(([, state]) => state !== 'running'), profile + ' finishes');
      }
      if (reduced) assert.ok(samples.every(({ effects }) => effects.length === 0));
      if (artOff) assert.ok(!browser.responses.slice(requestStart).some(response => response.url.includes('/rupture/assets/')));
      report.startup.push({ profile, page, width, height, cold, reduced, artOff, visibleAt, settled, samples, frames: relativeFrames });
    } finally {
      stop();
      await send('Page.stopScreencast');
      await remove();
      await send('Network.setCacheDisabled', { cacheDisabled: false });
      if (artOff) await send('Network.setBlockedURLs', { urls: [] });
    }
  }

  async function testInteractions() {
    await viewport(1440, 900, false);
    await media('no-preference');
    const remove = await startupScript(`localStorage.setItem('nobody-lab-ui','rupture');
      window.ruptureInteraction = [];
      new PerformanceObserver(list => ruptureInteraction.push(...list.getEntries().map(entry => ({
        type: entry.entryType, name: entry.name, duration: Math.round(entry.duration), interaction: entry.interactionId || 0
      })))).observe({ type: 'event', durationThreshold: 16 });
      new PerformanceObserver(list => ruptureInteraction.push(...list.getEntries().map(entry => ({
        type: entry.entryType, name: entry.name, duration: Math.round(entry.duration)
      })))).observe({ type: 'longtask' });
      window.addEventListener('pageshow', event => { window.ruptureRestored = event.persisted });`);
    async function mousePoint(selector) {
      return evaluate(selector => {
        const element = document.querySelector(selector);
        element.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        const rect = element.getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      }, selector);
    }
    async function press(point) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
    }
    try {
      // Stop the native navigation after observing the real click, so the response can be sampled.
      await visit('/?visual=active-click', 'rupture');
      const click = await evaluate(() => {
        const link = document.querySelector('.rupture-actions a');
        const rect = link.getBoundingClientRect();
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        window.actualRoute = null;
        link.addEventListener('click', event => {
          event.preventDefault();
          actualRoute = new URL(link.href).pathname;
        }, { once: true });
        return { x, y, width: rect.width, height: rect.height, at: Math.round(performance.now()),
          hit: document.elementFromPoint(x, y)?.closest('a') === link,
          cadence: document.getAnimations().filter(effect => effect.playState === 'running').map(effect => effect.animationName) };
      });
      assert.ok(click.hit && click.width >= 44 && click.height >= 44 && click.cadence.includes('rupture-space-cut'), JSON.stringify(click));
      const point = { x: click.x, y: click.y };
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
      await delay(170);
      const hover = await browser.evaluate(() => {
        const style = getComputedStyle(document.querySelector('.rupture-actions a'), '::before');
        return [style.backgroundColor, style.clipPath];
      });
      assert.equal(hover[0], 'rgb(0, 255, 136)');
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
      await delay(225);
      const active = await evaluate(() => {
        const link = document.querySelector('.rupture-actions a');
        const style = getComputedStyle(link, '::before');
        const { x, y, width, height } = link.getBoundingClientRect();
        return { background: style.backgroundColor, clip: style.clipPath, transform: style.transform,
          signalOpacity: Number(getComputedStyle(document.querySelector('.rupture-signal')).opacity),
          entranceSettled: document.querySelector('.rupture-shell').hasAttribute('data-motion-settled'),
          x: x + width / 2, y: y + height / 2 };
      });
      assert.equal(active.background, 'rgb(255, 72, 0)');
      assert.ok(active.entranceSettled && active.clip !== hover[1] && active.transform !== 'none' && active.signalOpacity > .5);
      assert.deepEqual([active.x, active.y], [click.x, click.y]);
      await screenshot('home-pressed');
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
      await waitFor(() => window.actualRoute === '/archives/', [], 'working CTA while signal is in motion');
      await delay(180);
      const timing = await evaluate(() => window.ruptureInteraction.filter(entry => entry.type === 'longtask' || entry.interaction));
      report.interactions.push({ mode: 'hover-and-press', click, hover, active, timing });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...point });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...point });
      await waitFor(() => location.pathname === '/archives/', [], 'native CTA navigation');

      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      await visit('/about/?visual=return-to-home', 'rupture');
      await press(await mousePoint('.rupture-navigation a[href="/"]'));
      await waitFor(() => location.pathname === '/' && document.getAnimations().some(animation =>
        animation.animationName === 'rupture-wordmark-cut' && animation.playState === 'running'), [], 'wordmark entrance after navigation');
      await waitFor(() => document.querySelector('.rupture-shell').hasAttribute('data-motion-settled'), [], 'natural title settles');
      const button = await mousePoint('[data-replay-entrance]');
      await press(button);
      await waitFor(() => document.getAnimations().filter(animation => animation.animationName === 'rupture-wordmark-cut' &&
        animation.playState === 'running').length === 3, [], 'three title slices on replay');
      await press(button);
      await waitFor(() => document.getAnimations().some(animation => animation.animationName === 'rupture-wordmark-cut' &&
        animation.playState === 'running' && animation.currentTime < 125), [], 'active replay restarts the clock');
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', windowsVirtualKeyCode: 9 });
      const restingWordmark = await evaluate(() => {
        const heading = document.querySelector('.rupture-wordmark');
        return { color: getComputedStyle(heading).color, background: getComputedStyle(heading).backgroundColor,
          slices: getComputedStyle(heading.querySelector('.rupture-wordmark-slices')).display,
          activeCuts: document.getAnimations().filter(animation => animation.animationName === 'rupture-wordmark-cut').length };
      });
      assert.deepEqual(restingWordmark, { color: 'rgb(242, 242, 240)', background: 'rgba(0, 0, 0, 0)', slices: 'none', activeCuts: 0 });
      report.interactions.push({ mode: 'wordmark-replay', navigation: true, restarted: true, keyboardSettles: true, ...restingWordmark });

      await visit('/?visual=button-timing', 'rupture');
      await delay(500);
      const secondarySelector = '.rupture-button-secondary';
      const buttonFace = () => evaluate(selector => {
        const style = getComputedStyle(document.querySelector(selector), '::before');
        return { color: style.backgroundColor, clip: style.clipPath, duration: style.transitionDuration };
      }, secondarySelector);
      const defaultFace = await buttonFace();
      const secondaryPoint = await mousePoint(secondarySelector);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...secondaryPoint });
      await waitFor(selector => getComputedStyle(document.querySelector(selector), '::before').backgroundColor === 'rgb(0, 255, 136)',
        [secondarySelector], 'green fill on the secondary button');
      const greenFace = await buttonFace();
      assert.notEqual(greenFace.color, defaultFace.color);
      assert.ok(greenFace.duration.split(', ').every(duration => duration === '0.12s'));
      await screenshot('home-hover');
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      await waitFor((selector, previous) => {
        const style = getComputedStyle(document.querySelector(selector), '::before');
        return style.backgroundColor === previous.color && style.clipPath === previous.clip;
      }, [secondarySelector, defaultFace], 'secondary button returns to its default face');
      const returned = await buttonFace();
      assert.deepEqual(returned, defaultFace);
      assert.equal(returned.duration, '0.15s, 0.15s, 0.15s');
      report.interactions.push({ mode: 'button-fill-and-return', defaultFace, greenFace, returned });

      await visit('/?visual=ambient', 'rupture');
      const ambient = () => evaluate(() => {
        const horizon = getComputedStyle(document.querySelector('.rupture-horizon'), '::after');
        const signal = getComputedStyle(document.querySelector('.rupture-signal'));
        return { at: Math.round(performance.now()), sun: Number(horizon.opacity), rgb: signal.translate };
      });
      const still = await ambient();
      assert.equal(still.sun, 0);
      assert.equal(still.rgb, 'none');
      await delay(500);
      await screenshot('home-ambient-still');
      await waitFor(() => Number(getComputedStyle(document.querySelector('.rupture-horizon'), '::after').opacity) > .32,
        [], 'natural sun mask');
      const sun = await ambient();
      await screenshot('home-ambient-sun');
      await waitFor(() => parseFloat(getComputedStyle(document.querySelector('.rupture-signal')).translate) > 5,
        [], 'natural RGB offset');
      const rgb = await ambient();
      await screenshot('home-ambient-rgb');
      assert.equal(rgb.sun, 0);
      await waitFor(() => getComputedStyle(document.querySelector('.rupture-signal')).translate === 'none', [], 'natural RGB recovery');
      report.interactions.push({ mode: 'ambient', still, sun, rgb, recovered: await ambient() });

      await visit('/?visual=lifecycle', 'rupture');
      const secondary = await browser.openTab();
      try {
        await secondary.send('Page.bringToFront');
        await waitFor(() => document.hidden && document.documentElement.hasAttribute('data-inactive'), [], 'background tab');
        const sample = () => evaluate(() => {
          const animation = document.getAnimations().find(item => item.animationName === 'rupture-idle-grid');
          return [animation?.playState, animation?.currentTime];
        });
        await delay(120);
        const paused = await sample();
        await delay(180);
        const later = await sample();
        assert.equal(paused[0], 'paused');
        assert.deepEqual(later, paused);
        await send('Page.bringToFront');
        await waitFor(() => !document.hidden && !document.documentElement.hasAttribute('data-inactive'), [], 'foreground tab');
        const resumed = await waitFor(previous => {
          const animation = document.getAnimations().find(item => item.animationName === 'rupture-idle-grid');
          return animation?.playState === 'running' && animation.currentTime > previous
            ? [animation.playState, animation.currentTime] : false;
        }, [later[1]], 'ambient clock advances after returning to the foreground');
        report.interactions.push({ mode: 'tab-visibility', paused, later, resumed });
      } finally { await secondary.close(); }

      await visit('/?visual=offscreen', 'rupture');
      const forceScroll = await evaluate(() => {
        // The short home page otherwise ends before the entire hero leaves the viewport.
        document.querySelector('footer').style.marginBottom = '110vh';
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        return window.scrollY;
      });
      await waitFor(() => document.querySelector('.rupture-shell').hasAttribute('data-ambient-outside') &&
        document.getAnimations().some(animation => animation.animationName === 'rupture-idle-grid' && animation.playState === 'paused'),
      [], 'pauses outside viewport');
      await evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await waitFor(() => !document.querySelector('.rupture-shell').hasAttribute('data-ambient-outside') &&
        document.getAnimations().some(animation => animation.animationName === 'rupture-idle-grid' && animation.playState === 'running'),
      [], 'resumes in viewport');
      report.interactions.push({ mode: 'offscreen', forceScroll, paused: true, resumed: true });

      await visit('/?visual=pause', 'rupture');
      await press(await mousePoint('[data-pause-ambient]'));
      await waitFor(() => document.querySelector('[data-pause-ambient]').getAttribute('aria-pressed') === 'true' &&
        document.getAnimations().filter(animation => animation.animationName?.startsWith('rupture-idle-'))
          .every(animation => animation.playState === 'paused'), [], 'manual motion pause');
      await visit('/projects/?visual=pause', 'rupture');
      assert.ok(await evaluate(() => document.querySelector('.rupture-shell').hasAttribute('data-ambient-paused')));
      await press(await mousePoint('[data-pause-ambient]'));
      assert.equal(await evaluate(() => document.querySelector('[data-pause-ambient]').getAttribute('aria-pressed')), 'false');
      report.interactions.push({ mode: 'manual-pause', persisted: true, resumed: true });

      await press(await mousePoint('[data-project-toggle][data-category="solution"]'));
      const measureCard = () => evaluate(() => {
        const card = document.querySelector('.project-card');
        const edge = getComputedStyle(card, '::after');
        return { rect: card.getBoundingClientRect().toJSON(), clip: edge.clipPath, transform: edge.transform };
      });
      const cardPoint = await mousePoint('.project-card');
      const rest = await measureCard();
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...cardPoint });
      await waitFor(clip => getComputedStyle(document.querySelector('.project-card'), '::after').clipPath !== clip,
        [rest.clip], 'offset card edge');
      await delay(150);
      const cardHover = await measureCard();
      assert.deepEqual(cardHover.rect, rest.rect);
      assert.notEqual(cardHover.clip, rest.clip);
      assert.notEqual(cardHover.transform, rest.transform);
      await screenshot('projects-hover');
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
      await waitFor(() => getComputedStyle(document.querySelector('.project-card'), '::after').transform === 'none', [], 'restore card edge');
      report.interactions.push({ mode: 'project-card', rest, hover: cardHover, restored: true });

      await visit('/archives/?visual=menu', 'rupture');
      await press(await mousePoint('[data-tree-toggle]'));
      const menu = await evaluate(() => [...document.getAnimations()].find(item => item.animationName === 'rupture-menu-latch')
        ?.effect.getTiming().duration);
      assert.equal(menu, 180);
      assert.equal(await evaluate(() => document.querySelector('[data-tree-toggle]').getAttribute('aria-expanded')), 'true');
      await screenshot('archive-menu');
      report.interactions.push({ mode: 'mechanical-menu', duration: menu });

      await visit('/?visual=bfcache', 'rupture');
      const entry = await send('Page.getNavigationHistory');
      const previousEntry = entry.entries[entry.currentIndex];
      const initialOrigin = await evaluate(() => performance.timeOrigin);
      await visit('/about/?visual=bfcache', 'rupture');
      const reasons = [];
      const unsubscribe = browser.on('Page.backForwardCacheNotUsed', event => reasons.push(...event.notRestoredExplanations));
      try {
        await send('Page.navigateToHistoryEntry', { entryId: previousEntry.id });
        await waitFor(() => location.search === '?visual=bfcache' && location.pathname === '/' &&
          !document.documentElement.hasAttribute('data-theme-pending') && typeof window.ruptureRestored === 'boolean', [], 'return through history');
        const restored = await evaluate(() => ({ persisted: window.ruptureRestored, origin: performance.timeOrigin,
          settled: document.querySelector('.rupture-shell').hasAttribute('data-motion-settled'),
          effects: document.getAnimations().filter(item => ['rupture-space-cut', 'rupture-open-seam', 'rupture-assemble', 'rupture-signal-recover'].includes(item.animationName)).length }));
        report.interactions.push({ mode: 'bfcache', sameDocument: initialOrigin === restored.origin, ...restored, reasons });
        assert.ok(restored.persisted && initialOrigin === restored.origin && restored.settled && restored.effects === 0,
          'Expected a back-forward cache restore without motion replay: ' + JSON.stringify({ restored, reasons }));
      } finally { unsubscribe(); }

      await send('Network.setBlockedURLs', { urls: ['*/rupture/assets/*'] });
      await visit('/?visual=asset-failure', 'rupture');
      const failure = await evaluate(() => {
        const link = document.querySelector('.rupture-actions a');
        const box = link.getBoundingClientRect();
        return { heading: document.querySelector('h1').textContent.trim(), target: new URL(link.href).pathname,
          hit: document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('a') === link };
      });
      assert.deepEqual(failure, { heading: 'nobody-lab', target: '/archives/', hit: true });
      await screenshot('home-asset-failure');
      report.interactions.push({ mode: 'asset-failure', ...failure });

      await send('Network.setBlockedURLs', { urls: [] });
      await viewport(844, 390, true);
      await media('reduce');
      for (const [page, route] of Object.entries(routes)) {
        await visit(route, 'rupture');
        const landscape = await evaluate(() => {
          const nav = [...document.querySelectorAll('[aria-label="主导航"] a')].map(link => {
            const box = link.getBoundingClientRect();
            return { width: box.width, height: box.height,
              hit: document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('a') === link };
          });
          const action = document.querySelector('.rupture-actions a')?.getBoundingClientRect();
          return { nav, horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            actionTop: action?.top, actionBottom: action?.bottom };
        });
        assert.ok(landscape.horizontalOverflow <= 1 && landscape.nav.length === 4 &&
          landscape.nav.every(link => link.width >= 44 && link.height >= 44 && link.hit), JSON.stringify(landscape));
        if (page === 'home') assert.ok(landscape.actionTop >= 0 && landscape.actionBottom <= 390, JSON.stringify(landscape));
        await screenshot('rupture-' + page + '-landscape');
        report.interactions.push({ mode: 'landscape', page, ...landscape });
      }
    } finally {
      await send('Network.setBlockedURLs', { urls: [] });
      await remove();
    }
  }

  try {
    await send('Emulation.setScrollbarsHidden', { hidden: true });
    await media('reduce');
    await capturePages('rupture', false);
    await capturePages('rupture', true);
    await capturePages('glass', false);
    await filmstrip({ profile: 'desktop-cold', width: 1440, height: 900, cold: true, reduced: false });
    await filmstrip({ profile: 'mobile-cold', width: 390, height: 844, cold: true, reduced: false });
    await filmstrip({ profile: 'desktop-warm', width: 1440, height: 900, cold: false, reduced: false });
    await filmstrip({ profile: 'mobile-reduced', width: 390, height: 844, cold: false, reduced: true });
    if (!baseline) {
      await filmstrip({ profile: 'tablet-cold', width: 768, height: 1024, cold: true, reduced: false });
      await filmstrip({ profile: 'home-art-off', width: 1440, height: 900, cold: true, reduced: false, artOff: true });
      await filmstrip({ profile: 'mobile-art-off', width: 390, height: 844, cold: true, reduced: false, artOff: true });
      await filmstrip({ profile: 'wide-cold', width: 2560, height: 1440, cold: true, reduced: false });
      for (const page of ['about', 'projects', 'archive', 'article']) {
        await filmstrip({ profile: page + '-entry', width: 1440, height: 900, cold: false, reduced: false, page });
      }
      await testInteractions();
    }
    assert.deepEqual(web.failures, []);
    assert.deepEqual(browser.exceptions, []);
  } finally {
    fs.writeFileSync(path.join(directory, 'visual.json'), JSON.stringify(report, null, 2) + '\n');
    await browser.close();
    await web.close();
  }
  console.log(`PASS ${report.snapshots.length} page captures, ${report.startup.length} startup sequences (${browser.version})`);
}

run().catch(error => { console.error(error); process.exitCode = 1; });
