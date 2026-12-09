import { clamp, sampleWorld, worldId, worldNow, worldVersion } from './world.js';

const storageKey = 'nobody-lab-glass-passage-v2';
const firstLightKey = 'nobody-lab-glass-aligned-v2';
const regions = ['origin', 'observatory', 'archive', 'quiet', 'exhibition'];
const navigationType = () => performance.getEntriesByType('navigation')[0]?.type;
const duration = { prism: 690, lens: 640, slab: 560, alignment: 490 };
const ease = value => { const x = clamp(value, 0, 1); return x * x * (3 - 2 * x); };
const route = url => url.pathname.replace(/\/index\.html$/, '/');
const here = () => route(location);

function read(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function write(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch { /* The world is reconstructed from absolute time. */ }
}

export function passageType(from, to) {
  if (from === to) return null;
  const pair = [from, to].sort().join('/');
  if (pair === 'exhibition/origin' || pair === 'archive/origin') return 'prism';
  if (pair === 'observatory/origin') return 'lens';
  if (pair === 'archive/quiet') return 'slab';
  return 'alignment';
}

function anchorPosition(element) {
  if (!element) return null;
  const { x, y, width, height } = element.getBoundingClientRect();
  if (!width || !height || y >= innerHeight || y + height <= 0) return null;
  return {
    x: clamp((x + width * .5) / innerWidth, .12, .88),
    y: clamp((y + height * .38) / innerHeight, .14, .86)
  };
}

function readIntent() {
  try {
    const { version, world, from, to, source, target, at, anchor, visit } = JSON.parse(read(storageKey));
    const age = worldNow() - at;
    if (world !== worldId || version !== worldVersion || !regions.includes(from) || !regions.includes(to) ||
        from === to || target !== here() || typeof source !== 'string' || !source.startsWith('/') ||
        source.startsWith('//') || source === target || !Number.isFinite(age) || age < -100 || age > 9000 ||
        !['link', 'traverse'].includes(visit)) return null;
    const point = anchor && [anchor.x, anchor.y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)
      ? { x: anchor.x, y: anchor.y } : null;
    return { from, to, source, target, at, anchor: point, visit };
  } catch { return null; }
}

export function mountOpticalEvents(root, id) {
  const lifetime = new AbortController();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = root.querySelector('.glass-navigation');
  const navRegions = new Map([...nav.querySelectorAll('[data-optical-entry]')]
    .map(link => [route(new URL(link.href)), link.dataset.opticalEntry]));
  const base = [...navRegions].find(([, region]) => region === 'origin')?.[0] ?? '/';
  const samples = [];
  let active;
  let alignmentAt;
  let lastStage;
  let lastExit;
  let passage;
  let revision = 0;
  let parked = false;
  let paused = false;
  let lastPulse = -Infinity;
  let pulseAt = -Infinity;
  let pulseSource;
  let preparing = -Infinity;
  let returnFrom;
  let initial = id === 'origin' && navigationType() !== 'back_forward' && !read(firstLightKey);

  function allowed() {
    return !(reduce.matches || paused || parked || document.hidden || root.hasAttribute('data-art-off'));
  }

  function note(name, detail = {}) {
    const clock = sampleWorld();
    samples.push({ name, ...detail, wall: Date.now(), monotonic: performance.now(), origin: performance.timeOrigin, world: clock });
    if (samples.length > 48) samples.shift();
  }

  function classify(url, hint) {
    if (url.origin !== location.origin) return null;
    const path = route(url);
    if (hint) return hint;
    if (navRegions.has(path)) return navRegions.get(path);
    if (!path.startsWith(base)) return null;
    const relative = path.slice(base.length);
    if (/^(archives|categories|tags)\//.test(relative)) return 'archive';
    if (/^\d{4}\/\d{2}\/\d{2}\//.test(relative)) return 'quiet';
    return null;
  }

  const anchorFor = (region, path) => {
    if (region === 'archive' && path) {
      const slice = [...root.querySelectorAll('[data-scene-anchor="archive-slab"]')].find(element =>
        route(new URL(element.querySelector('a').href)) === path);
      if (slice) return slice;
    }
    const name = { origin: 'origin-field', observatory: 'observation-table', archive: 'archive-prism',
      quiet: 'reading-slab', exhibition: 'exhibition-prism' }[region];
    return root.querySelector(`[data-scene-anchor="${name}"]`);
  };

  function cancel() {
    revision++;
    passage?.();
    passage = null;
    active = null;
  }

  function launch(intent, side) {
    cancel();
    if (!allowed()) return;
    initial = false;
    alignmentAt = undefined;
    const family = passageType(intent.from, intent.to);
    const token = revision;
    const point = anchorPosition(anchorFor(id, side === 'arrival' ? intent.source : intent.target));
    const event = { ...intent, side, family, point, departureTime: intent.at, at: performance.now(), duration: duration[family] };
    active = event;
    note(side === 'arrival' ? 'arrival' : 'defocus', event);
    import('../environment/passage.js').then(({ playPassage }) => {
      if (revision !== token || !allowed()) return;
      passage = playPassage(root, event, data => note('passage-frame', { family, side, ...data }), () => {
        if (revision === token) {
          note('passage-end', { family, side });
          cancel();
        }
      });
    }).catch(() => { if (revision === token) cancel(); });
  }

  function depart(url, next, link, visit) {
    if (!next || next === id || location.origin !== url.origin || route(url) === here()) return;
    const anchor = anchorFor(id, route(url));
    const target = route(url);
    const intent = { version: worldVersion, world: worldId, from: id, to: next, source: here(), target,
      at: worldNow(), anchor: anchorPosition(id === 'archive' || id === 'quiet' ? anchor : link ?? anchor), visit };
    write(storageKey, JSON.stringify(intent));
    lastExit = intent;
    launch(intent, 'departure');
  }

  function arrival(persisted = false) {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const history = persisted || navigationType() === 'back_forward';
    const ordinary = navigationType() === 'navigate' && !persisted;
    let intent = readIntent();
    if (intent && (intent.to !== id || (!history && (!ordinary || window.history.length <= 1 || !referrer || route(referrer) !== intent.source ||
        referrer.origin !== location.origin)))) intent = null;
    if (!intent && persisted && lastExit) {
      const { to: from, target: source } = lastExit;
      intent = { from, to: id, source, target: here(), visit: 'traverse' };
    } else if (!intent && ordinary && referrer && window.history.length > 1) {
      const from = classify(referrer);
      if (from && from !== id) intent = { from, to: id, source: route(referrer), target: here(), visit: 'link' };
    }
    if (!intent) return;
    if (readIntent()) write(storageKey, null);
    returnFrom = intent.source;
    initial = false;
    if (ordinary && id === 'archive' && intent.from === 'quiet' && !location.hash) {
      const selected = anchorFor('archive', intent.source);
      if (selected?.dataset.sceneAnchor === 'archive-slab') selected.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    launch(intent, 'arrival');
  }

  function listen(target, type, callback) {
    target.addEventListener(type, callback, { signal: lifetime.signal });
  }
  function ordinaryLink(event) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || !root.contains(link) || link.hasAttribute('download') ||
        (link.target || document.querySelector('base[target]')?.target || '_self').toLowerCase() !== '_self') return;
    const url = new URL(link.href);
    const next = classify(url, link.dataset.opticalEntry);
    if (next && next !== id && route(url) !== here()) return { link, url, next };
  }
  listen(root, 'pointerdown', event => {
    if (!allowed() || !ordinaryLink(event)) return;
    preparing = performance.now();
    note('defocus-preparation');
    import('../environment/passage.js').catch(() => {});
  });
  listen(root, 'pointercancel', () => { preparing = -Infinity; });
  listen(window, 'click', event => {
    const destination = ordinaryLink(event);
    if (destination) depart(destination.url, destination.next, destination.link, 'link');
  });
  if (window.navigation) listen(window.navigation, 'navigate', event => {
    if (event.navigationType !== 'traverse' || event.hashChange) return;
    const url = new URL(event.destination.url);
    depart(url, classify(url), null, 'traverse');
  });
  listen(window, 'pagehide', () => { parked = true; cancel(); });
  listen(window, 'pageshow', event => {
    parked = false;
    if (event.persisted) {
      note('bfcache-restore');
      arrival(true);
    }
  });
  listen(document, 'visibilitychange', () => { if (document.hidden) cancel(); });
  listen(reduce, 'change', () => { if (reduce.matches) stopMotion(); });
  const art = new MutationObserver(() => { if (root.hasAttribute('data-art-off')) stopMotion(); });
  art.observe(root, { attributes: true, attributeFilter: ['data-art-off'] });
  arrival();

  function stopMotion() {
    initial = false;
    alignmentAt = undefined;
    pulseAt = -Infinity;
    preparing = -Infinity;
    cancel();
  }

  return {
    setPaused(value) { paused = value; if (value) stopMotion(); },
    isArriving() { return Boolean(passage && active?.side === 'arrival'); },
    view(at) {
      if (!allowed()) return {};
      if (initial) {
        alignmentAt = at;
        initial = false;
        write(firstLightKey, String(worldVersion));
      }
      if (alignmentAt !== undefined) {
        const elapsed = at - alignmentAt;
        const stage = elapsed < 170 ? 'field' : elapsed < 460 ? 'placement' : elapsed < 900 ? 'alignment' : 'stable';
        if (stage !== lastStage) {
          lastStage = stage;
          note(stage, { elapsed });
        }
        if (elapsed >= 1080) alignmentAt = undefined;
        const field = ease(elapsed / 280);
        const placement = 1 - ease((elapsed - 130) / 490);
        const defocus = 1 - ease((elapsed - 390) / 510);
        return { field, placement, defocus, bloom: ease((elapsed - 560) / 185) * (1 - ease((elapsed - 815) / 220)) * .34 };
      }
      if (active?.side === 'departure') return { defocus: ease((at - active.at + 45) / 260), field: .94 };
      const press = at - preparing;
      return { defocus: ease((press + 24) / 145) * (1 - ease((press - 145) / 235)) * .56,
        bloom: ease((at - pulseAt) / 110) * (1 - ease((at - pulseAt - 130) / 325)) * .48 };
    },
    aligned(at, error, source) {
      // A narrow angular crossing can concentrate existing light onto the receiving glass.
      if (!allowed() || alignmentAt !== undefined || active || at - lastPulse < 2900 || !source) return;
      if (error < .038 && (pulseSource !== source || at - lastPulse > 9600)) {
        pulseSource = source;
        lastPulse = pulseAt = at;
        note('receiver-caustic', { source, error });
      }
    },
    snapshot: () => ({ current: sampleWorld(), stage: lastStage, active, returnFrom, samples: samples.slice() }),
    dispose() { cancel(); lifetime.abort(); art.disconnect(); }
  };
}
