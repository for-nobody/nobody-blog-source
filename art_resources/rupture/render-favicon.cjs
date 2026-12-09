const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { openChromium } = require('../../hexo-core/tests/chromium.cjs');
const { faviconFiles, frameSizes, inspectSvg, inspectIconPng, inspectIco } = require('../favicon-formats.cjs');

const original = path.join(__dirname, 'originals/v3-Brand_Identity/rupture-favicon.svg');
const digest = data => createHash('sha256').update(data).digest('hex');

function encodeIco(frames) {
  const directory = Buffer.alloc(6 + frames.size * 16);
  directory.writeUInt16LE(1, 2);
  directory.writeUInt16LE(frames.size, 4);
  let offset = directory.length;
  for (const [index, [size, png]] of [...frames].entries()) {
    const entry = 6 + index * 16;
    directory.writeUInt8(size, entry);
    directory.writeUInt8(size, entry + 1);
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  }
  return Buffer.concat([directory, ...frames.values()]);
}

async function render(output) {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.mkdirSync(output);
  const master = fs.readFileSync(original);
  const bounds = inspectSvg(master);
  const browser = await openChromium();
  try {
    const rendering = await browser.evaluate(async (svg, sizes) => {
      async function load(source) {
        const image = new Image();
        image.src = source;
        await image.decode();
        return image;
      }
      const image = await load('data:image/svg+xml;base64,' + svg);
      const png = [];
      const samples = [];
      const preview = document.createElement('canvas');
      preview.width = 420;
      preview.height = 180;
      const display = preview.getContext('2d');
      for (const [index, size] of sizes.entries()) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const pixel = (x, y) => Array.from(data.slice((y * size + x) * 4, (y * size + x + 1) * 4));
        const corners = [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]].map(([x, y]) => pixel(x, y)[3]);
        const scaled = fraction => Math.floor(size * fraction);
        const edgeSamples = [pixel(scaled(.90), scaled(.07)), pixel(scaled(.07), scaled(.90)),
          pixel(scaled(.07), scaled(.07)), pixel(scaled(.90), scaled(.90))].map(rgba => rgba[3]);
        let green = 0;
        const orange = [0, 0];
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const [r, g, b, a] = pixel(x, y);
            if (g > 170 && r < 60 && a > 170) green++;
            if (r > 150 && g < 135 && b < 100 && a > 170) {
              if (x < size * .34 && y < size * .38) orange[0]++;
              if (x > size * .73 && y > size * .69) orange[1]++;
            }
          }
        }
        const value = canvas.toDataURL('image/png');
        png.push(value.split(',')[1]);
        samples.push({ size, corners, edgeSamples, green, orange });
        const previewIcon = await load(value);
        for (const [row, color] of ['#f3f3f5', '#25262a'].entries()) {
          const left = index * 140;
          const top = row * 90;
          display.fillStyle = color;
          display.fillRect(left, top, 140, 90);
          display.fillStyle = row ? '#eeeeef' : '#212125';
          display.font = '13px sans-serif';
          display.fillText(size + ' px', left + 12, top + 73);
          display.drawImage(previewIcon, left + 18, top + 9);
          display.imageSmoothingEnabled = false;
          display.drawImage(previewIcon, left + 73, top + 9, 56, 56);
        }
      }
      return { png, samples, preview: preview.toDataURL('image/png').split(',')[1] };
    }, master.toString('base64'), frameSizes);
    for (const sample of rendering.samples) {
      assert.ok(sample.corners.every(alpha => alpha < 255) && sample.corners[1] === 0 && sample.corners[2] === 0,
        'Favicon corners should retain the antialiased margin and transparent cuts');
      const [upperRight, lowerLeft, upperLeft, lowerRight] = sample.edgeSamples;
      assert.ok(upperRight === 0 && lowerLeft === 0 && upperLeft > 0 && lowerRight > 0, 'Favicon must retain both diagonal cuts');
      assert.ok(sample.green > 0 && sample.orange.every(count => count > 0), 'Favicon must retain the green mark and both orange inserts');
    }
    const frames = new Map(frameSizes.map((size, index) => [size, Buffer.from(rendering.png[index], 'base64')]));
    const ico = encodeIco(frames);
    const derivatives = faviconFiles.map(file => {
      const data = file.format === 'SVG' ? master : file.format === 'ICO' ? ico : frames.get(file.pixels);
      const shape = file.format === 'SVG' ? { ...bounds, alpha: { transparentExterior: true } } :
        file.format === 'ICO' ? { frames: inspectIco(data) } : inspectIconPng(data, file.pixels);
      fs.writeFileSync(path.join(output, file.name), data, { flag: 'wx' });
      return { path: file.path, format: file.format, bytes: data.length, sha256: digest(data), ...shape };
    });
    fs.writeFileSync(path.join(output, 'favicon-preview.png'), Buffer.from(rendering.preview, 'base64'), { flag: 'wx' });
    fs.writeFileSync(path.join(output, 'asset-verification.json'), JSON.stringify({
      browser: browser.version, node: process.version, encoder: 'Chromium Canvas PNG, ICO directory with PNG frames',
      original: { bytes: master.length, sha256: digest(master), ...bounds },
      derivatives, samples: rendering.samples
    }, null, 2) + '\n', { flag: 'wx' });
    console.log('Rendered and verified four derivatives from the approved SVG using', browser.version);
  } finally {
    await browser.close();
  }
}

if (!process.argv[2]) throw new Error('Supply a new evidence directory for the favicon derivatives.');
render(path.resolve(process.argv[2])).catch(error => { console.error(error); process.exitCode = 1; });
