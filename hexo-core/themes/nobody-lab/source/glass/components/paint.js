import { clamp } from '../optics/world.js';
import { snell, throughLens } from '../optics/transport.js';
import { surfaceResponse } from '../optics/materials.js';
import { environmentColors } from './color.js';
import { fabrication, polygonPath } from './catalog.js';

const rgba = (channels, alpha) => 'rgba(' + channels.map(channel => clamp(Math.round(channel), 0, 255)).join(',') + ',' + clamp(alpha, 0, 1) + ')';
const shapeInset = .94;

function reflectedColor(response, environment) {
  if (!response.filmWeight) return environment.rim;
  return [0, 1, 2].map(index => {
    const energy = response.filter.reduce((sum, sample) => sum + sample.reflection, 0);
    return energy ? response.filter.reduce((sum, sample) => sum + sample.rgb[index] * sample.reflection, 0) / energy : environment.rim[index];
  });
}

function drawGroove(ctx, points, light, width) {
  for (let index = 0; index < points.length; index++) {
    const [x0, y0] = points[index];
    const [x1, y1] = points[(index + 1) % points.length];
    const angle = Math.atan2(y1 - y0, x1 - x0);
    const normals = fabrication.groove.normals;
    const perpendicular = [-Math.sin(angle), Math.cos(angle)];
    for (const [side, normal] of normals.entries()) {
      const offset = (side ? -1 : 1) * width * .28;
      const strength = Math.max(0, Math.cos(angle + normal - light.direction - .65));
      ctx.beginPath();
      ctx.moveTo(x0 + perpendicular[0] * offset, y0 + perpendicular[1] * offset);
      ctx.lineTo(x1 + perpendicular[0] * offset, y1 + perpendicular[1] * offset);
      ctx.strokeStyle = side ? rgba([30, 66, 84], .20 + strength * .44) :
        rgba([255, 255, 255], .34 + strength * light.intensity * .57);
      ctx.lineWidth = width * .53;
      ctx.stroke();
    }
  }
}

function etchedPatch(ctx, x, y, strength, grain = fabrication.etch.grainPitch) {
  const r = 18;
  ctx.fillStyle = rgba([250, 254, 255], strength * fabrication.etch.depth * 2);
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * .65, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = -4; i < 5; i++) {
    const bars = 4 - Math.floor(Math.abs(i) / 2);
    for (let j = -bars; j <= bars; j++) {
      const light = (i + j) % 3 === 0;
      ctx.fillStyle = rgba(light ? [255, 255, 255] : [62, 102, 125], strength * (light ? .48 : .29));
      ctx.fillRect(x + i * grain * .83, y + j * grain * .65, 1.35, 1.35);
    }
  }
}

function traceGrid(ctx, path, box, form, response, light, tint, pose) {
  const { x, y } = box;
  const visibility = (1 - response.scatter) * response.transmit;
  if (visibility < .035) return;
  ctx.save();
  ctx.clip(path, 'evenodd');
  ctx.lineWidth = .86 + response.scatter * 1.8;
  const pitch = Math.max(9, Math.min(30, x * .22));
  const phase = (pose.x + light.key.x) % pitch;
  for (let i = -x * 1.7 + phase; i < x * 1.5; i += pitch) {
    ctx.beginPath();
    for (let j = 0; j <= 12; j++) {
      const sy = (j / 6 - 1) * y;
      const normal = form.normal(i / x, sy / y) + pose.angle;
      const ray = snell(light.direction, normal, 1, response.filter[3].index) ?? light.direction;
      const shift = Math.tan(ray - light.direction) * response.bend * 29;
      const point = [i + shift + sy * .84, sy];
      if (j === 0) ctx.moveTo(...point);
      else ctx.lineTo(...point);
    }
    ctx.strokeStyle = rgba(tint, visibility * .37);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFacets(ctx, box, path, surface, light, tint) {
  const { x, y } = box;
  const panels = [
    [[-1, -.95], [.06, -.39], [-.10, .14], [-1, .85]],
    [[-1, -.95], [1, -.95], [.06, -.39]],
    [[.06, -.39], [1, -.95], [1, .87], [-.10, .14]],
    [[-1, .85], [-.10, .14], [1, .87]]
  ];
  ctx.save();
  ctx.clip(path, 'evenodd');
  panels.forEach((panel, index) => {
    const angle = fabrication.facet.normals[index];
    const glow = .5 + Math.cos(2.8 * (light.direction - angle)) * .42;
    const piece = polygonPath(panel.map(([px, py]) => [px * x, py * y]));
    ctx.fillStyle = rgba(index % 2 ? [245, 252, 255] : tint, .09 + glow * .44 * light.intensity);
    ctx.fill(piece);
    ctx.strokeStyle = rgba(tint, .26 + surface.reflect * .30);
    ctx.lineWidth = 1.18;
    ctx.stroke(piece);
  });
  ctx.restore();
}

function drawSpectrum(ctx, path, box, form, response, light, strength) {
  const { x, y } = box;
  ctx.save();
  ctx.clip(path, 'evenodd');
  const film = response.filmWeight;
  for (const [index, sample] of response.filter.entries()) {
    const offset = index - 3;
    const lensAngle = form.focal ? throughLens(offset * .07, light.direction, form.focal) :
      (snell(light.direction, .25, 1, sample.index) ?? light.direction);
    const end = Math.tan(lensAngle) * y * .56 + offset * y * (.058 + (sample.index - 1.48) * .42);
    const line = ctx.createLinearGradient(-x, 0, x, 0);
    const amount = (film ? sample.reflection * .48 + sample.transmission * .32 : sample.transmission * .49) * strength;
    line.addColorStop(0, rgba(sample.rgb, 0));
    line.addColorStop(.35, rgba(sample.rgb, amount * .34));
    line.addColorStop(.75, rgba(sample.rgb, amount));
    line.addColorStop(1, rgba(sample.rgb, 0));
    ctx.strokeStyle = line;
    ctx.lineWidth = 1 + response.scatter * 2.7;
    ctx.beginPath();
    ctx.moveTo(-x * .95, y * .53 + offset * y * .10);
    ctx.quadraticCurveTo(x * .10, y * .32, x * .98, end - y * .45);
    ctx.stroke();
  }
  ctx.restore();
}

export function paintSurface(entry, state, light, viewAngle, progress) {
  const { canvas, context: ctx, width, height, ratio, component, node, marks, shapePath } = entry;
  const { form, machining, material, optical } = component;
  const { pose, anchor } = node;
  const center = { x: width / 2, y: height / 2 };
  const matrix = Boolean(marks);
  const body = component.geometry === 'ring' || component.geometry === 'sphere' ? Math.min(center.x, center.y) : null;
  const box = { x: (body ?? center.x) * shapeInset, y: (body ?? center.y) * shapeInset };
  const opts = {
    light, view: viewAngle, normal: form.normal(.15, -.15) + pose.angle,
    thickness: form.thickness + (machining.has('bevel') ? fabrication.bevel.thickness : 0),
    coating: machining.has('coat') ? fabrication.coat.filmWeight : 0
  };
  const surface = surfaceResponse(material, opts);
  const palette = environmentColors(light);
  const reflection = reflectedColor(surface, palette);
  const amber = palette.ambient.map((value, channel) => value * surface.pigment[channel]);
  const pointer = state.pointer;
  const focusPoint = { x: pointer.x - pose.x - entry.offset.x, y: pointer.y - pose.y - entry.offset.y };
  const radius = matrix ? 44 : Math.max(24, Math.max(box.x, box.y) * 1.1);
  const proximity = pointer.visible && !state.reduced && !node.disabled ?
    1 - clamp(Math.hypot(Math.max(Math.abs(focusPoint.x) - box.x, 0), Math.max(Math.abs(focusPoint.y) - box.y, 0)) / radius, 0, 1) : 0;
  const receiving = node.receiver ? .85 + surface.receiver * .45 : 1;
  const focus = (proximity ** 2 + (node.selected ? .32 : node.focus ? .14 : 0)) * optical * receiving * (light.area.intensity * .65 + surface.transmit * .37) *
    (1 - surface.scatter * .43);
  const thickness = Math.min(13, Math.max(2.2, (Math.min(box.x, box.y) * .16) * surface.thickness));
  const side = [thickness * (.62 + Math.sin(light.direction - viewAngle) * .41), thickness * .67 - (pose.z - anchor.z) * 16];
  const path = matrix ? shapePath : new Path2D();
  if (!matrix) path.addPath(form.path(), new DOMMatrix().scale(box.x, box.y));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(center.x, center.y);

  const outline = ctx.createLinearGradient(-box.x, -box.y, box.x, box.y);
  outline.addColorStop(0, rgba([251, 255, 255], .93));
  outline.addColorStop(.42, rgba(palette.rim, .68));
  outline.addColorStop(1, rgba(palette.dark, .78));
  const layers = machining.has('laminate') ? fabrication.laminate.layers : [.60];
  for (const [index, layer] of layers.entries()) {
    const pitch = machining.has('laminate') ? Math.sin(viewAngle) * thickness * fabrication.laminate.parallax * (index + 1) : 0;
    ctx.save();
    ctx.translate(side[0] * layer + pitch, side[1] * layer);
    ctx.fillStyle = rgba(index % 2 ? reflection : palette.rim, machining.has('laminate') ? .36 : .63);
    ctx.fill(path, 'evenodd');
    ctx.strokeStyle = rgba(index % 2 ? [246, 251, 252] : palette.dark, .64);
    ctx.lineWidth = 1.45;
    ctx.stroke(path);
    ctx.restore();
  }

  const fill = ctx.createLinearGradient(-box.x, -box.y * .7, box.x, box.y);
  const milk = surface.roughness > .88;
  fill.addColorStop(0, rgba(milk ? [251, 252, 253] : amber, .79 + surface.scatter * .17));
  fill.addColorStop(.45, rgba(milk ? [246, 250, 252] : amber, .27 + surface.scatter * .69));
  fill.addColorStop(1, rgba(milk ? [216, 229, 237] : surface.pigment.map((channel, i) => palette.rim[i] * channel), .57 + surface.scatter * .25));
  ctx.fillStyle = fill;
  ctx.fill(path, 'evenodd');
  traceGrid(ctx, path, box, form, surface, light, reflection, pose);

  if (machining.has('laminate')) {
    ctx.save();
    ctx.clip(path, 'evenodd');
    for (const [index, layer] of layers.entries()) {
      const plane = new Path2D();
      const glassDepth = layer * thickness;
      plane.addPath(path, new DOMMatrix().translate(glassDepth * (.8 + Math.sin(viewAngle)), glassDepth * .9)
        .scale(.73 + layer * .13));
      const band = surface.filter[index * 2 + 1];
      ctx.fillStyle = rgba(band.rgb, .026 * band.transmission);
      ctx.fill(plane, 'evenodd');
      ctx.strokeStyle = rgba(band.rgb, .14 + .48 * band.transmission);
      ctx.lineWidth = 1.3;
      ctx.stroke(plane);
    }
    ctx.restore();
  }

  ctx.strokeStyle = outline;
  ctx.lineWidth = matrix ? 2 : 1.3;
  ctx.stroke(path);
  if (machining.has('bevel')) {
    const rim = new Path2D();
    rim.addPath(path, new DOMMatrix().scale(fabrication.bevel.inset));
    ctx.strokeStyle = rgba(reflection, .42 + surface.reflect * .52);
    ctx.lineWidth = Math.max(1.4, Math.min(3.4, thickness / 2));
    ctx.stroke(rim);
  }
  if (machining.has('facet') || component.geometry === 'cube') drawFacets(ctx, box, path, surface, light, reflection);
  drawSpectrum(ctx, path, box, form, surface, light, optical * (.27 + surface.filmWeight * .83));
  let engravings = [];
  if (machining.has('groove')) {
    drawGroove(ctx, marks ?? [[-box.x * .61, box.y * .11], [-box.x * .13, -box.y * .36],
      [box.x * .57, -box.y * .22], [box.x * .69, box.y * .31]], light, fabrication.groove.width);
  }
  if (machining.has('etch')) {
    engravings = (marks ?? [[-box.x * .45, box.y * .28], [box.x * .12, -box.y * .3], [box.x * .49, box.y * .25]])
      .map(([x, y], index) => {
        const distance = Math.hypot(x - focusPoint.x, y - focusPoint.y);
        const incidence = .49 + .40 * Math.cos(light.direction * 1.7 + index * .85);
        const local = focus * Math.max(0, 1 - distance / radius) * incidence;
        etchedPatch(ctx, x, y, .34 + local * 1.3 + incidence * light.intensity * .36);
        return local;
      });
  }
  if (component.geometry === 'compound' && !matrix) {
    ctx.strokeStyle = rgba(palette.dark, .53);
    ctx.lineWidth = 1.3;
    for (const [offset, orientation] of [[-.53, -.6], [0, .45], [.53, -.28]]) {
      ctx.beginPath();
      ctx.ellipse(box.x * offset, -.16 * box.y, .14 * box.x, .35 * box.y, orientation, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (focus > .02 && !matrix) {
    const fx = clamp(focusPoint.x, -box.x * .67, box.x * .67);
    const fy = clamp(focusPoint.y, -box.y * .62, box.y * .62);
    ctx.save();
    ctx.clip(path, 'evenodd');
    ctx.translate(fx * .56, fy * .56);
    const smaller = { x: box.x * .50, y: box.y * .54 };
    drawSpectrum(ctx, path, smaller, form, surface, light, focus * 2.4);
    ctx.restore();
  }
  if (component.geometry === 'ring' && Number.isFinite(progress)) {
    ctx.strokeStyle = '#123c59';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.5, box.x * .15);
    ctx.beginPath();
    ctx.arc(0, 0, box.x * .64, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
  }
  ctx.restore();
  return { reflect: surface.reflect, transmit: surface.transmit, scatter: surface.scatter, bend: surface.bend,
    depth: surface.depth, film: surface.filmWeight, spectrum: surface.filter.map(({ nm, reflection, transmission }) =>
      [nm, reflection, transmission]), reflection, focus, engravings };
}
