const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium, serve } = require('./chromium.cjs');
const { buildFixture, lastPost, singlePostPath, expectedGroups, expectedArchiveOrder } = require('./site-fixture.cjs');
const { measureBackground } = require('./vortex.cjs');
const { checkSkillMatrix } = require('./constellation.cjs');
const { faviconFiles } = require('../../art_resources/favicon-formats.cjs');

const prefix = '/preview/blog';
const fixtures = [];
const defaultIcons = new Set(faviconFiles.flatMap(file => ['/' + file.path, prefix + '/' + file.path]));
let web;
let browser;

async function run() {
  fixtures.push(buildFixture(13, prefix), buildFixture(1));
  web = await serve(fixtures);
  browser = await openChromium();
  const { send, evaluate, waitFor } = browser;
  console.log(browser.version);

  const versionKey = 'nobody-lab-ui';
  const legacyKey = 'nobody-lab-version';
  async function viewport(width, height, touch = false, reduce = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch });
    await send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-color-scheme', value: 'dark' },
      { name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }
    ] });
  }

  async function ready(route, version, after = 0) {
    const pathname = decodeURIComponent(new URL(route, web.origin).pathname);
    await waitFor((route, version, after) => document.readyState === 'complete' &&
      decodeURIComponent(location.pathname) === route &&
      performance.timeOrigin > after &&
      !document.documentElement.hasAttribute('data-theme-pending') &&
      document.getElementById('theme-root').dataset.activeTheme === version,
    [pathname, version, after], route + ' with active ' + version);
    const asset = await evaluate(() => {
      const sheet = document.querySelector('link[data-theme-style]');
      const root = document.getElementById('theme-root');
      return {
        css: new URL(sheet.href).pathname,
        loaded: Boolean(sheet.sheet),
        count: ['main', 'nav[aria-label="主导航"]', 'footer'].map(selector => root.querySelectorAll(selector).length),
        ids: [...document.querySelectorAll('[id]')].map(node => node.id),
        requests: performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname),
        controls: document.querySelectorAll('#themeToggle, #versionToggle').length
      };
    });
    const base = route.startsWith(prefix + '/') ? prefix : '';
    assert.equal(asset.css, base + '/' + version + '/theme.css', route);
    assert.ok(asset.loaded, route);
    assert.deepEqual(asset.count, [1, 1, 1], route);
    assert.equal(new Set(asset.ids).size, asset.ids.length, route);
    assert.ok(asset.requests.includes(base + '/' + version + '/theme.js'), route);
    assert.equal(asset.controls, 0, route);
    return asset.requests;
  }

  async function visit(route, version) {
    const { previous, href } = await evaluate(() => ({ previous: performance.timeOrigin, href: location.href }));
    const target = new URL(route, web.origin).href;
    const navigation = target === href ? await send('Page.reload') : await send('Page.navigate', { url: target });
    assert.ok(!navigation.errorText, navigation.errorText);
    return ready(route, version, previous);
  }

  async function select(version, route) {
    await evaluate((key, value) => localStorage.setItem(key, value), versionKey, version);
    return visit(route, version);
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
    const hit = await evaluate((selector, { x, y }) => {
      const target = document.elementFromPoint(x, y);
      const button = document.querySelector(selector);
      return {
        matches: target?.closest(selector) != null,
        target: target?.outerHTML.slice(0, 220),
        button: button.getBoundingClientRect().toJSON(),
        visibility: getComputedStyle(button).visibility,
        scroll: scrollY
      };
    }, selector, point);
    assert.ok(hit.matches, 'Touch target hidden or covered: ' + selector + ' ' + JSON.stringify({ point, hit }));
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
    assert.ok(await evaluate(version => window.nobodyLabTheme.set(version), version));
    const requests = await ready(route, version, previous);
    assert.equal(await evaluate(() => location.href), new URL(route, web.origin).href);
    assert.equal(await evaluate(() => window.nobodyLabTheme.get()), version);
    assert.equal(await evaluate(key => localStorage.getItem(key), versionKey), version);
    return requests;
  }

  async function assertRuptureOnly(requests) {
    assert.ok(!requests.some(url => url.includes('/glass/')), requests.join(', '));
    assert.ok(await evaluate(() =>
      !document.querySelector('#theme-root [data-optical-field], #theme-root [data-scene], #theme-root [data-optic-ready]')));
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
    await waitFor(() => !document.querySelector('.project-card').closest('section').getAnimations()
      .some(animation => animation.playState === 'running'), [], label + ' panel transition');
    await evaluate(() => document.querySelector('.project-card')
      .scrollIntoView({ block: 'center', behavior: 'instant' }));
    const layout = await evaluate(() => {
      const card = document.querySelector('.project-card');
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

  async function expectField(label) {
    await waitFor(() => !document.body.getAnimations().some(animation => animation.animationName === 'pageEnter'),
      [], label + ' pageEnter');
    await waitFor(() => ['live', 'static'].includes(document.querySelector('[data-optical-field]')?.dataset.fieldMode), [], label + ' field');
    const changes = await measureBackground(browser, '[data-optical-field]');
    assert.ok(changes.filter(percent => percent >= 50).length >= 2,
      label + ' field pixel changes by region (%): ' + changes.join(', '));
    return changes.join('/');
  }

  async function expectRegionalField(label) {
    const changes = await measureBackground(browser, '[data-region-field]');
    assert.ok(changes.filter(percent => percent >= 50).length >= 2,
      label + ' regional field pixel changes by region (%): ' + changes.join(', '));
  }

  await viewport(1440, 900);
  await assertRuptureOnly(await visit('/', 'rupture'));
  await assertRuptureOnly(await visit(singlePostPath, 'rupture'));
  await assertRuptureOnly(await visit('/', 'rupture'));
  const glassRequests = await chooseVersion('/', 'glass');
  assert.ok(!glassRequests.some(url => url.includes('/rupture/') && !defaultIcons.has(url)));
  const afterEntry = await expectField('glass after entry');
  const previous = await evaluate(() => performance.timeOrigin);
  await send('Page.reload');
  await ready('/', 'glass', previous);
  await delay(5000);
  const afterReload = await expectField('glass after refresh');
  console.log('PASS glass field pixels after entry and five seconds after reload:', afterEntry, afterReload);

  for (const theme of ['glass', 'rupture']) {
    await select(theme, '/');
    if (theme === 'glass') await waitFor(() => !document.body.getAnimations().some(animation =>
      animation.animationName === 'pageEnter' || animation.transitionProperty === 'background-color'), [], 'glass palette settled');
    const palette = await evaluate(() => getComputedStyle(document.body).backgroundColor);
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await key('t', 84);
    assert.equal(await evaluate(() => getComputedStyle(document.body).backgroundColor), palette);
    await viewport(1440, 900);
  }

  for (const [current, legacy, stored] of [
    [null, 'v2', 'rupture'],
    ['invalid', 'v2', 'rupture'],
    ['invalid', 'v3', 'rupture'],
    ['invalid', 'acid', 'rupture'],
    ['invalid', 'invalid', 'invalid']
  ]) {
    await evaluate(([key, previousKey, current, legacy]) => {
      if (current === null) localStorage.removeItem(key);
      else localStorage.setItem(key, current);
      localStorage.setItem(previousKey, legacy);
      localStorage.setItem('nobody-lab-theme', 'light');
      localStorage.setItem('unrelated', 'keep');
    }, [versionKey, legacyKey, current, legacy]);
    await assertRuptureOnly(await visit('/', 'rupture'));
    assert.deepEqual(await evaluate(key => [localStorage.getItem(key), localStorage.getItem('unrelated'),
      localStorage.getItem('nobody-lab-theme')], versionKey), [stored, 'keep', 'light']);
  }
  await evaluate(key => localStorage.setItem(key, 'v2'), legacyKey);
  await chooseVersion('/', 'glass');
  await visit('/', 'glass');
  await click('[aria-label="主导航"] a[href="/about/"]');
  await ready('/about/', 'glass');
  await click('[aria-label="主导航"] a[href="/projects/"]');
  await ready('/projects/', 'glass');
  await assertRuptureOnly(await chooseVersion('/projects/', 'rupture'));
  await assertRuptureOnly(await visit('/projects/', 'rupture'));
  await evaluate(key => localStorage.removeItem(key), legacyKey);
  await evaluate(() => history.back());
  await ready('/about/', 'rupture');
  await evaluate(() => history.forward());
  await ready('/projects/', 'rupture');

  const secondTab = await browser.openTab();
  try {
    await secondTab.send('Page.navigate', { url: web.origin + '/about/' });
    await secondTab.waitFor(() => location.pathname === '/about/' && document.readyState === 'complete' &&
      document.getElementById('theme-root')?.dataset.activeTheme === 'rupture', [], 'second tab ready');
    for (const version of ['glass', 'rupture']) {
      const earlier = await evaluate(() => performance.timeOrigin);
      assert.ok(await secondTab.evaluate(theme => window.nobodyLabTheme.set(theme), version));
      await ready('/projects/', version, earlier);
      await secondTab.waitFor(theme => document.readyState === 'complete' &&
        !document.documentElement.hasAttribute('data-theme-pending') &&
        document.getElementById('theme-root')?.dataset.activeTheme === theme, [version], 'second tab switched theme');
    }
  } finally {
    await secondTab.close();
    await send('Page.bringToFront');
  }
  console.log('PASS default Rupture and asset isolation, old v2/v3/acid migration, explicit Glass precedence, same-URL console selection, reload, cross-page, history and cross-tab selection');

  await visit('/', 'rupture');
  await click('[aria-label="主导航"] a[href="/archives/"]');
  await ready('/archives/', 'rupture');
  await click('[data-filter="other"]');
  assert.equal(await evaluate(() => document.querySelectorAll('[data-archive-item]:not([hidden])').length), 1);
  await click('[data-filter="tech"]');
  assert.ok(await evaluate(() => !document.querySelector('[data-filter-empty]').hidden));
  await click('[data-filter="all"]');
  await click('[data-archive-item] h2 a');
  await ready(singlePostPath, 'rupture');
  assert.equal(await evaluate(() => document.querySelector('[aria-label="主导航"] [aria-current]').getAttribute('href')), '/archives/');
  console.log('PASS unclassified fixture post is reachable, empty filter and reset work');

  const archive = prefix + '/archives/';
  for (const version of ['rupture', 'glass']) {
    await select(version, archive);
    for (const key of ['tech', 'life', 'thought', 'tutorial', 'other', 'all']) {
      await click('[data-filter="' + key + '"]');
      const expected = expectedArchiveOrder.slice(0, 10).map(number => expectedGroups[number - 1]).filter(groups =>
        key === 'all' || groups.includes(key) || (key === 'other' && !groups.length)).length;
      const state = await evaluate(() => ({
        visible: document.querySelectorAll('[data-archive-item]:not([hidden])').length,
        pressed: document.querySelector('[data-filter][aria-pressed="true"]').dataset.filter
      }));
      assert.deepEqual(state, { visible: expected, pressed: key }, key + ' ' + version);
    }
    await evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...await position('[data-tree-toggle][data-category="tech"]') });
    await waitFor(() => !document.getElementById(document.querySelector('[data-tree-toggle][data-category="tech"]').getAttribute('aria-controls')).hidden, [], 'hover opens tree panel');
    const link = '#' + await evaluate(() => document.querySelector('[data-tree-toggle][data-category="tech"]').getAttribute('aria-controls')) + ' a';
    const buttonPoint = await position('[data-tree-toggle][data-category="tech"]', false);
    const linkPoint = await position(link, false);
    // Cross the shared boundary from the trigger into the panel with the mouse.
    for (let step = 1; step <= 4; step++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved',
        x: buttonPoint.x + (linkPoint.x - buttonPoint.x) * step / 4,
        y: buttonPoint.y + (linkPoint.y - buttonPoint.y) * step / 4 });
    }
    assert.equal(await evaluate(() => document.getElementById(document.querySelector('[data-tree-toggle][data-category="tech"]').getAttribute('aria-controls')).hidden), false);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 145, y: 25 });
    await focus('[aria-label="主导航"] a:last-child');
    await key('Tab', 9);
    assert.equal(await evaluate(() => document.activeElement.dataset.category), 'tech');
    assert.equal(await evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await key('Enter', 13);
    assert.equal(await evaluate(() => document.activeElement.getAttribute('aria-expanded')), 'true');
    await key('Tab', 9);
    assert.ok(await evaluate(selector => document.activeElement.matches(selector), link));
    await key('Escape', 27);
    assert.equal(await evaluate(() => document.activeElement.getAttribute('aria-expanded')), 'false');
    await key('Enter', 13);
    await key('Tab', 9);
    await key('Enter', 13);
    await ready(prefix + lastPost, version);
    await visit(archive, version);
    await click('[rel=next]');
    await ready(archive + 'page/2/', version);
    assert.equal(await evaluate(() => document.querySelectorAll('[data-archive-item]').length), 3);
    await click('[rel=prev]');
    await ready(archive, version);
    await visit(prefix + lastPost, version);
    await evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await waitFor(() => parseFloat(document.querySelector('[data-reading-progress]').style.width) > 95, [], 'reading progress');
    if (version === 'glass') await expectRegionalField(version + ' after scrolling the article');
    assert.ok(await evaluate(() => document.querySelector('.post-content img').naturalWidth > 0));
    assert.ok(await evaluate(() => document.querySelector('.post-content .highlight .code pre').textContent.includes('abcd')));
    const taxonomy = await evaluate(() => decodeURIComponent(new URL(document.querySelector('.post-taxonomies a').href).pathname));
    assert.match(taxonomy, /\/categories\//);
    await click('.post-taxonomies a');
    await ready(taxonomy, version);
    assert.equal(await evaluate(() => document.querySelector('[aria-label="主导航"] [aria-current]').getAttribute('href')), archive);
    // Reset before visiting the other version using the same origin.
    await evaluate(key => localStorage.removeItem(key), versionKey);
    console.log('PASS ' + version + ' nested routes, filters, tree mouse/keyboard, pagination, detail and progress');
  }

  for (const version of ['rupture', 'glass']) {
    await viewport(1440, 900);
    await select(version, '/');
    for (const [width, height, touch] of [[1440, 900, false], [768, 1024, true], [390, 844, true]]) {
      await viewport(width, height, touch, touch);
      for (const route of [prefix + '/', prefix + '/about/', archive, prefix + lastPost, prefix + '/projects/']) {
        await visit(route, version);
        const layout = await evaluate((touch, version) => {
          const root = document.documentElement;
          const nav = document.querySelector('[aria-label="主导航"]').getBoundingClientRect();
          const main = document.querySelector('main');
          const heading = main.querySelector('h1, .logo-glitch').getBoundingClientRect();
          return {
            overflow: root.scrollWidth - root.clientWidth,
            blocked: version === 'glass'
              ? heading.top < nav.bottom && heading.bottom > nav.top && heading.left < nav.right && heading.right > nav.left
              : touch ? heading.top < nav.bottom : heading.left < nav.right && heading.top < nav.bottom,
            navHeight: nav.height,
            navInView: nav.left >= 0 && nav.right <= innerWidth
          };
        }, touch, version);
        assert.ok(layout.overflow <= 1 && !layout.blocked && layout.navInView,
          version + ' ' + width + ' ' + route + ' ' + JSON.stringify(layout));
        if (width === 390 && version === 'glass') {
          const label = version + ' ' + width + ' reduced motion ' + route;
          if (route === prefix + '/') await expectField(label);
          else await expectRegionalField(label);
        }
        if (route === archive && touch) {
          await tap('[data-tree-toggle][data-category="tech"]');
          assert.equal(await evaluate(() => document.getElementById(document.querySelector('[data-tree-toggle][data-category="tech"]').getAttribute('aria-controls')).hidden), false);
          assert.ok(await evaluate(() => {
            const panel = document.getElementById(document.querySelector('[data-tree-toggle][data-category="tech"]').getAttribute('aria-controls')).getBoundingClientRect();
            return panel.left >= 0 && panel.right <= innerWidth;
          }));
          await tap('[data-filter="life"]');
          await waitFor(() => document.querySelector('[data-filter][aria-pressed="true"]').dataset.filter === 'life',
            [], 'touch article filter');
        }
        if (route.endsWith('/projects/')) {
          const categories = ['cpp', 'algorithm', 'solution'];
          assert.deepEqual(await evaluate(() => [...document.querySelectorAll('[data-project-toggle]')]
            .map(button => button.dataset.category)), categories);
          if (touch) {
            assert.ok(await evaluate(() => [...document.querySelectorAll('[data-project-toggle]')].every(el => {
              const rect = el.getBoundingClientRect();
              return rect.width >= 44 && rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth;
            })));
          } else {
            await focus('[aria-label="主导航"] a:last-child');
          }
          for (const category of categories) {
            const button = `[data-project-toggle][data-category="${category}"]`;
            if (touch) {
              await tap(button);
            } else {
              await key('Tab', 9);
              assert.equal(await evaluate(() => document.activeElement.dataset.category), category);
              assert.ok(await evaluate(() => document.activeElement.getBoundingClientRect().right <= innerWidth));
              await key('Enter', 13);
              if (version === 'glass') assert.equal(await evaluate(selector => document.querySelector(selector).getAttribute('aria-pressed'), button), 'true');
            }
            const panelId = await evaluate(selector => document.querySelector(selector).getAttribute('aria-controls'), button);
            await waitFor(id => document.getElementById(id).getAttribute('aria-hidden') === 'false', [panelId], 'project panel');
            assert.deepEqual(await evaluate(() => ({
              pressed: [...document.querySelectorAll('[data-project-toggle][aria-pressed="true"]')].map(button => button.dataset.category),
              panel: [...document.querySelectorAll('[data-project-panel][aria-hidden="false"]')]
                .map(panel => panel.id),
              interactive: [...document.querySelectorAll('[data-project-panel]:not([inert])')]
                .map(panel => panel.id)
            })), { pressed: [category], panel: [panelId], interactive: [panelId] });
            if (category === 'solution') {
              await waitFor(id => {
                const panel = document.getElementById(id);
                return getComputedStyle(panel).visibility === 'visible' &&
                  !panel.getAnimations().some(animation => animation.playState === 'running');
              }, [panelId], 'solution panel visible after transition');
              await activateProjectLinks(touch);
              if (!touch) await focus(button);
            }
            if (touch) await tap(button);
            else await key('Enter', 13);
            await waitFor(() => document.querySelector('[data-project-default]').getAttribute('aria-hidden') === 'false', [], 'project reset');
            assert.ok(await evaluate(() => {
              const link = document.querySelector('.project-primary-link');
              link.focus();
              return document.activeElement !== link && link.closest('section').inert;
            }), 'Inactive solution link must be inert and unfocusable');
          }
        }
        if (process.env.STAGE1_SCREENSHOTS && width !== 768) {
          await evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          const name = route === prefix + '/' ? 'home' : route === prefix + lastPost ? 'post' : route.split('/').at(-2);
          await capture(version + '-' + width + '-' + name);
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
  for (const version of ['glass', 'rupture']) {
    await viewport(1440, 900);
    await select(version, about);
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 800]]) {
      const touch = width <= 768;
      const label = version + ' ' + width + 'x' + height;
      await viewport(width, height, touch, touch);
      await visit(about, version);
      assert.deepEqual(await evaluate(() => [...document.querySelectorAll('.node-label')].map(node => node.textContent.trim())),
        ['QT', 'React', 'Node.js', 'Docker', '数据库', 'NGINX', 'Python']);
      if (version === 'glass') {
        await position('[data-skill-matrix]');
        await waitFor(() => document.querySelector('[data-skill-matrix][data-optic-ready]') &&
          !document.getAnimations().some(animation => animation.playState === 'running' &&
            Number.isFinite(animation.effect?.getComputedTiming().endTime)), [], label + ' settled engraving');
        const stable = await checkSkillMatrix(evaluate, label);
        if (width === 1440) {
          for (let index = 1; index <= 7; index++) {
            const core = '[data-skill]:nth-child(' + index + ')';
            await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...await position(core, false) });
            assert.deepEqual(await checkSkillMatrix(evaluate, label + ' hover ' + index), stable);
          }
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
          assert.deepEqual(await checkSkillMatrix(evaluate, label + ' after hover'), stable);
        } else if (touch) {
          await tap('[data-skill]:first-child');
          assert.deepEqual(await checkSkillMatrix(evaluate, label + ' after touch'), stable);
        }
        console.log('PASS ' + label + ' engraved skill layout and stable labels');
      }

      await visit(projects, version);
      const solution = '[data-project-toggle][data-category="solution"]';
      if (touch) await tap(solution);
      else {
        await focus(solution);
        await key('Enter', 13);
      }
      await waitFor(() => !document.querySelector('.project-card').closest('section').inert &&
        !document.querySelector('.circle-reveal-overlay:is(.expanding, .collapsing)'), [], 'solution panel settled');
      await checkProjectCard(label);
      if (width === 1440 || width <= 600) await capture(version + '-' + width + '-inputflow');
      console.log('PASS ' + label + ' InputFlow card and links fit');
    }
  }

  await viewport(390, 844, true, true);
  await evaluate(key => localStorage.setItem(key, 'glass'), versionKey);
  for (const resource of ['theme.css', 'theme.js']) {
    const errorsBefore = browser.networkErrors.length;
    await send('Network.setBlockedURLs', { urls: ['*' + prefix + '/glass/' + resource] });
    await visit(archive, 'rupture');
    assert.ok(browser.networkErrors.slice(errorsBefore).some(error => error.url?.endsWith('/glass/' + resource)),
      'expected alternate resource to be blocked: ' + resource);
    browser.networkErrors.splice(errorsBefore, 1);
    await send('Network.setBlockedURLs', { urls: [] });
  }

  const missing = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'document.addEventListener("DOMContentLoaded", () => document.getElementById("glass-template").remove());'
  });
  await visit(archive, 'rupture');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: missing.identifier });

  const deniedRead = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Object.defineProperty(window, "localStorage", { get() { throw new Error("storage denied"); } });'
  });
  await visit(archive, 'rupture');
  assert.ok(await evaluate(() => !window.nobodyLabTheme.set('glass')));
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: deniedRead.identifier });
  const deniedWrite = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'Storage.prototype.setItem = () => { throw new Error("write denied"); };'
  });
  await visit(archive, 'glass');
  assert.ok(await evaluate(() => !window.nobodyLabTheme.set('rupture')));
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: deniedWrite.identifier });
  await visit(archive, 'glass');
  console.log('PASS CSS and JS failure, missing template, denied storage reads and writes');

  // Sample painted states under the same cold, throttled navigation for either preference.
  const frames = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.themeFrames = [];
    function frame(at) {
      const root = document.getElementById('theme-root');
      if (root && Number(getComputedStyle(root).opacity) > 0) {
        window.themeFrames.push({ time: Math.round(at), theme: root.dataset.activeTheme });
      }
      if (window.themeFrames.length < 4 && at < 5000) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  ` });
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Network.emulateNetworkConditions', { offline: false, latency: 120,
    downloadThroughput: 400000, uploadThroughput: 150000 });
  for (const version of ['glass', 'rupture']) {
    const requests = await select(version, prefix + lastPost + '?view=1#Markdown-小节');
    await waitFor(() => window.themeFrames.length > 0, [], 'painted frame');
    const state = await evaluate(() => ({
      frames: window.themeFrames,
      query: location.search,
      hash: decodeURIComponent(location.hash),
      anchors: document.querySelectorAll('[data-prose] h2[id]').length,
      landing: document.querySelector('[data-prose] h2[id]').getBoundingClientRect().top
    }));
    assert.ok(state.frames.every(frame => frame.theme === version), JSON.stringify(state));
    assert.equal(state.query, '?view=1');
    assert.equal(state.hash, '#Markdown-小节');
    assert.equal(state.anchors, 1);
    assert.ok(state.landing >= 0 && state.landing < 500, JSON.stringify(state));
    const inactive = version === 'glass' ? 'rupture' : 'glass';
    assert.ok(!requests.some(path => path.startsWith(prefix + '/' + inactive + '/') && !defaultIcons.has(path)), requests.join(', '));
    if (process.env.STAGE1_SCREENSHOTS) {
      fs.writeFileSync(path.join(process.env.STAGE1_SCREENSHOTS, version + '-startup.json'), JSON.stringify({ ...state, requests }, null, 2));
    }
    await capture(version + '-hash-cold');
  }
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Network.setCacheDisabled', { cacheDisabled: false });
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: frames.identifier });
  console.log('PASS throttled first visible frames, same query/hash and inactive-theme requests');

  await send('Emulation.setScriptExecutionDisabled', { value: true });
  await send('Page.navigate', { url: web.origin + archive });
  await waitFor(() => document.readyState === 'complete' &&
    document.querySelector('[data-archive-item]') && document.getElementById('theme-root').dataset.activeTheme === 'rupture',
  [], 'no-JS archive');
  assert.equal(await evaluate(() => [...document.querySelectorAll('[data-archive-item]')]
    .filter(card => getComputedStyle(card).display !== 'none').length), 10);
  assert.ok(await evaluate(() => document.querySelector('[data-archive-filters]').hidden &&
    document.querySelector('[data-archive-tree]').hidden));
  await send('Page.navigate', { url: web.origin + about });
  await waitFor(() => document.readyState === 'complete' && document.querySelector('.node-label'), [], 'no-JS about');
  assert.deepEqual(await evaluate(() => [...document.querySelectorAll('.node-label')].map(label => label.textContent)),
    ['QT', 'React', 'Node.js', 'Docker', '数据库', 'NGINX', 'Python']);

  await send('Page.navigate', { url: web.origin + projects });
  await waitFor(() => document.readyState === 'complete' && document.getElementById('showcase-input-flow-title'), [], 'no-JS projects');
  assert.ok(await evaluate(() => document.querySelector('[data-project-controls]').hidden &&
    [...document.querySelectorAll('[data-project-panel]:not([data-project-default])')].every(panel =>
      !panel.inert && getComputedStyle(panel).visibility === 'visible')));
  await checkProjectCard('JavaScript-disabled projects');
  await focus('.project-primary-link');
  assert.equal(await evaluate(() => document.activeElement.href), 'https://solutions.for-nobody.com/input-flow');
  await key('Tab', 9);
  assert.equal(await evaluate(() => document.activeElement.href), 'https://github.com/for-nobody/input-flow');
  await capture('rupture-no-js-390-projects');
  console.log('PASS JavaScript-disabled archive, skills, project sections and tab order');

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
