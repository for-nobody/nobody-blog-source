'use strict';

// Run against the public hostname using normal DNS and certificate verification.
// Redirects are checked before requesting a follow-up URL. Never send test data to lab.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const { createHash } = require('node:crypto');
const { gunzipSync, brotliDecompressSync } = require('node:zlib');
const { createEvidenceDirectory } = require('../../hexo-core/tests/evidence-directory.cjs');
const { checkCity } = require('../../hexo-core/tests/ihateit-page.cjs');

const host = 'ihateit.for-nobody.com';
const origin = 'https://' + host;
const run = createEvidenceDirectory(path.resolve(__dirname, '../../artifacts/runs/10G',
  'https-' + new Date().toISOString().replace(/[-:.]/g, '')));
const manifest = JSON.parse(fs.readFileSync(process.argv[2] ||
  path.resolve(__dirname, '../../artifacts/10E/publication.json'), 'utf8'));
assert.equal(manifest.production, 'https://lab.for-nobody.com');
const page = manifest.files.find(f => f.path === 'ihateit/index.html');
assert.ok(page && page.bytes > 0);
const report = { start: new Date().toISOString(), host, node: process.version, requests: [], passed: false };

async function probe(url, method, status) {
  const secure = url.protocol === 'https:';
  assert.ok(secure || url.protocol === 'http:');
  assert.equal(url.host, host);
  const res = await new Promise((resolve, reject) => {
    const req = (secure ? https : http).request(url, {
      method, agent: false, rejectUnauthorized: true, signal: AbortSignal.timeout(30000),
      headers: { 'Accept-Encoding': 'gzip, br', 'User-Agent': 'Nobody-Blog-release-check' }
    }, resolve);
    req.on('error', reject);
    req.end();
  });
  const headers = res.headers;
  const row = { url: url.href, method, status: res.statusCode, location: headers.location,
    type: headers['content-type'], cache: headers['cache-control'], encoding: headers['content-encoding'],
    allow: headers.allow, edge: headers['cf-ray']?.split('-').at(-1) };
  report.requests.push(row);
  if (secure) {
    const cert = res.socket.getPeerCertificate();
    assert.ok(res.socket.authorized);
    row.tls = { protocol: res.socket.getProtocol(), trusted: true, subject: cert.subject.CN,
      issuer: cert.issuer.CN, validFrom: cert.valid_from, validTo: cert.valid_to };
  }
  const chunks = [];
  for await (const data of res) chunks.push(data);
  const body = Buffer.concat(chunks);
  row.wireBytes = body.length;
  console.log(method, url.href, row.status, row.location || '', row.wireBytes);
  if (method === 'HEAD') assert.equal(body.length, 0);
  if (!secure) assert.ok([301, 302, 307, 308].includes(row.status));
  else assert.equal(row.status, status);
  if (row.status >= 300 && row.status < 400) {
    assert.ok(row.location);
    const next = new URL(row.location, url);
    assert.equal(next.origin, origin);
    assert.equal(next.search, url.search);
    assert.ok(next.pathname === '/' || (!secure && next.pathname === url.pathname));
    assert.equal(next.href, origin + next.pathname + url.search);
    return next;
  }
  assert.equal(row.location, undefined);
  if (status === 200) {
    assert.match(row.type, /^text\/html;\s*charset=utf-8/i);
    assert.match(row.cache, /must-revalidate/);
    assert.match(row.cache, /no-transform/);
    assert.equal(headers['set-cookie'], undefined);
    assert.equal(headers['x-content-type-options'], 'nosniff');
    if (method === 'GET') {
      const decode = { br: brotliDecompressSync, gzip: gunzipSync, identity: b => b }[row.encoding || 'identity'];
      const html = decode(body);
      row.bytes = html.length;
      row.sha256 = createHash('sha256').update(html).digest('hex');
      assert.equal(row.bytes, page.bytes);
      assert.equal(row.sha256, page.sha256);
      checkCity(html);
      row.canonical = origin + '/';
      row.marker = 'ihateit-city-v10';
    }
  } else {
    assert.match(row.cache, /no-store/);
    if (status === 405) assert.equal(row.allow, 'GET, HEAD');
    assert.equal(body.length, 0);
  }
}

async function main() {
  console.log(run);
  for (const [base, route, method] of [
    [origin, '/', 'GET'], [origin, '/', 'HEAD'], [origin, '/?check=10g', 'GET'],
    [origin, '/index.html?check=10g', 'GET'], [origin, '/index.html', 'HEAD'],
    ['http://' + host, '/', 'HEAD'], ['http://' + host, '/index.html?check=10g', 'GET']
  ]) {
    let url = new URL(route, base);
    for (let count = 0; url; count++) {
      assert.ok(count < 3, 'Too many redirects');
      url = await probe(url, method, url.pathname === '/' ? 200 : 308);
    }
  }
  for (const route of ['/missing-10g', '/ihateit/', '/tasks/README.md', '/artifacts/10G/README.md',
    '/ihateit/reference/ihateit-city.html', '/ihateit/edge/worker.mjs']) {
    await probe(new URL(route, origin), 'GET', 404);
  }
  await probe(new URL('/missing-10g', origin), 'HEAD', 404);
  await probe(new URL('/', origin), 'POST', 405);
  report.passed = true;
  console.log('Public HTTP checks passed', report.requests.length, page.sha256);
}
main().catch(error => {
  report.failure = error.code || error.name;
  console.error(error.name, report.failure, error.message.slice(0, 180));
  process.exitCode = 1;
}).finally(() => {
  report.end = new Date().toISOString();
  fs.writeFileSync(path.join(run, 'http.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
});
