const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openChromium, serve } = require('../../hexo-core/tests/chromium.cjs');

const repository = path.resolve(__dirname, '../..');
const evidence = path.resolve(process.argv[2] ?? '');
assert.ok(evidence.startsWith(path.join(repository, 'artifacts/runs/07D') + path.sep), 'Choose a new 07D evidence directory');
const publish = process.argv.includes('--publish');
const recipe = [
  ['david-optical-smooth', 'bust-small', 426, .86],
  ['david-optical-smooth', 'bust', 850, .88],
  ['monumental-convex-lens', 'rim-small', 680, .83],
  ['monumental-convex-lens', 'rim', 1240, .86]
];
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
const backgrounds = ['#fff8e6', '#e5edfc', '#ffffff', 'spectrum', '#142331'];

async function run() {
  fs.mkdirSync(evidence, { recursive: false });
  fs.writeFileSync(path.join(evidence, 'index.html'), '<!doctype html><meta charset=utf-8><link rel=icon href="data:,">');
  const source = path.join(__dirname, 'originals');
  const web = await serve([{ prefix: '/review', publicDir: evidence }, { prefix: '/originals', publicDir: source }]);
  const browser = await openChromium().catch(async error => { await web.close(); throw error; });
  const derivatives = [];
  try {
    await browser.send('Page.navigate', { url: web.origin + '/review/' });
    await browser.waitFor(() => location.pathname === '/review/', [], 'review document');
    for (const batch of fs.readdirSync(source)) {
      const originals = fs.readdirSync(path.join(source, batch));
      const samples = [];
      for (const original of originals) {
        const id = original.replace(/(\.png)+$/, '').replaceAll('_', '-');
        const qualities = recipe.filter(([name]) => name === id);
        const url = `/originals/${encodeURIComponent(batch)}/${encodeURIComponent(original)}`;
        const result = await browser.evaluate(async (url, colors, qualities) => {
          const bitmap = await createImageBitmap(await (await fetch(url)).blob());
          const make = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
          const canvas = make(bitmap.width, bitmap.height);
          const context = canvas.getContext('2d', { willReadFrequently: true });
          const thumb = make(420, Math.round(canvas.height * 420 / canvas.width));
          const small = thumb.getContext('2d');
          small.imageSmoothingQuality = 'high';
          context.drawImage(bitmap, 0, 0);
          const sourcePixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          const alpha = [0, 0, 0];
          for (let p = 3; p < sourcePixels.length; p += 4) alpha[sourcePixels[p] === 0 ? 0 : sourcePixels[p] === 255 ? 2 : 1]++;
          function background(ctx, color, width, height) {
            ctx.fillStyle = color;
            if (color === 'spectrum') {
              const spectral = ctx.createLinearGradient(0, height, width, 0);
              ['#f5f8fa', '#92eef2', '#b0aaff', '#ffab96', '#fcf5ac', '#fdfbfc'].forEach((stop, i) => spectral.addColorStop(i / 5, stop));
              ctx.fillStyle = spectral;
            }
            ctx.fillRect(0, 0, width, height);
          }
          const review = colors.map((color, index) => {
            background(context, color, canvas.width, canvas.height);
            context.drawImage(bitmap, 0, 0);
            small.drawImage(canvas, 0, 0, thumb.width, thumb.height);
            const thumbnail = thumb.toDataURL('image/webp', .82);
            const full = index === 1 ? canvas.toDataURL('image/webp', .94) : null;
            return { thumbnail, full };
          });
          const encoded = [];
          for (const [id, role, width, quality] of qualities) {
            const target = make(width, Math.round(bitmap.height * width / bitmap.width));
            const ctx = target.getContext('2d', { willReadFrequently: true });
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(bitmap, 0, 0, target.width, target.height);
            const base = ctx.getImageData(0, 0, target.width, target.height).data;
            const data = target.toDataURL('image/webp', quality);
            const copy = await createImageBitmap(await (await fetch(data)).blob());
            ctx.clearRect(0, 0, target.width, target.height);
            ctx.drawImage(copy, 0, 0);
            const output = ctx.getImageData(0, 0, target.width, target.height).data;
            let delta = 0;
            let error = 0;
            let translucent = 0;
            let clear = 0;
            for (let i = 0; i < base.length; i += 4) {
              const a = base[i + 3];
              const b = output[i + 3];
              delta = Math.max(delta, Math.abs(a - b));
              clear += b === 0 ? 1 : 0;
              translucent += b > 0 && b < 255 ? 1 : 0;
              for (let c = 0; c < 3; c++) error += Math.abs(base[i + c] * a - output[i + c] * b) / 255;
            }
            encoded.push({ id, role, quality, width, height: target.height, data, alpha: { channel: true, fullyTransparent: clear,
              partiallyTransparent: translucent }, maxAlphaDelta: delta, meanPremultipliedError: error / (base.length / 4 * 3) });
            copy.close();
          }
          bitmap.close();
          return { alpha, review, encoded };
        }, url, backgrounds, qualities);

        function save(file, url) {
          const buffer = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
          fs.writeFileSync(file, buffer);
          return buffer;
        }
        const names = result.review.map(({ thumbnail, full }, i) => {
          const file = `${id}-${i}.webp`;
          save(path.join(evidence, file), thumbnail);
          if (full) save(path.join(evidence, `${id}-full-cool.webp`), full);
          return file;
        });
        samples.push({ name: original, names, alpha: result.alpha });
        for (const { data, ...info } of result.encoded) {
          assert.ok(data.startsWith('data:image/webp'), 'WebP encoder unavailable');
          const relative = `glass/assets/${id}-${info.role}.webp`;
          const buffer = save(path.join(evidence, path.basename(relative)), data);
          if (publish) fs.copyFileSync(path.join(evidence, path.basename(relative)), path.join(repository, 'hexo-core/themes/nobody-lab/source', relative));
          derivatives.push({ ...info, path: relative, bytes: buffer.length, sha256: digest(buffer), format: 'WebP' });
        }
      }
      const html = '<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><style>' +
        'body{margin:12px;background:#f9fbfe;color:#162b40;font:16px system-ui} table{border-spacing:6px;width:100%}' +
        'img{width:100%;display:block}th{text-align:left} p{margin:0}</style><table><thead><tr>' +
        ['暖', '冷', '白', '彩谱', '深'].map(label => `<th>${label}</th>`).join('') + '</tr></thead>' +
        samples.map(sample => `<tr><th colspan=5>${sample.name} · ${sample.alpha.join(' / ')}</th></tr><tr>` +
          sample.names.map(file => `<td><img src="${file}"></td>`).join('') + '</tr>').join('') + '</table>';
      fs.writeFileSync(path.join(evidence, `${batch}.html`), html);
      await browser.send('Emulation.setDeviceMetricsOverride', { width: 1560, height: 900, deviceScaleFactor: 1, mobile: false });
      await browser.send('Page.navigate', { url: `${web.origin}/review/${batch}.html` });
      await browser.waitFor(() => document.readyState === 'complete' && document.images.length > 0 && [...document.images].every(img => img.complete && img.naturalWidth), [], 'review images');
      const { data } = await browser.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
      fs.writeFileSync(path.join(evidence, `${batch}.png`), Buffer.from(data, 'base64'));
    }
    assert.deepEqual(web.failures, []);
    fs.writeFileSync(path.join(evidence, 'optimization.json'), JSON.stringify({ browser: browser.version, backgrounds, derivatives }, null, 2));
    console.log(`Seven batches reviewed at original resolution over ${backgrounds.length} backgrounds; ${derivatives.length} WebP variants`);
  } finally {
    await browser.close();
    await web.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
