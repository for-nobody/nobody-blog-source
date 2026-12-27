'use strict';

// Snapshot only. Keep recursive failures visible even when a different resolver
// already works. No resolver overrides for the website connection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dns = require('node:dns').promises;
const { randomUUID } = require('node:crypto');
const { createEvidenceDirectory } = require('../../hexo-core/tests/evidence-directory.cjs');
const zone = 'for-nobody.com';
const target = 'ihateit.' + zone;
const blog = 'lab.' + zone;
const sibling = 'test-10g-' + randomUUID() + '.' + zone;
const run = createEvidenceDirectory(path.resolve(__dirname, '../../artifacts/runs/10G',
  'dns-' + new Date().toISOString().replace(/[-:.]/g, '')));

async function query(resolver, host, type) {
  try { return (await resolver.resolve(host, type)).sort(); }
  catch (error) { return error.code; }
}

async function sample(name) {
  const resolver = new dns.Resolver({ timeout: 3500, tries: 2 });
  if (name !== 'system') {
    const server = name.endsWith('.com') ? (await dns.resolve4(name))[0] : name;
    resolver.setServers([server]);
  }
  const [A, AAAA, CNAME, lab, a, aaaa, cname] = await Promise.all([
    query(resolver, target, 'A'), query(resolver, target, 'AAAA'), query(resolver, target, 'CNAME'),
    query(resolver, blog, 'CNAME'), query(resolver, sibling, 'A'),
    query(resolver, sibling, 'AAAA'), query(resolver, sibling, 'CNAME')
  ]);
  return { name, A, AAAA, CNAME, lab, sibling: [a, aaaa, cname] };
}

async function publicHttps(endpoint, type) {
  const url = new URL(endpoint);
  url.searchParams.set('name', target);
  url.searchParams.set('type', type);
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000),
    headers: { Accept: 'application/dns-json' } });
  assert.ok(response.ok, 'DNS over HTTPS unavailable at ' + url.hostname);
  const data = await response.json();
  const addresses = (data.Answer || []).filter(row => row.name.replace(/\.$/, '') === target &&
    row.type === (type === 'A' ? 1 : 28)).map(row => row.data).sort();
  return { name: url.hostname, type, status: data.Status, addresses, negativeTTL: data.Authority?.[0]?.TTL };
}

async function main() {
  console.log(run);
  const ns = (await dns.resolveNs(zone)).sort();
  assert.deepEqual(ns, ['leonidas.ns.cloudflare.com', 'robin.ns.cloudflare.com']);
  const resolvers = await Promise.all(['system', '1.1.1.1', '8.8.8.8', ...ns].map(sample));
  const https = await Promise.all(['https://dns.google/resolve', 'https://cloudflare-dns.com/dns-query']
    .flatMap(url => ['A', 'AAAA'].map(type => publicHttps(url, type))));
  const local = await dns.lookup(target, { all: true }).catch(error => error.code);
  const hasAnswers = a => Array.isArray(a) && a.length > 0;
  const problems = [];
  for (const row of resolvers) {
    if (!hasAnswers(row.A) || !hasAnswers(row.AAAA)) problems.push(row.name + ' incomplete A/AAAA');
    if (row.CNAME !== 'ENODATA') problems.push(row.name + ' check proxied host');
    if (!Array.isArray(row.lab) || row.lab.length !== 1 || row.lab[0] !== 'for-nobody.github.io') {
      problems.push(row.name + ' unexpected lab CNAME');
    }
    if (row.sibling.some(v => v !== 'ENOTFOUND')) problems.push(row.name + ' check wildcard');
  }
  for (const row of https) {
    if (row.status !== 0 || !hasAnswers(row.addresses)) problems.push(row.name + ' ' + row.type);
  }
  if (!hasAnswers(local)) problems.push('OS lookup');
  const report = { at: new Date().toISOString(), target, ns, local, resolvers, https, problems };
  fs.writeFileSync(path.join(run, 'dns.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  assert.deepEqual(problems, []);
  console.log('DNS passed | OS, system, Cloudflare, Google, both authoritative NS and two HTTPS resolvers');
}
main().catch(error => { console.error(error.message.slice(0, 420)); process.exitCode = 1; });
