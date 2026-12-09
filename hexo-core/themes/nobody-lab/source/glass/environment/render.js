import { geometry } from '../components/catalog.js';
import { materials, surfaceResponse } from '../optics/materials.js';
import { clamp } from '../optics/world.js';

const rgba = (rgb, a) => `rgba(${rgb.join(',')},${clamp(a, 0, 1)})`;
const white = [250, 255, 255];

function mist(ctx, x, y, radius, color, opacity) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, rgba(color, opacity));
  gradient.addColorStop(.54, rgba(color, opacity * .34));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function optic(ctx, paths, form, pose, size, light, face, strength = 1, flattened = 1) {
  const model = geometry[form];
  const sample = surfaceResponse(face, { light, view: .28, normal: model.normal(.43, -.2) + pose.angle, thickness: model.thickness });
  const gradient = ctx.createLinearGradient(-size * .39, -size * .2, size * .29, size * .37);
  gradient.addColorStop(0, rgba([65, 96, 147], .27 * strength));
  gradient.addColorStop(.28, rgba([244, 254, 255], .87 * strength));
  gradient.addColorStop(.55, rgba([175, 204, 239], .25 * strength));
  gradient.addColorStop(.72, rgba([224, 239, 251], .47 * strength));
  gradient.addColorStop(1, rgba([50, 84, 125], .45 * strength));
  const path = new Path2D();
  path.addPath(paths[form], new DOMMatrix().scale(size * .49, size * .49 / model.aspect * flattened));
  const bevel = Math.max(1, size * (.037 + model.thickness * .049));
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle);
  ctx.translate(bevel * .70, bevel);
  ctx.fillStyle = rgba([80, 109, 151], .20 * strength);
  ctx.strokeStyle = rgba([35, 64, 99], .45 * strength);
  ctx.lineWidth = Math.max(.65, size * .012);
  ctx.fill(path, 'evenodd');
  ctx.stroke(path);
  ctx.translate(-bevel * .70, -bevel);
  ctx.fillStyle = gradient;
  ctx.fill(path, 'evenodd');
  ctx.strokeStyle = rgba(white, .94 * strength);
  ctx.stroke(path);

  ctx.clip(path, 'evenodd');
  for (const [i, band] of sample.filter.entries()) {
    const locus = (i - 3) * .051 + Math.sin(pose.angle + light.direction - model.focal * .331) * .45;
    ctx.beginPath();
    ctx.moveTo(-size * .62, (locus + .73) * size);
    ctx.bezierCurveTo(-size * .19, (locus + .45) * size, size * .13, (locus - .28) * size, size * .46, (locus - .56) * size);
    ctx.lineWidth = Math.max(.8, size * .069);
    ctx.strokeStyle = rgba(band.rgb, (.18 + band.reflection * .91) * strength * Math.min(1.3, light.intensity));
    ctx.stroke();
  }
  if (model.vertices) {
    ctx.beginPath();
    for (const [x, y] of model.vertices.slice(0, 4)) {
      ctx.moveTo(size * -.04, size * .16);
      ctx.lineTo(x * size * .5, y * size * .5 / model.aspect * flattened);
    }
    ctx.lineWidth = Math.max(.7, size * .008);
    ctx.strokeStyle = rgba(white, .64 * strength);
    ctx.stroke();
  }
  ctx.restore();
}

function bundle(ctx, rays, color, strength, width) {
  if (!rays.length || strength <= .002) return;
  ctx.strokeStyle = rgba(color, strength);
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const ray of rays) {
    ctx.moveTo(ray[0].x, ray[0].y);
    for (const { x, y } of ray.slice(1)) ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function projectFold(ctx, patches, rgb, strength) {
  if (strength <= .002) return;
  const left = Math.min(...patches.map(({ hit, span }) => hit.x - span * .9));
  const right = Math.max(...patches.map(({ hit, span }) => hit.x + span));
  if (!Number.isFinite(left)) return;
  const gradient = ctx.createLinearGradient(left, 0, right, 0);
  gradient.addColorStop(0, rgba(rgb, 0));
  gradient.addColorStop(.41, rgba(rgb, strength * .7));
  gradient.addColorStop(.62, rgba(rgb, strength));
  gradient.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  for (const { hit, span, bends, incline } of patches) {
    const endX = hit.x + span;
    const endY = hit.y + span * incline;
    ctx.moveTo(hit.x - span * .9, hit.y - span * incline);
    ctx.bezierCurveTo(hit.x - span * .25, hit.y + bends, hit.x + span * .20, hit.y - bends * 1.42, endX, endY);
    ctx.bezierCurveTo(hit.x + span * .24, hit.y - bends * .60, hit.x - span * .29, hit.y + bends * 1.49,
      hit.x - span * .9, hit.y - span * incline);
    ctx.closePath();
  }
  ctx.fill();
}

export function drawDistance(ctx, ratio, field, frame, paths) {
  const { width, height, unit, config } = field;
  const { light, p, depth } = frame;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#edf2f9';
  ctx.fillRect(0, 0, width, height);
  mist(ctx, width * (.77 + light.direction * .18), height * .53, Math.max(width, height) * .67, white, .93);
  mist(ctx, width * (.09 + Math.sin(p) * .09), height * .21, unit * .71, [163, 191, 248], .37 * light.intensity);
  const warmth = clamp((6400 - light.temperature) / 1400, 0, 1);
  mist(ctx, width * .87, height * (.77 + light.direction * .36), Math.max(width, height) * .62, [255, 220, 168], .12 + .32 * warmth);
  mist(ctx, width * .25, height * .91, unit * .51, [180, 225, 239], .48);
  mist(ctx, width * .92, height * .08, unit * .43, [193, 197, 249], .4);

  for (const [i, [form, u, v, scale, angle]] of config.gallery.entries()) {
    const far = { x: u * width - depth * (i % 3 + 1) * 1.5,
      y: v * height + Math.sin(p * 1 + i * 1.7) * unit * .004, angle: angle + Math.sin(p + i * 1.1) * .16 };
    optic(ctx, paths, form, far, unit * scale, light, materials.clear, .34 + i % 3 * .073);
  }
}

export function drawField(ctx, ratio, field, frame, surfaces, paths, withRim) {
  const { width, height, unit, world } = field;
  const { light } = frame;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // The curled field of secondary illumination continues behind the sculpture. Each fold starts at a traced hit.
  for (const { rgb, energy, ray, direction } of frame.secondary) {
    const gate = ray[2];
    const hit = ray[3];
    bundle(ctx, [[ray[1], gate, hit]], rgb, energy * .095, unit * .017);
    projectFold(ctx, [{ hit, span: unit * .31, bends: unit * (.025 + Math.abs(direction) * .12),
      incline: -.33 + direction * .29 }], rgb, energy * .32);
    projectFold(ctx, [{ hit: { x: gate.x + .17 * width, y: gate.y - .06 * height }, span: unit * .36,
      bends: unit * .098, incline: -.38 + direction * .4 }], rgb, energy * .098);
  }

  const { pose: giant } = world.objects.get('monument');
  if (!withRim) {
    optic(ctx, paths, 'convex', { x: giant.x, y: giant.y - .22 * height, angle: -.27 + giant.angle },
      field.lensWidth, light, materials.flint, .83, .78);
  }

  // Near geometry enters from both outside the frame and behind the middle-depth receivers.
  const boundary = world.objects.get('boundary-prism');
  optic(ctx, paths, boundary.form, boundary.pose, width * 1.48, light, materials[boundary.material], .83, field.mobile ? 2.5 : 1.07);
  const { pose: receiver, size } = world.receivers.get('screen');
  optic(ctx, paths, 'slab', { ...receiver, angle: -.24 }, size, light, materials.frosted, .68);
  for (const { rgb, energy, rays } of frame.linear) {
    bundle(ctx, rays.map(ray => ray.slice(0, 3)), [255, 252, 246], energy * .073, unit * .008);
    bundle(ctx, rays.map(ray => ray.slice(2)), rgb, energy * .088, unit * .009);
    bundle(ctx, rays.slice(1, 4).map(ray => ray.slice(3)), rgb, energy * .13, Math.max(1, unit * .0016));
    const folds = rays.map((ray, j) => ({ hit: ray.at(-1), span: unit * (.072 + j * .025),
      bends: unit * (.018 + j * .009), incline: -.38 + frame.trim * .66 }));
    projectFold(ctx, folds, rgb, energy * .54);
  }
  for (const name of ['lens', 'prism', 'sphere', 'coupler']) {
    const object = world.objects.get(name);
    optic(ctx, paths, object.form, { ...object.pose, angle: object.angle + object.pose.angle + (name === 'lens' ? frame.trim * .58 : 0) },
      object.size, light, materials[object.material], .94, name === 'lens' ? 1.51 : 1);
  }

  for (const [i, wave] of frame.bustLight.entries()) {
    const folds = surfaces.map(({ projected, surface }) => {
      const hit = projected[i];
      const facets = surface.vertices ? 1.0 : .64;
      return { hit, span: unit * (.109 + facets * .16), bends: unit * (.033 + i * .008) * facets * (.52 + hit.energy),
        incline: Math.tan(hit.angle + .3) * .68 - .21 };
    });
    projectFold(ctx, folds, wave.rgb, Math.max(0, ...folds.map(patch => patch.hit.energy)) * .64);
  }
}
