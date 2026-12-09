import { geometry } from '../components/catalog.js';
import { materials } from '../optics/materials.js';
import { refractiveIndex, snell, throughLens, wavelengths } from '../optics/transport.js';
import { clamp, sampleWorld } from '../optics/world.js';
import { optic } from './render.js';

const forms = { prism: 'prism', lens: 'convex', slab: 'slab', alignment: 'ring' };
const material = { prism: 'flint', lens: 'clear', slab: 'frosted', alignment: 'dichroic' };
const lerp = (from, to, mix) => from + (to - from) * mix;
const ease = phase => phase * phase * (3 - 2 * phase);
const colour = (rgb, alpha) => `rgba(${rgb.join(',')},${clamp(alpha, 0, 1)})`;
const focused = (family, p) => family === 'slab' ? (.68 - .42 * p) : .27 + Math.sin(Math.PI * p) ** 2 * .73;

function stroke(ctx, points, rgb, strength, width) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = colour(rgb, strength);
  ctx.lineWidth = width;
  ctx.stroke();
}

function transport(ctx, world, pose, family, receiver, unit, strength, focus) {
  const hits = [];
  const light = world.light;
  const glass = materials[material[family]];
  const diffuse = family === 'slab';
  const collector = pose.x - unit * .56;
  const bands = [];
  for (const [i, { nm, rgb }] of wavelengths.entries()) {
    const dispersion = i - 3;
    const n = refractiveIndex(glass, nm);
    const offset = dispersion * unit * (diffuse ? .034 : .018);
    const beam = [pose.x, pose.y + offset];
    const incoming = family === 'lens' ? throughLens(offset, light.direction, unit * .55, pose.angle) : light.direction;
    const first = snell(incoming, pose.angle - (family === 'prism' ? .31 : .12), 1, n);
    const released = first === null ? null : snell(first, pose.angle + (family === 'prism' ? .27 : .05), n, 1);
    if (released === null) continue;
    const emergence = [beam[0] + unit * .105, beam[1] + Math.tan(first) * unit * .105];
    const distance = receiver.x - emergence[0];
    const alignment = (family === 'prism' ? pose.angle * 1.4 + .42 : pose.angle * .57);
    const contact = (receiver.y - emergence[1]) / distance;
    const angle = lerp(released + alignment, Math.atan(contact) + released * .39, focus * .64);
    const y = emergence[1] + Math.tan(angle) * distance + dispersion * unit * (diffuse ? .029 : .010);
    const energy = light.spectrum[i] * strength * (diffuse ? .28 : .46);
    stroke(ctx, [[collector, pose.y - unit * .24 + offset], beam], [245, 253, 255], energy * .65, unit * .008);
    stroke(ctx, [beam, emergence, [receiver.x, y]], rgb, energy * .75, unit * (diffuse ? .009 : .016));
    hits.push(Math.round(y * 100) / 100);
    bands.push({ rgb, energy, y });
  }
  for (const { rgb, energy, y } of bands) {
    const radius = unit * (diffuse ? .15 : .075) / Math.max(.46, focus);
    const gradient = ctx.createRadialGradient(receiver.x, y, 0, receiver.x, y, radius);
    gradient.addColorStop(0, colour(rgb, energy * (diffuse ? .49 : 1.12)));
    gradient.addColorStop(.48, colour(rgb, energy * .34));
    gradient.addColorStop(1, colour(rgb, 0));
    ctx.save();
    ctx.translate(receiver.x, y);
    ctx.rotate(.32);
    ctx.translate(-receiver.x, -y);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(receiver.x, y, radius * .99, radius * (diffuse ? .51 : .25), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return hits;
}

export function playPassage(root, event, sample, done) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) { done(); return () => {}; }
  const { family, source, target, from, to, side, at, duration } = event;
  const host = root.querySelector('[data-optical-field]') || root;
  // Only the artwork travels. The receiving page and its native controls are live underneath.
  canvas.dataset.opticalPassage = family;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const shape = forms[family];
  const paths = {};
  for (const form of new Set([shape, 'slab', 'ring'])) paths[form] = geometry[form].path();
  const receiving = side === 'arrival';
  const reverse = to === 'origin' || (from === 'quiet' && to === 'archive');
  const sign = reverse ? -1 : 1;
  const sourceAnchor = event.anchor ?? { x: reverse ? .78 : .37, y: .71 };
  const targetAnchor = event.point ?? { x: reverse ? .31 : .75, y: .48 };
  const clock = receiving ? performance.now() : at;
  let previous = -Infinity;
  let raf;
  let frames = 0;
  const milestones = [.04, .27, .53, .79, .94];

  function draw(time) {
    const p = clamp((time - clock + (receiving ? 0 : 36)) / duration, 0, 1);
    if (p >= 1 || document.hidden || !canvas.isConnected) { done(); return; }
    raf = requestAnimationFrame(draw);
    if (time - previous < 27) return;
    previous = time;
    const width = innerWidth;
    const height = innerHeight;
    const ratio = Math.min(1, 820 / width, 570 / height);
    if (canvas.width !== Math.ceil(width * ratio) || canvas.height !== Math.ceil(height * ratio)) {
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const unit = Math.min(width, height * 1.54);
    const t = ease(p);
    const phase = receiving ? lerp(.18, 1, t) : lerp(0, .54, t);
    const sceneX = lerp(sourceAnchor.x, targetAnchor.x, phase);
    const sceneY = lerp(sourceAnchor.y, targetAnchor.y, phase);
    const angle = sign * (family === 'prism' ? lerp(-.62, .54, phase) : lerp(-.31, .23, phase));
    const focus = focused(family, p);
    const depth = family === 'lens' ? lerp(1.68, .30, Math.sin(Math.PI * p * .72)) : lerp(1.5, .7, phase);
    const size = unit * (family === 'lens' ? .55 : .49) / depth;
    const world = sampleWorld();
    const pose = {
      x: width * clamp(sceneX + sign * Math.sin(Math.PI * p) * .17, .22, .79) + world.apparatus.monument.x * .51,
      y: height * clamp(sceneY - Math.sin(Math.PI * p) * .105, .23, .78) + world.apparatus.monument.y * .47,
      angle: angle + world.apparatus.monument.angle
    };
    const strength = (receiving ? Math.min(1, .45 + p * 3) : .92) * (1 - ease(clamp((p - .68) / .32, 0, 1))) *
      (to === 'quiet' && receiving ? .84 : 1);
    const receiver = { x: pose.x + unit * .35, y: pose.y + unit * .12 };
    const hits = transport(ctx, world, pose, family, receiver, unit, strength, focus);
    if (family === 'slab') {
      for (const step of [2, 1]) {
        optic(ctx, paths, shape, { x: pose.x - step * unit * .06 * (1 - .45 * phase),
          y: pose.y + step * unit * .055, angle: angle - step * .045 }, size,
        world.light, materials.frosted, strength * (.47 - step * .115));
      }
    } else if (family === 'alignment') {
      optic(ctx, paths, 'slab', { ...receiver, angle: -pose.angle * .43 }, size * .46, world.light, materials.frosted, strength * .63);
    }
    optic(ctx, paths, shape, pose, size, world.light, materials[material[family]], strength);
    frames++;
    if (milestones.length && p >= milestones[0]) {
      while (milestones.length && p >= milestones[0]) milestones.shift();
      sample({ source, target, p, pose, depth, focus, size, hits, frames });
    }
  }

  raf = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
