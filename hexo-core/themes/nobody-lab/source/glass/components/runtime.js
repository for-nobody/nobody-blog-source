import { clamp, createWorld, projectLight, sampleWorld, worldNow } from '../optics/world.js';
import { materials } from '../optics/materials.js';
import { families, geometry, polygonPath } from './catalog.js';
import { environmentColors, setFunctionColors } from './color.js';
import { paintSurface } from './paint.js';

const attractor = 'a[href], button, [tabindex="0"]';
const mediaMotion = '(prefers-reduced-motion: reduce)';

function readComponent(element) {
  const preset = families[element.dataset.optic];
  if (!preset) return null;
  const shape = element.dataset.opticGeometry ?? preset.geometry;
  const materialId = element.dataset.opticMaterial ?? preset.material;
  const material = materials[materialId];
  if (!geometry[shape] || !material) return null;
  return {
    geometry: shape, form: geometry[shape], material, materialId,
    machining: new Set(element.dataset.opticWork?.split(' ').filter(Boolean) ?? preset.machining),
    mass: element.dataset.opticMass ?? (element.matches(attractor) ? preset.mass : 'fixed'),
    optical: element.dataset.opticStrength === undefined ? preset.optical : Number(element.dataset.opticStrength)
  };
}

const desktopMarks = [[.16, .25], [.39, .17], [.65, .20], [.85, .39], [.75, .72], [.45, .80], [.18, .68]];
const mobileMarks = [[.24, .18], [.68, .22], [.74, .41], [.72, .62], [.51, .85], [.23, .69], [.22, .46]];

function positionMatrix(entry) {
  const { width, height, labels } = entry;
  const knots = width < 440 ? mobileMarks : desktopMarks;
  const outer = [[.035, .25], [.16, .06], [.74, .035], [.94, .14], [.98, .40], [.95, .77], [.82, .93],
    [.25, .97], [.065, .83], [.025, .55]];
  entry.shapePath = polygonPath(outer.map(([x, y]) => [(x - .5) * width, (y - .5) * height]));
  entry.marks = labels.map((label, index) => {
    const fraction = index * knots.length / labels.length;
    const knot = knots[Math.floor(fraction)];
    const next = knots[(Math.floor(fraction) + 1) % knots.length];
    const offset = fraction % 1;
    const labelWidth = label.offsetWidth;
    const x = clamp((knot[0] + (next[0] - knot[0]) * offset) * width, labelWidth / 2 + 14, width - labelWidth / 2 - 14);
    const y = (knot[1] + (next[1] - knot[1]) * offset) * height;
    label.style.setProperty('--mark-x', x + 'px');
    label.style.setProperty('--mark-y', y + 'px');
    return [x - width / 2, y - height / 2];
  });
}

function positionNavigation(entry, viewBox) {
  const { width, height } = entry;
  const corners = [[.01,.61],[.09,.18],[.31,.20],[.42,.04],[.58,.08],[.67,.24],[.87,.22],
    [.98,.43],[.94,.75],[.85,.92],[.35,.89],[.12,.97],[.02,.78]];
  entry.shapePath = polygonPath(corners.map(([x,y]) => [(x - .5) * width, (y - .5) * height]));
  entry.marks = [...entry.element.querySelectorAll(':scope > a .optic-stone')].map(view => {
    const parent = view.parentElement.getBoundingClientRect();
    return [parent.left + parent.width / 2 - viewBox.left - width / 2,
      parent.top + parent.height * .52 - viewBox.top - height / 2];
  });
}

export function mountOpticalComponents(root, { clock = worldNow, appearance = {} } = {}) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const motion = matchMedia(mediaMotion);
  const worldEngine = createWorld();
  const { world, register, unregister, input, clearInput, step } = worldEngine;
  const entries = new Map();
  const observed = new Map();
  const lookup = new Map();
  const ring = root.querySelector('[data-optic-progress]');
  const viewport = new Set();
  let progress = 0;
  let raf = 0;
  let last = 0;
  let activityUntil = performance.now() + 3900;
  let pageHidden = false;
  let staticTime = null;
  let renderedFrames = 0;
  let nextId = 0;
  let currentLight;
  let settings = appearance;
  let dirty = true;
  let appearanceDirty = true;
  let environment = null;
  let observer;
  let resize;
  setFunctionColors(root);

  function add(element) {
    if (entries.has(element)) return;
    const component = readComponent(element);
    const view = element.querySelector(':scope > [data-optic-view]');
    if (!component || !view) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    let context;
    try { context = canvas.getContext('2d'); } catch { return; }
    if (!context) return;
    view.append(canvas);
    const id = element.dataset.opticId || 'surface-' + nextId++;
    if (lookup.has(id)) throw new Error('Duplicate surface ID: ' + id);
    const node = register({
      id, x: 0, y: 0, z: 1, width: 0, height: 0, kind: component.geometry, material: component.materialId,
      mass: component.mass, motionScale: Number(element.dataset.opticMotion ?? .56), receiver: element.hasAttribute('data-optic-receiver')
    });
    const labels = element.hasAttribute('data-skill-matrix') ? [...element.querySelectorAll('[data-skill]')] : null;
    element.dataset.opticReady = '';
    element.dataset.opticGeometry = component.geometry;
    const entry = { element, view, canvas, context, component, node, labels, width: 0, height: 0, surface: null };
    canvas.oncontextlost = event => {
      event.preventDefault();
      entry.contextLost = true;
      canvas.hidden = true;
      view.style.removeProperty('transform');
      element.removeAttribute('data-optic-ready');
    };
    canvas.oncontextrestored = () => {
      entry.contextLost = false;
      entry.materialDirty = true;
      canvas.hidden = false;
      element.dataset.opticReady = '';
      if (entry.labels) positionMatrix(entry);
      schedule(true);
    };
    entries.set(element, entry);
    observed.set(view, entry);
    lookup.set(id, entry);
    viewport.add(entry);
    observer?.observe(element);
    resize?.observe(view);
    measure(entry);
    schedule(true);
  }

  function remove(element) {
    const entry = entries.get(element);
    if (!entry) return;
    observer?.unobserve(element);
    resize?.unobserve(entry.view);
    viewport.delete(entry);
    entries.delete(element);
    observed.delete(entry.view);
    lookup.delete(entry.node.id);
    unregister(entry.node.id);
    entry.canvas.oncontextlost = entry.canvas.oncontextrestored = null;
    entry.canvas.remove();
    element.removeAttribute('data-optic-ready');
    entry.view.style.removeProperty('transform');
  }

  function measure(entry) {
    const { element, view, canvas, node } = entry;
    const box = element.getBoundingClientRect();
    const skin = view.getBoundingClientRect();
    const { x, y } = node.motion;
    Object.assign(node.anchor, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
    Object.assign(node.pose, { x: node.anchor.x + x, y: node.anchor.y + y });
    entry.offset = { x: skin.left + skin.width / 2 - node.pose.x, y: skin.top + skin.height / 2 - node.pose.y };
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(1.65, devicePixelRatio || 1);
    if (entry.width === width && entry.height === height && entry.ratio === ratio) return;
    Object.assign(entry, { width, height, ratio });
    entry.materialDirty = true;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    Object.assign(node, { width, height });
    if (entry.labels) positionMatrix(entry);
    if (element.hasAttribute('data-navigation-etch')) positionNavigation(entry, skin);
  }

  function updateProgress() {
    if (!ring) return;
    const distance = document.documentElement.scrollHeight - innerHeight;
    progress = distance > 0 ? clamp(scrollY / distance, 0, 1) : 0;
    ring.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  function schedule(invalidate = false) {
    dirty ||= invalidate;
    if (!raf && !signal.aborted && !pageHidden && !document.hidden && viewport.size) raf = requestAnimationFrame(frame);
  }

  function frame(at) {
    raf = 0;
    if (signal.aborted || pageHidden || document.hidden || !viewport.size) return;
    const gap = last ? at - last : 0;
    if (!dirty && gap && gap < (world.pointer.visible ? 14 : 33)) { schedule(); return; }
    dirty = false;
    const refresh = appearanceDirty;
    appearanceDirty = false;
    let painted = false;
    for (const entry of viewport) {
      entry.node.disabled = entry.element.matches(':disabled,[aria-disabled="true"]');
      entry.node.focus = entry.element.matches(':focus-within');
      entry.node.selected = entry.element.matches('[aria-current], [aria-pressed="true"]');
    }
    step(last ? clamp(gap / 1000, .001, .05) : 1 / 60, at, staticTime ?? clock());
    last = at;
    const light = projectLight(sampleWorld(world.clock.time).light, settings);
    if (settings.temperature !== undefined) light.temperature = settings.temperature;
    if (settings.spectrum) light.spectrum = light.spectrum.map((value, index) => value * settings.spectrum[index]);
    currentLight = light;
    if (environment) {
      const colors = environmentColors(light);
      for (const [role, rgb] of Object.entries(colors)) environment.style.setProperty('--light-' + role, rgb.map(Math.round).join(' '));
    }
    for (const entry of viewport) {
      if (!entry.width || !entry.height || entry.contextLost) continue;
      const { motion: position, pose, selected, disabled, focus } = entry.node;
      if (entry.node.config.limit) {
        entry.view.style.transform = position.state === 'idle' && !position.x && !position.y ? '' :
          'translate3d(' + position.x.toFixed(3) + 'px,' + position.y.toFixed(3) + 'px,0) rotate(' + pose.angle.toFixed(5) + 'rad)';
      }
      const ringProgress = entry.element === ring ? progress : null;
      const { pointer } = world;
      const reach = Math.max(entry.width, entry.height) * 1.1 + 24;
      const close = pointer.visible && !world.reduced &&
        Math.abs(pointer.x - pose.x - entry.offset.x) <= entry.width * .5 + reach &&
        Math.abs(pointer.y - pose.y - entry.offset.y) <= entry.height * .5 + reach;
      const local = close || position.state !== 'idle';
      const key = `${selected}/${disabled}/${focus}/${ringProgress}`;
      // A slowly changing source needs fewer samples on stationary, untouched surfaces.
      // Pointer, keyboard, selection, resize and progress continue to invalidate immediately.
      if (refresh || entry.materialDirty || entry.local || local || entry.paintKey !== key ||
          (!world.reduced && at >= entry.nextAmbientPaint)) {
        entry.surface = paintSurface(entry, world, light, settings.view ?? .29, ringProgress);
        painted = true;
        entry.materialDirty = false;
        entry.paintKey = key;
        entry.nextAmbientPaint = at + 155 + (Math.abs(entry.node.anchor.x) % 7) * 12;
      }
      entry.local = local;
    }
    if (painted) renderedFrames++;
    if (!world.reduced && at < activityUntil) schedule();
    else last = 0;
  }

  function onPointer(event) {
    if (event.pointerType !== 'mouse') return;
    const device = event.target.closest('[data-optic]');
    if (event.target.closest('[data-prose]')) { resetPointer(); return; }
    input({ x: event.clientX, y: event.clientY, time: performance.now(), down: Boolean(event.buttons & 1),
      inside: entries.get(device)?.node.id });
    activityUntil = performance.now() + 1450;
    schedule();
  }

  function resetPointer() {
    if (world.pointer.visible || world.primary) activityUntil = Math.max(activityUntil, performance.now() + 1450);
    clearInput();
    schedule(true);
  }

  function relayout() {
    for (const entry of viewport) measure(entry);
    updateProgress();
    resetPointer();
  }

  function changeMotion() {
    world.reduced = motion.matches;
    appearanceDirty = true;
    staticTime = motion.matches ? clock() : null;
    resetPointer();
  }

  const listen = (target, name, handler, options) => target.addEventListener(name, handler, { signal, ...options });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(updates => {
      for (const { target, isIntersecting } of updates) {
        const entry = entries.get(target);
        if (!entry) continue;
        entry.node.visible = isIntersecting;
        if (isIntersecting) { viewport.add(entry); measure(entry); }
        else viewport.delete(entry);
      }
      if (!viewport.size) stop();
      else schedule(true);
    });
  }
  if ('ResizeObserver' in window) {
    resize = new ResizeObserver(updates => {
      for (const { target } of updates) {
        const entry = observed.get(target);
        if (entry) measure(entry);
      }
      schedule(true);
    });
  }
  for (const name of ['pointermove', 'pointerdown', 'pointerup']) listen(root, name, onPointer, { passive: true });
  listen(root, 'pointerleave', resetPointer);
  listen(root, 'pointercancel', resetPointer);
  listen(root, 'focusin', () => schedule(true));
  listen(root, 'focusout', () => schedule(true));
  listen(root, 'click', () => schedule(true));
  listen(window, 'blur', resetPointer);
  listen(window, 'scroll', relayout, { passive: true });
  listen(window, 'resize', relayout, { passive: true });
  listen(window, 'pagehide', () => { pageHidden = true; clearInput(); stop(); });
  listen(window, 'pageshow', () => { pageHidden = false; relayout(); });
  listen(document, 'visibilitychange', () => {
    if (document.hidden) { clearInput(); stop(); }
    else schedule(true);
  });
  listen(motion, 'change', changeMotion);
  for (const element of root.querySelectorAll('[data-optic]')) add(element);
  updateProgress();
  changeMotion();

  return {
    add, remove,
    setAppearance(next, environmentElement = null) {
      settings = next;
      environment = environmentElement;
      appearanceDirty = true;
      schedule(true);
    },
    snapshot() {
      return structuredClone({ clock: world.clock, light: currentLight, primary: world.primary, pointer: world.pointer,
        reduced: world.reduced, frames: renderedFrames, progress, surfaces: [...entries.values()].map(entry => ({
          id: entry.node.id, geometry: entry.component.geometry, family: entry.element.dataset.optic,
          mass: entry.component.mass, material: entry.node.material, machining: [...entry.component.machining],
          receiver: entry.node.receiver, optical: entry.component.optical, anchor: entry.node.anchor, config: entry.node.config,
          visible: viewport.has(entry), pose: entry.node.pose, motion: entry.node.motion, surface: entry.surface,
          marks: entry.marks, disabled: entry.node.disabled, focus: entry.node.focus
        })) });
    },
    dispose() {
      lifetime.abort();
      stop();
      observer?.disconnect();
      resize?.disconnect();
      for (const element of entries.keys()) remove(element);
    }
  };
}
