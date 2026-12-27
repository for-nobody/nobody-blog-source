'use strict';

// Exercise actual file: pages with real time and no network. Retain only counts,
// timings and signal levels, never music, titles, seeds or serialized storage.
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { runCheck } = require('./browser.cjs');

function observe() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...args) {
    const output = connect.call(this, target, ...args);
    if (target instanceof AudioDestinationNode) {
      const meter = this.context.createAnalyser();
      connect.call(this, meter);
      window.signal = () => {
        const samples = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return { state: meter.context.state, time: meter.context.currentTime,
          rms: Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length) };
      };
    }
    return output;
  };
  const start = performance.now();
  window.inkSamples = [];
  const timer = setInterval(() => {
    const hand = document.getElementById('hand');
    if (!hand || !document.body.classList.contains('opening') || !hand.width) return;
    const pixels = hand.getContext('2d').getImageData(0, 0, hand.width, hand.height).data;
    let painted = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) painted++;
    window.inkSamples.push({ ms: Math.round(performance.now() - start), painted });
  }, 350);
  setTimeout(() => clearInterval(timer), 6000);
}

async function check({ label, file, save, send, visit, wait, key, evaluate }) {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + observe.toString() + ')()' });
  const click = async selector => {
    const point = await wait(selector => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (!el.contains(document.elementFromPoint(x, y))) return null;
      return { x, y };
    }, 'hit test ' + selector, 3000, selector);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    }
  };
  const journal = () => evaluate(() => {
    const records = JSON.parse(localStorage.getItem('ihateit_melodies_v1') || '[]');
    return { liked: records.filter(m => m.fav).length, plays: records.reduce((n, m) => n + m.count, 0) };
  });
  const reload = async () => {
    const previous = await evaluate(() => performance.timeOrigin);
    await send('Page.reload');
    await wait(start => performance.timeOrigin !== start && document.readyState === 'complete'
      && document.body?.classList.contains('opening'), 'fresh document', 15000, previous);
  };

  await visit(file);
  await wait(() => document.body.classList.contains('built') && document.body.classList.contains('arrived'), 'natural entry');
  const result = await evaluate(() => ({
    arrivalMs: Math.round(performance.now()), ink: window.inkSamples, place: document.body.dataset.place,
    decoded: [...document.querySelectorAll('#plates img')].filter(im => im.complete && im.naturalWidth).length
  }));
  assert.equal(result.place, '0');
  assert.equal(result.decoded, 3);
  assert.ok(new Set(result.ink.filter(v => v.painted > 0).map(v => v.painted)).size >= 3);
  assert.deepEqual(await journal(), { liked: 0, plays: 0 });
  await delay(950);
  await click('#replay');
  await wait(() => document.body.classList.contains('opening'), 'replay');
  await click('#skip');
  await wait(() => document.body.classList.contains('arrived'), 'skip');
  await delay(1100);
  await click('#settings');
  await click('[data-gap="1"]');
  await click('#options [data-close]');
  assert.equal(await evaluate(() => JSON.parse(localStorage.getItem('ihateit_preferences_v1')).gap), 1);

  await click('#play');
  result.play = await wait(() => {
    if (!document.body.classList.contains('playing') || !window.signal) return false;
    const sample = window.signal();
    return sample.time > 1 && sample.rms > 0.00001 && sample;
  }, 'active Web Audio');
  assert.equal(result.play.state, 'running');
  await key('KeyP');
  result.pauseTime = await wait(() => window.signal().state === 'suspended' && window.signal().time, 'suspended audio');
  await delay(500);
  assert.equal(await evaluate(() => window.signal().time), result.pauseTime);
  await key('KeyP');
  await wait(() => window.signal().state === 'running', 'audio resumed');
  await key('KeyL');
  assert.equal(await evaluate(() => document.getElementById('heart').getAttribute('aria-pressed')), 'true');
  result.favorite = await journal();
  assert.deepEqual(result.favorite, { liked: 1, plays: 1 });
  await key('KeyW', 950);
  await key('ArrowRight', 380);
  await delay(450);
  result.walk = await evaluate(() => ({
    distance: parseInt(document.getElementById('distance').textContent, 10),
    bearing: Number(document.getElementById('heading').textContent.match(/(\d+)°/)[1]),
    elapsed: document.getElementById('timer').textContent
  }));
  assert.ok(result.walk.distance >= 1 && result.walk.bearing > 0 && result.walk.elapsed !== '00:00');
  if (label === 'candidate') {
    // Do not fake a boundary or advance the clock. Let the real scheduler enter
    // and leave the randomly chosen short rest after two to four phrases.
    console.log('Waiting for a natural short rest and resumption');
    result.restStart = await wait(() => /^(Interlude|间奏)$/.test(document.getElementById('worldName').textContent)
      && window.signal().time, 'short rest', 125000);
    result.toggledDuringRest = await evaluate(() => {
      const scene = document.getElementById('worldName'), previous = scene.textContent;
      const data = () => [localStorage.ihateit_melodies_v1, localStorage.ihateit_preferences_v1].join('|');
      const before = data(), toggle = document.getElementById('localeToggle');
      toggle.click();
      const switched = scene.textContent === (previous === '间奏' ? 'Interlude' : '间奏');
      toggle.click();
      return switched && scene.textContent === previous && data() === before;
    });
    assert.ok(result.toggledDuringRest);
    result.restEnd = await wait(() => !/^(Interlude|间奏)$/.test(document.getElementById('worldName').textContent)
      && window.signal().time, 'next episode', 48000);
    assert.ok(result.restEnd > result.restStart + 4);
  }
  await key('KeyP');
  await wait(() => window.signal().state === 'suspended', 'pause before reload');
  const before = await journal();
  await reload();
  await key('Enter');
  await wait(() => document.body.classList.contains('built') && document.body.classList.contains('arrived'), 'reloaded scene');
  result.reload = await journal();
  assert.deepEqual(result.reload, before);
  assert.equal(await evaluate(() => document.querySelector('[data-gap="1"]').getAttribute('aria-pressed')), 'true');
  await delay(1100);
  await click('#book');
  await click('[data-tab="1"]');
  assert.equal(await evaluate(() => document.querySelectorAll('#entries .journalEntry').length), 1);
  await click('#entries button.heart');
  result.unliked = await journal();
  assert.equal(result.unliked.liked, 0);
  assert.equal(result.unliked.plays, before.plays);
  await reload();
  assert.deepEqual(await journal(), result.unliked);
  save(label + '.json', JSON.stringify(result, null, 2) + '\n');
  return result;
}

runCheck('offline', { width: 1100, height: 700 }, check).then(({ report, save }) => {
  save('offline.json', JSON.stringify(report, null, 2) + '\n');
  console.log('PASS offline playback, motion, intro, short rest and journal persistence');
}).catch(error => { console.error(error); process.exitCode = 1; });
