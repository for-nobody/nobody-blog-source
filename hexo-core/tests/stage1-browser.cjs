const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');
const { buildFixture, lastPost, singlePostPath, expectedGroups, expectedArchiveOrder } = require('./site-fixture.cjs');
const { measureVortex } = require('./vortex.cjs');
const { checkConstellation } = require('./constellation.cjs');

const prefix = '/preview/blog';
const versionNames = { v2: 'glass', v3: 'acid' };
const fixtures = [];
let web;
let browser;

async function run() {
  fixtures.push(buildFixture(13, prefix), buildFixture(1));
  web = await serve(fixtures);
  browser = await openChromium();
  const { send, evaluate, waitFor } = browser;
  console.log(browser.version);

  const versionKey = 'nobody-lab-version';
  const themeKey = 'nobody-lab-theme';
  async function viewport(width, height, touch = false, reduce = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch });
    await send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }
    ] });
  }

  async function ready(route, version, after = 0) {
    await waitFor((route, version, after) => {
      const script = document.getElementById('variant-script');
      return document.readyState === 'complete' && decodeURIComponent(location.pathname) === route &&
        performance.timeOrigin > after && document.documentElement.dataset.uiVersion === version &&
        script && performance.getEntriesByName(script.src).some(entry => entry.duration > 0);
    }, [route, version, after], route + ' with loaded ' + version);
    const asset = await evaluate(() => {
      const sheet = document.getElementById('variant-style');
      const labels = [...document.querySelectorAll('.version-label')];
      return { css: new URL(sheet.href).pathname, loaded: !!sheet.sheet, js: new URL(document.getElementById('variant-script').src).pathname,
        labels: labels.map(label => [label.textContent, getComputedStyle(label).textTransform]),
        current: labels.filter(label => label.getAttribute('aria-current') === 'true').map(label => label.textContent),
        switchAction: document.getElementById('versionToggle').getAttribute('aria-label') };
    });
    const base = route.startsWith(prefix + '/') ? prefix : '';
    assert.deepEqual(asset, {
      css: base + '/style-' + version + '.css', loaded: true, js: base + '/script-' + version + '.js',
      labels: [['glass', 'none'], ['acid', 'none']], current: [versionNames[version]],
      switchAction: `切换到 ${version === 'v2' ? 'acid' : 'glass'} 界面`
    }, route);
  }

  async function visit(route, version) {
    const previous = await evaluate(() => performance.timeOrigin);
    const navigation = await send('Page.navigate', { url: web.origin + route });
    assert.ok(!navigation.errorText, navigation.errorText);
    await ready(route, version, previous);
  }

  async function position(selector, scroll = true) {
    const point = await evaluate(async (selector, scroll) => {
      const el = document.querySelector(selector);
      if (scroll) {
        el?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      const rect = el?.getBoundingClientRect();
      return rect && { x: Math.max(1, rect.left) + Math.min(rect.width, innerWidth - Math.max(1, rect.left) - 1) / 2,
        y: rect.top + rect.height / 2 };
    }, selector, scroll);
    assert.ok(point, selector);
    return point;
  }

  async function click(selector) {
    const point = await position(selector);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
  }

  async function tap(selector) {
    const point = await position(selector);
    assert.ok(await evaluate((selector, { x, y }) => document.elementFromPoint(x, y)?.closest(selector) != null,
      selector, point), 'Touch target hidden or covered: ' + selector + ' ' + JSON.stringify(point));
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  async function key(key, windowsVirtualKeyCode) {
    const options = { key, code: key, windowsVirtualKeyCode };
    if (key === 'Enter') await send('Input.dispatchKeyEvent', { type: 'keyDown', ...options, text: '\r' });
    else await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...options });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...options });
  }

  async function chooseVersion(route, version) {
    const previous = await evaluate(() => performance.timeOrigin);
    await click('#versionToggle');
    await ready(route, version, previous);
    assert.equal(await evaluate(key => localStorage.getItem(key), versionKey), version);
  }

  async function focus(selector) {
    await evaluate(selector => document.querySelector(selector).focus(), selector);
  }

  async function activateProjectLinks(touch) {
    const selectors = ['.project-primary-link', '.project-repository-link'];
    const destinations = ['https://solutions.for-nobody.com/input-flow', 'https://github.com/for-nobody/input-flow'];
    await evaluate(() => {
      window.projectActivations = [];
      document.querySelector('.project-links').addEventListener('click', event => {
        const link = event.target.closest('a');
        if (!link) return;
        event.preventDefault();
        window.projectActivations.push(link.href);
      });
    });
    for (const selector of selectors) {
      if (touch) {
        await tap(selector);
      } else {
        await key('Tab', 9);
        assert.ok(await evaluate(selector => document.activeElement.matches(selector) &&
          getComputedStyle(document.activeElement).outlineStyle === 'solid', selector));
        await key('Enter', 13);
      }
    }
    if (!touch) {
      await click(selectors[0]);
      destinations.push(destinations[0]);
    }
    assert.deepEqual(await evaluate(() => window.projectActivations), destinations);
  }

  async function checkProjectCard(label) {
    await waitFor(() => !document.getElementById('panel-solution').getAnimations()
      .some(animation => animation.playState === 'running'), [], label + ' panel transition');
    await evaluate(() => document.querySelector('#panel-solution .project-card')
      .scrollIntoView({ block: 'center', behavior: 'instant' }));
    const layout = await evaluate(() => {
      const card = document.querySelector('#panel-solution .project-card');
      const panel = card.closest('section');
      const bounds = card.getBoundingClientRect();
      const parts = [...card.querySelectorAll('h3, p, dl div, a')];
      const boxes = parts.map(part => part.getBoundingClientRect());
      const links = [...card.querySelectorAll('a')];
      const root = document.documentElement;
      return {
        available: !panel.inert && panel.getAttribute('aria-hidden') !== 'true' && getComputedStyle(panel).visibility === 'visible',
        title: card.querySelector('h3').textContent,
        status: card.querySelector('.project-status').textContent,
        overflow: root.scrollWidth - root.clientWidth,
        inView: bounds.left >= 0 && bounds.right <= innerWidth,
        clip: boxes.some(({ width, height, left, right, top, bottom }) =>
          !width || !height || left < bounds.left || right > bounds.right || top < bounds.top || bottom > bounds.bottom),
        overlap: boxes.some((box, index) => boxes.slice(index + 1).some(other =>
          box.left < other.right && other.left < box.right && box.top < other.bottom && other.top < box.bottom)),
        links: links.map(link => {
          const { left, top, width, height } = link.getBoundingClientRect();
          const target = document.elementFromPoint(left + width / 2, top + height / 2);
          return { width, height, reachable: target?.closest('a') === link };
        })
      };
    });
    assert.ok(layout.available && layout.inView && layout.overflow <= 1 && !layout.clip && !layout.overlap,
      label + ' ' + JSON.stringify(layout));
    assert.equal(layout.title, 'InputFlow');
    assert.equal(layout.status, '详情页建设中');
    assert.equal(layout.links.length, 2);
    assert.ok(layout.links.every(({ width, height, reachable }) => width >= 44 && height >= 44 && reachable),
      label + ' ' + JSON.stringify(layout.links));
  }

  async function theme() {
    return evaluate(() => [document.documentElement.dataset.theme,
      document.getElementById('themeToggle').getAttribute('aria-pressed')]);
  }

  const background = () => evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg-deep'));

  async function expectVortex(label) {
    await waitFor(() => !document.body.getAnimations().some(animation => animation.animationName === 'pageEnter'),
      [], label + ' pageEnter');
    const changes = await measureVortex(browser);
    assert.ok(changes.filter(percent => percent >= 50).length >= 2,
      label + ' vortex pixel changes by region (%): ' + changes.join(', '));
    return changes.join('/');
  }

  async function checkHomeVortex(version, mode) {
    const label = version + ' ' + mode;
    const afterEntry = await expectVortex(label + ' after pageEnter');
    const previous = await evaluate(() => performance.timeOrigin);
    await send('Page.reload');
    await ready('/', version, previous);
    assert.equal((await theme())[0], mode);
    await delay(5000);
    const afterReload = await expectVortex(label + ' five seconds after reload');
    console.log('PASS ' + versionNames[version] + ' ' + mode + ' vortex pixels (%) after entry ' + afterEntry + ', after reload ' + afterReload);
  }

  await viewport(1440, 900);
  await visit('/', 'v3');
  assert.deepEqual(await theme(), ['dark', 'false']);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await waitFor(() => document.documentElement.dataset.theme === 'light', [], 'initial system light preference');
  assert.equal(await evaluate(key => localStorage.getItem(key), themeKey), null);
  await viewport(1440, 900);
  await waitFor(() => document.documentElement.dataset.theme === 'dark', [], 'restored system dark preference');
  const acidDark = await background();
  await checkHomeVortex('v3', 'dark');
  await click('#themeToggle');
  assert.deepEqual(await theme(), ['light', 'true']);
  assert.notEqual(await background(), acidDark);
  await checkHomeVortex('v3', 'light');
  await chooseVersion('/', 'v2');
  assert.deepEqual(await theme(), ['light', 'true']);
  const glassLight = await background();
  await checkHomeVortex('v2', 'light');
  await click('#themeToggle');
  assert.deepEqual(await theme(), ['dark', 'false']);
  assert.notEqual(await background(), glassLight);
  await checkHomeVortex('v2', 'dark');
  await click('#themeToggle');
  assert.deepEqual(await theme(), ['light', 'true']);
  await click('.glass-nav-vertical a[href="/about/"]');
  await ready('/about/', 'v2');
  assert.ok(await evaluate(() => document.querySelector('.constellation-map') && document.querySelector('.stat-num-glitch')));
  await click('.glass-nav-vertical a[href="/projects/"]');
  await ready('/projects/', 'v2');
  await chooseVersion('/projects/', 'v3');
  assert.deepEqual(await theme(), ['light', 'true']);
  await evaluate(() => history.back());
  await ready('/about/', 'v3');
  await evaluate(() => history.forward());
  await ready('/projects/', 'v3');
  assert.equal(await evaluate(key => localStorage.getItem(key), themeKey), 'light');
  // Check a corrupted choice and the ordinary refresh path on a nested route.
  await evaluate(key => localStorage.setItem(key, 'unknown-version'), versionKey);
  const prior = await evaluate(() => performance.timeOrigin);
  await send('Page.reload');
  await ready('/projects/', 'v3', prior);
  assert.deepEqual(await theme(), ['light', 'true']);
  console.log('PASS default acid, glass/acid names, theme independence, navigation, reload, history and invalid storage');

  const secondTab = await browser.openTab();
  try {
    await secondTab.send('Page.navigate', { url: web.origin + '/about/' });
    await secondTab.waitFor(() => location.pathname === '/about/' && document.readyState === 'complete' &&
      document.getElementById('versionToggle')?.disabled === false &&
      document.documentElement.dataset.uiVersion === 'v3' && document.documentElement.dataset.theme === 'light', [], 'second tab ready');
    await secondTab.evaluate(() => document.getElementById('themeToggle').click());
    await waitFor(() => document.documentElement.dataset.theme === 'dark', [], 'dark theme propagated across tabs');
    for (const version of ['v2', 'v3']) {
      const previous = await evaluate(() => performance.timeOrigin);
      await secondTab.evaluate(() => document.getElementById('versionToggle').click());
      await ready('/projects/', version, previous);
      await secondTab.waitFor(version => document.readyState === 'complete' && document.documentElement.dataset.uiVersion === version &&
        document.getElementById('versionToggle')?.disabled === false, [version], 'second tab switched UI');
      assert.deepEqual(await theme(), ['dark', 'false']);
      assert.equal(await evaluate(key => localStorage.getItem(key), versionKey), version);
    }
    await secondTab.evaluate(() => document.getElementById('themeToggle').click());
    await waitFor(() => document.documentElement.dataset.theme === 'light', [], 'light theme propagated across tabs');
  } finally {
    await secondTab.close();
    await send('Page.bringToFront');
  }
  console.log('PASS glass and acid preferences and light/dark synchronize across tabs');

  await visit('/', 'v3');
  await click('.glass-nav-vertical a[href="/archives/"]');
  await ready('/archives/', 'v3');
  await click('[data-filter="other"]');
  assert.equal(await evaluate(() => document.querySelectorAll('.article-card-waterfall:not([hidden])').length), 1);
  await click('[data-filter="tech"]');
  assert.ok(await evaluate(() => !document.querySelector('[data-filter-empty]').hidden));
  await click('[data-filter="all"]');
  await click('.article-card-waterfall h2 a');
  await ready(singlePostPath, 'v3');
  assert.equal(await evaluate(() => document.querySelector('.nav-btn-glass.active').getAttribute('href')), '/archives/');
  console.log('PASS unclassified fixture post is reachable, empty filter and reset work');

  const archive = prefix + '/archives/';
  for (const [versionIndex, version] of ['v3', 'v2'].entries()) {
    await visit(archive, 'v3');
    if (versionIndex) await chooseVersion(archive, version);
    for (const key of ['tech', 'life', 'thought', 'tutorial', 'other', 'all']) {
      await click('[data-filter="' + key + '"]');
      const expected = expectedArchiveOrder.slice(0, 10).map(number => expectedGroups[number - 1]).filter(groups =>
        key === 'all' || groups.includes(key) || (key === 'other' && !groups.length)).length;
      const state = await evaluate(() => ({
        visible: document.querySelectorAll('.article-card-waterfall:not([hidden])').length,
        pressed: document.querySelector('.filter-pill[aria-pressed="true"]').dataset.filter
      }));
      assert.deepEqual(state, { visible: expected, pressed: key }, key + ' ' + version);
    }
    await evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...await position('.tree-tag-btn[data-category="tech"]') });
    await waitFor(() => !document.getElementById('droplet-tech').hidden, [], 'hover opens tree panel');
    const link = '#droplet-tech .droplet-title';
    const buttonPoint = await position('.tree-tag-btn[data-category="tech"]', false);
    const linkPoint = await position(link, false);
    // Cross the shared boundary from the trigger into the panel with the mouse.
    for (let step = 1; step <= 4; step++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved',
        x: buttonPoint.x + (linkPoint.x - buttonPoint.x) * step / 4,
        y: buttonPoint.y + (linkPoint.y - buttonPoint.y) * step / 4 });
    }
    assert.equal(await evaluate(() => document.getElementById('droplet-tech').hidden), false);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 145, y: 25 });
    await focus('#themeToggle');
    await key('Tab', 9);
    assert.equal(await evaluate(() => document.activeElement.dataset.category), 'tech');
    assert.equal(await evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await key('Enter', 13);
    assert.equal(await evaluate(() => document.activeElement.getAttribute('aria-expanded')), 'true');
    await key('Tab', 9);
    assert.equal(await evaluate(() => document.activeElement.className), 'droplet-title');
    await key('Escape', 27);
    assert.equal(await evaluate(() => document.activeElement.getAttribute('aria-expanded')), 'false');
    await key('Enter', 13);
    await key('Tab', 9);
    await key('Enter', 13);
    await ready(prefix + lastPost, version);
    await visit(archive, version);
    await click('[rel=next]');
    await ready(archive + 'page/2/', version);
    assert.equal(await evaluate(() => document.querySelectorAll('.article-card-waterfall').length), 3);
    await click('[rel=prev]');
    await ready(archive, version);
    await visit(prefix + lastPost, version);
    await evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await waitFor(() => parseFloat(document.getElementById('progress-bar').style.width) > 95, [], 'reading progress');
    await expectVortex(version + ' after scrolling the article');
    assert.ok(await evaluate(() => document.querySelector('.post-content img').naturalWidth > 0));
    assert.ok(await evaluate(() => document.querySelector('.post-content .highlight .code pre').textContent.includes('abcd')));
    const taxonomy = await evaluate(() => decodeURIComponent(new URL(document.querySelector('.post-taxonomies a').href).pathname));
    assert.match(taxonomy, /\/categories\//);
    await click('.post-taxonomies a');
    await ready(taxonomy, version);
    assert.equal(await evaluate(() => document.querySelector('.nav-btn-glass.active').getAttribute('href')), archive);
    // Reset before visiting the other version using the same origin.
    await evaluate(key => localStorage.removeItem(key), versionKey);
    console.log('PASS ' + version + ' nested routes, filters, tree mouse/keyboard, pagination, detail and progress');
  }

  for (const version of ['v3', 'v2']) {
    await viewport(1440, 900);
    await visit('/', 'v3');
    if (version === 'v2') await chooseVersion('/', 'v2');
    for (const [width, height, touch] of [[1440, 900, false], [768, 1024, true], [390, 844, true]]) {
      await viewport(width, height, touch, touch);
      for (const route of [prefix + '/', prefix + '/about/', archive, prefix + lastPost, prefix + '/projects/']) {
        await visit(route, version);
        const layout = await evaluate(touch => {
          const root = document.documentElement;
          const nav = document.querySelector('.glass-nav-vertical').getBoundingClientRect();
          const main = document.querySelector('main');
          const heading = main.querySelector('h1, .logo-glitch').getBoundingClientRect();
          return {
            overflow: root.scrollWidth - root.clientWidth,
            blocked: touch ? heading.top < nav.bottom : heading.left < nav.right && heading.top < nav.bottom,
            navHeight: nav.height,
            navInView: nav.left >= 0 && nav.right <= innerWidth
          };
        }, touch);
        assert.ok(layout.overflow <= 1 && !layout.blocked && layout.navInView,
          version + ' ' + width + ' ' + route + ' ' + JSON.stringify(layout));
        if (width === 390) await expectVortex(version + ' ' + width + ' reduced motion ' + route);
        if (route === archive && touch) {
          await tap('.tree-tag-btn[data-category="tech"]');
          assert.equal(await evaluate(() => document.getElementById('droplet-tech').hidden), false);
          assert.ok(await evaluate(() => {
            const panel = document.getElementById('droplet-tech').getBoundingClientRect();
            return panel.left >= 0 && panel.right <= innerWidth;
          }));
          await tap('[data-filter="life"]');
          await waitFor(() => document.querySelector('.filter-pill[aria-pressed="true"]').dataset.filter === 'life',
            [], 'touch article filter');
        }
        if (route.endsWith('/projects/')) {
          const categories = ['cpp', 'algorithm', 'solution'];
          assert.deepEqual(await evaluate(() => [...document.querySelectorAll('.project-tag-btn')]
            .map(button => button.dataset.category)), categories);
          if (touch) {
            assert.ok(await evaluate(() => [...document.querySelectorAll('.project-tag-btn')].every(el => {
              const rect = el.getBoundingClientRect();
              return rect.width >= 44 && rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth;
            })));
          } else {
            await focus('#themeToggle');
          }
          for (const category of categories) {
            const button = `.project-tag-btn[data-category="${category}"]`;
            if (touch) {
              await tap(button);
            } else {
              await key('Tab', 9);
              assert.equal(await evaluate(() => document.activeElement.dataset.category), category);
              assert.ok(await evaluate(() => document.activeElement.getBoundingClientRect().right <= innerWidth));
              await key('Enter', 13);
              assert.ok(await evaluate(() => Boolean(document.querySelector('.circle-reveal-overlay.expanding'))));
            }
            await waitFor(id => document.getElementById(id).classList.contains('active'), ['panel-' + category], 'project panel');
            assert.deepEqual(await evaluate(() => ({
              pressed: [...document.querySelectorAll('.project-tag-btn[aria-pressed="true"]')].map(button => button.dataset.category),
              panel: [...document.querySelectorAll(':is(.project-default-panel, .project-category-panel)[aria-hidden="false"]')]
                .map(panel => panel.id),
              interactive: [...document.querySelectorAll(':is(.project-default-panel, .project-category-panel):not([inert])')]
                .map(panel => panel.id)
            })), { pressed: [category], panel: ['panel-' + category], interactive: ['panel-' + category] });
            if (!touch) await waitFor(() => !document.querySelector('.circle-reveal-overlay.collapsing'), [], 'project transition');
            if (category === 'solution') {
              await activateProjectLinks(touch);
              if (!touch) await focus(button);
            }
            if (touch) await tap(button);
            else await key('Enter', 13);
            await waitFor(() => document.getElementById('panel-default').classList.contains('active'), [], 'project reset');
            if (!touch) await waitFor(() => !document.querySelector('.circle-reveal-overlay.collapsing'), [], 'project reset transition');
            assert.ok(await evaluate(() => {
              const link = document.querySelector('.project-primary-link');
              link.focus();
              return document.activeElement !== link && link.closest('section').inert;
            }), 'Inactive solution link must be inert and unfocusable');
          }
        }
        if (process.env.STAGE1_SCREENSHOTS && width !== 768 && (route === archive || route.endsWith('/projects/'))) {
          await evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          if (!touch) await delay(1600);
          const name = version + '-' + width + '-' + (route === archive ? 'archives' : 'projects') + '.png';
          const { data } = await send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(process.env.STAGE1_SCREENSHOTS, name), Buffer.from(data, 'base64'));
        }
      }
      console.log('PASS ' + version + ' ' + width + 'x' + height + ' 5 layouts, ' + (touch ? 'touch and reduced motion' : 'keyboard and project transition'));
    }
    await evaluate(key => localStorage.removeItem(key), versionKey);
  }

  async function capture(name) {
    if (!process.env.STAGE1_SCREENSHOTS) return;
    await waitFor(() => !document.getAnimations().some(animation =>
      animation.playState === 'running' && Number.isFinite(animation.effect.getComputedTiming().endTime)),
    [], name + ' entrance and panel transitions');
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(process.env.STAGE1_SCREENSHOTS, name + '.png'), Buffer.from(data, 'base64'));
  }

  const about = prefix + '/about/';
  const projects = prefix + '/projects/';
  for (const version of ['v3', 'v2']) {
    await viewport(1440, 900);
    // Load the legacy stored IDs directly before checking either appearance.
    await evaluate((key, version) => localStorage.setItem(key, version), versionKey, version);
    await visit(about, version);
    for (const mode of ['dark', 'light']) {
      const appearance = `${versionNames[version]}-${mode}`;
      await viewport(1440, 900);
      if ((await theme())[0] !== mode) await key('t', 84);
      assert.deepEqual(await theme(), [mode, String(mode === 'light')]);
      assert.equal(await evaluate(key => localStorage.getItem(key), themeKey), mode);
      assert.equal(await evaluate(key => localStorage.getItem(key), versionKey), version);
      for (const route of [prefix + '/', about, archive, prefix + lastPost, projects]) {
        await visit(route, version);
        assert.deepEqual(await theme(), [mode, String(mode === 'light')]);
        assert.ok(await evaluate(() => document.querySelector('main h1').getBoundingClientRect().width > 0));
        await expectVortex(appearance + ' ' + route);
      }
      for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 800]]) {
        const touch = width <= 768;
        const showPolygon = width > 600;
        const label = `${appearance} ${width}x${height}`;
        await viewport(width, height, touch, touch);
        await visit(about, version);
        await position('.constellation-map');
        const offset = await checkConstellation(evaluate, showPolygon, label);
        if (width === 1440) {
          for (let index = 1; index <= 7; index++) {
            const core = `.skill-node:nth-child(${index}) .node-core`;
            await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...await position(core, false) });
            assert.notEqual(await evaluate(selector => getComputedStyle(document.querySelector(selector)).transform, core), 'none');
            await checkConstellation(evaluate, true, `${label} hover ${index}`);
          }
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
          await checkConstellation(evaluate, true, `${label} after hover`);
        }
        if (!showPolygon) {
          await tap('.skill-node:first-child .node-core');
          assert.equal(await evaluate(() => getComputedStyle(document.querySelector('.node-core')).transform), 'none');
          await checkConstellation(evaluate, false, `${label} after touch`);
        }
        console.log(`PASS ${label} constellation ${showPolygon ? `max offset ${offset.toFixed(3)} CSS px` : 'wrapping with hidden outline'}`);

        if (width === 1440 || !showPolygon) await capture(`task04-about-${appearance}-${width}`);

        await visit(projects, version);
        const solution = '.project-tag-btn[data-category="solution"]';
        if (touch) {
          await tap(solution);
        } else {
          await focus(solution);
          await key('Enter', 13);
        }
        await waitFor(() => document.getElementById('panel-solution').classList.contains('active') &&
          !document.querySelector('.circle-reveal-overlay:is(.expanding, .collapsing)'), [], 'solution panel settled');
        await checkProjectCard(label);
        if (width === 1440 || !showPolygon) await capture(`task05-projects-${appearance}-${width}`);
        console.log(`PASS ${label} InputFlow card and links fit`);
      }
    }
  }
  console.log('PASS both appearance preferences, T shortcut, 20 page backgrounds and constellation geometry');

  await viewport(390, 844, true, true);
  await evaluate(([version, theme]) => {
    localStorage.removeItem(version);
    localStorage.removeItem(theme);
  }, [versionKey, themeKey]);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Object.defineProperty(window, "localStorage", { get() { throw new Error("storage denied"); } });'
  });
  await visit(archive, 'v3');
  assert.ok(await evaluate(() => document.getElementById('versionToggle').disabled));
  await tap('#themeToggle');
  assert.deepEqual(await theme(), ['light', 'true']);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.navigate', { url: web.origin + archive });
  await waitFor(() => document.readyState === 'complete' &&
    !document.querySelector('#variant-script') && document.querySelector('.article-card-waterfall'), [], 'no-JS archive');
  assert.equal(await evaluate(() => [...document.querySelectorAll('.article-card-waterfall')]
    .filter(card => getComputedStyle(card).display !== 'none').length), 10);
  assert.ok(await evaluate(() => document.querySelector('.archive-filters').hidden &&
    document.querySelector('#articlesTree').hidden));
  await send('Page.navigate', { url: web.origin + about });
  await waitFor(() => document.readyState === 'complete' && document.querySelector('.constellation-map'), [], 'no-JS about');
  assert.deepEqual(await evaluate(() => [...document.querySelectorAll('.node-label')].map(label => label.textContent)),
    ['QT', 'React', 'Node.js', 'Docker', '数据库', 'NGINX', 'Python']);
  assert.ok(await evaluate(() => document.getElementById('versionToggle').disabled &&
    document.querySelector('.version-label[aria-current="true"]').textContent === 'acid'));
  await checkConstellation(evaluate, false, 'JavaScript-disabled about');
  console.log('PASS blocked storage and JavaScript-disabled archive and skill labels');

  await send('Page.navigate', { url: web.origin + projects });
  await waitFor(() => document.readyState === 'complete' && document.getElementById('showcase-input-flow-title'), [], 'no-JS projects');
  assert.ok(await evaluate(() => document.getElementById('projectTagSidebar').hidden &&
    [...document.querySelectorAll('.project-category-panel')].every(panel =>
      !panel.inert && getComputedStyle(panel).visibility === 'visible')));
  await checkProjectCard('JavaScript-disabled projects');
  await focus('.project-primary-link');
  assert.equal(await evaluate(() => document.activeElement.href), 'https://solutions.for-nobody.com/input-flow');
  await key('Tab', 9);
  assert.equal(await evaluate(() => document.activeElement.href), 'https://github.com/for-nobody/input-flow');
  await capture('task05-projects-no-js-390');
  console.log('PASS JavaScript-disabled project sections and tab order');

  assert.deepEqual(browser.exceptions, [], 'uncaught browser exceptions');
  assert.deepEqual(browser.consoleErrors, [], 'console errors');
  assert.deepEqual(web.failures, [], 'missing local routes or assets');
  assert.deepEqual(browser.networkErrors.filter(error => error.url?.startsWith(web.origin)), [], 'local network errors');
  const externalErrors = browser.networkErrors.filter(error => error.url && !error.url.startsWith(web.origin));
  const externalFailures = browser.responses.filter(response => response.status >= 400 && !response.url.startsWith(web.origin));
  console.log('HTTP responses:', browser.responses.length, 'local 404s:', web.failures.length);
  if (externalErrors.length || externalFailures.length) {
    console.log('External resource errors:', JSON.stringify([...new Set(externalErrors.map(error => error.error))]),
      [...new Set(externalFailures.map(response => response.status))]);
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  try {
    await browser?.close();
    await web?.close();
  } finally {
    fixtures.forEach(fixture => fixture.close());
  }
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
