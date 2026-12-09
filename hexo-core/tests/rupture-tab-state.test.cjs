const assert = require('node:assert/strict');
const { test } = require('node:test');

const active = 'nobody-lab';
const hidden = 'ERR_000 // NO OBSERVER';
const returning = 'OBSERVER DETECTED';
const moduleUnderTest = import('../themes/nobody-lab/source/rupture/tab-identity.js');

async function setup(visibilityState = 'visible') {
  const { initializeTabIdentity } = await moduleUnderTest;
  let time = 0;
  let ident = 0;
  const scheduled = new Map();
  const doc = Object.assign(new EventTarget(), { visibilityState, title: 'Article | nobody-lab' });
  const view = Object.assign(new EventTarget(), {
    performance: { now: () => time },
    setTimeout(callback, delay) {
      scheduled.set(++ident, { callback, at: time + delay });
      return ident;
    },
    clearTimeout(id) { scheduled.delete(id); }
  });
  doc.defaultView = view;
  initializeTabIdentity(doc);
  return {
    doc, view, scheduled,
    visibility(value) {
      doc.visibilityState = value;
      doc.dispatchEvent(new Event('visibilitychange'));
    },
    advance(ms) {
      time += ms;
      for (const [id, job] of scheduled) {
        if (job.at > time) continue;
        scheduled.delete(id);
        job.callback();
      }
    },
    event(type) { view.dispatchEvent(new Event(type)); },
    initialize: () => initializeTabIdentity(doc)
  };
}

test('Rupture title uses one 3000 ms timer and duplicate events do not extend it', async () => {
  const tab = await setup();
  assert.equal(tab.doc.title, active);
  tab.event('blur');
  tab.doc.dispatchEvent(new Event('click'));
  assert.equal(tab.doc.title, active);
  assert.equal(tab.scheduled.size, 0);
  tab.visibility('hidden');
  tab.advance(5000);
  assert.equal(tab.doc.title, hidden);
  assert.equal(tab.scheduled.size, 0);
  tab.visibility('visible');
  assert.equal(tab.doc.title, returning);
  assert.equal(tab.scheduled.size, 1);
  tab.advance(2999);
  tab.visibility('visible');
  tab.initialize();
  assert.equal(tab.doc.title, returning);
  assert.equal(tab.scheduled.size, 1);
  tab.advance(1);
  assert.equal(tab.doc.title, active);
  assert.equal(tab.scheduled.size, 0);
});

test('A queued stale callback cannot overwrite a new return or background title', async () => {
  const tab = await setup('hidden');
  const other = await setup();
  assert.equal(tab.doc.title, hidden);
  assert.equal(other.doc.title, active);
  tab.visibility('visible');
  const [old] = tab.scheduled.values();
  tab.advance(650);
  tab.visibility('hidden');
  assert.equal(tab.scheduled.size, 0);
  old.callback();
  assert.equal(tab.doc.title, hidden);
  tab.visibility('visible');
  tab.advance(2350);
  old.callback();
  assert.equal(tab.doc.title, returning);
  assert.equal(other.doc.title, active);
  tab.advance(650);
  assert.equal(tab.doc.title, active);
});

test('Page lifecycle cancels timers, resumes remaining time, and drops an expired return', async () => {
  const tab = await setup();
  tab.event('pageshow');
  assert.equal(tab.doc.title, active);
  tab.visibility('hidden');
  tab.visibility('visible');
  tab.advance(500);
  tab.event('pagehide');
  assert.equal(tab.scheduled.size, 0);
  tab.advance(1000);
  tab.event('pageshow');
  assert.equal(tab.doc.title, returning);
  tab.advance(1499);
  assert.equal(tab.doc.title, returning);
  tab.advance(1);
  assert.equal(tab.doc.title, active);
  tab.visibility('hidden');
  tab.visibility('visible');
  tab.event('pagehide');
  tab.advance(3001);
  tab.event('pageshow');
  assert.equal(tab.doc.title, active);
  assert.equal(tab.scheduled.size, 0);
  tab.event('pagehide');
  tab.visibility('hidden');
  tab.event('pageshow');
  tab.visibility('visible');
  assert.equal(tab.doc.title, returning);
});
