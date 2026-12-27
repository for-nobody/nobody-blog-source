'use strict';

const path = require('node:path');
const assert = require('node:assert/strict');
const { runCheck, sha, instrument } = require('./browser.cjs');

// Only the disposable copies under artifacts/runs receive a camera probe.
// Capture within the draw call because WebGL does not preserve its back buffer.
function installProbe() {
  window.dusk = {
    settled: w => ready && !opening && !changing && view === w,
    pose: () => [avatar.x, avatar.z, avatar.yaw, avatar.pitch],
    sample(target, time) {
      if (target) [avatar.x, avatar.z, avatar.yaw, avatar.pitch] = target;
      film = time;
      lastDraw = '';
      renderScene(0);
      const output = document.createElement('canvas');
      output.width = width;
      output.height = height;
      const pen = output.getContext('2d', { willReadFrequently: true });
      pen.drawImage(canvas, 0, 0, width, height);
      const raw = pen.getImageData(0, 0, width, height).data;
      pen.drawImage(field, 0, 0, width, height);
      const complete = pen.getImageData(0, 0, width, height).data;
      const preview = document.createElement('canvas');
      preview.width = 720;
      preview.height = 450;
      preview.getContext('2d').drawImage(output, 0, 0, 720, 450);
      const gl = engine.gpu && canvas.getContext('webgl2');
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const digest = async pixels => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels)),
        b => b.toString(16).padStart(2, '0')).join('');
      const snapshot = {
        engine: engine.gpu ? 'WebGL2' : 'Canvas2D',
        renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null,
        buffer: [canvas.width, canvas.height],
        camera: [cam.x, cam.y, cam.z, avatar.yaw, avatar.pitch, cam.f],
        triangles: [...blocks.values()].reduce((t, m) => t + m.data.length / 30, 0),
        time, png: output.toDataURL(), jpg: preview.toDataURL('image/jpeg', 0.91)
      };
      return Promise.all([digest(raw), digest(complete)]).then(([scene, composite]) =>
        ({ ...snapshot, scene, composite }));
    }
  };
}

async function check({ label, file, run, save, visit, wait, key, evaluate, canvas }) {
  const filename = label + '-camera.html';
  save(filename, instrument(file, installProbe));
  await visit(path.join(run, filename));
  await key('Enter');
  await wait(() => window.dusk?.settled(0), 'dusk');
  assert.deepEqual(await evaluate(() => window.dusk.pose()), [0, 5, 0, .115]);
  const frames = {};
  const sample = (pose = null, at = 0) => evaluate((p, t) => window.dusk.sample(p, t), pose, at);
  const capture = (name, frame) => {
    const { png, jpg, ...data } = frame;
    assert.equal(data.engine, canvas ? 'Canvas2D' : 'WebGL2');
    assert.equal(data.triangles, 17155);
    const bytes = Buffer.from(png.split(',')[1], 'base64');
    const file = label + '-' + name;
    save(file + '.png', bytes);
    save(file + '.jpg', Buffer.from(jpg.split(',')[1], 'base64'));
    frames[name] = { ...data, pngSha256: sha(bytes) };
    console.log(name, data.engine, data.composite);
  };
  capture('front', await sample());
  const animated = await sample(null, 1.5);
  assert.notEqual(animated.composite, frames.front.composite, 'Frozen weather');
  if (!canvas) assert.notEqual(animated.scene, frames.front.scene, 'Frozen water');
  if (label === 'candidate') {
    const initial = await evaluate(() => document.documentElement.lang);
    await evaluate(() => document.getElementById('localeToggle').click());
    assert.notEqual(await evaluate(() => document.documentElement.lang), initial);
    const translated = await sample();
    assert.deepEqual(translated.camera, frames.front.camera);
    assert.equal(translated.composite, frames.front.composite);
  }
  capture('turn', await sample([0, 5, Math.PI, .115]));
  capture('shore', await sample([4.8, 5, 1.03, -.11]));
  const before = await sample([1.3, 24, -.095, .105]);
  for (const world of [1, 2, 0]) {
    await key('Digit' + (world + 1));
    await wait(n => window.dusk.settled(n), 'world ' + world, 25000, world);
  }
  const back = await sample();
  assert.deepEqual(back.camera, before.camera);
  assert.equal(back.scene, before.scene);
  assert.equal(back.composite, before.composite);
  capture('return', back);
  assert.equal(new Set(Object.values(frames).map(f => f.scene)).size, 4);
  return { frames, animation: { time: animated.time, scene: animated.scene, composite: animated.composite },
    languagePairMatched: label === 'candidate' ? true : null, roundTrip: [0, 1, 2, 0], restored: true };
}

runCheck('dusk', { width: 1440, height: 900 }, check).then(({ report, save }) => {
  const { original, candidate } = report.results;
  save('dusk.json', JSON.stringify(report, null, 2) + '\n');
  assert.deepEqual(candidate.frames, original.frames);
  assert.deepEqual(candidate.animation, original.animation);
  console.log('PASS all four poses, motion, language and scene round trip');
}).catch(error => { console.error(error); process.exitCode = 1; });
