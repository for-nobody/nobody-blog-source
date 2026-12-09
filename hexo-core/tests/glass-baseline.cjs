const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openChromium, serve } = require('./chromium.cjs');
const { createEvidenceDirectory } = require('./evidence-directory.cjs');

const publicDir = path.resolve(__dirname, '../public');
const featured = {
  home: '/',
  about: '/about/',
  archive: '/archives/',
  article: '/2026/01/28/qt-01-first-project/',
  projects: '/projects/'
};
const modes = [
  { name: 'normal', reduced: false, artOff: false },
  { name: 'static', reduced: true, artOff: false },
  { name: 'art-off-normal', reduced: false, artOff: true },
  { name: 'art-off-static', reduced: true, artOff: true }
];
const seed = 20261207;
const sampleDelay = 900;
const decoration = '#theme-root [data-background], #theme-root .rupture-hero-art';

function installCaptureSettings(theme, artOff, seed, decoration) {
  localStorage.setItem('nobody-lab-ui', theme);
  let state = seed;
  Math.random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  if (artOff) {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = decoration + ' { display: none !important; }';
      document.head.append(style);
    }, { once: true });
  }
}

function readPage() {
  const root = document.getElementById('theme-root');
  const nav = root.querySelector('[aria-label="主导航"]');
  const main = root.querySelector('main');
  const prose = root.querySelector('[data-prose]');
  return {
    theme: root.dataset.activeTheme,
    heading: main.querySelector('h1').textContent.replace(/\s+/g, '').trim(),
    navigation: [...nav.querySelectorAll('a[href]')].map(link => ({
      path: link.pathname,
      label: link.textContent.trim(),
      current: link.getAttribute('aria-current')
    })),
    anchors: [...root.querySelectorAll('[id]')].map(node => node.id),
    article: prose && {
      html: prose.innerHTML,
      anchors: [...prose.querySelectorAll('[id]')].map(node => node.id),
      links: [...prose.querySelectorAll('a[href]')].map(node => node.getAttribute('href')),
      images: [...prose.querySelectorAll('img[src]')].map(node => node.getAttribute('src')),
      codeBlocks: prose.querySelectorAll('pre').length
    },
    outline: [...root.querySelectorAll('[data-reading-outline] a[href]')].map(node => node.getAttribute('href')),
    skills: [...root.querySelectorAll('.node-label')].map(node => node.textContent.trim()),
    projects: [...root.querySelectorAll('[data-project-panel] .project-card h3')].map(node => node.textContent.trim()),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
  };
}

async function run() {
  assert.ok(process.env.GLASS_BASELINE_EVIDENCE, 'Set GLASS_BASELINE_EVIDENCE to a new acceptance run directory.');
  const directory = createEvidenceDirectory(process.env.GLASS_BASELINE_EVIDENCE);
  const output = name => path.join(directory, name);
  const save = (name, data) => fs.writeFileSync(output(name), JSON.stringify(data, null, 2) + '\n');
  fs.mkdirSync(output('pages'));
  const web = await serve([{ publicDir, prefix: '' }], { cacheControl: 'public, max-age=600' });
  const browser = await openChromium().catch(async error => {
    await web.close();
    throw error;
  });
  const { send, evaluate, waitFor } = browser;

  async function visit(route, theme) {
    const url = new URL(route, web.origin).href;
    const previous = await evaluate(() => performance.timeOrigin);
    const result = await send('Page.navigate', { url });
    assert.ok(!result.errorText, result.errorText);
    await waitFor((url, previous, theme) =>
      location.href === url && performance.timeOrigin > previous && document.readyState === 'complete' &&
      document.getElementById('theme-root')?.dataset.activeTheme === theme &&
      !document.documentElement.hasAttribute('data-theme-pending'), [url, previous, theme], route + ' ' + theme);
  }

  async function setMode(theme, { reduced, artOff }) {
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }]
    });
    await send('Network.setBlockedURLs', { urls: ['*cdnjs.cloudflare.com/*', ...(artOff ? ['*/rupture/assets/*'] : [])] });
    const source = '(' + installCaptureSettings.toString() + ')(...' + JSON.stringify([theme, artOff, seed, decoration]) + ')';
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source });
    return () => send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }

  async function snapshot(name, route, theme, mode, width, height) {
    const requestStart = browser.responses.length;
    await visit(route, theme);
    if (name === 'projects') {
      await evaluate(() => document.querySelector('[data-project-toggle][data-category="solution"]').click());
      await waitFor(() => !document.querySelector('.project-card').closest('section').inert, [], 'InputFlow panel');
    }
    const state = await evaluate(async (decoration, delay) => {
      await document.fonts.ready;
      const start = performance.now();
      await new Promise(resolve => {
        const sample = time => time - start < delay ? requestAnimationFrame(sample) : resolve();
        requestAnimationFrame(sample);
      });
      return {
        sampledAt: performance.now(),
        elapsedSinceFontsAndPanel: performance.now() - start,
        animations: document.getElementById('theme-root').getAnimations({ subtree: true })
          .filter(animation => animation.playState === 'running').length,
        decorationVisible: [...document.querySelectorAll(decoration)].filter(node => node.getClientRects().length).length
      };
    }, decoration, mode.reduced ? 0 : sampleDelay);
    const bindings = await evaluate(readPage);
    const inactive = theme === 'glass' ? '/rupture/' : '/glass/';
    const requests = browser.responses.slice(requestStart)
      .filter(response => response.url.startsWith(web.origin + '/'))
      .map(response => ({ path: new URL(response.url).pathname, status: response.status }));
    assert.ok(requests.every(request => !request.path.startsWith(inactive)), name + ' inactive theme request');
    if (mode.artOff) {
      assert.equal(state.decorationVisible, 0, name + ' art-off layers');
      assert.ok(requests.every(request => !request.path.startsWith('/rupture/assets/')), name + ' art-off assets');
    }
    assert.ok(bindings.heading && bindings.navigation.length === 4 && bindings.overflow <= 1, name);
    const file = ['pages/' + theme, name, width, mode.name].join('-') + '.png';
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(output(file), Buffer.from(data, 'base64'));
    return { name, route, theme, width, height, mode: mode.name, file, ...state, requests, outlineLinks: bindings.outline.length };
  }

  try {
    const snapshots = [];
    const routes = {};
    const published = fs.readdirSync(publicDir, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name === 'index.html')
      .map(entry => '/' + path.relative(publicDir, entry.parentPath).split(path.sep).join('/') + '/')
      .map(route => route === '//' ? '/' : route).sort();

    for (const theme of ['rupture', 'glass']) {
      for (const mode of modes) {
        const reset = await setMode(theme, mode);
        try {
          for (const [width, height] of [[1440, 900], [390, 844]]) {
            const mobile = width < 768;
            await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
            await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
            for (const [name, route] of Object.entries(featured)) {
              snapshots.push(await snapshot(name, route, theme, mode, width, height));
            }
          }
          if (mode.name === 'static') {
            routes[theme] = [];
            for (const route of published) {
              await visit(route, theme);
              const binding = await evaluate(readPage);
              if (binding.article) {
                const { html, ...metadata } = binding.article;
                binding.article = { ...metadata, sha256: createHash('sha256').update(html).digest('hex') };
              }
              routes[theme].push({ route, ...binding });
            }
          }
        } finally {
          await reset();
        }
      }
    }

    for (const [index, rupture] of routes.rupture.entries()) {
      const glass = routes.glass[index];
      assert.equal(glass.route, rupture.route);
      assert.deepEqual(glass.navigation.map(link => [link.path, link.current]),
        rupture.navigation.map(link => [link.path, link.current]), glass.route);
      assert.deepEqual(glass.article, rupture.article, glass.route + ' shared prose');
    }
    assert.deepEqual(web.failures, [], 'local 404s');
    assert.deepEqual(browser.exceptions, [], 'browser exceptions');
    assert.deepEqual(browser.consoleErrors, [], 'browser errors');
    save('capture.json', {
      browser: browser.version, seed, normalSampleDelayMs: sampleDelay, dpr: 1, modes, snapshots,
      network: { local404s: web.failures.length, failures: browser.networkErrors.map(({ url, error }) => ({ url, error })) }
    });
    save('routes.json', routes);
    console.log('PASS ' + snapshots.length + ' screenshots and ' + published.length + ' routes in each theme');
  } finally {
    await browser.close();
    await web.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
