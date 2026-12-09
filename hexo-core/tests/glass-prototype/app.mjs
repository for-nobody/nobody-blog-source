import { apparatus, clamp, createWorld, dimensions, readSettings, saveSettings } from './world.mjs';
import { measureFocus, solveOptics } from './optics.mjs';
import { createRenderer } from './render.mjs';

export function mountPrototype(root, { region, rendererFactory = createRenderer } = {}) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const scene = root.querySelector('.scene');
  const canvas = scene.querySelector('canvas');
  const controls = root.querySelector('.controls');
  const targets = scene.querySelector('.targets');
  const status = root.querySelector('.status');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const storage = () => sessionStorage;
  const simulation = createWorld({ region, settings: readSettings(storage) });
  const { world, step, register, unregister, input, clearInput } = simulation;
  const frameSamples = [];
  const loop = { draws: 0, rafs: 0, pausedOffscreen: 0, starts: 0, restorations: 0, losses: 0, pending: false };
  const pages = [];
  const events = { clicks: 0, pointer: 0, blurs: 0, scrolls: 0, resizes: 0 };
  const buttons = new Map();
  const device = root.querySelector('#diverge');
  const intensity = root.querySelector('#intensity');
  const direction = root.querySelector('#direction');
  let frameId = 0;
  let lastRaf = 0;
  let lastDraw = 0;
  let fixedTime = null;
  let steadyTime = null;
  let viewportVisible = true;
  let pageHidden = false;
  let inContextLoss = false;
  let view = 0;
  let selected = null;
  let renderer = null;
  let frame;
  let sequence = [];
  let tracing = false;

  for (const definition of apparatus) {
    const object = register(definition);
    if (!object.hit) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'target';
    button.dataset.object = object.id;
    button.setAttribute('aria-pressed', 'false');
    button.style.left = object.x / dimensions.width * 100 + '%';
    button.style.top = object.y / dimensions.height * 100 + '%';
    button.style.width = object.hit[0] / dimensions.width * 100 + '%';
    button.style.height = object.hit[1] / dimensions.height * 100 + '%';
    const label = document.createElement('span');
    label.textContent = object.label;
    button.append(label);
    targets.append(button);
    buttons.set(object.id, button);
  }

  function report(message) { status.textContent = message; }

  function installRenderer() {
    try { renderer = rendererFactory(canvas); } catch { renderer = null; }
    canvas.hidden = !renderer;
    scene.toggleAttribute('data-rendering', Boolean(renderer));
    if (!renderer) report('静态光路 · 当前绘图后端不可用');
  }

  function canRender() {
    return Boolean(renderer && !inContextLoss && !pageHidden && !document.hidden && viewportVisible && !signal.aborted);
  }

  function animate() { return canRender() && !world.reduced && !world.paused; }

  function enqueue() {
    if (frameId || !canRender()) return;
    loop.pending = true;
    frameId = requestAnimationFrame(tick);
  }

  function stop() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    loop.pending = false;
    lastRaf = lastDraw = 0;
  }

  function tick(at) {
    frameId = 0;
    loop.pending = false;
    if (!canRender()) return;
    const previous = lastRaf;
    loop.rafs++;
    lastRaf = at;
    const interval = lastDraw && at - lastDraw;
    if (animate() && interval && world.quality < 1 && interval < 29) {
      enqueue();
      return;
    }
    const began = performance.now();
    const elapsed = lastDraw ? clamp(interval / 1000, .001, .05) : 1 / 60;
    const absolute = fixedTime ?? steadyTime ?? Date.now();
    lastDraw = at;
    step(elapsed, at, absolute);
    const beforeOptics = performance.now();
    frame = solveOptics(world, view);
    const beforeDraw = performance.now();
    renderer.draw(world, frame);
    const draw = performance.now() - beforeDraw;
    const sample = { at, interval, rafInterval: previous && at - previous,
      simulation: beforeOptics - began, optics: beforeDraw - beforeOptics, draw, total: performance.now() - began };
    loop.draws++;
    frameSamples.push(sample);
    if (frameSamples.length > 720) frameSamples.shift();
    if (tracing) {
      sequence.push({ ...sample, primary: world.primary, pointer: { ...world.pointer },
        receiver: frame.main, local: { object: frame.pointer.object, strength: frame.pointer.strength, center: frame.pointer.center },
        devices: Object.fromEntries([...buttons.keys(), 'screen'].map(id => {
          const { pose, motion } = world.objects.get(id);
          return [id, { pose: { ...pose }, motion: { ...motion } }];
        })) });
    }
    if (animate()) enqueue();
  }

  function viewport() {
    events.resizes++;
    renderer?.resize(scene.clientWidth, devicePixelRatio);
    world.quality = scene.clientWidth < 600 ? .65 : 1;
    enqueue();
  }

  function syncReducedMotion() {
    world.reduced = motionPreference.matches;
    steadyTime = world.reduced || world.paused ? Date.now() : null;
    clearInput();
    enqueue();
  }

  function setSettings() {
    world.settings.intensity = Number(intensity.value);
    world.settings.angle = Number(direction.value);
    saveSettings(storage, world.settings);
    enqueue();
  }

  function point(event) {
    if (event.pointerType !== 'mouse') return;
    const bounds = scene.getBoundingClientRect();
    events.pointer++;
    input({
      x: (event.clientX - bounds.left) * dimensions.width / bounds.width,
      y: (event.clientY - bounds.top) * dimensions.height / bounds.height,
      inside: event.target.closest('.target')?.dataset.object,
      down: Boolean(event.buttons & 1), time: performance.now()
    });
    enqueue();
  }

  function resetPointer() { clearInput(); enqueue(); }
  const listen = (element, type, fn, options) => element.addEventListener(type, fn, { signal, ...options });
  for (const type of ['pointermove', 'pointerdown', 'pointerup']) listen(scene, type, point, { passive: true });
  listen(scene, 'pointerleave', resetPointer);
  listen(scene, 'pointercancel', resetPointer);
  listen(window, 'blur', () => { events.blurs++; resetPointer(); });
  listen(window, 'scroll', () => { events.scrolls++; resetPointer(); }, { passive: true });
  listen(document, 'visibilitychange', () => {
    if (document.hidden) { clearInput(); stop(); } else enqueue();
  });
  listen(window, 'pagehide', () => { pageHidden = true; clearInput(); stop(); });
  listen(window, 'pageshow', event => {
    pageHidden = false;
    pages.push({ restored: event.persisted, time: Date.now() });
    enqueue();
  });
  listen(motionPreference, 'change', syncReducedMotion);
  listen(canvas, 'contextlost', event => {
    event.preventDefault();
    loop.losses++;
    inContextLoss = true;
    scene.removeAttribute('data-rendering');
    canvas.hidden = true;
    stop();
    report('静态光路 · 绘图上下文中断');
  });
  listen(canvas, 'contextrestored', () => {
    if (!inContextLoss) return;
    inContextLoss = false;
    loop.restorations++;
    installRenderer();
    viewport();
    if (renderer) report('光场已恢复');
  });
  const resize = new ResizeObserver(viewport);
  resize.observe(scene);
  const intersection = new IntersectionObserver(([entry]) => {
    viewportVisible = entry.isIntersecting;
    if (viewportVisible) enqueue();
    else { loop.pausedOffscreen++; clearInput(); stop(); }
  }, { threshold: .02 });
  intersection.observe(scene);

  listen(targets, 'focusin', event => {
    const object = world.objects.get(event.target.dataset.object);
    if (object) object.focus = true;
  });
  listen(targets, 'focusout', event => {
    const object = world.objects.get(event.target.dataset.object);
    if (object) object.focus = false;
  });
  listen(targets, 'click', event => {
    const button = event.target.closest('.target');
    if (!button || button.disabled) return;
    const current = button.dataset.object;
    selected = selected === current ? null : current;
    events.clicks++;
    for (const [id, target] of buttons) target.setAttribute('aria-pressed', String(id === selected));
    report(selected ? '已选择 ' + world.objects.get(selected).label : '已取消选择');
    enqueue();
  });
  for (const control of controls.querySelectorAll('input,button')) control.disabled = false;
  intensity.value = world.settings.intensity;
  direction.value = world.settings.angle;
  listen(intensity, 'input', setSettings);
  listen(direction, 'input', setSettings);
  listen(root.querySelector('#view'), 'input', event => { view = Number(event.target.value); enqueue(); });
  listen(root.querySelector('#pause'), 'click', event => {
    world.paused = !world.paused;
    event.target.setAttribute('aria-pressed', String(world.paused));
    steadyTime = world.paused || world.reduced ? Date.now() : null;
    if (world.paused) { clearInput(); stop(); }
    report(world.paused ? '光场已暂停' : '光场继续演化');
    enqueue();
  });
  listen(root.querySelector('#occlude'), 'click', event => {
    world.blocked = world.blocked === 'prism' ? null : 'prism';
    event.target.setAttribute('aria-pressed', String(Boolean(world.blocked)));
    report(world.blocked ? '棱镜已遮挡' : '棱镜已通光');
    enqueue();
  });
  listen(device, 'click', () => {
    const lens = world.objects.get('convex');
    lens.focal = lens.focal > 0 ? -135 : 172;
    device.setAttribute('aria-pressed', String(lens.focal < 0));
    enqueue();
  });
  installRenderer();
  if (renderer) report('光场正在演化');
  syncReducedMotion();
  viewport();
  for (const link of root.querySelectorAll('.intro nav a')) {
    if (link.pathname === location.pathname || location.pathname === '/' && link.pathname === '/index.html')
      link.setAttribute('aria-current', 'page');
  }
  loop.starts++;

  function inspect(includeFrames = false) {
    const { settings, clock, region, reduced, paused, primary, quality } = world;
    const optical = frame && {
      light: frame.light, main: frame.main, branch: frame.branch, parts: frame.parts, surfaces: frame.surfaces,
      pointer: frame.pointer, segmentCount: frame.segments.length, dispersionFan: frame.dispersionFan
    };
    return structuredClone({ settings, clock, region, reduced, paused, primary, quality, selected, optical, pointer: world.pointer,
      devices: [...world.objects.values()], visible: viewportVisible, pageHidden, rendered: Boolean(renderer && !inContextLoss),
      loop, pages, events, backingBytes: renderer?.backingBytes() ?? 0, frames: includeFrames ? frameSamples : undefined });
  }

  function configure(config) {
    if (config.time !== undefined) fixedTime = config.time;
    if (config.angle !== undefined) world.settings.angle = config.angle;
    if (config.intensity !== undefined) world.settings.intensity = config.intensity;
    if (config.view !== undefined) view = config.view;
    if (config.blocked !== undefined) world.blocked = config.blocked;
    if (config.quality !== undefined) world.quality = config.quality;
    if (config.focal !== undefined) world.objects.get('convex').focal = config.focal;
    if (config.pose) Object.assign(world.objects.get(config.pose.id).pose, config.pose.values);
    if (config.material) world.objects.get(config.material.id).material = config.material.value;
    if (config.disabled) {
      world.objects.get(config.disabled.id).disabled = config.disabled.value;
      buttons.get(config.disabled.id).disabled = config.disabled.value;
    }
    if (config.clearFrames) frameSamples.length = 0;
    enqueue();
  }

  function scale(count) {
    for (const id of world.objects.keys()) if (id.startsWith('stress-')) unregister(id);
    for (let index = 0; index < count; index++) {
      register({ id: 'stress-' + index, x: 67 + index % 24 * 38, y: 66 + Math.floor(index / 24) * 24,
        z: 4, width: 20, height: 16, kind: 'slab', material: 'clear' });
    }
    enqueue();
  }

  function dispose() {
    lifetime.abort();
    stop();
    resize.disconnect();
    intersection.disconnect();
    targets.replaceChildren();
    for (const control of controls.querySelectorAll('input,button')) control.disabled = true;
    scene.removeAttribute('data-rendering');
    canvas.hidden = true;
    renderer = null;
    tracing = false;
  }

  return { inspect, configure, scale, dispose, measureFocus,
    trace(enable) { tracing = enable; if (enable) sequence = []; return structuredClone(sequence); } };
}

const root = document.querySelector('[data-prototype]');
if (root) {
  const region = location.pathname === '/quiet.html' ? 'quiet' : 'field';
  let instance = mountPrototype(root, { region });
  // This module and its diagnostics are served only by the test fixture.
  window.prototypeProbe = {
    inspect: includeFrames => instance.inspect(includeFrames),
    configure: config => instance.configure(config),
    scale: count => instance.scale(count),
    trace: enable => instance.trace(enable),
    measureFocus,
    remount(unavailable = false) {
      instance.dispose();
      instance = mountPrototype(root, unavailable ? { region, rendererFactory: () => null } : { region });
    },
    dispose: () => instance.dispose()
  };
}
