'use strict';

// Compare a complete release to the known blog, including every byte outside the app.
// Usage: node ihateit/checks/inventory.cjs <baseline.json> <public> [new-manifest.json]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const hash = data => createHash('sha256').update(data).digest('hex');
const [input, directory, output] = process.argv.slice(2);
const baseline = JSON.parse(fs.readFileSync(input, 'utf8'));
const { production } = baseline;
assert.equal(production, 'https://lab.for-nobody.com');
assert.equal(hash(JSON.stringify(baseline.files)), baseline.fileInventorySha256);
const root = path.resolve(directory);
const standalone = 'ihateit/index.html';
const names = fs.readdirSync(root, { recursive: true, withFileTypes: true }).flatMap(entry => {
  assert.ok(entry.isFile() || entry.isDirectory(), entry.name);
  const name = path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/');
  return entry.isFile() ? [name] : [];
}).sort();
const files = names.map(name => {
  const data = fs.readFileSync(path.join(root, name));
  return { path: name, bytes: data.length, sha256: hash(data) };
});
const previous = new Map(baseline.files.map(f => [f.path, f.sha256]));
const diff = {
  added: names.filter(n => !previous.has(n)),
  deleted: [...previous.keys()].filter(n => !names.includes(n)),
  changed: files.filter(f => previous.has(f.path) && previous.get(f.path) !== f.sha256).map(f => f.path)
};
const summary = { production, totalFiles: files.length, totalBytes: files.reduce((t, f) => t + f.bytes, 0),
  fileInventorySha256: hash(JSON.stringify(files)) };
console.log({ ...summary, diff, city: files.find(f => f.path === standalone) });
if (output) {
  assert.deepEqual(diff, { added: [standalone], deleted: [], changed: [] });
  assert.ok(fs.readFileSync(path.join(root, standalone)).equals(Buffer.from(require('../render.cjs')())));
  fs.writeFileSync(output, JSON.stringify({ ...summary, files }, null, 2) + '\n', { flag: 'wx' });
} else {
  assert.deepEqual(diff, { added: [], deleted: [], changed: [] });
  assert.equal(summary.fileInventorySha256, baseline.fileInventorySha256);
}
