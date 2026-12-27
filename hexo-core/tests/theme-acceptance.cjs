const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { openChromium, serve } = require('./chromium.cjs');
const { checkConstellation, checkSkillMatrix } = require('./constellation.cjs');
const { measurePerformance, recordFilmstrip } = require('./theme-performance.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');
const { faviconFiles } = require('../../art_resources/favicon-formats.cjs');
const { verifyLibrary } = require('../../art_resources/verify.cjs');

const publicDir = path.resolve(__dirname, '../public');
const base = 'http://127.0.0.1';
const productionOrigin = 'https://lab.for-nobody.com';
const themes = ['rupture', 'glass'];
const viewports = [[320, 800], [360, 800], [390, 844], [680, 844], [681, 844], [720, 450], [768, 1024],
  [999, 768], [1000, 768], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440]];
const labels = ['QT', 'React', 'Node.js', 'Docker', '数据库', 'NGINX', 'Python'];
const firstPost = '/2026/01/28/qt-01-first-project/';
const codeLabels = new Map([['c++', 'C++'], ['cpp', 'C++'], ['css', 'CSS'], ['txt', 'TXT'], ['cmake', 'CMake'],
  ['bash', 'Bash'], ['javascript', 'JavaScript']]);

function filesIn(directory) {
  return fs.readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(directory, path.join(entry.parentPath, entry.name)).replaceAll(path.sep, '/'))
    .sort();
}

function publicationAudit() {
  const files = filesIn(publicDir);
  const published = new Set(files);
  const pages = new Map();
  const ids = new Map();
  const icons = faviconFiles.map(file => file.path).sort();
  let checkedLinks = 0;
  const { cityPath, cityText, checkCity } = require('./ihateit-page.cjs');
  const controlFiles = ['.nojekyll', 'CNAME', 'robots.txt', 'sitemap.xml', cityPath];
  assert.ok(controlFiles.every(name => published.has(name)));
  assert.ok(files.every(name => name.endsWith('.html') || icons.includes(name) || controlFiles.includes(name) ||
    /^(?:core|glass|rupture)\/.+\.(?:css|js|webp)$/.test(name)));
  assert.deepEqual(files.filter(name => /\.(?:svg|png|ico)$/.test(name)), icons);
  verifyLibrary(path.resolve(__dirname, '../../art_resources/rupture'), 'rupture', publicDir);
  verifyLibrary(path.resolve(__dirname, '../../art_resources/glass'), 'glass', publicDir);
  const media = files.filter(name => name.endsWith('.webp'));
  assert.deepEqual(media.filter(name => name.startsWith('rupture/assets/')).map(name => path.basename(name)),
    ['about-orb.webp', 'archive-terrain.webp', 'hero-bust-small.webp', 'hero-bust.webp',
      'hero-horizon-small.webp', 'hero-horizon.webp', 'hero-signal.webp', 'project-shards.webp']);
  const credits = fs.readFileSync(path.join(__dirname, '../themes/nobody-lab/ASSET_CREDITS.md'), 'utf8');
  const index = [...credits.matchAll(/`\/((?:rupture|glass)\/assets\/[^\x60]+)` \| [^|]+ \| [^|]+ \| (\d+) \|/g)];
  assert.equal(index.length, media.length + icons.length);
  assert.deepEqual(index.map(([, file]) => file).sort(), [...media, ...icons].sort());
  for (const [, file, bytes] of index) {
    assert.equal(fs.statSync(path.join(publicDir, file)).size, Number(bytes), file);
  }

  // Only inspect locally published text, and report the file rather than matching values.
  const privateText = /(?:AKIA|ASIA)[A-Z0-9]{16}|(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{24,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|[a-z]:[\\/]users[\\/][^<>"'\s]+|[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/iu;
  const retiredUi = /themeToggle|versionToggle|prefers-color-scheme|My First Post|fixture-(?:single|[0-9]{2})/u;
  for (const file of files.filter(name => /\.(?:html|css|js)$/.test(name))) {
    const data = fs.readFileSync(path.join(publicDir, file));
    const text = data.toString('utf8');
    const content = file === cityPath ? cityText(text) : text;
    assert.ok(!privateText.test(content), 'potential private material in ' + file);
    assert.doesNotMatch(content, retiredUi, 'retired/test UI in ' + file);
    if (file.endsWith('.css')) {
      const urls = [...content.matchAll(/url\(\s*["']?([^"'()]+)["']?\s*\)/g)].map(match => match[1].trim());
      for (const href of urls) checkLink(href, '/' + file);
    }
    if (!file.endsWith('.html')) continue;
    if (file === cityPath) {
      checkCity(data);
      continue;
    }
    const route = '/' + file.replace(/index\.html$/, '');
    const { document } = new JSDOM(content, { url: base + route }).window;
    const alternate = document.getElementById('glass-template')?.content;
    const active = document.getElementById('theme-root');
    assert.ok(alternate && active, route);
    assert.equal(active.dataset.activeTheme, 'rupture', route);
    const both = [active, alternate];
    assert.ok(both.every(view => view.querySelectorAll('main').length === 1), route);
    if (active.querySelector('[data-prose]')) assert.equal(alternate.querySelector('[data-prose]'), null, route);
    ids.set(file, new Set(both.flatMap(view => [...view.querySelectorAll('[id]')].map(element => element.id))));
    pages.set(route, [document, alternate]);
    assert.equal(document.querySelectorAll('head').length, 1, route);
    assert.deepEqual([...document.querySelectorAll('head link[rel="icon"]')].map(link => [
      new URL(link.href).pathname, link.type, link.getAttribute('sizes')
    ]), faviconFiles.map(file => ['/' + file.path, file.type, file.sizes]), route);
  }

  function checkLink(href, route) {
    const link = new URL(href, base + route);
    if (link.origin !== base && link.origin !== productionOrigin) return;
    const pathname = decodeURIComponent(link.pathname.slice(1));
    const file = pathname && !pathname.endsWith('/') ? pathname : pathname + 'index.html';
    assert.ok(published.has(file), route + ' → ' + href);
    // The shared post body is mounted into either shell, so its IDs are available in both.
    if (link.hash && ids.has(file)) assert.ok(ids.get(file).has(decodeURIComponent(link.hash.slice(1))), route + ' → ' + href);
    checkedLinks++;
  }

  for (const [route, views] of pages) {
    for (const view of views) {
      for (const node of view.querySelectorAll('a[href], link[href], script[src], img[src]')) {
        const href = node.getAttribute('href') || node.getAttribute('src');
        checkLink(href, route);
      }
      for (const node of view.querySelectorAll('img[srcset], source[srcset]')) {
        for (const candidate of node.getAttribute('srcset').split(',')) checkLink(candidate.trim().split(/\s+/, 1)[0], route);
      }
    }
    const script = views[0].querySelector('script[data-glass][data-rupture]');
    for (const root of Object.values(script.dataset)) {
      checkLink(root + 'theme.css', route);
      checkLink(root + 'theme.js', route);
    }
  }

  const routes = [...pages.keys()];
  const articles = routes.filter(route => /^\/\d{4}\/\d{2}\/\d{2}\//.test(route));
  assert.equal(articles.length, fs.readdirSync(path.join(__dirname, '../source/_posts')).filter(file => file.endsWith('.md')).length);
  return { files, routes, articles, checkedLinks };
}

async function run() {
  const evidence = createEvidenceDirectory();
  const save = (name, data) => fs.writeFileSync(path.join(evidence, name), JSON.stringify(data, null, 2) + '\n');
  console.log('Acceptance evidence:', path.relative(path.resolve(__dirname, '../..'), evidence));
  fs.mkdirSync(path.join(evidence, 'pages'), { recursive: true });
  const manifest = publicationAudit();
  save('publication.json', manifest);

  const web = await serve([{ publicDir, prefix: '' }], { cacheControl: 'public, max-age=600' });
  const browser = await openChromium().catch(async error => {
    await web.close();
    throw error;
  });
  const { send, evaluate, waitFor } = browser;
  const checks = [];
  const content = new Map();
  const inputs = [];
  const languages = [];
  const screenshots = [];
  const requestedAssets = [];

  async function viewport(width, height, mobile = width < 768, dpr = 1) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  }

  async function visit(route, theme) {
    const prev = await evaluate(() => ({ origin: performance.timeOrigin, url: location.href }));
    const url = new URL(route, web.origin).href;
    const nav = prev.url === url ? await send('Page.reload') : await send('Page.navigate', { url });
    assert.ok(!nav.errorText, nav.errorText);
    await waitFor((theme, previous) => performance.timeOrigin > previous && document.readyState === 'complete' &&
      document.getElementById('theme-root')?.dataset.activeTheme === theme &&
      !document.documentElement.hasAttribute('data-theme-pending'), [theme, prev.origin], route + ' ' + theme);
  }

  async function choose(theme) {
    await evaluate(theme => localStorage.setItem('nobody-lab-ui', theme), theme);
  }

  async function capture(name) {
    await waitFor(() => !document.getAnimations().some(animation =>
      animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime)),
    [], name + ' stable screenshot');
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const file = 'pages/' + name + '.png';
    fs.writeFileSync(path.join(evidence, file), Buffer.from(data, 'base64'));
    screenshots.push(file);
  }

  async function click(selector) {
    const point = await evaluate(async selector => {
      const target = document.querySelector(selector);
      const initial = target.getBoundingClientRect();
      if (initial.top < 0 || initial.bottom > innerHeight) {
        target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x: Math.max(1, x + width / 2), y: y + height / 2 };
    }, selector);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
    return point;
  }

  async function showProject() {
    const selector = '[data-project-toggle][data-category="solution"]';
    await click(selector);
    await waitFor(() => !document.querySelector('.project-card').closest('section').inert, [], 'InputFlow visible');
  }

  async function verifyLayout(theme, name, width, height) {
    const observed = await evaluate(() => {
      const root = document.getElementById('theme-root');
      const main = root.querySelector('main');
      const heading = main.querySelector('h1');
      const nav = root.querySelector('[aria-label="主导航"]');
      const mainRect = main.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      const headingRect = heading.getBoundingClientRect();
      const chassis = root.querySelector('.rupture-chassis')?.getBoundingClientRect();
      const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
      const hiddenArt = [...root.querySelectorAll('[data-background]')].every(node =>
        node.getAttribute('aria-hidden') === 'true' && getComputedStyle(node).pointerEvents === 'none' &&
        !node.querySelector('a, button, [tabindex]'));
      return {
        heading: heading.textContent.trim(), width: document.documentElement.clientWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        mains: document.querySelectorAll('main').length, progress: root.querySelectorAll('[data-reading-progress]').length,
        footers: document.querySelectorAll('footer').length, navs: document.querySelectorAll('[aria-label="主导航"]').length,
        left: mainRect.left, right: mainRect.right, headingWidth: headingRect.width,
        overlap: headingRect.top < navRect.bottom && headingRect.left < navRect.right &&
          headingRect.right > navRect.left && headingRect.bottom > navRect.top,
        current: nav.querySelectorAll('[aria-current]').length, ids: new Set(ids).size === ids.length,
        links: [...nav.querySelectorAll('a')].map(link => {
          const { width, height } = link.getBoundingClientRect();
          return { width, height, name: link.textContent.trim() };
        }),
        hiddenArt, chassisWidth: chassis?.width,
        proseWidth: main.querySelector('.post-content')?.getBoundingClientRect().width
      };
    });
    assert.ok(observed.heading && observed.headingWidth > 0 && observed.overflow <= 1 &&
      observed.left >= -1 && observed.right <= width + 1 && !observed.overlap &&
      observed.mains === 1 && observed.progress === 1 && observed.footers === 1 && observed.navs === 1 &&
      observed.current === 1 && observed.ids && observed.hiddenArt, JSON.stringify({ theme, name, width, observed }));
    assert.deepEqual(observed.links.map(link => link.name), ['首页', '关于我', '文章', '项目']);
    if (theme === 'rupture') {
      assert.ok(observed.links.every(({ width, height }) => width >= 44 && height >= 44));
      if (width === 2560) {
        assert.ok(Math.abs(observed.chassisWidth - observed.width) <= 1 &&
          Math.abs(observed.right - observed.width) <= 1, JSON.stringify(observed));
        if (name === 'article') assert.ok(observed.proseWidth <= 848);
      }
    }
    checks.push({ theme, name, width, height, ...observed });
  }

  try {
    const featured = [['home', '/'], ['about', '/about/'], ['archive', '/archives/'],
      ['article', firstPost], ['projects', '/projects/']];
    await viewport(1440, 900);
    await visit('/', 'rupture');
    for (const theme of themes) {
      await choose(theme);
      for (const route of manifest.routes) {
        await visit(route, theme);
        const active = await evaluate(() => {
          const root = document.getElementById('theme-root');
          const prose = root.querySelector('[data-prose]');
          const archive = [...root.querySelectorAll('[data-archive-item] h2 a')].map(link => link.getAttribute('href'));
          return {
            title: root.querySelector('h1').textContent.replace(/\s+/g, '').trim(),
            posts: archive,
            motto: [...root.querySelectorAll('.rupture-motto p, .origin-motto p')].map(node => node.textContent.trim()),
            profile: root.querySelector('.rupture-profile .rupture-panel p, .profile-inscription > p')?.textContent.trim(),
            profileLink: root.querySelector('.rupture-profile a, [data-optic-id="profile-link"]')?.href,
            article: prose ? {
              html: prose.innerHTML, headings: [...prose.querySelectorAll('[id]')].map(node => node.id),
              date: root.querySelector('header time[datetime]').dateTime,
              taxonomy: [...root.querySelectorAll('.post-taxonomies a')].map(node => [node.textContent, node.pathname])
            } : null
          };
        });
        assert.ok(active.title, route);
        if (theme === 'rupture') content.set(route, active);
        if (theme === 'glass') assert.deepEqual(active, content.get(route), route);
        if (route === '/') assert.deepEqual(active.motto, ['在确定性之外，', '寻找未被命名的可能。', '—— nobody，即无限。']);
        if (route === '/about/') {
          assert.equal(active.profile, '懒得写了喵，反正就是喵');
          assert.equal(active.profileLink, 'https://github.com/for-nobody');
        }
        if (manifest.articles.includes(route)) assert.ok(active.article?.headings.length, route);
        if (theme === 'rupture' && manifest.articles.includes(route)) {
          const blocks = await evaluate(() => [...document.querySelectorAll('[data-prose] figure.highlight')].map(figure => ({
            language: [...figure.classList].find(name => name !== 'highlight'),
            label: JSON.parse(getComputedStyle(figure, '::before').content)
          })));
          for (const block of blocks) assert.equal(block.label, codeLabels.get(block.language) ?? 'CODE', route);
          languages.push({ route, blocks });
        }
      }

      for (const [width, height] of viewports) {
        await viewport(width, height);
        for (const [name, route] of featured) {
          await visit(route, theme);
          await verifyLayout(theme, name, width, height);
          if (name === 'projects') {
            await showProject(theme);
            const project = await evaluate(() => {
              const card = document.querySelector('.project-card');
              return {
                title: card.querySelector('h3').textContent,
                status: card.querySelector('.project-status').textContent,
                description: card.querySelector('.project-description').textContent,
                facts: [...card.querySelectorAll('dd')].map(item => item.textContent),
                active: !card.closest('section').inert,
                links: [...card.querySelectorAll('a')].map(link => [link.href, link.rel, link.getBoundingClientRect().height])
              };
            });
            assert.equal(project.title, 'InputFlow');
            assert.equal(project.status, '详情页建设中');
            assert.match(project.description, /实验性触控板/);
            assert.deepEqual(project.facts, ['Windows', 'MIT', 'v1.0.0', 'Rust、Win32 API、WinUI 3']);
            assert.ok(project.active);
            assert.deepEqual(project.links.map(([url]) => url),
              ['https://github.com/for-nobody/input-flow']);
            assert.ok(project.links.every(([, rel, height]) => rel === 'noopener noreferrer' && height >= 44));
          }
          if (name === 'about') {
            assert.deepEqual(await evaluate(() => [...document.querySelectorAll('.node-label')].map(node => node.textContent)), labels);
            if ([1440, 390].includes(width)) {
              const target = theme === 'glass' ? '[data-skill-matrix]' : '.constellation-map';
              await evaluate(target => document.querySelector(target).scrollIntoView({ block: 'center', behavior: 'instant' }), target);
              if (theme === 'glass') {
                await waitFor(() => document.querySelector('[data-skill-matrix][data-optic-ready]'), [], 'skill matrix materials');
                await checkSkillMatrix(evaluate, theme + ' geometry ' + width);
              } else await checkConstellation(evaluate, width === 1440, theme + ' geometry ' + width);
              await capture(theme + '-skills-' + width);
              await evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
            }
          }
          if ((theme === 'rupture' && [320, 390, 680, 681, 999, 1000, 1440, 1920].includes(width)) ||
              (theme === 'glass' && [390, 1440].includes(width))) await capture(theme + '-' + name + '-' + width);
        }
      }
      console.log(theme + ' passed all ' + manifest.routes.length + ' routes and ' + viewports.length * featured.length + ' viewport/page checks');
    }

    await choose('rupture');
    await viewport(1440, 900, false);
    await visit(firstPost, 'rupture');
    const anchors = await evaluate(() => [...document.querySelectorAll('.rupture-contents a')].map(link => {
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      return { href: link.hash, destination: target?.closest('[data-prose]') !== null && Boolean(target) };
    }));
    assert.ok(anchors.length && anchors.every(anchor => anchor.destination));
    await click('.rupture-contents a');
    const articleLanding = await evaluate(() => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      return { top: target.getBoundingClientRect().top, hash: location.hash };
    });
    assert.ok(articleLanding.top >= 0 && articleLanding.top <= 96 && articleLanding.hash);
    await capture('rupture-directory-jump');
    inputs.push({ outline: anchors, anchorLanding: articleLanding });

    await viewport(390, 844);
    await visit(firstPost, 'rupture');
    const articleTop = await evaluate(() => document.querySelector('[data-prose]').offsetTop);
    await click('.rupture-contents summary');
    assert.ok(await evaluate(() => document.querySelector('.rupture-contents').open));
    assert.equal(await evaluate(() => document.querySelector('[data-prose]').offsetTop), articleTop);
    await capture('rupture-directory-mobile');
    await click('.rupture-contents a');
    assert.ok(await evaluate(() => location.hash && !document.querySelector('.rupture-contents').open &&
      document.querySelector(':target')?.getBoundingClientRect().top >= 0));
    await viewport(1440, 900, false);

    await visit('/', 'rupture');
    for (let step = 0; step < 6; step++) {
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    }
    const focus = await evaluate(() => {
      const button = document.activeElement;
      const style = getComputedStyle(button);
      const { x, y, width, height } = button.getBoundingClientRect();
      return {
        name: button.textContent.trim(), outline: style.outlineStyle, color: style.outlineColor,
        width, height, hit: document.elementFromPoint(x + width / 2, y + height / 2)?.closest('a') === button
      };
    });
    assert.ok(focus.name.includes('浏览文章') && focus.hit && focus.outline === 'solid' &&
      focus.width >= 44 && focus.height >= 44, JSON.stringify(focus));
    await capture('rupture-cta-focus');
    inputs.push({ focus });

    const colorPairs = await measureContrast(browser, { visit, choose, showProject, viewport, focusColor: focus.color });
    const visibility = [];
    for (const theme of themes) {
      await choose(theme);
      await visit('/', theme);
      const hidden = await evaluate(async () => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
        const inactive = document.documentElement.hasAttribute('data-inactive');
        const field = document.querySelector('[data-optical-field]');
        const image = field?.querySelector('canvas') || document.querySelector('[data-background]');
        const playState = getComputedStyle(image).animationPlayState;
        const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await frames();
        const animation = image.getAnimations()[0];
        const pixelStamp = () => [...image.getContext('2d').getImageData(2, 15, 6, 36).data].join();
        const before = field ? pixelStamp() : animation?.currentTime;
        await frames();
        const after = field ? pixelStamp() : animation?.currentTime;
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        return { inactive, playState, restored: !document.documentElement.hasAttribute('data-inactive'),
          before: field ? before.length : before, after: field ? after.length : after, unchanged: before === after, field: !!field };
      });
      assert.ok(hidden.inactive && hidden.restored);
      if (theme === 'rupture') assert.equal(hidden.playState, 'paused');
      if (theme === 'glass') assert.ok(hidden.field && hidden.before > 0 && hidden.unchanged);
      visibility.push({ theme, ...hidden });
    }
    inputs.push({ visibility, colorPairs });

    for (const theme of themes) {
      await choose(theme);
      await viewport(390, 844, true);
      const result = await recordFilmstrip(browser, () => visit('/', theme), evidence, theme);
      requestedAssets.push({ theme, ...result });
    }
    save('functional.json', { browser: browser.version, site: web.origin, checks, inputs, screenshots, requestedAssets, languages,
      content: [...content.entries()].map(([route, { title, posts, article }]) =>
        ({ route, title, posts, article: article && { date: article.date, headings: article.headings, taxonomy: article.taxonomy } })) });

    const performance = await measurePerformance(browser, { visit, choose, viewport, click, firstPost, save });
    assert.deepEqual(browser.exceptions, [], 'uncaught browser exceptions');
    assert.deepEqual(browser.consoleErrors, [], 'console errors');
    assert.deepEqual(web.failures, [], 'missing or bad HTTP paths');
    assert.deepEqual(browser.networkErrors.filter(error => error.url?.startsWith(web.origin)), [], 'unexpected local network errors');
    save('network.json', { responses: browser.responses.map(entry => [entry.url, entry.status]),
      errors: browser.networkErrors, local404s: web.failures, performance });
    console.log('PASS ' + checks.length + ' layout checks, ' + manifest.checkedLinks + ' static links and ' + browser.responses.length + ' HTTP responses');
  } finally {
    await browser.close();
    await web.close();
  }
}

async function measureContrast(browser, { visit, choose, showProject, viewport, focusColor }) {
  const samples = [];
  const luma = rgb => rgb.reduce((value, component, index) => {
    const channel = component / 255;
    const linear = channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    return value + [.2126, .7152, .0722][index] * linear;
  }, 0);
  const contrast = (a, b) => (Math.max(luma(a), luma(b)) + .05) / (Math.min(luma(a), luma(b)) + .05);
  const examples = [
    { route: '/', name: 'brand', selector: '.rupture-brand', pseudo: '::before', minimum: 4.5 },
    { route: '/', name: 'selected navigation', selector: '.rupture-navigation [aria-current]', pseudo: '::before', minimum: 4.5 },
    { route: '/', name: 'green action', selector: '.rupture-button', pseudo: '::before', minimum: 4.5 },
    { route: '/', name: 'focus ring', selector: '.rupture-button', background: '.rupture-poster', activeColor: focusColor, minimum: 3 },
    { route: '/about/', name: 'about text', selector: '.rupture-profile .rupture-panel p', background: '.rupture-profile .rupture-panel', minimum: 4.5 },
    { route: '/archives/', name: 'index description', selector: '.rupture-entry-content p', background: '.rupture-index article', minimum: 4.5 },
    { route: '/projects/', name: 'project heading', selector: '.rupture-project-heading h1', minimum: 3 },
    { route: firstPost, name: 'article text', selector: '[data-prose] p', background: 'body', minimum: 4.5 },
    { route: firstPost, name: 'article navigation', selector: '.rupture-back', background: 'body', minimum: 4.5 }
  ];
  for (const example of examples) {
    await visit(example.route, 'rupture');
    const colors = await browser.evaluate(({ selector, background, activeColor, pseudo }) => {
      const foreground = document.querySelector(selector);
      const backdrop = background ? document.querySelector(background) : foreground;
      const parse = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
      return [parse(activeColor || getComputedStyle(foreground).color),
        parse(getComputedStyle(backdrop, pseudo).backgroundColor)];
    }, example);
    const ratio = contrast(...colors);
    assert.ok(ratio >= example.minimum, example.name + ' ratio ' + ratio);
    samples.push({ name: example.name, colors, ratio: Number(ratio.toFixed(2)), threshold: example.minimum });
  }

  async function composite({ theme, route, selector, name, minimum, project = false }) {
    await choose(theme);
    await visit(route, theme);
    if (project) await showProject(theme);
    await browser.waitFor(() => !document.getAnimations().some(animation =>
      animation.playState === 'running' && Number.isFinite(animation.effect.getComputedTiming().endTime)),
    [], name + ' stable rendering');
    const target = await browser.evaluate(async selector => {
      const element = document.querySelector(selector);
      element.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const range = document.createRange();
      range.selectNodeContents(element);
      const { x, y, width, height } = range.getBoundingClientRect();
      const color = getComputedStyle(element).color.match(/[\d.]+/g).slice(0, 3).map(Number);
      element.style.color = 'transparent';
      element.style.textShadow = 'none';
      return { x, y, width, height, color };
    }, selector);
    const screenshot = await browser.send('Page.captureScreenshot', { format: 'png' });
    const pixels = await browser.evaluate(async (imageData, box) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + imageData;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      return [.1, .3, .5, .7, .9].map(portion => [...context.getImageData(
        Math.round(box.x + box.width * portion), Math.round(box.y + box.height / 2), 1, 1).data].slice(0, 3));
    }, screenshot.data, target);
    const ratio = Math.min(...pixels.map(pixel => contrast(target.color, pixel)));
    assert.ok(ratio >= minimum, name + ' minimum rendered contrast ' + ratio);
    samples.push({ name, foreground: target.color, backgroundSamples: pixels,
      ratio: Number(ratio.toFixed(2)), threshold: minimum });
  }
  await viewport(390, 844);
  await composite({ theme: 'rupture', route: '/', selector: '.rupture-poster h1', name: 'mobile poster over art', minimum: 3 });
  await composite({ theme: 'glass', route: '/', selector: '.footer-copy', name: 'glass footer composite', minimum: 4.5 });
  await composite({ theme: 'glass', route: '/projects/', selector: '.project-status', name: 'glass project status composite',
    minimum: 4.5, project: true });
  return samples;
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
