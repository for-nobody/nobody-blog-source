const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const yaml = require('js-yaml');
const { verifyLibrary } = require('../../art_resources/verify.cjs');
const { createTemporaryDirectory, removeTemporaryDirectory } = require('./site-fixture.cjs');

const library = path.resolve(__dirname, '../../art_resources/rupture');
const themeSource = path.resolve(__dirname, '../themes/nobody-lab/source');
const icon = yaml.load(fs.readFileSync(path.join(library, 'manifest.yml'), 'utf8'))
  .originals.find(original => original.id === 'v3-rupture-favicon');
const sha = data => createHash('sha256').update(data).digest('hex');

function fixture(t) {
  const root = createTemporaryDirectory();
  t.after(() => removeTemporaryDirectory(root));
  const originals = path.join(root, 'library');
  const assets = path.join(root, 'source');
  const entry = structuredClone(icon);
  const original = path.join(originals, entry.path);
  fs.mkdirSync(path.dirname(original), { recursive: true });
  fs.copyFileSync(path.join(library, entry.path), original);
  fs.mkdirSync(path.join(assets, 'rupture/assets'), { recursive: true });
  for (const derivative of icon.derivatives) {
    fs.copyFileSync(path.join(themeSource, derivative.path), path.join(assets, derivative.path));
  }
  return {
    entry, originals, assets, original,
    replaceMaster(svg) {
      const data = Buffer.from(svg);
      fs.writeFileSync(original, data);
      entry.bytes = data.length;
      entry.sha256 = sha(data);
    },
    replaceDerivative(name, change) {
      const derivative = entry.derivatives.find(item => path.basename(item.path) === name);
      const file = path.join(assets, derivative.path);
      const data = change(fs.readFileSync(file));
      fs.writeFileSync(file, data);
      derivative.bytes = data.length;
      derivative.sha256 = sha(data);
    },
    verify() {
      fs.writeFileSync(path.join(originals, 'manifest.yml'), JSON.stringify({ version: 1, theme: 'rupture', originals: [entry] }));
      verifyLibrary(originals, 'rupture', assets);
    }
  };
}

test('The registered SVG and four favicon derivatives verify in isolation', t => fixture(t).verify());

const badMaster = {
  'non-SVG content': [() => 'not xml', /text data outside|root tag/i],
  'wrong namespace': [svg => svg.replace('www.w3.org/2000/svg', 'example.invalid'), /namespace/i],
  'zero viewBox': [svg => svg.replace('0 0 100 100', '0 0 0 0'), /square and positive/],
  'nonsquare viewBox': [svg => svg.replace('0 0 100 100', '0 0 100 101'), /square and positive/],
  'external clip': [svg => svg.replace('url(#plate)', 'url(https://example.invalid/a.svg#plate)'), /must be local/],
  'missing clip target': [svg => svg.replace('url(#plate)', 'url(#unknown)'), /Invalid local SVG reference/],
  'script': [svg => svg.replace('</svg>', '<script>alert(1)</script></svg>'), /Unexpected SVG element/],
  'event handler': [svg => svg.replace('<svg ', '<svg onload="alert(1)" '), /Disallowed SVG attribute/],
  'external entity': [svg => '<!DOCTYPE svg SYSTEM "https://example.invalid/a.dtd">' + svg, /SVG declarations/],
  'foreign object': [svg => svg.replace('</svg>', '<foreignObject/></svg>'), /Unexpected SVG element/],
  'external link': [svg => svg.replace('</svg>', '<a href="https://example.invalid/"/></svg>'), /Unexpected SVG element/]
};

for (const [name, [change, error]] of Object.entries(badMaster)) {
  test('Favicon rejects ' + name, t => {
    const sample = fixture(t);
    sample.replaceMaster(change(fs.readFileSync(sample.original, 'utf8')));
    assert.throws(() => sample.verify(), error);
  });
}

test('Favicon rejects an incorrect master hash and a changed published SVG', async t => {
  await t.test('original hash', t => {
    const sample = fixture(t);
    sample.entry.sha256 = '0'.repeat(64);
    assert.throws(() => sample.verify(), /v3-rupture-favicon/);
  });
  await t.test('published copy', t => {
    const sample = fixture(t);
    sample.replaceDerivative('favicon.svg', data => Buffer.concat([data, Buffer.from('\n')]));
    assert.throws(() => sample.verify(), /differs from the approved original/);
  });
});

test('Favicon rejects missing and unregistered resources', async t => {
  await t.test('missing', t => {
    const sample = fixture(t);
    fs.unlinkSync(path.join(sample.assets, 'rupture/assets/favicon.svg'));
    assert.throws(() => sample.verify(), /ENOENT/);
  });
  await t.test('extra published file', t => {
    const sample = fixture(t);
    fs.copyFileSync(path.join(sample.assets, 'rupture/assets/favicon.svg'), path.join(sample.assets, 'rupture/assets/extra.svg'));
    assert.throws(() => sample.verify(), /Published inventory differs/);
  });
  await t.test('unregistered original', t => {
    const sample = fixture(t);
    fs.copyFileSync(sample.original, path.join(path.dirname(sample.original), 'extra.svg'));
    assert.throws(() => sample.verify(), /Originals inventory differs/);
  });
});

test('Favicon rejects wrong PNG size, invalid ICO header, directory, and payload', async t => {
  await t.test('PNG dimensions', t => {
    const sample = fixture(t);
    sample.replaceDerivative('favicon-16.png', () => fs.readFileSync(path.join(themeSource, 'rupture/assets/favicon-32.png')));
    assert.throws(() => sample.verify(), /RGBA favicon PNG/);
  });
  for (const [index, value, error] of [[2, 2, /Invalid ICO header/], [18, 0, /Invalid ICO frame offset/],
    [54, 0, /89504e470d0a1a0a/]]) {
    await t.test('ICO byte ' + index, t => {
      const sample = fixture(t);
      sample.replaceDerivative('favicon.ico', data => {
        data[index] = value;
        return data;
      });
      assert.throws(() => sample.verify(), error);
    });
  }
});
