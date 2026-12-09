import { clamp, dimensions } from './world.mjs';
import { wavelengths } from './optics.mjs';

const { width, height } = dimensions;
const ink = '#233b52';
const rgb = (values, alpha) => 'rgba(' + values.map(Math.round).join(',') + ',' + clamp(alpha, 0, 1) + ')';

function makeBackdrop() {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const wash = ctx.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, '#f8fdff');
  wash.addColorStop(.55, '#dcebf0');
  wash.addColorStop(1, '#eef1fc');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#819caf4b';
  ctx.lineWidth = .7;
  ctx.beginPath();
  for (let x = 20; x < width; x += 20) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
  for (let y = 10; y < height; y += 20) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
  ctx.stroke();
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = '#557d9a70';
  ctx.beginPath();
  for (const y of [223, 267, 310, 445, 477]) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  for (const x of [192, 218, 370, 490, 625, 786]) {
    ctx.moveTo(x, 135 + x % 60);
    ctx.lineTo(x, 528);
  }
  ctx.stroke();
  ctx.fillStyle = '#8da6b7';
  for (let x = 20; x < width; x += 20) ctx.fillRect(x, 557, 1, x % 100 === 0 ? 12 : 6);
  return canvas;
}

function outline(object) {
  const w = object.width / 2;
  const h = object.height / 2;
  const shape = new Path2D();
  if (object.kind === 'lens') {
    const middle = object.focal > 0 ? 1.86 : .27;
    const cap = object.focal > 0 ? .47 : 1;
    shape.moveTo(-w * cap, -h);
    shape.bezierCurveTo(-w * middle, -h * .60, -w * middle, h * .60, -w * cap, h);
    shape.lineTo(w * cap, h);
    shape.bezierCurveTo(w * middle, h * .60, w * middle, -h * .60, w * cap, -h);
    shape.closePath();
  } else if (object.kind === 'prism') {
    shape.moveTo(-w, -h);
    shape.lineTo(w * .92, -h * .48);
    shape.lineTo(w * .33, h);
    shape.lineTo(-w, h * .63);
    shape.closePath();
  } else if (object.kind === 'sphere') {
    shape.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  } else if (object.kind === 'bust') {
    shape.moveTo(-w, h * .72);
    shape.bezierCurveTo(-w * .85, h * .35, -w * .36, h * .33, -w * .28, h * .12);
    shape.bezierCurveTo(-w * .23, -h * .03, -w * .62, -h * .33, -w * .53, -h * .68);
    shape.bezierCurveTo(-w * .39, -h * 1.06, w * .52, -h * 1.10, w * .63, -h * .69);
    shape.lineTo(w * .57, -h * .51);
    shape.lineTo(w * .72, -h * .33);
    shape.lineTo(w * .55, -h * .24);
    shape.bezierCurveTo(w * .54, h * .08, w * .37, h * .08, w * .28, h * .12);
    shape.bezierCurveTo(w * .37, h * .36, w, h * .42, w * .98, h * .73);
    shape.lineTo(w * .62, h * .93);
    shape.lineTo(-w * .58, h * .93);
    shape.closePath();
  } else {
    shape.roundRect(-w, -h, object.width, object.height, object.receiver ? 5 : 12);
  }
  return shape;
}

function drawRays(ctx, segments) {
  const groups = new Map();
  for (const ray of segments) {
    const rgbKey = ray.rgb.join(',');
    const level = Math.max(1, Math.round(ray.flux * 34)) / 34;
    const key = rgbKey + '/' + level;
    if (!groups.has(key)) groups.set(key, { path: new Path2D(), color: rgb(ray.rgb, level) });
    const { path } = groups.get(key);
    path.moveTo(ray.from.x, ray.from.y);
    path.lineTo(ray.to.x, ray.to.y);
  }
  ctx.lineWidth = 1.45;
  for (const { path, color } of groups.values()) {
    ctx.strokeStyle = color;
    ctx.stroke(path);
  }
}

function paintDevice(ctx, object, surface, backdrop, blurred) {
  const { x, y, z, angle } = object.pose;
  const w = object.width / 2;
  const h = object.height / 2;
  const shape = outline(object);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.save();
  ctx.clip(shape);
  if (object.kind !== 'receiver') {
    const map = surface.roughness > .4 ? blurred : backdrop;
    const strips = surface.roughness > .4 ? 4 : 9;
    const band = object.height / strips;
    const baseX = x - w;
    for (let index = 0; index < strips; index++) {
      const v = (index + .5) / strips * 2 - 1;
      const thickness = surface.displacement;
      const offsetX = thickness * (object.kind === 'prism' ? .75 + v * .65 : .46 * Math.cos(v * 2));
      const offsetY = thickness * (object.kind === 'slab' ? .28 : 1.25 * v);
      const screenY = y - h + index * band;
      ctx.drawImage(map, baseX + offsetX, screenY + offsetY, object.width, band + .8,
        -w, -h + index * band, object.width, band + .8);
    }
  }
  const sheen = ctx.createLinearGradient(-w, -h, w, h);
  sheen.addColorStop(0, rgb([255, 255, 255], .74 + surface.reflection));
  sheen.addColorStop(.44, rgb(surface.color.map(value => value * 174 + 34), .09 + surface.roughness * .34));
  sheen.addColorStop(.86, '#55819b30');
  sheen.addColorStop(1, '#ffffffdc');
  ctx.fillStyle = sheen;
  ctx.fillRect(-w, -h, object.width, object.height);
  if (object.kind === 'prism') {
    ctx.beginPath();
    ctx.moveTo(-w, -h);
    ctx.lineTo(-w * .43, h * .52);
    ctx.lineTo(w, -h * .48);
    ctx.moveTo(-w * .43, h * .52);
    ctx.lineTo(w * .33, h);
    ctx.strokeStyle = '#6389ad96';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (object.kind === 'bust') {
    for (const [sx, sy, count] of [[-21, -56, 5], [2, -52, 4], [12, -18, 3], [-34, 24, 6]]) {
      ctx.strokeStyle = '#6c92b177';
      ctx.lineWidth = 1;
      for (let index = 0; index < count; index++) {
        ctx.beginPath();
        ctx.moveTo(sx, sy + index * 6);
        ctx.lineTo(sx + 14 + index * 3, sy - 5 + index * 9);
        ctx.lineTo(sx + 29 + index * 2, sy + 7 + index * 9);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  ctx.strokeStyle = rgb([45, 83, 112], .42 + surface.reflection * .82);
  ctx.lineWidth = 1.4 + surface.reflection * 6 + z * .13;
  ctx.stroke(shape);
  ctx.translate(2.4 + z * .65, 1.5);
  ctx.strokeStyle = rgb([255, 255, 255], .43 + surface.reflection);
  ctx.lineWidth = 1.3;
  ctx.stroke(shape);
  ctx.restore();
}

function paintCaustics(ctx, object, result) {
  if (!object || result.power <= 0) return;
  const { x, y } = object.pose;
  ctx.save();
  ctx.translate(x, y);
  const plate = outline(object);
  for (let band = 0; band < result.bands.length; band++) {
    const { flux, center, width, concentration } = result.bands[band];
    if (!flux) continue;
    const j = center - y;
    const spread = Math.min(38, Math.max(2, width * 1.55));
    const gradient = ctx.createLinearGradient(0, j - spread, 0, j + spread);
    const color = wavelengths[band].rgb;
    gradient.addColorStop(0, rgb(color, 0));
    gradient.addColorStop(.48, rgb(color, concentration * 13 + flux * .47));
    gradient.addColorStop(1, rgb(color, 0));
    ctx.fillStyle = gradient;
    ctx.fill(plate);
    ctx.strokeStyle = rgb(color, .20 + concentration * 5.8);
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-object.width * .55, j - spread * .18);
    ctx.quadraticCurveTo(object.width * .18, j + spread * .52, object.width * .53, j);
    ctx.stroke();
  }
  ctx.restore();
}

function paintPointer(ctx, lens, world) {
  if (!lens.object || !lens.strength) return;
  const target = world.objects.get(lens.object);
  ctx.save();
  ctx.translate(target.pose.x, target.pose.y);
  ctx.rotate(target.pose.angle);
  ctx.clip(outline(target));
  ctx.translate(-target.pose.x, -target.pose.y);
  for (const { from, to, rgb: color, flux } of lens.rays) {
    const glow = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
    glow.addColorStop(0, rgb(color, 0));
    glow.addColorStop(.56, rgb(color, flux * 2.4));
    glow.addColorStop(1, rgb(color, 0));
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.5 + lens.roughness * 9;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(lens.center.x, lens.center.y, to.x, to.y);
    ctx.stroke();
  }
  ctx.restore();
}

function keyLight(ctx, light) {
  const { x, y, aperture } = light.key;
  ctx.fillStyle = '#8fa9bf4d';
  ctx.strokeStyle = '#7899b4b4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - 13, y - aperture / 2 - 6, 16, aperture + 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = rgb([248, 255, 255], light.intensity);
  ctx.fillRect(x - 4, y - aperture / 2, 5, aperture);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  const backdrop = makeBackdrop();
  const downsampled = document.createElement('canvas');
  downsampled.width = 55;
  downsampled.height = 33;
  downsampled.getContext('2d').drawImage(backdrop, 0, 0, 55, 33);
  const blurred = document.createElement('canvas');
  blurred.width = width;
  blurred.height = height;
  const blur = blurred.getContext('2d');
  blur.imageSmoothingQuality = 'high';
  blur.drawImage(downsampled, 0, 0, width, height);

  function resize(cssWidth, dpr) {
    const renderWidth = Math.max(1, Math.round(cssWidth * Math.min(dpr, 1.75)));
    if (canvas.width === renderWidth) return;
    canvas.width = renderWidth;
    canvas.height = Math.round(renderWidth * height / width);
  }

  function draw(world, frame) {
    const scale = canvas.width / width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.drawImage(backdrop, 0, 0);
    const warmth = clamp((6550 - frame.light.temperature) / 1700, 0, 1);
    const { x, y, intensity } = frame.light.area;
    const illumination = ctx.createRadialGradient(x, y, 70, x, y, 1170);
    illumination.addColorStop(0, rgb([214 + 41 * warmth, 238 + 2 * warmth, 248 - 35 * warmth], intensity * .43));
    illumination.addColorStop(1, rgb([225, 237, 244], 0));
    ctx.fillStyle = illumination;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = ink;
    ctx.font = '600 15px system-ui';
    ctx.fillText('准直入射', 24, 130);
    ctx.fillText('透镜聚焦', 169, 130);
    ctx.fillText('棱镜分光', 370, 130);
    ctx.fillText('球面折射', 588, 130);
    ctx.fillText('磨砂接收面', 835, 130);
    ctx.fillText('离屏巨构', 24, 553);
    ctx.fillText('凹透镜', 186, 553);
    ctx.fillText('透明', 347, 553);
    ctx.fillText('有色', 479, 553);
    ctx.fillText('磨砂', 612, 553);
    ctx.fillText('面 / 发 / 肩代理', 725, 553);
    keyLight(ctx, frame.light);

    const ordered = [...world.objects.values()].sort((a, b) => b.pose.z - a.pose.z);
    for (const object of ordered) {
      if (!object.visible || object.pose.x + object.width < 0 || object.pose.x - object.width > width) continue;
      paintDevice(ctx, object, frame.surfaces[object.id], backdrop, blurred);
    }
    if (world.region === 'field') drawRays(ctx, frame.segments);
    paintCaustics(ctx, world.receivers.get('screen'), frame.main);
    paintCaustics(ctx, world.receivers.get('branch-screen'), frame.branch);
    for (const [name, properties] of Object.entries(frame.parts)) {
      const { x, y, flux, reflect } = properties;
      const radius = name === 'shoulder' ? 23 : 14;
      const reflection = ctx.createLinearGradient(x - radius, y, x + radius, y + 8);
      reflection.addColorStop(0, '#f6fdff00');
      reflection.addColorStop(.49, rgb([252, 255, 255], flux * 2 + reflect * 1.8));
      reflection.addColorStop(1, '#bcdbef00');
      ctx.strokeStyle = reflection;
      ctx.lineWidth = name === 'hair' ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(x - radius, y + 6);
      ctx.quadraticCurveTo(x + 3, y - 14, x + radius, y + 1);
      ctx.stroke();
    }
    paintPointer(ctx, frame.pointer, world);
  }

  return { draw, resize, backingBytes: () => (canvas.width * canvas.height + 2 * width * height + 55 * 33) * 4 };
}
