const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');

const routes = {
  origin: '/', observatory: '/about/', archive: '/archives/', exhibition: '/projects/', quiet: '/2026/01/28/qt-01-first-project/'
};
const evidence = path.resolve(process.argv[2] ?? '');
const runRoots = ['07E', '07F', '07G', '07G-A'].map(task => path.resolve(__dirname, '../../artifacts/runs', task));
const preview = process.argv.includes('--preview');
const reference = process.argv.includes('--reference');
const review = process.argv.includes('--review');
const keyboardOnly = process.argv.includes('--keyboard');
assert.ok(runRoots.some(root => evidence.startsWith(root + path.sep)), 'Choose an unused 07E, 07F, 07G, or 07G-A run path');
const baseline = require('../../artifacts/07A/baseline.json');
const digest = value => createHash('sha256').update(value).digest('hex');

async function run() {
  fs.mkdirSync(evidence);
  const web = await serve([{ prefix: '', publicDir: path.resolve(__dirname, '../public') }]);
  const browser = await openChromium().catch(async error => { await web.close(); throw error; });
  const { evaluate, send, waitFor, on } = browser;
  const report = { browser: browser.version, snapshots: [], layouts: [], interaction: {}, contrast: [],
    films: [], artOff: [], accessibility: [] };
  let ticket = 0;
  const width = (width, height, mobile = false, factor = 1) => send('Emulation.setDeviceMetricsOverride',
    { width, height, mobile, deviceScaleFactor: factor });
  const media = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  const key = (name, code, modifiers = 0) => send('Input.dispatchKeyEvent', { type: 'keyDown', key: name,
    windowsVirtualKeyCode: code, modifiers, ...(name === 'Enter' ? { text: '\r' } : name === ' ' ? { text: ' ' } : {}) })
    .then(() => send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, windowsVirtualKeyCode: code, modifiers }));
  const mouse = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  const waitFrames = () => evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

  async function visit(scene, route = routes[scene], blockedArt = false) {
    const query = '?view=' + ++ticket;
    await send('Page.navigate', { url: web.origin + route + query });
    await waitFor((scene, query) => location.search === query && !document.documentElement.hasAttribute('data-theme-pending') &&
      document.querySelector('main')?.dataset.scene === scene, [scene, query], scene + ' mounted');
    await evaluate(async () => {
      const { getGlassScene } = await import('/glass/theme.js');
      window.pageScene = getGlassScene(document.getElementById('theme-root'));
    });
    await waitFor(() => window.pageScene.environment?.snapshot?.() && window.pageScene.optics?.snapshot?.().frames > 0,
      [], scene + ' optics initialized');
    if (scene === 'origin' && !blockedArt) await waitFor(() => document.querySelector('[data-portrait-live]') &&
      window.pageScene.environment.snapshot().typography, [], 'portrait and optical wordmark');
  }

  async function film(name) {
    if (!review) return async () => {};
    const directory = path.join(evidence, name);
    fs.mkdirSync(directory);
    const records = [];
    const off = on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      const file = String(records.length).padStart(3, '0') + '.jpg';
      fs.writeFileSync(path.join(directory, file), Buffer.from(data, 'base64'));
      records.push({ file, ...metadata });
    });
    await send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 1080, maxHeight: 780, everyNthFrame: 2 });
    return async () => {
      await send('Page.stopScreencast');
      off();
      fs.writeFileSync(path.join(directory, 'frames.json'), JSON.stringify(records, null, 2));
      assert.ok(records.length > 0, 'Real screencast ' + name);
      report.films.push({ name, frames: records.length });
    };
  }

  async function artOffEvidence(scene, name, touch) {
    const result = await evaluate(() => {
      const art = [...document.querySelectorAll('#theme-root [data-background], #theme-root [data-exhibit-rays]')]
        .map(node => ({ node: node.dataset.regionField ?? node.className ?? node.tagName, hidden: getComputedStyle(node).display === 'none' }));
      return { art, ui: [...document.querySelectorAll('nav[data-navigation-etch] [data-optic-view] canvas')].length,
        images: [...document.querySelectorAll('[data-prose] img')].map(node => node.getAttribute('src')),
        removed: [...document.querySelectorAll('[data-field-bust],[data-field-rim]')].map(node =>
          ({ url: node.currentSrc, loaded: node.naturalWidth > 0 })) };
    });
    assert.ok(result.art.every(item => item.hidden) && result.ui === 5);
    assert.ok(result.removed.every(item => !item.loaded));
    if (scene === 'archive') {
      await click('[data-filter="life"]', { touch });
      assert.ok(await evaluate(() => !document.querySelector('[data-filter-empty]').hidden));
    } else if (scene === 'quiet') {
      await click('[data-reading-outline] summary', { touch });
      assert.ok(await evaluate(() => document.querySelector('[data-reading-outline]').open));
    } else if (scene === 'observatory') {
      await click('[data-skill="qt"]', { touch });
      assert.ok(await evaluate(() => document.querySelector('[data-skill="qt"]').matches(':focus')));
    }
    report.artOff.push({ name, ...result });
  }

  async function accessibility(scene, width) {
    const { nodes } = await send('Accessibility.getFullAXTree');
    const active = nodes.filter(node => !node.ignored);
    const roles = Object.fromEntries(['main','navigation','heading','link','button'].map(role =>
      [role, active.filter(node => node.role?.value === role).length]));
    const unnamed = active.filter(node => ['link','button','slider'].includes(node.role?.value) && !node.name?.value);
    assert.equal(roles.main, 1);
    assert.ok(roles.navigation && roles.heading && roles.link >= 4);
    assert.deepEqual(unnamed, [], scene + ' accessible interactive names');
    const targets = await evaluate(() => [...document.querySelectorAll('nav[data-navigation-etch] a, [data-tree-toggle], [data-filter], [data-project-toggle], [data-reading-outline] summary, .project-links a, .field-controls button')]
      .filter(node => !node.disabled && node.getClientRects().length)
      .map(node => { const { width, height } = node.getBoundingClientRect(); return { name: node.textContent.trim(), width, height }; }));
    assert.ok(targets.every(node => node.width >= 44 && node.height >= 44), JSON.stringify({ scene, width, targets }));
    report.accessibility.push({ scene, width, roles, targets });
  }

  async function keyboardFocus() {
    report.interaction.keyboard = [];
    await media('reduce');
    for (const viewport of [[1440,900],[390,844,true]]) {
      await width(...viewport);
      await visit('origin');
      const order = [];
      for (const modifiers of [0, 0, 8]) {
        await key('Tab', 9, modifiers);
        order.push(await evaluate(() => document.activeElement.dataset.opticId));
      }
      assert.deepEqual(order, ['nav-home', 'nav-about', 'nav-home']);
      const shot = await capture('focus-' + viewport[0]);
      const focus = await evaluate(async data => {
        const control = document.activeElement;
        const box = control.getBoundingClientRect();
        const outline = getComputedStyle(control).outlineColor.match(/\d+/g).slice(0, 3).map(Number);
        const img = new Image();
        img.src = 'data:image/png;base64,' + data;
        await img.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const scale = img.width / innerWidth;
        const x = Math.round((box.x + box.width * .5) * scale);
        const strips = Array.from({ length: 10 }, (_, i) =>
          [...ctx.getImageData(x, Math.round((box.top + i) * scale), 1, 1).data.slice(0, 3)]);
        const ring = strips.findLastIndex(pixel => pixel.every((channel, i) => Math.abs(channel - outline[i]) <= 4));
        const luminance = rgb => rgb.reduce((sum, value, i) => {
          const c = value / 255;
          return sum + [.2126, .7152, .0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
        }, 0);
        const light = ring < 0 ? [] : [strips[ring], strips[ring + 1]].filter(Boolean).map(luminance).sort((a, b) => a - b);
        return { visible: control.matches(':focus-visible'), strips, ratio: light.length === 2 ? (light[1] + .05) / (light[0] + .05) : 0 };
      }, shot);
      assert.ok(focus.visible && focus.ratio >= 3, JSON.stringify({ viewport, focus }));
      report.interaction.keyboard.push({ viewport, order, focus });
    }
  }

  async function systemColors(theme) {
    const samples = [];
    for (const value of ['light', 'dark']) {
      await send('Emulation.setEmulatedMedia', { features: [
        { name: 'prefers-color-scheme', value }, { name: 'prefers-reduced-motion', value: 'reduce' }
      ] });
      await waitFrames();
      samples.push(await evaluate(() => {
        const heading = document.querySelector('main h1');
        return { active: document.querySelector('#theme-root').dataset.activeTheme,
          page: getComputedStyle(document.body).backgroundColor, title: getComputedStyle(heading).color };
      }));
    }
    assert.equal(samples[0].active, theme);
    assert.deepEqual(samples[0], samples[1]);
    (report.interaction.systemColors ??= {})[theme] = samples;
  }

  async function capture(name) {
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(evidence, name + '.png'), Buffer.from(data, 'base64'));
    report.snapshots.push(name + '.png');
    return data;
  }

  async function coordinates(selector) {
    return evaluate(async selector => {
      const node = document.querySelector(selector);
      if (!node) throw new Error(selector);
      const rect = node.getBoundingClientRect();
      const bounds = document.querySelector('.glass-navigation').getBoundingClientRect();
      const above = bounds.top < innerHeight / 2;
      const top = above ? bounds.bottom + 6 : 14;
      const bottom = above ? innerHeight - 14 : bounds.top - 6;
      if (!node.closest('.glass-navigation') && (rect.top < top || rect.bottom > bottom)) {
        node.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      const target = node.getBoundingClientRect();
      return { x: target.left + target.width / 2, y: target.top + target.height / 2, width: target.width, height: target.height };
    }, selector);
  }

  async function fontsFor(selector) {
    const { root } = await send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
    return (await send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
  }

  async function click(selector, { touch = false, button = 'left', modifiers = 0 } = {}) {
    const { x, y } = await coordinates(selector);
    assert.ok(await evaluate((selector, x, y) => document.elementFromPoint(x, y)?.closest(selector) === document.querySelector(selector),
      selector, x, y), 'clear hit for ' + selector);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, buttons: button === 'middle' ? 4 : 1, clickCount: 1, modifiers });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: 1, modifiers });
    }
  }

  async function layout(scene, label) {
    const result = await evaluate(() => {
      const root = document.querySelector('#theme-root');
      const viewport = document.documentElement;
      const nav = [...root.querySelectorAll('[aria-label="主导航"] a')].map(link => {
        const { left, top, width, height } = link.getBoundingClientRect();
        return { left, top, width, height, href: link.pathname, hit: document.elementFromPoint(left + width / 2, top + height / 2)?.closest('a') === link };
      });
      const h1 = root.querySelector('h1');
      const heading = h1.getBoundingClientRect();
      const art = [...root.querySelectorAll('[data-background]')].map(node =>
        [node.getAttribute('aria-hidden'), getComputedStyle(node).pointerEvents, getComputedStyle(node).display]);
      return { scene: root.dataset.glassScene, title: h1.textContent.trim(), width: viewport.clientWidth,
        overflow: viewport.scrollWidth - viewport.clientWidth, heading: [heading.left, heading.right], nav, art,
        current: root.querySelectorAll('[aria-label="主导航"] [aria-current]').length,
        rendered: root.querySelectorAll('[data-optic-ready]').length };
    });
    assert.equal(result.scene, scene);
    assert.ok(result.overflow <= 1 && result.heading[0] >= -1 && result.heading[1] <= result.width + 1,
      JSON.stringify({ label, result }));
    assert.ok(result.nav.every(link => link.hit && link.width >= 44 && link.height >= 44), JSON.stringify({ label, nav: result.nav }));
    assert.deepEqual(result.nav.map(link => link.href), ['/', '/about/', '/archives/', '/projects/']);
    assert.equal(result.current, 1);
    assert.ok(result.rendered >= 5 && result.art.every(([hidden, events]) => hidden === 'true' && events === 'none'));
    report.layouts.push({ label, ...result });
  }

  async function contrast(scene, selector, minimum, context) {
    // Capture the underlying painted surface without changing geometry or focus.
    const observed = await evaluate(selector => {
      const node = document.querySelector(selector);
      const box = node.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node);
      const text = range.getBoundingClientRect();
      const style = getComputedStyle(node);
      return { color: style.color.match(/[\d.]+/g).slice(0, 3).map(Number),
        box: [Math.max(0, Math.min(text.left, box.right - 6)), Math.max(0, text.top), Math.min(box.right, text.right, innerWidth), Math.min(box.bottom, text.bottom, innerHeight)] };
    }, selector);
    const styles = await evaluate(selector => {
      const target = document.querySelector(selector);
      return [target, ...target.querySelectorAll('*')].map(node => {
        const previous = node.getAttribute('style');
        node.style.setProperty('color', 'transparent', 'important');
        node.style.setProperty('text-shadow', 'none', 'important');
        return previous;
      });
    }, selector);
    const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await evaluate((selector, styles) => {
      const target = document.querySelector(selector);
      [target, ...target.querySelectorAll('*')].forEach((node, index) => {
        if (styles[index] === null) node.removeAttribute('style');
        else node.setAttribute('style', styles[index]);
      });
    }, selector, styles);
    const ratio = await evaluate(async ({ data, observed }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      function luminance(channels) {
        const c = channels.map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
        return c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
      }
      const [left, top, right, bottom] = observed.box;
      const scale = image.width / innerWidth;
      const pixels = ctx.getImageData(Math.floor(left * scale), Math.floor(top * scale),
        Math.max(1, Math.floor((right - left) * scale)), Math.max(1, Math.floor((bottom - top) * scale))).data;
      const foreground = luminance(observed.color);
      let min = Infinity;
      for (let i = 0; i < pixels.length; i += 4) {
        const background = luminance([pixels[i], pixels[i+1], pixels[i+2]]);
        min = Math.min(min, (Math.max(background, foreground) + .05) / (Math.min(background, foreground) + .05));
      }
      return min;
    }, { data, observed });
    report.contrast.push({ scene, selector, ratio, minimum, context });
    assert.ok(ratio >= minimum, JSON.stringify(report.contrast.at(-1)));
  }

  try {
    await send('Emulation.setScrollbarsHidden', { hidden: true });
    await send('DOM.enable');
    await send('CSS.enable');
    if (reference) {
      await send('Page.addScriptToEvaluateOnNewDocument', { source:
        'Object.defineProperty(performance,"timeOrigin",{get:()=>Date.UTC(2026,0,1)+12240-performance.now()});' });
    }
    await width(1440, 900);
    await send('Page.navigate', { url: web.origin + '/' });
    await waitFor(() => document.querySelector('#theme-root')?.dataset.activeTheme === 'rupture' &&
      !document.documentElement.hasAttribute('data-theme-pending'), [], 'default rupture');
    assert.ok(await evaluate(() => performance.getEntriesByType('resource').every(entry => !new URL(entry.name).pathname.startsWith('/glass/'))));
    if (keyboardOnly) await systemColors('rupture');
    await evaluate(() => localStorage.setItem('nobody-lab-ui', 'glass'));
    if (keyboardOnly) {
      await keyboardFocus();
      await systemColors('glass');
      console.log('PASS native Tab and Shift+Tab with rendered focus contrast');
      return;
    }

    for (const viewport of [[1440, 900], [390, 844, true]]) {
      await width(...viewport);
      for (const scene of Object.keys(routes)) {
        for (const [mode, artOff, reduced] of (reference ? [['reference', false, true]] : preview ? [['normal', false, false]] : [
          ['normal', false, false], ['static', false, true], ['art-off', true, false], ['art-off-static', true, true]
        ])) {
          const name = `${scene}-${viewport[0]}-${mode}`;
          const blockedArt = review && artOff;
          if (blockedArt) await send('Network.setBlockedURLs', { urls: ['*/glass/assets/*.webp'] });
          const stop = await film('film-' + name);
          try {
            await media(reduced ? 'reduce' : 'no-preference');
            await visit(scene, routes[scene], blockedArt);
            if (artOff) await evaluate(() => document.getElementById('theme-root').setAttribute('data-art-off', ''));
            await waitFrames();
            await capture(name);
            await layout(scene, name);
            if (scene === 'exhibition') {
              await click('[data-project-toggle][data-category="solution"]');
              await waitFrames();
              assert.ok(await evaluate(() => !document.querySelector('.project-card').closest('section').inert));
              await capture(`${name}-selected`);
            }
            if (review && mode === 'normal') await accessibility(scene, viewport[0]);
            if (blockedArt) await artOffEvidence(scene, name, !!viewport[2]);
            if (review) await delay(310);
          } finally {
            await stop();
            if (blockedArt) await send('Network.setBlockedURLs', { urls: [] });
          }
        }
      }
    }

    if (preview || reference) return;
    if (review) {
      await media('reduce');
      for (const viewport of [[1440,900],[390,844,true]]) {
        await width(...viewport);
        await visit('origin');
        for (const [name, angle, intensity] of [['cool',-.24,.84],['warm',.25,1],['saturated',.31,1.36]]) {
          await evaluate(values => window.pageScene.environment.setLighting(values), { angle, intensity });
          await delay(110);
          await contrast('origin', '.origin-motto p', 4.5, [viewport[0], name]);
          await contrast('origin', '.glass-navigation [aria-current] .optic-caption', 4.5, [viewport[0], name]);
          await capture('glass-' + viewport[0] + '-' + name);
        }
      }
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
      await visit('observatory');
      assert.equal(await evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'light');
      await media('reduce');
    }
    await media('reduce');
    for (const [w, h, mobile] of [[320,800,true],[360,800,true],[680,820,true],[681,820,true],[768,1024,true],
      [1024,768,false],[1920,1080,false],[2560,1440,false],[844,390,true],[720,450,false]]) {
      await width(w, h, mobile);
      for (const scene of Object.keys(routes)) {
        await visit(scene);
        await layout(scene, `${scene}-${w}x${h}`);
        if (scene === 'origin' || w === 320 || (w === 720 && scene === 'quiet')) await capture(`${scene}-${w}x${h}`);
      }
    }

    await width(1440, 900);
    await visit('origin');
    const title = await evaluate(async () => {
      const element = document.querySelector('[data-wordmark]');
      const projection = window.pageScene.environment;
      const frame = projection.snapshot().typography;
      projection.setLighting({ angle: .28 });
      const roles = ['display', 'heading', 'reading', 'instrument'].map(role => getComputedStyle(document.body).getPropertyValue('--' + role).trim());
      return { frame, text: element.textContent.trim(), roles,
        count: [...document.querySelectorAll('h1')].filter(node => node.textContent.trim() === element.textContent.trim()).length };
    });
    await waitFor(previous => window.pageScene.environment.snapshot().typography.tilt !== previous, [title.frame.tilt], 'wordmark optics update');
    assert.equal(title.frame.text, title.text);
    assert.equal(title.count, 1);
    assert.equal(new Set(title.roles).size, 4);
    const after = await evaluate(() => window.pageScene.environment.snapshot().typography);
    assert.notDeepEqual(after.bands, title.frame.bands);
    const { nodes } = await send('Accessibility.getFullAXTree');
    assert.equal(nodes.filter(node => !node.ignored && node.role?.value === 'heading' && node.name?.value === title.text).length, 1);
    report.interaction.typography = { ...title, after };
    await capture('origin-projection-shifted');
    await contrast('origin', '.origin-wordmark', 3);
    await contrast('origin', '.origin-motto p', 4.5);
    await contrast('origin', '.glass-navigation [aria-current] .optic-caption', 4.5);
    report.interaction.fonts = { display: await fontsFor('[data-wordmark]') };
    await evaluate(() => document.querySelector('[data-wordmark]').style.setProperty('font-family', '"Missing Local Test Face", Arial, sans-serif'));
    await waitFrames();
    report.interaction.fonts.fallback = await fontsFor('[data-wordmark]');
    assert.ok(report.interaction.fonts.fallback.some(font => font.glyphCount > 0 && font.familyName !== 'Missing Local Test Face'));
    await evaluate(() => document.querySelector('[data-wordmark]').style.removeProperty('font-family'));

    await media('no-preference');
    await visit('origin');
    const navSelector = '[data-optic-id="nav-about"]';
    const navPoint = await coordinates(navSelector);
    const navSnapshot = () => evaluate(() => window.pageScene.optics.snapshot().surfaces.find(surface => surface.id === 'nav-about'));
    await mouse(navPoint.x + 15, navPoint.y + 10);
    await waitFor(() => window.pageScene.optics.snapshot().surfaces.find(surface => surface.id === 'nav-about').motion.x > .3,
      [], 'prism approaches pointer');
    const hover = await navSnapshot();
    await capture('origin-navigation-attraction');
    await mouse(navPoint.x + 15, navPoint.y + 6);
    await delay(30);
    await mouse(navPoint.x + 15, navPoint.y - 104);
    await waitFor(() => window.pageScene.optics.snapshot().surfaces.find(surface => surface.id === 'nav-about').motion.state === 'retention',
      [], 'prism retention after leaving');
    const retain = await navSnapshot();
    await capture('origin-navigation-retention');
    assert.deepEqual(await coordinates(navSelector), navPoint);
    const before = new Set((await send('Target.getTargets')).targetInfos.map(target => target.targetId));
    const windows = [];
    for (const [selector, options, route] of [[navSelector, { button: 'middle' }, '/about/'],
      ['[data-optic-id="nav-archive"]', { modifiers: 2 }, '/archives/']]) {
      await click(selector, options);
      let opened;
      for (let attempt = 0; attempt < 36 && !opened; attempt++) {
        const { targetInfos } = await send('Target.getTargets');
        opened = targetInfos.find(target => !before.has(target.targetId) && target.type === 'page' &&
          target.url.startsWith(web.origin + '/') && new URL(target.url).pathname === route);
        if (!opened) await delay(45);
      }
      assert.ok(opened, `Native new tab for ${route}`);
      windows.push(route);
      await send('Target.closeTarget', { targetId: opened.targetId });
    }
    assert.equal(await evaluate(() => location.pathname), '/');
    report.interaction.navigation = { bounds: navPoint, hover: hover.motion, retain: retain.motion, newTabRoutes: windows };

    await media('no-preference');
    await visit('observatory');
    report.interaction.fonts.heading = await fontsFor('.scene-heading h1');
    const mark = '[data-skill="qt"]';
    const p = await coordinates(mark);
    const signatures = await evaluate(() => window.pageScene.optics.snapshot().surfaces.find(s => s.id === 'skill-board').surface.engravings);
    await mouse(p.x, p.y);
    await waitFor(before => window.pageScene.optics.snapshot().surfaces.find(s => s.id === 'skill-board').surface.engravings[0] > before,
      [signatures[0]], 'local skill engraving focus');
    const local = await evaluate(() => window.pageScene.optics.snapshot().surfaces.find(s => s.id === 'skill-board').surface.engravings);
    report.interaction.skills = { signatures, local };
    await capture('observatory-local-focus');
    await media('reduce');
    await contrast('observatory', '[data-skill="qt"] .node-label', 4.5);
    await visit('archive');
    await click('[data-filter="life"]');
    assert.ok(await evaluate(() => !document.querySelector('[data-filter-empty]').hidden));
    await click('[data-filter="all"]');
    assert.ok(await evaluate(() => document.querySelectorAll('[data-archive-item]:not([hidden])').length === 6));
    await contrast('archive', '.slice-body h2 a', 3);

    await width(390, 844, true);
    await send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await visit('archive');
    await click('[data-tree-toggle][data-category="tutorial"]', { touch: true });
    assert.ok(await evaluate(() => !document.getElementById('droplet-tutorial').hidden));
    await capture('archive-expanded-branch');
    await click('[data-filter="life"]', { touch: true });
    assert.ok(await evaluate(() => !document.querySelector('[data-filter-empty]').hidden && document.getElementById('droplet-tutorial').hidden));
    await visit('exhibition');
    for (const category of ['solution','cpp','algorithm','solution']) {
      await click(`[data-project-toggle][data-category="${category}"]`, { touch: true });
      assert.ok(await evaluate(key => document.getElementById('panel-' + key).getAttribute('aria-hidden') === 'false' &&
        document.querySelectorAll('[data-project-panel]:not([inert])').length === 1, category));
    }
    await waitFor(() => window.pageScene.environment.snapshot().exhibits.length === 1, [], 'InputFlow rays reach the panel');
    report.interaction.exhibit = await evaluate(() => window.pageScene.environment.snapshot().exhibits[0]);
    await capture('exhibition-touch-inputflow');
    await visit('quiet');
    report.interaction.fonts.reading = await fontsFor('[data-prose] p');
    report.interaction.fonts.instrument = await fontsFor('.post-meta');
    assert.ok(['display', 'heading', 'reading', 'instrument'].every(role => report.interaction.fonts[role].some(font => font.glyphCount)));
    assert.ok(new Set(['display', 'reading', 'instrument'].map(role => report.interaction.fonts[role][0].familyName)).size >= 3);
    const article = await evaluate(() => {
      const prose = document.querySelector('[data-prose]');
      const paragraph = prose.querySelector('p');
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      return { html: prose.innerHTML, selection: getSelection().toString(), font: getComputedStyle(prose).fontFamily,
        lineHeight: getComputedStyle(prose).lineHeight, color: getComputedStyle(prose).color,
        codeScroll: [...prose.querySelectorAll('.highlight')].some(node => node.scrollWidth > node.clientWidth) };
    });
    assert.equal(digest(article.html), baseline.activeDocuments.rupture.find(entry => entry.route === routes.quiet).article.sha256);
    assert.ok(article.selection && article.codeScroll);
    await coordinates('[data-prose] p');
    await capture('quiet-text-selected');
    await evaluate(() => document.addEventListener('copy', event => {
      event.preventDefault();
      window.articleCopy = getSelection().toString();
    }, { once: true }));
    await key('c', 67, 2);
    assert.equal(await evaluate(() => window.articleCopy), article.selection);
    await evaluate(() => getSelection().removeAllRanges());
    await coordinates('[data-prose] p');
    await contrast('quiet', '[data-prose] p', 4.5);
    await coordinates('[data-reading-outline] summary');
    await evaluate(() => document.querySelector('[data-reading-outline] summary').focus());
    await key(' ', 32);
    assert.ok(await evaluate(() => document.querySelector('[data-reading-outline]').open));
    await capture('quiet-contents-open');
    const hash = await evaluate(() => document.querySelector('[data-reading-outline] nav a').hash);
    await click('[data-reading-outline] nav a', { touch: true });
    await waitFor(hash => location.hash === hash && !document.querySelector('[data-reading-outline]').open, [hash], 'native mobile anchor and close');
    await click('[data-reading-outline] summary', { touch: true });
    await key('Escape', 27);
    assert.ok(await evaluate(() => !document.querySelector('[data-reading-outline]').open && document.activeElement.matches('summary')));
    report.interaction.reading = { ...article, html: undefined, hash };
    await evaluate(() => { document.querySelector('.highlight').scrollIntoView({ block: 'center', behavior: 'instant' }); });
    await capture('quiet-article-code');

    await width(720, 450, false, 2);
    await visit('quiet');
    await send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
    const zoom = await evaluate(() => ({ scale: visualViewport.scale, layout: document.documentElement.clientWidth,
      visible: visualViewport.width, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    assert.ok(zoom.scale === 2 && zoom.overflow <= 1);
    report.interaction.zoom = zoom;
    await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    assert.deepEqual(web.failures, []);
    assert.deepEqual(browser.exceptions, []);
    console.log(`PASS ${report.snapshots.length} captures, ${report.layouts.length} layouts and real optical page controls`);
  } finally {
    fs.writeFileSync(path.join(evidence, 'pages.json'), JSON.stringify({ ...report, requests: browser.responses, blocked: browser.networkErrors,
      errors: browser.exceptions, missing: web.failures }, null, 2));
    await browser.close();
    await web.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
