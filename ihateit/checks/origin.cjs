'use strict';

// Read-only GETs against the verified blog origin. Require normal HTTPS checks,
// never follow redirects, and compare decompressed bodies with the release blobs.
const assert = require('node:assert/strict');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { gunzipSync, brotliDecompressSync } = require('node:zlib');
const { createEvidenceDirectory } = require('../../hexo-core/tests/evidence-directory.cjs');
const [manifest, task = '10F'] = process.argv.slice(2);
assert.ok(manifest && /^10[E-G]$/.test(task), 'Usage: node ihateit/checks/origin.cjs <manifest.json> [10E|10F|10G]');
const { production, files } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
assert.equal(production, 'https://lab.for-nobody.com');
const run = createEvidenceDirectory(path.resolve(__dirname, '../../artifacts/runs', task,
  'origin-' + new Date().toISOString().replace(/[-:.]/g, '')));
console.log(run);
const byName = new Map(files.map(entry => [entry.path, entry]));
const article = files.find(f => /^\d{4}\/\d\d\/\d\d\/.+\/index\.html$/.test(f.path)).path;
const app = 'ihateit/index.html';
const routes = [
  ['/', 'index.html'], ['/archives/', 'archives/index.html'],
  ['/' + article.slice(0, -10), article], ['/ihateit/', app], ['/' + app, app],
  ['/missing-' + randomUUID() + '/', null]
];

async function get(route, file) {
  const url = production + route;
  const response = await new Promise((resolve, reject) => {
    const req = https.get(url, { agent: false, rejectUnauthorized: true, signal: AbortSignal.timeout(30000),
      headers: { 'Accept-Encoding': 'gzip, br', 'User-Agent': 'Nobody-Blog-release-check' } }, resolve);
    req.on('error', reject);
  });
  const { socket, headers, statusCode: status } = response;
  assert.equal(socket.authorized, true);
  const cert = socket.getPeerCertificate();
  const tls = { protocol: socket.getProtocol(), authorized: socket.authorized,
    validFrom: cert.valid_from, validTo: cert.valid_to, subject: cert.subject.CN };
  const chunks = [];
  for await (const chunk of response) chunks.push(chunk);
  const encoding = headers['content-encoding'] || 'identity';
  const decode = { gzip: gunzipSync, br: brotliDecompressSync, identity: bytes => bytes }[encoding];
  const data = decode(Buffer.concat(chunks));
  const expected = byName.get(file);
  const target = expected || byName.get('404.html');
  const sha256 = createHash('sha256').update(data).digest('hex');
  const marker = data.includes('<meta name="application-name" content="ihateit-city-v10">');
  const type = headers['content-type'];
  const pass = status === (expected ? 200 : 404) && !headers.location && /^text\/html\b/i.test(type) &&
    sha256 === target.sha256 && data.length === target.bytes && marker === (expected?.path === app);
  return { url, time: new Date().toISOString(), status, redirect: !!headers.location, type, encoding,
    bytes: data.length, sha256, marker, tls, pass };
}

async function main() {
  const report = [];
  for (const [route, file] of routes) {
    const row = await get(route, file);
    console.log(row.status, route, row.type, row.bytes, row.sha256, row.pass ? 'PASS' : 'MISMATCH');
    report.push(row);
  }
  fs.writeFileSync(path.join(run, 'origin.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  assert.ok(report.every(row => row.pass), 'Origin response differs from the manifest');
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });
