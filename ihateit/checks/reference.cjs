'use strict';

// Optional restoration on a new workstation. Never execute an installer or
// overwrite the handed-off original. Reference files stay out of Git and Hexo.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const manifest = require('../../artifacts/10A/handoff.json');
const local = path.resolve(__dirname, '../reference');
const kit = process.argv[2];
const verify = (data, record) => {
  assert.equal(data.length, record.bytes, record.file || record.path);
  assert.equal(createHash('sha256').update(data).digest('hex'), record.sha256, record.file || record.path);
};

const inputs = manifest.input.filter(e => e.file.startsWith('kit/reference/') || e.file === 'review.html');
assert.equal(inputs.length, 9);
const baseline = manifest.input.find(e => e.file === 'kit/dist/ihateit/index.html');
if (kit || fs.existsSync(path.join(local, '10A.html'))) inputs.push(baseline);
if (kit && !fs.existsSync(local)) fs.mkdirSync(local);
assert.ok(fs.lstatSync(local).isDirectory(), 'Expected a local reference directory');
const missing = [];
for (const entry of inputs) {
  const target = path.join(local, entry === baseline ? '10A.html' : path.basename(entry.file));
  const review = entry.file === 'review.html';
  const expected = review ? manifest.localReview : entry;
  if (fs.existsSync(target)) {
    assert.ok(fs.lstatSync(target).isFile());
    verify(fs.readFileSync(target), expected);
  } else {
    assert.ok(kit, 'Provide the IHATEIT-10 handoff directory to restore missing references.');
    let data = fs.readFileSync(path.resolve(kit, entry.file));
    verify(data, entry);
    if (review) {
      data = Buffer.from(data.toString('utf8').replaceAll('kit/reference/', './').replaceAll('kit/dist/', '../dist/'));
      verify(data, expected);
    }
    missing.push({ target, data });
  }
}
for (const { target, data } of missing) fs.writeFileSync(target, data, { flag: 'wx' });

const original = fs.readFileSync(path.join(local, 'ihateit-city.html'), 'utf8').replace(/\r\n?/g, '\n');
const candidate = require('../render.cjs')();
for (const file of ['dusk.webp', 'snow.webp', 'alley.webp', 'harbor.js', 'world.js', 'score.js', 'audio.js', 'ink.js']) {
  const bytes = fs.readFileSync(path.resolve(__dirname, '../src', file));
  const source = file.endsWith('.webp') ? bytes.toString('base64') : bytes.toString().replace(/\r\n?/g, '\n').trim();
  assert.ok(source && original.includes(source) && candidate.includes(source), 'Review protected source: ' + file);
}
for (const [from, to] of [
  ['function scatterSky(', 'const sat='],
  ['function tickets(', 'function showWorld('],
  ['function adopt(track)', 'function levels()'],
  ['function favorite(', "$('heart').onclick"],
  ['function prologue()', 'function beginMove()']
]) {
  const start = original.indexOf(from), end = original.indexOf(to, start);
  assert.ok(start >= 0 && end > start && candidate.includes(original.slice(start, end).trim()), from);
}
console.log('PASS original HTML, five images, two records, local viewer and protected scene/player sources.');
