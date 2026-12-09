const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { inspectPng } = require('./png.cjs');

const { SaxesParser } = createRequire(resolve(__dirname, '../hexo-core/package.json'))('saxes');
const namespace = 'http://www.w3.org/2000/svg';
const attributes = {
  svg: ['xmlns', 'viewBox', 'role', 'aria-labelledby'],
  title: ['id'],
  defs: [],
  clipPath: ['id'],
  path: ['d', 'fill'],
  g: ['clip-path']
};
const children = {
  svg: ['title', 'defs', 'path', 'g'],
  defs: ['clipPath'],
  clipPath: ['path'],
  g: ['path'],
  path: [],
  title: []
};
const frameSizes = [16, 32, 48];
const faviconFiles = [
  { name: 'favicon.ico', format: 'ICO', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
  { name: 'favicon-16.png', format: 'PNG', type: 'image/png', sizes: '16x16', pixels: 16 },
  { name: 'favicon-32.png', format: 'PNG', type: 'image/png', sizes: '32x32', pixels: 32 },
  { name: 'favicon.svg', format: 'SVG', type: 'image/svg+xml', sizes: 'any' }
].map(file => ({ ...file, path: 'rupture/assets/' + file.name }));

function inspectSvg(data) {
  const parser = new SaxesParser({ xmlns: true });
  const elements = [];
  const ids = new Map();
  const references = [];
  let viewBox;
  let paths = 0;
  const reject = () => assert.fail('SVG declarations must not load or define external content');
  parser.on('doctype', reject);
  parser.on('processinginstruction', reject);
  parser.on('opentag', ({ uri, prefix, local, attributes: values }) => {
    assert.equal(uri, namespace, 'Invalid SVG namespace');
    assert.equal(prefix, '', 'The SVG uses an unprefixed namespace');
    const parent = elements.at(-1);
    assert.ok(parent ? children[parent].includes(local) : local === 'svg', 'Unexpected SVG element: ' + local);
    for (const { name, value } of Object.values(values)) {
      assert.ok(attributes[local].includes(name), 'Disallowed SVG attribute: ' + name);
      if (name === 'xmlns') assert.equal(value, namespace);
      if (name === 'fill') assert.match(value, /^#[0-9a-f]{6}$/i, 'Only solid SVG fills are allowed');
      if (name === 'id') {
        assert.match(value, /^[a-z][\w-]*$/i);
        assert.ok(!ids.has(value), 'Duplicate SVG ID');
        ids.set(value, local);
      }
      if (name === 'clip-path') {
        const reference = /^url\(#([a-z][\w-]*)\)$/i.exec(value);
        assert.ok(reference, 'SVG clip references must be local');
        references.push([reference[1], 'clipPath']);
      }
      if (name === 'aria-labelledby') references.push([value, 'title']);
      if (name === 'role') assert.equal(value, 'img');
    }
    if (local === 'svg') {
      const tokens = values.viewBox?.value.trim().split(/[\s,]+/) ?? [];
      assert.equal(tokens.length, 4, 'SVG viewBox must contain four numbers');
      assert.ok(tokens.every(value => /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value)), 'Invalid SVG viewBox number');
      viewBox = tokens.map(Number);
      assert.ok(viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[2] === viewBox[3], 'SVG viewBox must be square and positive');
    }
    if (local === 'path') {
      assert.match(values.d?.value ?? '', /^[Mm][0-9a-z\s.,+-]+$/i, 'Invalid SVG path data');
      paths++;
    }
    elements.push(local);
  });
  parser.on('text', text => assert.ok(!text.trim() || elements.at(-1) === 'title', 'Unexpected SVG text'));
  parser.on('cdata', reject);
  parser.on('closetag', () => elements.pop());
  parser.write(new TextDecoder('utf-8', { fatal: true }).decode(data)).close();
  assert.ok(viewBox && paths, 'SVG geometry is missing');
  for (const [id, type] of references) assert.equal(ids.get(id), type, 'Invalid local SVG reference: ' + id);
  return { viewBox };
}

function inspectIconPng(data, pixels) {
  const { width, height, alpha, colorType, bitDepth } = inspectPng(data);
  assert.deepEqual([width, height, colorType, bitDepth], [pixels, pixels, 6, 8], 'Expected square 8-bit RGBA favicon PNG');
  assert.ok(alpha.fullyTransparent > 0 && alpha.fullyTransparent < pixels * pixels, 'Expected opaque geometry and transparent exterior');
  return { width, height, alpha };
}

function inspectIco(data) {
  assert.ok(data.length > 6 + 16 * frameSizes.length, 'Truncated ICO');
  assert.deepEqual([data.readUInt16LE(0), data.readUInt16LE(2), data.readUInt16LE(4)], [0, 1, frameSizes.length], 'Invalid ICO header');
  let next = 6 + 16 * frameSizes.length;
  const frames = frameSizes.map((pixels, index) => {
    const entry = 6 + 16 * index;
    assert.deepEqual([...data.subarray(entry, entry + 4)], [pixels, pixels, 0, 0], 'Invalid ICO frame dimensions');
    assert.deepEqual([data.readUInt16LE(entry + 4), data.readUInt16LE(entry + 6)], [1, 32], 'Invalid ICO frame depth');
    const length = data.readUInt32LE(entry + 8);
    const offset = data.readUInt32LE(entry + 12);
    assert.ok(offset === next && length > 0 && offset + length <= data.length, 'Invalid ICO frame offset or length');
    next += length;
    const content = data.subarray(offset, next);
    return { ...inspectIconPng(content, pixels), encoding: 'PNG', bytes: length,
      sha256: createHash('sha256').update(content).digest('hex') };
  });
  assert.equal(next, data.length, 'Unexpected ICO trailing data');
  return frames;
}

module.exports = { faviconFiles, frameSizes, inspectSvg, inspectIconPng, inspectIco };
