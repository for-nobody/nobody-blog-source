import { geometry } from '../components/catalog.js';
import { materials } from '../optics/materials.js';
import { refractiveIndex, snell, throughLens, wavelengths } from '../optics/transport.js';
import { projectLight, sampleWorld, worldNow } from '../optics/world.js';
import { optic } from './render.js';

export const regions = {
  observatory: { angle: -.14, intensity: .87, pieces: [['ring',.95,.22,.32,-.32,'clear'], ['sphere',.42,.18,.08,0,'tinted'],
    ['concave',.12,.59,.06,.48,'flint'], ['freeform',.77,.83,.19,-.27,'dichroic']] },
  archive: { angle: .17, intensity: .76, pieces: [['slab',.96,.24,.27,-.48,'flint'], ['slab',.83,.16,.12,-.42,'clear'],
    ['prism',.25,.14,.09,-.29,'dichroic'], ['slab',.07,.83,.14,-.44,'tinted']] },
  exhibition: { angle: -.21, intensity: 1, pieces: [['prism',.84,.24,.26,.32,'dichroic'], ['convex',.56,.17,.085,-.4,'tinted'],
    ['ring',.94,.69,.20,-.11,'clear'], ['polyhedron',.12,.74,.10,-.26,'flint']] },
  quiet: { angle: .12, intensity: .28, pieces: [['slab',1.01,.19,.19,-.48,'frosted'], ['ring',.06,.14,.09,-.27,'opal']] }
};

function segment(ctx, points, rgb, energy, width) {
  const [first, ...rest] = points;
  ctx.beginPath();
  ctx.moveTo(...first);
  for (const point of rest) ctx.lineTo(...point);
  ctx.lineWidth = width;
  ctx.strokeStyle = `rgba(${rgb.join(',')},${energy})`;
  ctx.stroke();
}

function receiverFold(ctx, from, to, rgb, energy, thickness) {
  const x = to[0] - from[0];
  const y = to[1] - from[1];
  const length = Math.hypot(x, y);
  if (length < 2) return;
  const gradient = ctx.createLinearGradient(...from, ...to);
  const color = rgb.join(',');
  gradient.addColorStop(0, `rgba(${color},0)`);
  gradient.addColorStop(.27, `rgba(${color},${energy})`);
  gradient.addColorStop(.64, `rgba(${color},${energy * .8})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  const nx = -y * thickness / length;
  const ny = x * thickness / length;
  const bend = (t, spread) => [from[0] + t * x + spread * nx, from[1] + t * y + spread * ny];
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.bezierCurveTo(...bend(.2, -.65), ...bend(.42, -1), ...to);
  ctx.bezierCurveTo(...bend(.43, .09), ...bend(.22, .46), ...from);
  ctx.fill();
}

function traceArchive(ctx, width, height, size, first, second, positions, light) {
  const stops = positions.length ? positions : [[width * .12, height * .67]];
  const next = stops[0];
  const [source, lens] = [first.pose, second.pose];
  const beam = [];
  for (const [index, { nm, rgb }] of wavelengths.entries()) {
    const band = index - 3;
    const n = refractiveIndex(materials.flint, nm);
    const inside = snell(light.direction, source.angle, 1, n);
    const exit = inside === null ? null : snell(inside, source.angle + .44, n, 1);
    if (exit === null) continue;
    const energy = Math.min(.62, light.spectrum[index] * .45);
    const start = [lens.x, lens.y + Math.tan(inside) * size * .06 + band * size * .008];
    const bend = Math.tan(exit + .24) * size * .06;
    const edge = [next[0] - 17 - band * size * .0038, next[1] + bend + band * size * .009];
    segment(ctx, [[width * 1.04, source.y - height * .14], [source.x, source.y + band * size * .006], start], rgb, energy * .48, size * .0045);
    segment(ctx, [start, edge], rgb, energy * .76, size * .0055);
    for (const [x, y] of stops) {
      const end = [x + size * .075, y + bend + band * size * .004];
      receiverFold(ctx, [x - 22, y + bend + band * size * .01], end, rgb, energy * .91, size * .017);
    }
    beam.push([nm, edge[1]]);
  }
  return beam;
}

function exhibitScene(canvas, host, light, pointer, reduced) {
  const bounds = host.getBoundingClientRect();
  const { width, height } = bounds;
  if (!width || !height || bounds.bottom < 0 || bounds.top > innerHeight) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
  }
  ctx.clearRect(0, 0, width, height);
  const positions = [...host.querySelectorAll('[data-optic]')].map(element => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x - bounds.x + width / 2, y - bounds.y + height / 2];
  });
  const [lens, prism, slab] = positions;
  if (!slab) return null;
  const focus = reduced ? 0 : Math.max(0, 1 - Math.hypot(pointer.x - bounds.x - lens[0], pointer.y - bounds.y - lens[1]) / (width * .32));
  const beam = wavelengths.map(({ rgb, nm }, band) => {
    const n = refractiveIndex(materials.flint, nm);
    const focal = throughLens((band - 3) * 1.9, light.direction + focus * .35, width * .5);
    const incident = snell(focal, -.33, 1, n);
    const emergent = snell(incident, .35, n, 1) ?? focal;
    const exit = [prism[0] + width * .07, prism[1] + Math.tan(incident) * width * .06];
    const y = slab[1] + (Math.tan(emergent) + .49) * width * .23;
    const energy = Math.min(.8, light.spectrum[band] * (.26 + focus * .27));
    segment(ctx, [[0, lens[1] + (band - 3) * 3], lens, prism], [244,253,255], energy * .55, 2);
    segment(ctx, [prism, exit, [slab[0], y]], rgb, energy, Math.max(1.1, width * .009));
    const footprint = (band - 3) * width * .007;
    const reflected = [Math.min(width - 2, slab[0] + width * .12), y + height * .24 + footprint];
    receiverFold(ctx, [slab[0] - width * .08, y + height * .12], reflected,
      rgb, Math.min(.72, energy * 1.6), height * (.078 - focus * .031));
    receiverFold(ctx, [slab[0] - width * .045, y + height * .14 + footprint],
      [width - 4, y + height * .18 + footprint], rgb, energy * .67, height * .041);
    return [nm, y, reflected[0], reflected[1]];
  });
  return { focus, beam };
}

export function mountRegion(root, { clock = worldNow, onLighting = () => {}, events } = {}) {
  const field = root.querySelector('[data-region-field]');
  const id = field.dataset.regionField;
  const preset = regions[id];
  const canvas = field.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  const now = () => performance.now();
  const exhibits = [...root.querySelectorAll('[data-exhibit-rays]')];
  const archiveSlices = [...root.querySelectorAll('[data-archive-item]')];
  const paths = Object.fromEntries(Object.entries(geometry).map(([name, form]) => [name, form.path()]));
  const pointer = { x: -9999, y: -9999 };
  let settings = { angle: preset.angle, intensity: preset.intensity };
  let timer;
  let raf;
  let until = now() + 3400;
  let state;
  let count = 0;
  let parked = false;
  let fixed;
  onLighting(settings);

  function paintBackdrop(width, height, scale, phase, light, bloom) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width, height * 1.56);
    const positions = preset.pieces.map(([shape, u, v, extent, angle, material], index) => {
      const x = (width < 620 ? u * 1.16 - .08 : u) * width + Math.sin(phase + index * .9) * size * .017;
      const y = v * height + Math.cos(phase + index * .4) * size * .025;
      const pose = { x, y, angle: angle + Math.sin(phase - index * 1.2) * .069 };
      return { shape, pose, size: extent * size, material };
    });
    const [first, second] = positions;
    let samples = [];
    if (id === 'archive') {
      const receivers = archiveSlices.filter(node => !node.hidden).map(node => node.getBoundingClientRect())
        .filter(rect => rect.top > 0 && rect.top < height).slice(0, 2)
        .map(rect => [rect.left, rect.top + rect.height * .38]);
      samples = traceArchive(ctx, width, height, size, first, second, receivers, light);
    } else if (id !== 'quiet') {
      for (const [index, { nm, rgb }] of wavelengths.entries()) {
        const angle = snell(light.direction, first.pose.angle, 1, refractiveIndex(materials.flint, nm));
        const caustic = second.pose.y + Math.tan(angle) * size * .27 + (index - 3) * size * .012;
        const ray = [[width * 1.05, first.pose.y - height * .15], [first.pose.x, first.pose.y],
          [second.pose.x, caustic], [width * -.19, caustic + height * .33]];
        segment(ctx, ray, rgb, Math.min(.38, light.spectrum[index] * (.15 + bloom * .19)), size * .012);
        samples.push([nm, caustic]);
      }
    }
    for (const piece of positions) {
      optic(ctx, paths, piece.shape, piece.pose, piece.size, light, materials[piece.material], id === 'quiet' ? .37 : .62);
    }
    return samples;
  }

  function draw() {
    raf = 0;
    if (document.hidden || parked) return;
    const reduced = media.matches || id === 'quiet';
    if (reduced) fixed ??= clock();
    else fixed = undefined;
    const shared = sampleWorld(fixed ?? clock());
    const view = reduced ? {} : events?.view(now()) ?? {};
    const time = shared.clock;
    const light = projectLight(shared.light, { angle: settings.angle - (view.defocus ?? 0) * .17, intensity: settings.intensity });
    let samples = [];
    const art = !root.hasAttribute('data-art-off');
    if (art && ctx) {
      const width = field.clientWidth;
      const height = field.clientHeight;
      const scale = Math.min(1, 820 / width, 680 / height);
      const pixelWidth = Math.ceil(width * scale);
      const pixelHeight = Math.ceil(height * scale);
      const resized = canvas.width !== pixelWidth || canvas.height !== pixelHeight;
      if (resized) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      if (events?.isArriving() && state?.samples.length && !resized) {
        // The moving instrument already paints the same world. Keep the last
        // regional layer until the passage clears while its local controls stay live.
        samples = state.samples;
      } else {
        samples = paintBackdrop(width, height, scale, time.phase * Math.PI * 2, light, view.bloom ?? 0);
      }
    }
    const outputs = art ? exhibits.map(exhibit => exhibitScene(exhibit, exhibit.parentElement, light, pointer, reduced)).filter(Boolean) : [];
    if (!reduced && light.intensity > .05 && outputs[0]?.focus > .64) {
      events?.aligned(now(), 1 - outputs[0].focus, 'exhibit-lens');
    }
    state = { region: id, time, light, shared, samples, exhibits: outputs, frames: ++count };
    if (!reduced && art && now() < until) timer = setTimeout(() => schedule(false), id === 'exhibition' ? 100 : 215);
  }

  function schedule(extend = true) {
    if (extend) until = now() + 1300;
    clearTimeout(timer);
    if (!raf && !document.hidden && !parked) raf = requestAnimationFrame(draw);
  }

  const listen = (target, name, handler) => target.addEventListener(name, handler, { signal: abort.signal, passive: true });
  listen(root, 'pointermove', event => {
    if (event.pointerType !== 'mouse' || media.matches || id === 'quiet') return;
    Object.assign(pointer, { x: event.clientX, y: event.clientY });
    if (!timer && !raf) schedule();
    else until = now() + 1300;
  });
  listen(root, 'click', () => schedule());
  listen(root, 'pointerdown', () => schedule());
  listen(window, 'resize', () => schedule());
  listen(window, 'scroll', () => { if (id !== 'quiet') schedule(); });
  listen(window, 'pagehide', () => { parked = true; clearTimeout(timer); });
  listen(window, 'pageshow', () => { parked = false; schedule(); });
  listen(media, 'change', () => schedule());
  listen(document, 'visibilitychange', () => schedule());
  const art = new MutationObserver(() => schedule());
  art.observe(root, { attributes: true, attributeFilter: ['data-art-off'] });
  schedule(false);
  return {
    setLighting(values) { settings = { ...settings, ...values }; onLighting(settings); schedule(); },
    snapshot: () => state,
    dispose() { abort.abort(); art.disconnect(); clearTimeout(timer); cancelAnimationFrame(raf); }
  };
}
