import { createField, homeRegion, solveField } from './field.js';
import { paintEnvironment } from './painter.js';
import { sculptureFrame, sculptureGeometry } from './sculpture.js';
import { wordmarkProjection } from './typography.js';
import { worldNow } from '../optics/world.js';

const mounted = new WeakMap();

export function mountEnvironment(element, { region = homeRegion, clock = worldNow, onLighting = () => {}, events } = {}) {
  if (mounted.has(element)) return mounted.get(element);
  const section = element.closest('.home-main');
  const typography = wordmarkProjection(element, section.querySelector('[data-wordmark]'));
  const root = section.closest('#theme-root');
  const display = element.querySelector('[data-field-view]');
  const distance = element.querySelector('[data-field-distance]');
  const portrait = element.querySelector('[data-field-bust]');
  const rim = element.querySelector('[data-field-rim]');
  const figure = portrait.closest('figure');
  const skin = element.querySelector('[data-field-skin]');
  const controls = section.querySelector('[data-field-controls]');
  const trim = controls.querySelector('input');
  const pause = controls.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let fieldContext;
  let distanceContext;
  let bustContext;
  let field;
  let frame;
  let sculpture;
  let ratio = 1;
  let raf = 0;
  let last = 0;
  let lastDistance = -Infinity;
  let visible = true;
  let pageHidden = false;
  let fixedTime = null;
  let light = { angle: 0, intensity: 1 };
  let dirty = true;
  let frames = 0;
  let worker;
  let pending = false;
  let placement;
  let generation = 0;
  const paintTime = [];
  const patches = sculptureGeometry();

  function staticFrame() { return reduced.matches || pause.getAttribute('aria-pressed') === 'true'; }
  function artworkOff() { return root.hasAttribute('data-art-off'); }

  function fit() {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    const pointer = field?.world.pointer;
    field = createField(region, width, height, fixedTime ?? clock());
    if (pointer?.visible) field.input(pointer);
    ratio = Math.min(1, 940 / Math.max(width, height), Math.sqrt((field.mobile ? 145_000 : 335_000) / (width * height)));
    display.width = Math.ceil(width * ratio);
    display.height = Math.ceil(height * ratio);
    distance.width = display.width;
    distance.height = display.height;
    lastDistance = -Infinity;
    generation++;
    typography.fit();
    const bustWidth = field.bustWidth;
    const bustHeight = bustWidth * 4 / 3;
    const bustRatio = Math.min(devicePixelRatio, Math.sqrt((field.mobile ? 68_000 : 145_000) / (bustWidth * bustHeight)));
    skin.width = Math.ceil(bustWidth * bustRatio);
    skin.height = Math.ceil(bustHeight * bustRatio);
    figure.style.width = bustWidth + 'px';
    schedule();
  }

  function readContexts() {
    try {
      fieldContext = display.getContext('2d');
      distanceContext = distance.getContext('2d', { alpha: false });
      bustContext = skin.getContext('2d');
    } catch { /* A usable static assembly is already in the DOM. */ }
    element.dataset.fieldMode = fieldContext && distanceContext && bustContext ? 'ready' : 'fallback';
    controls.hidden = !fieldContext || !distanceContext || !bustContext;
    if (!controls.hidden && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
      try {
        worker = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module' });
        listen(worker, 'message', ({ data }) => {
          pending = false;
          if (data.id === generation && visible && !document.hidden && !pageHidden && !artworkOff() && fieldContext) {
            present(distanceContext, data.sky);
            present(fieldContext, data.beams);
            present(bustContext, data.portrait);
            recordPaint(data.paint);
            presentPlacement();
          }
          for (const bitmap of [data.sky, data.beams, data.portrait]) bitmap?.close();
          if (dirty || !staticFrame()) schedule(false);
        });
        listen(worker, 'error', event => {
          event.preventDefault();
          stopWorker();
          lastDistance = -Infinity;
          schedule();
        });
      } catch { stopWorker(); }
    }
    fit();
  }

  function present(context, bitmap) {
    if (!bitmap) return;
    context.resetTransform();
    context.clearRect(0, 0, context.canvas.width, context.canvas.height);
    context.drawImage(bitmap, 0, 0);
  }

  function recordPaint(time) {
    paintTime.push(time);
    if (paintTime.length > 120) paintTime.shift();
    frames++;
  }

  function presentPlacement() {
    if (!placement) return;
    const { giant, bust, lensWidth, bustWidth, width, fixed, withPortrait } = placement;
    const rimHeight = lensWidth * 941 / 1672;
    rim.style.width = lensWidth + 'px';
    rim.style.transform = `translate3d(${(giant.x + width * .09 - lensWidth / 2).toFixed(2)}px,${(giant.y - rimHeight * .72).toFixed(2)}px,0) rotate(${(Math.PI + giant.angle - .123).toFixed(5)}rad)`;
    figure.style.transform = `translate3d(${(bust.x - bustWidth / 2).toFixed(2)}px,${(bust.y - bustWidth * 2 / 3).toFixed(2)}px,0) rotate(${bust.angle.toFixed(5)}rad)`;
    element.toggleAttribute('data-portrait-live', withPortrait);
    element.dataset.fieldMode = fixed ? 'static' : 'live';
    typography.draw(frame, field, fixed);
  }

  function stopWorker() {
    worker?.terminate();
    worker = null;
    pending = false;
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = last = 0;
  }

  function schedule(invalidate = true) {
    dirty ||= invalidate;
    if (!raf && !pending && fieldContext && distanceContext && bustContext && field && !document.hidden && !pageHidden && visible && !artworkOff()) {
      raf = requestAnimationFrame(draw);
    }
  }

  function draw(at) {
    raf = 0;
    if (document.hidden || pageHidden || !visible || artworkOff() || !fieldContext || !distanceContext || !bustContext) return;
    const gap = last ? at - last : 34;
    if (!dirty && gap < 29) { schedule(false); return; }
    dirty = false;
    last = at;
    const fixed = staticFrame();
    field.world.reduced = fixed;
    const event = fixed ? undefined : events?.view(at);
    frame = solveField(field, at, fixedTime ?? clock(), Math.min(.055, gap / 1000), Number(trim.value), light, fixed, event);
    if (!fixed && frame.light.intensity > .05) {
      events?.aligned(at, frame.alignmentError, field.world.primary || (Math.abs(frame.trim) > .03 ? 'lens-trim' : 'linear-chain'));
    }
    const bust = field.world.objects.get('bust').pose;
    const withPortrait = portrait.complete && portrait.naturalWidth > 0;
    const withRim = rim.complete && rim.naturalWidth > 0;
    const start = performance.now();
    sculpture = withPortrait ? sculptureFrame(field, frame, patches) : [];
    const redrawDistance = at - lastDistance >= 300 || fixed;
    if (redrawDistance) lastDistance = at;
    const { width, height, unit, bustWidth, lensWidth, world, config } = field;
    placement = { giant: world.objects.get('monument').pose, bust, lensWidth, bustWidth, width, fixed, withPortrait };
    const input = { id: generation, ratio, frame, withRim, redrawDistance,
      displaySize: [display.width, display.height], skinSize: [skin.width, skin.height],
      field: { width, height, unit, bustWidth, lensWidth, mobile: field.mobile, world: { objects: world.objects, receivers: world.receivers }, config },
      surfaces: sculpture.map(({ surface, ...rest }) => ({ id: surface.id, ...rest })) };
    if (worker) {
      pending = true;
      worker.postMessage(input);
    } else {
      paintEnvironment({ distance: distanceContext, display: fieldContext, skin: bustContext }, input);
      recordPaint(performance.now() - start);
      presentPlacement();
    }
    if (!fixed) schedule(false);
  }

  function resetFocus() {
    field?.clearInput();
    schedule();
  }

  function changeMotion() {
    pause.disabled = reduced.matches;
    fixedTime = staticFrame() ? fixedTime ?? clock() : null;
    events?.setPaused(staticFrame());
    resetFocus();
  }

  const listen = (target, event, fn) => target.addEventListener(event, fn, { signal });
  listen(section, 'pointermove', event => {
    if (event.pointerType !== 'mouse' || event.target.closest('a,button,input') || !field || staticFrame()) return;
    const { left, top } = element.getBoundingClientRect();
    field.input({ x: event.clientX - left, y: event.clientY - top, time: performance.now() });
    schedule();
  });
  listen(section, 'pointerleave', resetFocus);
  listen(window, 'blur', resetFocus);
  listen(window, 'pagehide', () => { pageHidden = true; resetFocus(); stop(); });
  listen(window, 'pageshow', () => { pageHidden = false; fit(); });
  listen(document, 'visibilitychange', () => { if (document.hidden) stop(); else schedule(); });
  listen(reduced, 'change', changeMotion);
  listen(trim, 'input', () => schedule());
  listen(pause, 'click', () => {
    const pressed = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(pressed));
    changeMotion();
  });
  for (const image of [portrait, rim]) {
    listen(image, 'load', () => { image.hidden = false; schedule(); });
    listen(image, 'error', () => { image.hidden = true; schedule(); });
    if (image.complete && !image.naturalWidth) image.hidden = true;
  }
  for (const canvas of [skin, display, distance]) {
    listen(canvas, 'contextlost', event => {
      event.preventDefault();
      fieldContext = distanceContext = bustContext = null;
      stopWorker();
      element.dataset.fieldMode = 'fallback';
      element.removeAttribute('data-portrait-live');
      figure.style.transform = '';
      rim.style.transform = rim.style.width = '';
      controls.hidden = true;
      stop();
    });
    listen(canvas, 'contextrestored', readContexts);
  }
  const size = new ResizeObserver(fit);
  size.observe(element);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else stop();
  });
  intersection.observe(element);
  const visibility = new MutationObserver(() => { if (artworkOff()) stop(); else schedule(); });
  visibility.observe(root, { attributes: true, attributeFilter: ['data-art-off'] });

  const handle = {
    setLighting(next) { light = { ...light, ...next }; lastDistance = -Infinity; onLighting(light); schedule(); },
    snapshot() {
      if (!frame) return null;
      return structuredClone({ clock: field.world.clock, light: frame.light, shared: frame.shared, angles: frame.angles, frames, paintTime,
        alignmentError: frame.alignmentError,
        renderThread: worker ? 'worker' : 'window', typography: typography.snapshot(),
        hits: frame.linear.map(({ rays }) => rays.map(ray => ray.at(-1))), secondary: frame.secondary,
        pose: field.world.objects.get('bust').pose, motion: field.world.objects.get('bust').motion,
        materials: sculpture.map(({ surface, projected, sample, origin }) => ({ id: surface.id, material: surface.material,
          thickness: sample.thickness, film: sample.filmWeight, normal: sample.normal, focus: sample.focus, projected, origin })),
        layers: [...field.world.objects.values()].map(object => ({ id: object.id, pose: object.pose, receiver: object.receiver ?? false })) });
    },
    dispose() { stop(); stopWorker(); lifetime.abort(); size.disconnect(); intersection.disconnect(); visibility.disconnect(); mounted.delete(element); }
  };
  mounted.set(element, handle);
  readContexts();
  changeMotion();
  return handle;
}
