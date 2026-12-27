'use strict';

const assert = require('node:assert/strict');
const render = require('../../ihateit/render.cjs');

const { createHash } = require('node:crypto');
// Only exclude these exact reviewed binary assets from text-only rules.
// In particular, random base64 can resemble a case-insensitive access key.
const artwork = new Set([
  '5a9cabf0debf2334f60a490cbdaf9b372635577f1af40aa9baebd181dd547ceb',
  '9fa67127e1cf692ccfa0164faa521147c033cb0734c4aff8b4a69c5f5146fee1',
  '0a38da7f32f8dcc5c36092df13bcb4d8ba97a429e393a830d2e78a11d6d137e0'
]);

function cityText(text) {
  const remaining = new Set(artwork);
  return text.replace(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g, (uri, base64) => {
    const data = Buffer.from(base64, 'base64');
    const digest = createHash('sha256').update(data).digest('hex');
    assert.ok(data.toString('base64') === base64 && remaining.delete(digest), 'Unexpected embedded WebP');
    return 'data:image/webp';
  });
}

const cityPath = 'ihateit/index.html';
function checkCity(data) {
  assert.ok(data.equals(Buffer.from(render())), 'Standalone IHATEIT page was modified');
  const text = data.toString('utf8');
  const head = text.slice(0, text.indexOf('</head>'));
  assert.equal(head.match(/rel="canonical"/g)?.length, 1);
  assert.ok(head.includes('<link rel="canonical" href="https://ihateit.for-nobody.com/">'));
  assert.ok(head.includes('<meta name="application-name" content="ihateit-city-v10">'));
  assert.doesNotMatch(text, /id="(?:theme-root|glass-template)"|<script[^>]*\bsrc=/i);
}

module.exports = { cityPath, cityText, checkCity };
