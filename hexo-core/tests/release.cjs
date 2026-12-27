const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { faviconFiles } = require('../../art_resources/favicon-formats.cjs');
const { openChromium, serve } = require('./chromium.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');
const { buildFixture, createTemporaryDirectory, removeTemporaryDirectory, singlePostPath } = require('./site-fixture.cjs');

const publicDir = path.resolve(__dirname, '../public');
const theme = path.resolve(__dirname, '../themes/nobody-lab/source');
const production = 'https://lab.for-nobody.com';
const license = 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh';
const namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const utf8 = new TextDecoder('utf-8', { fatal: true });
const messages = ['这里什么都没有喵。', 'The page you are looking for has been eaten by meow.'];
const controls = ['.nojekyll', 'CNAME', 'robots.txt', 'sitemap.xml'];
const { cityPath, cityText, checkCity } = require('./ihateit-page.cjs');
const assets = [
  'core/base.css', 'core/site.js',
  'rupture/theme.css', 'rupture/theme.js', 'rupture/tab-identity.js',
  'rupture/assets/about-orb.webp', 'rupture/assets/archive-terrain.webp', 'rupture/assets/project-shards.webp',
  'rupture/assets/hero-bust.webp', 'rupture/assets/hero-bust-small.webp', 'rupture/assets/hero-signal.webp',
  'rupture/assets/hero-horizon.webp', 'rupture/assets/hero-horizon-small.webp', ...faviconFiles.map(file => file.path),
  'glass/theme.css', 'glass/theme.js',
  'glass/components/catalog.js', 'glass/components/color.js', 'glass/components/paint.js',
  'glass/components/runtime.js', 'glass/components/surfaces.css',
  'glass/environment/field.js', 'glass/environment/home.css', 'glass/environment/painter.js',
  'glass/environment/paint-worker.js', 'glass/environment/passage.js', 'glass/environment/regions.js',
  'glass/environment/render.js', 'glass/environment/runtime.js', 'glass/environment/sculpture.js',
  'glass/environment/typography.js',
  'glass/optics/events.js', 'glass/optics/materials.js', 'glass/optics/transport.js', 'glass/optics/world.js',
  'glass/assets/david-optical-smooth-bust.webp', 'glass/assets/david-optical-smooth-bust-small.webp',
  'glass/assets/monumental-convex-lens-rim.webp', 'glass/assets/monumental-convex-lens-rim-small.webp'
];
const articlePath = /^\d{4}\/\d{2}\/\d{2}\/[^/]+\/index\.html$/;
const sitePage = /^(?:(?:about|projects|archives(?:\/\d{4}(?:\/\d{2})?)?(?:\/page\/\d+)?|(?:categories|tags)\/.+)\/)?index\.html$/;
const scanRules = [
  ['placeholder domain', /\bexample\.(?:com|org|net)\b/i],
  ['local or development URL', /(?:https?:)?\/\/(?:localhost\b|127\.\d+\.\d+\.\d+\b|0\.0\.0\.0\b|\[::1\])|\bfile:\/\//i],
  ['local user or workspace path', /\b[a-z]:[\\/](?:Users|documents|workspace)[\\/]|\/(?:Users|home|private\/var\/folders)\/[\w.-]+[/\\]/i],
  ['email address', /[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i],
  ['credential or private key', /(?:AKIA|ASIA)[A-Z0-9]{16}|(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:api[_-]?key|password|access[_-]?token|client[_-]?secret)\s*[:=]\s*["'][^"'<>\s]{8,}["']|\b(?:https?|ftp):\/\/[^\s/<>]+:[^\s/<>]+@/i],
  ['test content or debug output', /\bfixture-(?:\w+)|My First Post|\bconsole\.(?:log|debug)\s*\(|\bdebugger\s*;|sourceMappingURL=/]
];

function scan(name, text) {
  for (const [kind, pattern] of scanRules) assert.ok(!pattern.test(text), name + ': ' + kind);
}

function sha(data) {
  return createHash('sha256').update(data).digest('hex');
}

function readFiles(root) {
  assert.ok(!fs.lstatSync(root).isSymbolicLink(), 'Publication root is a symlink');
  return fs.readdirSync(root, { recursive: true, withFileTypes: true }).flatMap(entry => {
    const absolute = path.join(entry.parentPath, entry.name);
    const name = path.relative(root, absolute).split(path.sep).join('/');
    assert.ok(name && !name.startsWith('../') && !path.isAbsolute(name), 'Invalid publication path: ' + name);
    assert.ok(entry.isDirectory() || entry.isFile(), 'Non-regular publication entry: ' + name);
    return entry.isFile() ? [name] : [];
  }).sort();
}

function one(root, selector, name) {
  const items = root.querySelectorAll(selector);
  assert.equal(items.length, 1, name + ': expected one ' + selector);
  return items[0];
}

function articleMeta(document, name, origin) {
  const head = document.head;
  const title = one(head, 'title', name).textContent;
  const meta = key => one(head, 'meta[' + key + ']', name).content;
  const description = meta('name="description"');
  const article = articlePath.test(name);
  const noindex = head.querySelector('meta[name="robots"]')?.content === 'noindex';
  const expectedIndex = name !== '404.html' && name !== 'unlisted/index.html';
  assert.ok(title.endsWith('nobody-lab') && description.trim() && !/[\uFFFD]/u.test(title + description), name);
  assert.equal(noindex, !expectedIndex, name + ': indexing policy');
  assert.equal(meta('property="og:title"'), title, name);
  assert.equal(meta('name="twitter:title"'), title, name);
  assert.equal(meta('property="og:description"'), description, name);
  assert.equal(meta('name="twitter:description"'), description, name);
  assert.equal(meta('property="og:type"'), article ? 'article' : 'website', name);
  assert.equal(meta('name="twitter:card"'), 'summary', name);
  assert.equal(meta('name="author"'), 'nobody-lab', name);
  assert.equal(one(head, 'link[rel="license"]', name).href, license, name);
  assert.equal(head.querySelector('meta[property="og:image"], meta[name="twitter:image"], meta[property="article:modified_time"]'), null, name);
  if (article) {
    const date = meta('property="article:published_time"');
    assert.ok(Number.isFinite(Date.parse(date)), name + ': valid publication time');
    const published = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });
    assert.equal(published.format(new Date(date)), name.slice(0, 10).replaceAll('/', '-'), name);
  }
  if (noindex) {
    assert.equal(head.querySelector('link[rel="canonical"], meta[property="og:url"]'), null, name);
    return { title, description, canonical: null };
  }
  const route = name.replace(/(^|\/)index\.html$/, '$1');
  const canonical = new URL(route, origin + '/').href;
  assert.ok(one(head, 'link[rel="canonical"]', name).getAttribute('href') === canonical, name + ': canonical does not match route');
  assert.ok(meta('property="og:url"') === canonical, name + ': og:url does not match canonical');
  return { title, description, canonical };
}

function inspect(root, { origin = production, preview = false } = {}) {
  const files = readFiles(root);
  const required = ['index.html', '404.html', 'about/index.html', 'archives/index.html', 'projects/index.html',
    ...assets, ...(preview ? ['robots.txt', 'sitemap.xml'] : [...controls, cityPath])];
  for (const name of required) assert.ok(files.includes(name), 'Missing release file: ' + name);
  const pages = {};
  const manifest = [];
  for (const name of files) {
    const allowedFixture = preview && ['fixture-media/pixel.png', 'unlisted/index.html'].includes(name);
    assert.ok(required.includes(name) || sitePage.test(name) || articlePath.test(name) || allowedFixture,
      'Unapproved publication path: ' + name);
    const data = fs.readFileSync(path.join(root, name));
    manifest.push({ path: name, bytes: data.length, sha256: sha(data) });
    if (assets.includes(name)) {
      const source = fs.readFileSync(path.join(theme, name));
      const normalizeLines = buffer => utf8.decode(buffer).replaceAll('\r\n', '\n');
      const intact = /\.(?:js|css)$/.test(name) ? normalizeLines(data) === normalizeLines(source) : data.equals(source);
      assert.ok(intact, name + ': unexpected theme asset content');
    }
    if (!preview && (!/\.(?:png|ico|webp)$/.test(name))) {
      const text = utf8.decode(data);
      scan(name, name === cityPath ? cityText(text) : text);
    }
    if (name === cityPath) {
      checkCity(data);
      continue;
    }
    if (!name.endsWith('.html')) continue;
    const dom = new JSDOM(utf8.decode(data), { url: new URL(name, origin + '/') });
    try {
      const { document } = dom.window;
      assert.equal(document.documentElement.lang, 'zh-CN', name);
      pages[name] = articleMeta(document, name, origin);
      for (const view of [document.querySelector('#theme-root'), one(document, '#glass-template', name).content]) {
        assert.equal(view.querySelectorAll('main').length, 1, name);
        for (const link of view.querySelectorAll('a[href]')) {
          const target = new URL(link.getAttribute('href'), document.URL);
          assert.ok(target.origin === new URL(origin).origin || target.protocol === 'https:', name + ': unsafe link protocol');
          if (link.target === '_blank') {
            assert.ok(link.relList.contains('noopener') || link.relList.contains('noreferrer'), name + ': new tab can access its opener');
          }
        }
      }
    } finally {
      dom.window.close();
    }
  }

  const get = name => utf8.decode(fs.readFileSync(path.join(root, name)));
  const robots = preview ? 'User-agent: *\nDisallow: /\n' :
    'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n';
  assert.ok(get('robots.txt') === robots, 'Invalid robots.txt');
  if (preview) assert.ok(controls.slice(0, 2).every(name => !files.includes(name)), 'Pages controls leaked into preview');
  else {
    assert.ok(get('CNAME') === new URL(origin).hostname + '\n', 'Invalid CNAME');
    assert.equal(get('.nojekyll').length, 0, '.nojekyll must be empty');
  }
  const sitemap = new JSDOM(get('sitemap.xml'), { contentType: 'application/xml' });
  try {
    const { documentElement: sitemapRoot } = sitemap.window.document;
    assert.equal(sitemapRoot.namespaceURI, namespace);
    assert.equal(sitemapRoot.localName, 'urlset');
    const locations = [...sitemapRoot.children].map(entry => {
      assert.equal(entry.localName, 'url');
      assert.equal(entry.children.length, 1);
      return one(entry, 'loc', 'sitemap.xml').textContent;
    });
    const expected = Object.values(pages).map(page => page.canonical).filter(Boolean);
    assert.equal(new Set(locations).size, locations.length, 'Duplicate sitemap URL');
    assert.deepEqual(locations.sort(), expected.sort(), 'Sitemap and indexable HTML must agree');
  } finally {
    sitemap.window.close();
  }

  return { origin, totalBytes: manifest.reduce((sum, item) => sum + item.bytes, 0), files: manifest, pages };
}

function negativeFixtures(root) {
  const dir = createTemporaryDirectory();
  const copy = path.join(dir, 'public');
  const checks = [];
  try {
    fs.cpSync(root, copy, { recursive: true });
    function reject(name, replacement, error) {
      const file = path.join(copy, name);
      const original = fs.existsSync(file) ? fs.readFileSync(file) : null;
      if (replacement === null) fs.unlinkSync(file);
      else fs.writeFileSync(file, replacement);
      try {
        assert.throws(() => inspect(copy), error);
        checks.push({ path: name, rejected: error.source });
      } finally {
        if (original !== null) fs.writeFileSync(file, original);
        else fs.unlinkSync(file);
      }
    }
    const home = fs.readFileSync(path.join(copy, 'index.html'), 'utf8');
    reject(cityPath, '<!-- client_secret="only-a-test-credential" -->', /credential or private key/);
    reject(cityPath, 'data:image/webp;base64,QUJD', /Unexpected embedded WebP/);
    reject(cityPath, null, /Missing release file/);
    reject(cityPath, home, /Standalone IHATEIT page was modified/);
    reject('ihateit/extra.html', home, /Unapproved publication path/);
    reject('index.html', home.replace(/(rel="canonical" href=")[^"]+/, '$1https://wrong.invalid/'), /canonical does not match route/);
    reject('index.html', home.replace('</head>', '<meta name="description" content="duplicate"></head>'), /expected one meta/);
    reject('.nojekyll', null, /Missing release file/);
    reject('CNAME', 'https://lab.for-nobody.com/\n', /Invalid CNAME/);
    reject('sitemap.xml', fs.readFileSync(path.join(copy, 'sitemap.xml'), 'utf8')
      .replace('</urlset>', '<url><loc>https://lab.for-nobody.com/404.html</loc></url></urlset>'), /Sitemap and indexable HTML must agree/);
    reject('index.html', home.replace('</body>', '<!-- http://127.0.0.1:4000 -->\n</body>'), /local or development URL/);
    reject('index.html', home.replace('</body>', '<!-- client_secret="only-a-test-credential" -->\n</body>'), /credential or private key/);
    reject('internal-notes.txt', 'do not publish', /Unapproved publication path/);
    fs.symlinkSync(root, path.join(copy, 'unexpected-link'), process.platform === 'win32' ? 'junction' : 'dir');
    assert.throws(() => inspect(copy), /Non-regular publication entry/);
    checks.push({ path: 'unexpected-link', rejected: 'non-regular entry' });
    return checks;
  } finally {
    removeTemporaryDirectory(dir);
  }
}

async function browser404(fixtures, save, folder) {
  const web = await serve(fixtures, { fallback404: true });
  let browser;
  const checks = [];
  try {
    browser = await openChromium();
    for (const { prefix } of fixtures) {
      const requested = [prefix + '/missing-09a', prefix + '/missing-09a/deep/path/'];
      for (const route of requested) {
        const response = await fetch(web.origin + route, { redirect: 'manual' });
        assert.equal(response.status, 404, route);
        assert.equal(response.headers.get('location'), null, route);
        assert.ok((await response.text()).includes(messages[0]), route);
      }
      assert.equal((await fetch(web.origin + prefix + '/404.html')).status, 200);
      const deep = web.origin + requested[1];
      for (const [mode, width, height, js] of [['desktop', 1440, 900, true], ['mobile', 390, 844, true], ['no-js', 390, 844, false]]) {
        const start = browser.responses.length;
        await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: mode !== 'desktop' });
        await browser.send('Emulation.setScriptExecutionDisabled', { value: !js });
        await browser.send('Page.navigate', { url: deep });
        await browser.waitFor(() => document.readyState === 'complete' && document.querySelector('main h1')?.textContent === '404' &&
          !document.documentElement.hasAttribute('data-theme-pending'), [], '404 ready');
        const snapshot = await browser.evaluate(() => {
          const main = document.querySelector('main');
          const action = main.querySelector('a');
          const rect = action.getBoundingClientRect();
          return {
            theme: document.getElementById('theme-root').dataset.activeTheme,
            title: document.title, body: [...main.querySelectorAll('p')].map(p => p.textContent),
            href: action.getAttribute('href'), lang: main.querySelector('[lang="en"]').lang,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            target: [rect.width, rect.height],
            style: getComputedStyle(action).display
          };
        });
        assert.deepEqual(snapshot.body, messages);
        assert.equal(snapshot.lang, 'en');
        assert.equal(snapshot.theme, 'rupture');
        assert.equal(snapshot.title, js ? 'nobody-lab' : '404 | nobody-lab');
        assert.equal(snapshot.href, prefix + '/');
        assert.ok(snapshot.overflow <= 1 && snapshot.target.every(size => size >= 44), mode);
        const network = browser.responses.slice(start);
        assert.ok(network.some(({ url, status }) => url === deep && status === 404), mode + ': no real navigation 404');
        assert.ok(network.some(({ url, status }) => url === web.origin + prefix + '/rupture/theme.css' && status === 200), mode + ': missing CSS');
        assert.ok(network.every(({ url, status }) => new URL(url).pathname.startsWith(prefix + '/') &&
          new URL(url).origin === web.origin && !new URL(url).pathname.startsWith(prefix + '/glass/') &&
          (url === deep ? status === 404 : status < 400)), mode + ': unexpected resource requests');

        const key = async (key, code) => {
          for (const type of ['rawKeyDown', 'keyUp']) await browser.send('Input.dispatchKeyEvent', {
            type, key, code: key, windowsVirtualKeyCode: code
          });
        };
        let focused = false;
        for (let i = 0; i < 8 && !focused; i++) {
          await key('Tab', 9);
          focused = await browser.evaluate(() => document.activeElement.matches('main a') &&
            getComputedStyle(document.activeElement).outlineStyle === 'solid');
        }
        assert.ok(focused, mode + ': return link has no visible keyboard focus');
        const screenshot = '404-' + (prefix ? 'subpath-' : '') + mode + '.png';
        const { data } = await browser.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(folder, screenshot), Buffer.from(data, 'base64'));
        await key('Enter', 13);
        await browser.waitFor(url => location.href === url && document.readyState === 'complete', [web.origin + prefix + '/'], '404 keyboard return');
        checks.push({ prefix, mode, width, height, screenshot, status: 404, ...snapshot,
          assets: network.filter(entry => entry.url !== deep).map(entry => new URL(entry.url).pathname) });
      }
    }
    assert.deepEqual(browser.exceptions, [], 'Unexpected browser exceptions');
    assert.deepEqual(browser.consoleErrors, [], 'Unexpected console errors');
    save('404.json', { browser: browser.version, checks, expected404s: [...new Set(web.failures)] });
  } finally {
    await browser?.close();
    await web.close();
  }
}

async function main() {
  const [mode, directory, port] = process.argv.slice(2);
  if (mode === '--preview') {
    const root = directory ? path.resolve(directory) : publicDir;
    inspect(root);
    const web = await serve([{ publicDir: root, prefix: '' }], { fallback404: true, port: Number(port || 4090) });
    console.log('Production candidate preview: ' + web.origin + '/');
    return;
  }
  assert.equal(mode, undefined, 'Expected no arguments, or --preview [directory] [port]');
  const evidence = createEvidenceDirectory(process.env.RELEASE_EVIDENCE || path.resolve(__dirname,
    '../../artifacts/runs/09A/release-' + randomUUID()));
  const save = (name, data) => fs.writeFileSync(path.join(evidence, name), JSON.stringify(data, null, 2) + '\n');
  const publication = inspect(publicDir);
  save('publication.json', publication);
  save('negative-fixtures.json', negativeFixtures(publicDir));
  const prefix = '/preview/blog';
  const subpath = buildFixture(13, prefix, { noindexPage: true });
  try {
    const fixture = inspect(subpath.publicDir, { origin: 'http://127.0.0.1' + prefix, preview: true });
    assert.equal(fixture.pages['unlisted/index.html'].canonical, null);
    for (const [name, page] of Object.entries(fixture.pages).filter(([name]) => name.endsWith('/page/2/index.html'))) {
      assert.ok(page.title.includes('第 2 页') && page.canonical.endsWith('/page/2/'), name);
    }
    assert.ok(fixture.pages['archives/page/2/index.html']);
    assert.ok(fixture.pages['tags/标签/page/2/index.html']);
    save('subpath-publication.json', fixture);
    const description = '<em>指定摘要</em> "引号" &amp; &lt;标记&gt;';
    const withDescription = buildFixture(1, '', { description });
    try {
      const described = inspect(withDescription.publicDir, { origin: 'http://127.0.0.1', preview: true });
      assert.equal(described.pages[singlePostPath.slice(1) + 'index.html'].description, '指定摘要 "引号" & <标记>');
    } finally {
      withDescription.close();
    }
    await browser404([subpath, { publicDir, prefix: '' }], save, evidence);
  } finally {
    subpath.close();
  }
  console.log('PASS ' + publication.files.length + ' files, ' + Object.keys(publication.pages).length +
    ' HTML routes, production contract, rejection fixtures and real Chromium 404. Evidence: ' + path.basename(evidence));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
