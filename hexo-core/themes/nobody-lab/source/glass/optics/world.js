export const period = 48_000;
const epoch = Date.UTC(2026, 0, 1);
const turn = Math.PI * 2;
export const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
export const worldId = 'nobody-lab/optical-field';
export const worldVersion = 2;
export const worldNow = () => performance.timeOrigin + performance.now();

const motionByMass = {
  light: { mass: 1, radius: 80, attraction: .27, stiffness: 112, damping: 17, retention: .14, travel: 18, limit: 24 },
  medium: { mass: 2.8, radius: 86, attraction: .20, stiffness: 141, damping: 34, retention: .17, travel: 14, limit: 19 },
  heavy: { mass: 7, radius: 93, attraction: .10, stiffness: 216, damping: 74, retention: .19, travel: 8, limit: 11 },
  fixed: { mass: Infinity, radius: 0, attraction: 0, stiffness: 0, damping: 0, retention: 0, travel: 0, limit: 0 }
};

export function rebuildClock(now = Date.now()) {
  const elapsed = now - epoch;
  return { version: 1, time: now, phase: ((elapsed % period + period) % period) / period };
}

export function sampleLight(clock, settings) {
  const p = clock.phase * turn;
  const direction = Math.sin(p) * .034 + settings.angle;
  const temperature = 5700 + Math.sin(p - .55) * 850;
  return {
    direction, temperature, intensity: settings.intensity,
    key: { x: 40, y: 249 + Math.cos(p) * 9, z: 2, direction, aperture: 65 },
    area: { x: 128 + Math.cos(p) * 75, y: -260 + Math.sin(p) * 32, z: 4, intensity: .63 * settings.intensity },
    rim: { x: 930, y: 110, z: 4, intensity: .26 * settings.intensity },
    spectrum: Array.from({ length: 7 }, (_, index) => (1 + (index - 3) * (5700 - temperature) / 30000) * settings.intensity)
  };
}

export function sampleWorld(now = worldNow()) {
  const clock = rebuildClock(now);
  const phase = clock.phase * turn;
  const strength = 1 + .078 * Math.sin(phase - .86);
  const light = sampleLight(clock, { angle: 0, intensity: strength });
  light.area.z += .46 * Math.cos(phase - .4);
  light.key.z += .22 * Math.sin(phase + .6);
  light.rim.x += 38 * Math.cos(phase + .65);
  return {
    id: worldId, version: worldVersion, epoch, period, clock, light,
    apparatus: {
      monument: { x: Math.sin(phase) * 12, y: Math.sin(phase) * 8, angle: Math.sin(phase) * .025 },
      bust: { y: Math.sin(phase) * 7, angle: Math.sin(phase) * .043 },
      boundary: { x: Math.cos(phase + .45) * 7, angle: -.155 + light.direction * .05 }
    }
  };
}

export function projectLight(source, { angle = 0, intensity = 1 } = {}) {
  const direction = source.direction + angle;
  return {
    ...source, direction, intensity: source.intensity * intensity,
    key: { ...source.key, direction }, area: { ...source.area, intensity: source.area.intensity * intensity },
    rim: { ...source.rim, intensity: source.rim.intensity * intensity },
    spectrum: source.spectrum.map(energy => energy * intensity)
  };
}

function vectorLimit(x, y, limit) {
  const ratio = Math.min(1, limit / (Math.hypot(x, y) || 1));
  return [x * ratio, y * ratio];
}

export function createWorld({ region = 'field', settings, now = Date.now() } = {}) {
  const objects = new Map();
  const receivers = new Map();
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, at: 0, visible: false, down: false, inside: null };
  const world = {
    region, objects, receivers, pointer,
    clock: rebuildClock(now), settings: settings ?? { version: 1, intensity: 1, angle: 0 },
    reduced: false, paused: false, primary: null, blocked: null, quality: 1
  };

  function register(definition) {
    if (objects.has(definition.id)) throw new Error('Duplicate optical object: ' + definition.id);
    const { x, y, z } = definition;
    const baseConfig = motionByMass[definition.mass ?? 'fixed'];
    const scale = definition.motionScale ?? 1;
    const object = {
      ...definition,
      anchor: { x, y, z },
      config: { ...baseConfig, radius: baseConfig.radius * scale, limit: baseConfig.limit * scale, travel: baseConfig.travel * scale },
      pose: { x, y, z, angle: 0 },
      motion: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'idle', until: 0, retainX: 0, retainY: 0 },
      focus: false, disabled: false, visible: true
    };
    objects.set(object.id, object);
    if (definition.receiver) receivers.set(object.id, object);
    return object;
  }

  function unregister(id) {
    receivers.delete(id);
    if (world.primary === id) world.primary = null;
    return objects.delete(id);
  }

  function input({ x, y, inside = null, visible = true, down = false, time }) {
    const elapsed = time - pointer.at;
    const moved = x !== pointer.x || y !== pointer.y;
    if (moved || !pointer.visible) {
      const [vx, vy] = vectorLimit((x - pointer.x) * 1000 / Math.max(elapsed, 8), (y - pointer.y) * 1000 / Math.max(elapsed, 8), 1750);
      Object.assign(pointer, { vx: pointer.visible && elapsed < 160 ? vx : 0, vy: pointer.visible && elapsed < 160 ? vy : 0, at: time });
    }
    Object.assign(pointer, { x, y, inside, visible, down });
  }

  function clearInput() {
    Object.assign(pointer, { visible: false, down: false, inside: null, vx: 0, vy: 0 });
    world.primary = null;
    for (const { motion } of objects.values()) {
      if (motion.state !== 'idle') motion.state = 'recovery';
      motion.until = 0;
    }
  }

  function step(elapsed, time, absolute) {
    world.clock = rebuildClock(absolute);
    if (world.paused) return;
    const previous = world.primary;
    let primary = null;
    let best = Infinity;
    if (pointer.visible && !world.reduced && world.region === 'field') {
      for (const object of objects.values()) {
        if (object.disabled || !object.visible || !object.config.radius) continue;
        const distance = Math.hypot(pointer.x - object.anchor.x, pointer.y - object.anchor.y);
        const range = object.config.radius + (object.id === previous ? 10 * (object.motionScale ?? 1) : 0);
        const score = pointer.inside === object.id ? -1 : distance / range;
        if (score < best && score < 1) {
          primary = object.id;
          best = score;
        }
      }
    }
    world.primary = primary;

    for (const object of objects.values()) {
      const { config, motion, anchor, pose, id } = object;
      if (!config.limit) continue;
      if (world.reduced) {
        Object.assign(motion, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'idle', until: 0 });
        Object.assign(pose, { x: anchor.x, y: anchor.y, z: anchor.z, angle: 0 });
        continue;
      }

      const dx = pointer.x - anchor.x;
      const dy = pointer.y - anchor.y;
      const distance = Math.hypot(dx, dy);
      const speed = Math.hypot(pointer.vx, pointer.vy);
      if (primary === id) {
        motion.until = 0;
        motion.state = pointer.inside === id ? (pointer.down ? 'press' : 'hover') : 'attraction';
      } else if (previous === id && pointer.visible && distance > config.radius && speed > 12 &&
        dx * pointer.vx + dy * pointer.vy > distance * speed * .3 && time - pointer.at < 140) {
        const [targetX, targetY] = vectorLimit(motion.x + pointer.vx / speed * config.travel,
          motion.y + pointer.vy / speed * config.travel, config.limit);
        Object.assign(motion, { state: 'retention', until: time + config.retention * 1000, retainX: targetX, retainY: targetY });
      } else if (motion.state !== 'idle' && !(motion.state === 'retention' && time < motion.until)) {
        motion.state = 'recovery';
      }

      let tx = 0;
      let ty = 0;
      if (primary === id) {
        // Reserve travel for retention even when the pointer leaves at the outer edge.
        [tx, ty] = vectorLimit(dx * config.attraction, dy * config.attraction, config.limit - config.travel * .55);
      } else if (motion.state === 'retention') {
        tx = motion.retainX;
        ty = motion.retainY;
      } else if (primary && !object.disabled && object.visible && distance < config.radius * 1.45) {
        [tx, ty] = vectorLimit(dx * config.attraction * .13, dy * config.attraction * .13, config.limit * .17);
      }
      const tz = motion.state === 'press' ? -0.10 : 0;
      const steps = Math.max(1, Math.ceil(elapsed * 120));
      const dt = elapsed / steps;
      const friction = Math.exp(-config.damping * dt / config.mass);
      for (let i = 0; i < steps; i++) {
        motion.vx = (motion.vx + (tx - motion.x) * config.stiffness / config.mass * dt) * friction;
        motion.vy = (motion.vy + (ty - motion.y) * config.stiffness / config.mass * dt) * friction;
        motion.vz = (motion.vz + (tz - motion.z) * config.stiffness / config.mass * dt) * friction;
        [motion.vx, motion.vy] = vectorLimit(motion.vx, motion.vy, 240);
        [motion.x, motion.y] = vectorLimit(motion.x + motion.vx * dt, motion.y + motion.vy * dt, config.limit);
        motion.z += motion.vz * dt;
      }
      if (motion.state === 'recovery' && Math.hypot(motion.x, motion.y, motion.vx, motion.vy) < .12 && !tx && !ty) {
        Object.assign(motion, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'idle' });
      }
      Object.assign(pose, { x: anchor.x + motion.x, y: anchor.y + motion.y, z: anchor.z + motion.z,
        angle: clamp(motion.x * .004 - motion.y * .003, -.11, .11) });
    }
  }

  return { world, register, unregister, input, clearInput, step };
}
