const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const repository = path.resolve(__dirname, '..');
const hexo = path.join(repository, 'hexo-core');
const themeSource = path.join(hexo, 'themes/nobody-lab/source');
const yaml = createRequire(path.join(hexo, 'package.json'))('js-yaml');

function fileWithin(directory, relative) {
  assert.equal(typeof relative, 'string');
  assert.ok(!path.posix.isAbsolute(relative) && !relative.includes('\\') && !relative.includes(':'), relative);
  assert.ok(relative.split('/').every(part => part && part !== '.' && part !== '..'), relative);
  const base = fs.realpathSync(directory);
  const file = fs.realpathSync(path.join(base, ...relative.split('/')));
  const resolvedRelative = path.relative(base, file).split(path.sep).join('/');
  assert.equal(resolvedRelative, relative, 'Unexpected file location or symlink: ' + relative);
  assert.ok(fs.statSync(file).isFile(), relative);
  return fs.readFileSync(file);
}

function verifyLibrary(library, theme) {
  const manifest = yaml.load(fs.readFileSync(path.join(library, 'manifest.yml'), 'utf8'));
  assert.equal(manifest.version, 1);
  assert.equal(manifest.theme, theme);
  assert.ok(Array.isArray(manifest.originals));
  const ids = new Set();
  const originals = new Set();
  const hashes = new Set();
  const published = new Set();

  for (const original of manifest.originals) {
    const { id, batch, bytes, sha256, width, height, alpha } = original;
    assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !ids.has(id), 'Invalid or duplicate ID: ' + id);
    assert.ok(original.path.startsWith(`originals/${batch}/`) && !originals.has(original.path), original.path);
    const data = fileWithin(library, original.path);
    assert.equal(data.length, bytes, id);
    assert.equal(createHash('sha256').update(data).digest('hex'), sha256, id);
    assert.ok(!hashes.has(sha256), 'Duplicate original bytes: ' + id);
    assert.ok(Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0, id);
    if (original.format === 'PNG') {
      assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', id);
      assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [width, height], id);
      assert.equal(alpha.channel, [4, 6].includes(data[25]), id);
      assert.ok([alpha.fullyTransparent, alpha.partiallyTransparent].every(n => Number.isSafeInteger(n) && n >= 0), id);
      assert.ok(alpha.fullyTransparent + alpha.partiallyTransparent <= width * height, id);
    }
    if (original.prompt !== null) {
      assert.ok(original.prompt.startsWith('prompts/'), id);
      assert.ok(fileWithin(library, original.prompt).length, original.prompt);
    }
    assert.ok(Array.isArray(original.derivatives) && original.adopted === (original.derivatives.length > 0), id);
    for (const derivative of original.derivatives) {
      assert.ok(derivative.path.startsWith(`${theme}/assets/`) && !published.has(derivative.path), derivative.path);
      assert.equal(fileWithin(themeSource, derivative.path).length, derivative.bytes, derivative.path);
      published.add(derivative.path);
    }
    ids.add(id);
    originals.add(original.path);
    hashes.add(sha256);
  }

  const originalsDirectory = path.join(library, 'originals');
  const disk = fs.existsSync(originalsDirectory) ? fs.readdirSync(originalsDirectory, { recursive: true, withFileTypes: true })
    .filter(entry => !entry.isDirectory()).map(entry => path.relative(library, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')) : [];
  assert.deepEqual([...originals].sort(), disk.sort(), 'Originals inventory differs from manifest');
  console.log(`${theme}: ${originals.size} originals, ${published.size} derivatives verified`);
}

for (const entry of fs.readdirSync(__dirname, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const library = path.join(__dirname, entry.name);
  if (fs.existsSync(path.join(library, 'manifest.yml'))) verifyLibrary(library, entry.name);
  else assert.ok(!fs.existsSync(path.join(library, 'originals')), 'Missing manifest for ' + entry.name);
}
