'use strict';

// Keep these integration tests separate from the dependency-free kit checks.
// Use the blog's isolated temporary Chromium profile, never an existing journal.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { setTimeout: delay } = require('node:timers/promises');
const { openChromium } = require('../../hexo-core/tests/chromium.cjs');
const { createEvidenceDirectory } = require('../../hexo-core/tests/evidence-directory.cjs');
const root = path.resolve(__dirname, '..');
const sha = data => createHash('sha256').update(data).digest('hex');
const original = path.join(root, 'reference/ihateit-city.html');
const candidate = path.join(root, 'dist/ihateit/index.html');

async function runCheck(name, size, check, options = {}) {
  const task = options.task || process.argv.find(x => /^10[B-E]$/.test(x)) || '10A';
  const run = createEvidenceDirectory(path.join(root, '../artifacts/runs', task,
    name + '-' + new Date().toISOString().replace(/[-:.]/g, '')));
  console.log(run);
  const hashes = { candidate: sha(fs.readFileSync(candidate)), prototype: sha(fs.readFileSync(original)) };
  assert.equal(hashes.prototype, 'f03bfea5031b859ddd1e1a3b102d54cd3bfbf1795ed0c70383d49da511c29b23');
  assert.equal(hashes.candidate, sha(require('../render.cjs')()), 'Rebuild the offline document first.');
  const canvas = process.argv.includes('--canvas');
  const hardware = !canvas && process.argv.includes('--hardware');
  const flags = canvas ? ['--disable-webgl'] : hardware ? ['--use-angle=d3d11'] :
    ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const save = (file, data) => fs.writeFileSync(path.join(run, file), data, { flag: 'wx' });
  const report = { start: new Date().toISOString(), node: process.version,
    ...size, dpr: 1, canvas, hashes, results: {} };
  // Some Chromium builds share file: storage across paths. Isolate both runs.
  for (const [label, file] of Object.entries(options.files || { original, candidate })) {
    console.log('Checking', label);
    const browser = await openChromium([...flags, '--mute-audio'], { hardware });
    try {
      report.browser = browser.version;
      const api = await setup(browser, size);
      const result = await check({ label, file, run, save, ...api, canvas });
      result.errors = api.errors();
      assert.ok(Object.values(result.errors).every(n => n === 0), JSON.stringify(result.errors));
      report.results[label] = result;
    } finally {
      await browser.close();
    }
  }
  report.end = new Date().toISOString();
  return { report, save };
}

async function setup(browser, size) {
  const { send, evaluate } = browser;
  let network = 0;
  const wait = async (fn, label, timeout = 20000, ...args) => {
    const end = Date.now() + timeout;
    do {
      const result = await evaluate(fn, ...args);
      if (result) return result;
      await delay(100);
    } while (Date.now() < end);
    throw new Error('Timeout: ' + label);
  };
  async function visit(file) {
    const url = pathToFileURL(file).href;
    const { errorText } = await send('Page.navigate', { url });
    assert.ok(!errorText, errorText);
    await browser.waitFor(url => location.href === url && document.readyState === 'complete', [url], 'file load');
  }
  const key = async (code, hold = 0) => {
    const event = { code, key: code, windowsVirtualKeyCode: { Escape: 27, Tab: 9, Enter: 13, Space: 32 }[code] || 0 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event });
    if (hold) await delay(hold);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
  };
  browser.on('Network.requestWillBeSent', e => { if (/^https?:/i.test(e.request.url)) network++; });
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const errors = () => ({ externalRequests: network, exceptions: browser.exceptions.length,
    consoleErrors: browser.consoleErrors.length, networkErrors: browser.networkErrors.length });
  return { send, wait, visit, key, evaluate, errors };
}

function instrument(file, probe) {
  const doc = fs.readFileSync(file, 'utf8');
  const end = doc.lastIndexOf('})();</script>');
  assert.ok(end > doc.lastIndexOf('<script>'));
  return doc.slice(0, end) + '\n(' + probe.toString() + ')();\n' + doc.slice(end);
}

module.exports = { runCheck, sha, original, candidate, instrument };
