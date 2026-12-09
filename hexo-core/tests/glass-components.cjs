const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');
const { createTemporaryDirectory, removeTemporaryDirectory } = require('./site-fixture.cjs');
const { checkSkillMatrix } = require('./constellation.cjs');

const fixture = path.resolve(__dirname, 'glass-component-fixture');
const publicDir = path.resolve(__dirname, '../public');
const geometry = ['sphere', 'convex', 'concave', 'prism', 'slab', 'ring', 'cube', 'polyhedron', 'freeform', 'compound'];
const material = ['clear', 'frosted', 'tinted', 'tinted-frosted', 'dichroic', 'opal'];
const work = ['bare', 'bevel', 'groove', 'etch', 'facet', 'coat', 'laminate'];
const labels = ['QT', 'React', 'Node.js', 'Docker', '数据库', 'NGINX', 'Python'];
const families = ['lens', 'prism', 'slab', 'polyhedral', 'sphere', 'ring', 'compound'];

function makeFixture(directory) {
  const about = fs.readFileSync(path.join(publicDir, 'about/index.html'), 'utf8');
  const { document } = new JSDOM(about).window;
  const matrix = document.getElementById('glass-template').content.querySelector('[data-skill-matrix]');
  assert.ok(matrix, 'Build the real Glass skill template first');
  const file = fs.readFileSync(path.join(fixture, 'index.html'), 'utf8').replace('<!-- matrix -->', matrix.outerHTML);
  fs.writeFileSync(path.join(directory, 'index.html'), file);
  for (const name of ['study.js', 'study.css']) fs.copyFileSync(path.join(fixture, name), path.join(directory, name));
}

async function run() {
  const preview = process.argv.includes('--preview');
  assert.ok(preview || process.env.GLASS_COMPONENT_EVIDENCE, 'Set GLASS_COMPONENT_EVIDENCE to a new directory.');
  const evidence = preview ? null : createEvidenceDirectory(process.env.GLASS_COMPONENT_EVIDENCE);
  const directory = createTemporaryDirectory();
  let web;
  let browser;
  try {
    makeFixture(directory);
    web = await serve([{ prefix: '/study', publicDir: directory }, { prefix: '', publicDir }],
      { cacheControl: 'public, max-age=600' });
    if (preview) {
      console.log(web.origin + '/study/');
      await new Promise(resolve => { process.once('SIGINT', resolve); process.once('SIGTERM', resolve); });
      return;
    }
    browser = await openChromium();
    await verify(browser, web, evidence);
  } finally {
    await browser?.close();
    await web?.close();
    removeTemporaryDirectory(directory);
  }
}

async function verify(browser, web, evidence) {
  const { send, evaluate, waitFor } = browser;
  const pages = path.join(evidence, 'pages');
  fs.mkdirSync(pages);
  const save = (name, value) => fs.writeFileSync(path.join(evidence, name + '.json'), JSON.stringify(value, null, 2) + '\n');
  const report = { browser: browser.version, cases: {}, captures: [] };

  async function check(name, run) {
    try {
      report.cases[name] = { status: 'PASS', data: await run() };
      console.log('PASS ' + name);
    } catch (error) {
      report.cases[name] = { status: 'FAIL', error: String(error.stack ?? error) };
      console.error('FAIL ' + name, error);
    } finally {
      save('checks', report);
    }
  }

  async function viewport(width, height, touch = false, reduce = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
  }

  async function visit(route, { expected = 'study', rendering = true } = {}) {
    const url = web.origin + route;
    const previous = await evaluate(() => performance.timeOrigin);
    const result = await send('Page.navigate', { url });
    assert.ok(!result.errorText, url);
    await waitFor((url, previous, expected, rendering) => location.href === url && performance.timeOrigin > previous &&
      document.readyState === 'complete' && (expected === 'study' ?
        globalThis.componentStudy && (!rendering || componentStudy.snapshot().frames > 0) :
        document.querySelector('#theme-root').dataset.activeTheme === expected &&
        !document.documentElement.hasAttribute('data-theme-pending')), [url, previous, expected, rendering], route);
  }

  async function position(selector, block = 'center') {
    await evaluate((selector, block) => document.querySelector(selector).scrollIntoView({ block, behavior: 'instant' }), selector, block);
    await delay(90);
  }

  async function point(selector) {
    return evaluate(selector => {
      const node = document.querySelector(selector);
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x: Math.round(x + width / 2), y: Math.round(y + height / 2) };
    }, selector);
  }

  async function move(x, y, buttons = 0) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons });
  }

  async function pressAt(x, y) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  }

  async function releaseAt(x, y) {
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async function click(selector) {
    const { x, y } = await point(selector);
    await pressAt(x, y);
    await releaseAt(x, y);
  }

  async function enter(key, code) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode: code, text: key === 'Enter' ? '\r' : undefined });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code });
  }

  async function capture(name) {
    const screenshot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(pages, name + '.png'), Buffer.from(screenshot.data, 'base64'));
    report.captures.push('pages/' + name + '.png');
  }

  async function changeLight(mode, off = false, view) {
    const before = await evaluate((mode, off, view) => {
      const frame = componentStudy.snapshot().frames;
      componentStudy.freeze();
      componentStudy.light(mode, view ?? undefined);
      componentStudy.art(off);
      return frame;
    }, mode, off, view ?? null);
    await waitFor(before => componentStudy.snapshot().frames > before, [before], 'requested illumination painted');
  }

  async function visual(id) {
    return evaluate(id => {
      const info = componentStudy.snapshot().surfaces.find(item => item.id === id);
      const canvas = document.querySelector('[data-optic-id="' + id + '"] > [data-optic-view] > canvas');
      const ctx = canvas.getContext('2d');
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let hash = 2166136261;
      let visible = 0;
      let edge = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        hash = Math.imul(hash ^ pixels[i], 16777619);
        hash = Math.imul(hash ^ pixels[i + 1], 16777619);
        hash = Math.imul(hash ^ pixels[i + 2], 16777619);
        hash = Math.imul(hash ^ pixels[i + 3], 16777619);
        if (pixels[i + 3] > 90) visible++;
        if (i >= 4 && pixels[i + 3] > 90 && pixels[i - 1] > 90) edge += Math.abs(pixels[i] - pixels[i - 4]);
      }
      return { hash: hash >>> 0, coverage: visible / pixels.length * 4, edge: edge / Math.max(visible, 1), ...info };
    }, id);
  }

  async function update(id, properties) {
    await evaluate((id, properties) => componentStudy.update(id, properties), id, properties);
    await waitFor(id => componentStudy.snapshot().surfaces.some(surface => surface.id === id && surface.surface), [id], id + ' redrawn');
  }

  async function contrast(targets = '.control-grid .optic-caption, .wordmark h1, #controls', focusSelector = '#slab') {
    const parts = await evaluate(targets => [...document.querySelectorAll(targets)].map(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { name: element.textContent.trim(), x, y, width, height, color: getComputedStyle(element).color };
    }), targets);
    await evaluate(targets => {
      const style = document.createElement('style');
      style.id = 'background-sample';
      style.textContent = targets + ' { color: transparent !important; text-shadow: none !important }';
      document.head.append(style);
    }, targets);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    await evaluate(() => document.getElementById('background-sample').remove());
    return evaluate(async (encoded, parts, focusSelector) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + encoded;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const channel = value => value / 255 <= .04045 ? value / 255 / 12.92 : ((value / 255 + .055) / 1.055) ** 2.4;
      const luminance = rgb => rgb.reduce((sum, color, index) => sum + channel(color) * [.2126, .7152, .0722][index], 0);
      const ratio = (one, two) => (Math.max(one, two) + .05) / (Math.min(one, two) + .05);
      const text = parts.map(({ x, y, width, height, color, name }) => {
        const fg = color.match(/[\d.]+/g).slice(0, 3).map(Number);
        const imageData = ctx.getImageData(Math.ceil(x + 4), Math.ceil(y + 4), Math.max(1, Math.floor(width - 9)),
          Math.max(1, Math.floor(height - 9))).data;
        let minimum = Infinity;
        let background;
        for (let i = 0; i < imageData.length; i += 4) {
          const bg = [...imageData.slice(i, i + 3)];
          const contrast = ratio(luminance(fg), luminance(bg));
          if (contrast < minimum) { minimum = contrast; background = bg; }
        }
        return { name, minimum, fg, background, samples: imageData.length / 4 };
      });
      if (!focusSelector) return { text };
      const focused = document.querySelector(focusSelector);
      const bounds = focused.getBoundingClientRect();
      const x = Math.round(bounds.left + bounds.width / 2);
      const top = Math.round(bounds.top);
      const focusStyle = getComputedStyle(focused);
      const focusColor = focusStyle.outlineColor.match(/[\d.]+/g).slice(0, 3).map(Number);
      const strips = Array.from({ length: 9 }, (_, index) => [...ctx.getImageData(x, top + index, 1, 1).data.slice(0, 3)]);
      const distance = (first, second) => first.reduce((sum, channel, index) => sum + Math.abs(channel - second[index]), 0);
      const ringIndex = strips.findLastIndex(pixel => distance(pixel, focusColor) <= 6);
      const ring = strips[ringIndex];
      const keyline = strips[ringIndex + 1];
      return { text, focus: { ring, keyline, strips, focusColor,
        visible: focused.matches(':focus-visible'),
        ratio: ring && keyline ? ratio(luminance(ring), luminance(keyline)) : 0 } };
    }, shot.data, parts, focusSelector);
  }

  await viewport(1440, 900);
  await visit('/study/');
  const catalog = await evaluate(() => componentStudy.describe());
  save('catalog', catalog);
  assert.deepEqual(catalog.shapes.map(item => item.id), geometry);
  assert.ok(families.every(id => catalog.families[id]));
  await check('geometry-and-materials', async () => {
    await position('#materials-title', 'start');
    await changeLight('cold');
    const controlledMaterials = [];
    for (const id of material) {
      await update('materials-clear', { opticMaterial: id });
      controlledMaterials.push({ ...await visual('materials-clear'), id });
    }
    assert.equal(new Set(controlledMaterials.map(item => item.hash)).size, 6);
    assert.ok(controlledMaterials[1].surface.scatter > controlledMaterials[0].surface.scatter + .25);
    assert.ok(controlledMaterials[5].surface.scatter > controlledMaterials[1].surface.scatter);
    assert.ok(controlledMaterials[2].surface.transmit < controlledMaterials[0].surface.transmit);
    assert.ok(controlledMaterials[4].surface.film > .5);
    await update('materials-clear', { opticMaterial: 'clear' });
    await capture('material-matrix');
    const nearNormal = await visual('materials-dichroic');
    await changeLight('cold', false, 1.26);
    const grazing = await visual('materials-dichroic');
    assert.notDeepEqual(nearNormal.surface.spectrum, grazing.surface.spectrum);
    assert.notEqual(nearNormal.hash, grazing.hash);
    await changeLight('cold');
    await position('#geometry-title', 'start');
    const controlledGeometry = [];
    for (const id of geometry) {
      await update('geometry-sphere', { opticGeometry: id });
      controlledGeometry.push({ ...await visual('geometry-sphere'), id });
    }
    assert.equal(new Set(controlledGeometry.map(item => item.hash)).size, geometry.length);
    assert.ok(controlledGeometry.every(item => item.coverage > .10));
    const rings = controlledGeometry.filter(item => ['ring', 'sphere'].includes(item.id));
    assert.ok(rings[0].coverage > rings[1].coverage + .08);
    await update('geometry-sphere', { opticGeometry: 'sphere' });
    await capture('geometry-matrix');
    return { controlledMaterials, controlledGeometry, dichroicView: { nearNormal, grazing } };
  });

  await check('fabrication-and-lights', async () => {
    await position('#work-title', 'start');
    const matrix = {};
    for (const mode of ['cold', 'warm', 'spectrum']) {
      await changeLight(mode);
      const comparison = [];
      for (const id of work) {
        await update('fabrication-bare', { opticWork: id === 'bare' ? '' : id });
        comparison.push({ ...await visual('fabrication-bare'), id });
      }
      assert.equal(new Set(comparison.map(item => item.hash)).size, work.length);
      assert.ok(comparison.find(item => item.id === 'coat').surface.film >= .7);
      assert.equal(comparison[0].surface.film, 0);
      assert.ok(comparison.find(item => item.id === 'bevel').surface.depth > comparison[0].surface.depth);
      matrix[mode] = comparison;
      await update('fabrication-bare', { opticWork: '' });
      await capture('fabrication-' + mode);
    }
    for (const [index, sample] of matrix.cold.entries()) assert.notEqual(sample.hash, matrix.warm[index].hash);
    assert.notDeepEqual(matrix.cold[5].surface.spectrum, matrix.warm[5].surface.spectrum);
    return matrix;
  });

  await check('color-and-art-off', async () => {
    await evaluate(() => window.scrollTo(0, 0));
    await delay(90);
    await viewport(1440, 900, false, true);
    await evaluate(() => document.querySelector('#prism').focus());
    await enter('Tab', 9);
    await waitFor(() => document.activeElement.id === 'slab' && document.activeElement.matches(':focus-visible'), [], 'keyboard focus sampling');
    const result = {};
    let foreground;
    for (const mode of ['cold', 'warm', 'spectrum', 'reflection']) {
      await changeLight(mode);
      const sample = await contrast();
      assert.ok(sample.text.every(item => item.minimum >= 4.5), JSON.stringify(sample.text));
      assert.ok(sample.focus.ratio >= 3, JSON.stringify(sample.focus));
      if (foreground) assert.deepEqual(sample.text.map(item => item.fg), foreground);
      foreground = sample.text.map(item => item.fg);
      result[mode] = sample;
      await capture('contrast-' + mode);
    }
    await enter('Enter', 13);
    await waitFor(() => document.querySelector('#slab').getAttribute('aria-expanded') === 'true', [], 'expanded contrast');
    const stateContrast = {};
    for (const mode of ['cold', 'warm', 'spectrum', 'reflection']) {
      await changeLight(mode);
      const { text, focus } = await contrast();
      assert.ok(text.every(item => item.minimum >= 4.5) && focus.ratio >= 3, JSON.stringify({ text, focus }));
      stateContrast[mode] = { text, focus };
    }
    await enter('Enter', 13);
    await waitFor(() => document.querySelector('#slab').getAttribute('aria-expanded') === 'false', [], 'collapsed contrast');
    await changeLight('spectrum', true);
    const staticVisual = [];
    for (const id of ['lens', 'prism', 'slab', 'polyhedral', 'sphere', 'ring', 'chassis']) staticVisual.push(await visual(id));
    assert.deepEqual(staticVisual.map(item => item.family), families);
    assert.equal(new Set(staticVisual.map(item => item.hash)).size, 7);
    assert.ok(staticVisual.every(item => item.coverage > .08));
    await capture('families-art-off-static');
    await viewport(1440, 900);
    await waitFor(() => !componentStudy.snapshot().reduced, [], 'motion query restored');
    const poly = await point('#polyhedral');
    await move(poly.x, poly.y - 74);
    await delay(50);
    await move(poly.x, poly.y - 24);
    await waitFor(() => componentStudy.snapshot().surfaces.some(item => item.id === 'polyhedral' &&
      item.motion.state === 'hover' && item.surface.focus > 0), [], 'moving art-off component');
    const dynamic = await visual('polyhedral');
    assert.notEqual(dynamic.hash, staticVisual[3].hash);
    await capture('families-art-off-dynamic');
    return { result, stateContrast, staticVisual, dynamic };
  });

  await check('rigid-roles-and-lifecycle', async () => {
    await viewport(1440, 900);
    await visit('/study/?motion');
    await changeLight('cold');
    const results = [];
    for (const id of ['lens', 'prism', 'polyhedral', 'ring']) {
      const { x, y } = await point('#' + id);
      await move(x, y - 81);
      await delay(95);
      const selector = '#' + id;
      const before = await evaluate(selector => {
        const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
        return { x, y, width, height };
      }, selector);
      await evaluate(id => {
        window.componentSamples = [];
        const start = performance.now();
        function sample(at) {
          const snapshot = componentStudy.snapshot();
          const surface = snapshot.surfaces.find(element => element.id === id);
          componentSamples.push({ at, primary: snapshot.primary, pointer: snapshot.pointer,
            pose: surface.pose, motion: surface.motion, surface: surface.surface });
          if (at - start < 1480) requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }, id);
      for (const [offset, hold] of [[-39, 75], [-24, 270], [-38, 25], [-73, 250]]) {
        await move(x, y + offset);
        await delay(hold);
      }
      await delay(900);
      const trace = await evaluate(() => componentSamples);
      save('motion-' + id, trace);
      const after = await evaluate(selector => {
        const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
        return { x, y, width, height };
      }, selector);
      assert.deepEqual(after, before);
      const retained = trace.filter(candidate => candidate.motion.state === 'retention');
      const directed = retained.length ? retained[0].motion.y - Math.min(...retained.map(item => item.motion.y)) : 0;
      const peak = Math.max(...trace.map(item => Math.hypot(item.motion.x, item.motion.y)));
      const end = await visual(id);
      assert.ok(Math.hypot(end.motion.x, end.motion.y) < .6, id);
      if (id === 'ring') assert.equal(peak, 0);
      else {
        assert.ok(directed > .15 && trace.some(candidate => candidate.surface?.focus > .1),
          JSON.stringify({ id, states: [...new Set(trace.map(item => item.motion.state))], directed }));
        assert.ok(peak <= end.config.limit);
        assert.ok(retained.some(item => Math.abs(item.surface.bend - trace[0].surface.bend) > .0001), id + ' optical response');
      }
      results.push({ id, peak, directed, stableHit: before, samples: trace.length, config: end.config, settled: end.pose });
    }
    assert.ok(results[0].peak > results[1].peak && results[1].peak > results[2].peak);

    const lens = await point('#lens');
    await move(lens.x, lens.y);
    await pressAt(lens.x, lens.y);
    await waitFor(() => componentStudy.snapshot().surfaces.some(item => item.id === 'lens' && item.pose.z < .99), [], 'rigid pressed depth');
    await capture('pressed-rigid-depth');
    await releaseAt(lens.x, lens.y);
    await waitFor(() => location.hash === '#matrix', [], 'native anchor');
    await evaluate(() => window.scrollTo(0, 0));
    await delay(90);
    await evaluate(() => document.querySelector('#slab').focus());
    await enter('Enter', 13);
    await waitFor(() => document.querySelector('#slab').getAttribute('aria-expanded') === 'true' &&
      !document.querySelector('#classifications').hidden, [], 'native keyboard expansion');
    await evaluate(() => document.querySelector('#classifications a').focus());
    await enter('Escape', 27);
    assert.ok(await evaluate(() => document.activeElement.id === 'slab' && document.querySelector('#classifications').hidden));
    await click('#polyhedral');
    await click('#disabled');
    assert.ok(await evaluate(() => document.querySelector('#polyhedral').getAttribute('aria-pressed') === 'true' &&
      !document.querySelector('#projects-panel').hidden && document.querySelector('#disabled').disabled));
    assert.ok(await evaluate(() => document.querySelector('#prism').getAttribute('aria-current') === 'location'));
    await capture('states-with-selection');
    await viewport(390, 844, true, true);
    await position('#slab');
    const touch = await point('#slab');
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const reduced = await evaluate(() => componentStudy.snapshot());
    assert.ok(reduced.reduced && !reduced.pointer.visible && reduced.surfaces.every(entry => !entry.config.limit || !entry.motion.x && !entry.motion.y));
    assert.ok(await evaluate(() => !document.querySelector('#classifications').hidden));
    await capture('touch-reduced');
    await viewport(1440, 900);
    await evaluate(() => document.querySelector('#slab canvas').dispatchEvent(new Event('contextlost', { cancelable: true })));
    assert.ok(await evaluate(() => document.querySelector('#slab canvas').hidden && !document.querySelector('#slab').hasAttribute('data-optic-ready')));
    await evaluate(() => document.querySelector('#slab canvas').dispatchEvent(new Event('contextrestored')));
    assert.ok(await evaluate(() => !document.querySelector('#slab canvas').hidden && document.querySelector('#slab').hasAttribute('data-optic-ready')));
    await evaluate(() => { componentStudy.remount(); componentStudy.remount(); componentStudy.remount(); });
    await waitFor(() => componentStudy.snapshot().frames > 0, [], 'mounted again');
    assert.ok(await evaluate(() => [...document.querySelectorAll('[data-optic-view]')].every(view => view.querySelectorAll('canvas').length === 1)));
    await delay(4120);
    const idle = await evaluate(() => componentStudy.snapshot().frames);
    await delay(100);
    assert.equal(await evaluate(() => componentStudy.snapshot().frames), idle, 'idle optical drawing stops before five seconds');
    const actuator = await point('#prism');
    await move(actuator.x, actuator.y);
    await waitFor(idle => componentStudy.snapshot().frames > idle + 1, [idle], 'input restarts optical drawing');
    await evaluate(() => componentStudy.dispose());
    const frames = await evaluate(() => componentStudy.snapshot().frames);
    await delay(130);
    assert.equal(await evaluate(() => componentStudy.snapshot().frames), frames);
    assert.equal(await evaluate(() => document.querySelectorAll('[data-optic-view] canvas').length), 0);
    await capture('no-canvas-fallback');
    return { results, idle, disposed: frames };
  });

  await check('etched-layout-and-accessibility', async () => {
    const captures = [];
    for (const width of [1440, 390, 320]) {
      await viewport(width, 900, width < 500);
      await visit('/study/?matrix=' + width);
      await position('[data-skill-matrix]');
      const first = await checkSkillMatrix(evaluate, 'matrix ' + width);
      assert.deepEqual(await evaluate(() => [...document.querySelectorAll('[data-skill] .node-label')].map(label => label.textContent)), labels);
      const { nodes } = await send('Accessibility.getFullAXTree');
      for (const label of labels) assert.equal(nodes.filter(node => !node.ignored && node.role?.value === 'StaticText' && node.name?.value === label).length, 1, label);
      const board = await visual('skill-board');
      const textContrast = {};
      assert.equal(board.mass, 'fixed');
      if (width === 1440) {
        const responsive = [];
        for (const selector of ['[data-skill="qt"]', '[data-skill="docker"]']) {
          await changeLight(selector.includes('qt') ? 'cold' : 'warm');
          const at = await point(selector);
          await move(at.x, at.y);
          await delay(90);
          const sample = await visual('skill-board');
          responsive.push(sample.surface.engravings);
          assert.ok(sample.surface.engravings.some(value => value > .03));
          assert.deepEqual(sample.marks, board.marks);
          assert.equal(sample.motion.x, 0);
          await capture(selector.includes('qt') ? 'skill-cold' : 'skill-warm');
        }
        assert.notDeepEqual(responsive[0], responsive[1]);
        await evaluate(() => document.querySelector('[data-skill="qt"]').focus());
        await enter('Tab', 9);
        assert.ok(await evaluate(() => document.activeElement.dataset.skill === 'react' && document.activeElement.matches(':focus-visible')));
        assert.deepEqual(await checkSkillMatrix(evaluate, 'stable etched labels'), first);
        for (const mode of ['cold', 'warm', 'spectrum', 'reflection']) {
          await changeLight(mode);
          textContrast[mode] = (await contrast('[data-skill] .node-label', null)).text;
          assert.ok(textContrast[mode].every(item => item.minimum >= 4.5), JSON.stringify(textContrast[mode]));
        }
      } else {
        const target = await point('[data-skill="qt"]');
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [target] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        assert.deepEqual(await checkSkillMatrix(evaluate, 'touch leaves marks fixed ' + width), first);
        assert.ok(await evaluate(() => !componentStudy.snapshot().pointer.visible));
        await capture('skills-' + width);
      }
      const typography = await evaluate(() => [
        getComputedStyle(document.querySelector('h1')).fontFamily,
        getComputedStyle(document.querySelector('[data-skill] .node-label')).fontFamily,
        getComputedStyle(document.querySelector('[data-skill] .optic-skill-symbol')).fontFamily
      ]);
      assert.equal(new Set(typography).size, 3);
      captures.push({ width, first, typography, board, textContrast });
    }
    return captures;
  });

  await check('real-entry-and-isolation', async () => {
    await viewport(1440, 900);
    await visit('/about/', { expected: 'rupture' });
    const inactive = await evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
    assert.ok(inactive.every(name => !name.startsWith('/glass/')));
    await evaluate(() => localStorage.setItem('nobody-lab-ui', 'glass'));
    await visit('/about/?components', { expected: 'glass' });
    await position('[data-skill-matrix]');
    await waitFor(() => document.querySelector('[data-skill-matrix][data-optic-ready]'), [], 'real about optics');
    const board = await checkSkillMatrix(evaluate, 'real about');
    const active = await evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
    assert.ok(active.includes('/glass/components/runtime.js') && active.every(name => !name.startsWith('/rupture/')));
    const expected = ['footer-github', 'nav-about', 'nav-archive', 'nav-home', 'nav-projects', 'primary-navigation',
      'profile-link', 'profile-plaque', 'skill-board'].sort();
    assert.deepEqual(await evaluate(() => [...document.querySelectorAll('[data-optic-view] > canvas')]
      .map(canvas => canvas.parentElement.parentElement.dataset.opticId).sort()), expected);
    await capture('real-glass-about');
    await visit('/2026/01/28/qt-01-first-project/', { expected: 'glass' });
    assert.ok(await evaluate(() => document.querySelector('[data-optic-progress]').getAttribute('aria-valuenow') === '0'));
    await evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await waitFor(() => document.querySelector('[data-optic-progress]').getAttribute('aria-valuenow') === '100', [], 'real article ring reaches 100');
    await visit('/archives/', { expected: 'glass' });
    await position('[data-filter="life"]');
    await click('[data-filter="life"]');
    assert.ok(await evaluate(() => document.querySelector('[data-filter="life"]').getAttribute('aria-pressed') === 'true' &&
      !document.querySelector('[data-filter-empty]').hidden));
    return { inactive, active, board };
  });

  save('network', {
    responses: browser.responses.map(({ url, status }) => [url.replace(web.origin, ''), status]),
    errors: browser.networkErrors.map(({ url, error }) => [url?.replace(web.origin, ''), error]),
    local404s: web.failures, exceptions: browser.exceptions, consoleErrors: browser.consoleErrors
  });
  assert.deepEqual(web.failures, []);
  assert.deepEqual(browser.exceptions, []);
  assert.deepEqual(browser.consoleErrors, []);
  assert.ok(Object.values(report.cases).every(item => item.status === 'PASS'), 'one or more component checks failed');
}

run().catch(error => { console.error(error); process.exitCode = 1; });
