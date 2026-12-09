const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { inspectPng } = require('./png.cjs');
const { faviconFiles, inspectSvg, inspectIconPng, inspectIco } = require('./favicon-formats.cjs');

const repository = path.resolve(__dirname, '..');
const hexo = path.join(repository, 'hexo-core');
const themeSource = path.join(hexo, 'themes/nobody-lab/source');
const yaml = createRequire(path.join(hexo, 'package.json'))('js-yaml');
const faviconId = 'v3-rupture-favicon';
const digest = data => createHash('sha256').update(data).digest('hex');

function verifyFavicon(original, master, source) {
  const { viewBox } = inspectSvg(master);
  assert.deepEqual(original.viewBox, viewBox, 'SVG viewBox');
  assert.deepEqual(original.alpha, { transparentExterior: true }, 'SVG transparency declaration');
  assert.equal(original.width, undefined, 'SVG has no intrinsic pixel width');
  assert.equal(original.height, undefined, 'SVG has no intrinsic pixel height');
  assert.deepEqual(original.derivatives.map(entry => entry.path).sort(), faviconFiles.map(entry => entry.path).sort());

  const pngHashes = new Map();
  let frames;
  for (const file of faviconFiles) {
    const entry = original.derivatives.find(derivative => derivative.path === file.path);
    const data = fileWithin(source, file.path);
    assert.equal(entry.format, file.format, file.path);
    assert.equal(data.length, entry.bytes, file.path);
    assert.equal(digest(data), entry.sha256, file.path);
    if (file.format === 'SVG') {
      assert.ok(data.equals(master), 'Published SVG differs from the approved original');
      assert.deepEqual(entry.viewBox, viewBox, file.path);
      assert.deepEqual(entry.alpha, original.alpha, file.path);
    } else if (file.format === 'PNG') {
      const { width, height, alpha } = inspectIconPng(data, file.pixels);
      assert.deepEqual([entry.width, entry.height, entry.alpha], [width, height, alpha], file.path);
      pngHashes.set(width, entry.sha256);
    } else {
      frames = inspectIco(data);
      assert.deepEqual(entry.frames, frames, file.path);
    }
  }
  for (const [size, sha256] of pngHashes) {
    assert.equal(frames.find(frame => frame.width === size).sha256, sha256, 'ICO PNG differs from the stand-alone favicon');
  }
}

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

function filesIn(root, directory = root) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { recursive: true, withFileTypes: true }).filter(entry => !entry.isDirectory())
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
}

function verifyLibrary(library, theme, source = themeSource) {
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
    assert.ok(typeof batch === 'string' && /^[\w-]+$/.test(batch), 'Invalid batch: ' + batch);
    assert.ok(original.path.startsWith(`originals/${batch}/`) && original.path.split('/').length === 3 && !originals.has(original.path), original.path);
    const data = fileWithin(library, original.path);
    assert.equal(data.length, bytes, id);
    assert.equal(digest(data), sha256, id);
    assert.ok(!hashes.has(sha256), 'Duplicate original bytes: ' + id);
    if (original.prompt !== null) {
      assert.ok(original.prompt.startsWith('prompts/'), id);
      assert.ok(fileWithin(library, original.prompt).length, original.prompt);
    }
    assert.ok(Array.isArray(original.derivatives) && original.adopted === (original.derivatives.length > 0), id);
    const favicon = theme === 'rupture' && id === faviconId;
    if (favicon) {
      assert.equal(original.format, 'SVG');
      assert.equal(batch, 'v3-Brand_Identity');
      assert.equal(original.path, 'originals/v3-Brand_Identity/rupture-favicon.svg');
      verifyFavicon(original, data, source);
    } else {
      assert.equal(original.format, 'PNG', id);
      assert.ok(Number.isSafeInteger(width) && Number.isSafeInteger(height) && width > 0 && height > 0, id);
      const decoded = inspectPng(data);
      assert.deepEqual([decoded.width, decoded.height], [width, height], id);
      assert.deepEqual(alpha, decoded.alpha, 'PNG alpha metadata differs: ' + id);
    }
    for (const derivative of original.derivatives) {
      assert.ok(derivative.path.startsWith(`${theme}/assets/`) && !published.has(derivative.path), derivative.path);
      if (!favicon) {
        const data = fileWithin(source, derivative.path);
        assert.equal(data.length, derivative.bytes, derivative.path);
        if (derivative.sha256 || theme === 'glass') assert.equal(digest(data), derivative.sha256, derivative.path);
        if (theme === 'glass') {
          assert.equal(derivative.format, 'WebP', derivative.path);
          assert.equal(data.toString('ascii', 0, 4), 'RIFF', derivative.path);
          assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X', derivative.path);
          assert.equal(data.readUInt32LE(4) + 8, data.length, derivative.path);
          assert.deepEqual([data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1],
            [derivative.width, derivative.height], derivative.path);
          assert.equal(Boolean(data[20] & 0x10), derivative.alpha.channel, derivative.path);
        }
      }
      published.add(derivative.path);
    }
    ids.add(id);
    originals.add(original.path);
    hashes.add(sha256);
  }

  const disk = filesIn(library).filter(file => file.startsWith('originals/') || /\.(png|webp|jpe?g|gif|avif|svg|ico)$/i.test(file));
  assert.deepEqual([...originals].sort(), disk.sort(), 'Originals inventory differs from manifest');
  assert.deepEqual([...published].sort(), filesIn(source, path.join(source, theme, 'assets')).sort(), 'Published inventory differs from manifest');
  console.log(`${theme}: ${originals.size} originals, ${published.size} derivatives verified`);
}

if (require.main === module) {
  const themes = fs.readdirSync(__dirname, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
  for (const required of ['glass', 'rupture']) assert.ok(themes.includes(required), 'Missing art library: ' + required);
  for (const theme of themes) {
    const library = path.join(__dirname, theme);
    if (fs.existsSync(path.join(library, 'manifest.yml'))) verifyLibrary(library, theme);
    else assert.ok(!['glass', 'rupture'].includes(theme) && !filesIn(library).some(file =>
      file.startsWith('originals/') || /\.(png|webp|jpe?g|gif|avif|svg)$/i.test(file)), 'Missing manifest for ' + theme);
  }
}

module.exports = { verifyLibrary };
