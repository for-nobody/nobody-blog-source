import { polygonPath } from '../components/catalog.js';
import { clamp } from '../optics/world.js';
import { faceResponse } from './field.js';

// Registered on the smooth portrait in source-image coordinates. The face and neck use curved sections.
// The shoulder cuts and individual curls keep separate normals, thickness, and machining.
const surfaces = [
  { id: 'face', path: 'M.32 .222 Q.411 .169 .59 .161 Q.685 .155 .70 .213 L.704 .278 Q.686 .29 .702 .338 Q.718 .36 .664 .366 Q.678 .409 .642 .441 Q.597 .499 .52 .48 Q.374 .439 .343 .365 Q.307 .31 .32 .222Z',
    center: [.53, .325], normal: .22, depth: .53, wedge: .28, material: 'clear', curve: .58 },
  { id: 'temple', path: 'M.325 .273 Q.372 .277 .42 .31 Q.42 .355 .492 .396 Q.431 .408 .388 .38 Q.334 .365 .325 .273Z',
    center: [.394, .33], normal: -.42, depth: .35, wedge: .24, material: 'clear', curve: -.39 },
  { id: 'crown', path: 'M.159 .159 Q.20 .091 .302 .059 Q.362 .021 .45 .015 Q.55 -.005 .622 .029 Q.684 .08 .716 .09 Q.781 .137 .762 .196 Q.735 .234 .696 .216 Q.654 .146 .579 .146 Q.424 .16 .345 .217 Q.275 .258 .239 .232 Q.15 .231 .159 .159Z',
    center: [.46, .112], normal: -.36, depth: .72, wedge: -.31, material: 'flint', curve: -.73 },
  { id: 'curls', path: 'M.183 .134 Q.305 .141 .348 .226 Q.31 .294 .346 .367 Q.372 .435 .367 .458 Q.294 .476 .24 .404 Q.213 .373 .189 .329 Q.112 .295 .113 .219 Q.109 .165 .183 .134Z',
    center: [.244, .258], normal: .57, depth: .67, wedge: -.43, material: 'dichroic', curve: .64 },
  { id: 'neck', path: 'M.326 .415 Q.474 .472 .561 .474 Q.598 .484 .661 .442 L.674 .512 Q.65 .601 .547 .667 Q.492 .714 .423 .672 Q.347 .61 .332 .504Z',
    center: [.486, .553], normal: -.16, depth: 1.35, wedge: .19, material: 'clear', curve: -.47 },
  { id: 'shoulder-left', vertices: [[.335,.523],[.426,.673],[.225,.848],[.037,.757],[.122,.646]],
    center: [.251, .712], normal: -.51, depth: .92, wedge: -.45, material: 'dichroic', coating: true, curve: -.13 },
  { id: 'shoulder-right', vertices: [[.677,.504],[.83,.548],[.983,.614],[.797,.788],[.58,.85],[.444,.687]],
    center: [.727, .66], normal: .58, depth: 1.12, wedge: .49, material: 'tinted', coating: true, curve: .18 },
  { id: 'ground-edge', path: 'M.22 .838 Q.394 .879 .52 .837 L.682 .806 Q.629 .86 .6 .885 Q.538 .892 .524 .917 Q.423 .896 .295 .923 Q.326 .883 .22 .838Z',
    center: [.444, .87], normal: .83, depth: .65, wedge: .21, material: 'tinted-frosted', curve: .19 }
];
const rgba = (rgb, a) => `rgba(${rgb.join(',')},${clamp(a, 0, 1)})`;

export function sculptureGeometry() {
  return surfaces.map(surface => ({ ...surface,
    outline: surface.vertices ? polygonPath(surface.vertices) : new Path2D(surface.path) }));
}

export function sculptureFrame(field, frame, patches) {
  const { world, bustWidth, height } = field;
  const { pose } = world.objects.get('bust');
  const receiver = world.receivers.get('bust-screen').pose;
  const bustHeight = bustWidth * 4 / 3;
  const cx = pose.x - bustWidth / 2;
  const cy = pose.y - bustHeight / 2;
  const pointer = world.pointer;
  const cosine = Math.cos(pose.angle);
  const sine = Math.sin(pose.angle);
  return patches.map(surface => {
    const [x, y] = surface.center;
    const dx = (x - .5) * bustWidth;
    const dy = (y - .5) * bustHeight;
    const origin = { x: cx + bustWidth / 2 + dx * cosine - dy * sine, y: cy + bustHeight / 2 + dx * sine + dy * cosine };
    const distance = Math.hypot(pointer.x - origin.x, pointer.y - origin.y);
    const focus = pointer.visible && !world.reduced ? Math.max(0, 1 - distance / (bustWidth * .26)) ** 2 : 0;
    const sample = faceResponse(surface, frame, pose.angle + (pointer.visible && !world.reduced ? frame.depth * .066 : 0), focus);
    const projected = sample.bands.map(band => ({ ...band, x: receiver.x + (origin.x - pose.x) * .45 +
      Math.tan(band.angle) * field.unit * .172, y: receiver.y + (origin.y - pose.y) * .26 +
      Math.tan(band.angle + pose.angle) * height * .22 }));
    return { surface, sample, projected, origin };
  });
}

export function drawSculpture(canvas, context, field, frame, surfaces) {
  const { bustWidth, world } = field;
  const illumination = frame.light;
  const { pose } = world.objects.get('bust');
  const bustHeight = bustWidth * 4 / 3;
  context.setTransform(canvas.width, 0, 0, canvas.height, 0, 0);
  context.clearRect(0, 0, 1, 1);
  for (const { surface, sample, origin } of surfaces) {
    const [x, y] = surface.center;
    context.save();
    context.clip(surface.outline);
    // Remap the environment's transmitted beams into the local thickness of each patch.
    for (const [index, band] of sample.bands.entries()) {
      const input = frame.bustLight[index];
      const resampleX = (input.hit.x - pose.x) / bustWidth + .5;
      const resampleY = (input.hit.y - origin.y) / bustHeight;
      const drift = (band.angle - input.direction) * sample.thickness * .11;
      context.strokeStyle = rgba(band.rgb, band.energy * (1 - sample.scatter) * .38);
      context.lineWidth = .011 + sample.scatter * .021;
      context.beginPath();
      context.moveTo(x - .22, y + resampleY * .61 + drift + (index - 3) * .009);
      context.quadraticCurveTo(resampleX, y + resampleY * .42 - drift * .52,
        x + .21, y + resampleY * .33 - drift + (index - 3) * .014);
      context.stroke();
    }
    const pitch = Math.cos(sample.normal * 2 - illumination.direction) * .15;
    const gradient = context.createLinearGradient(x - .22, y - pitch, x + .18, y + pitch + .075);
    gradient.addColorStop(0, 'rgba(55,84,125,.07)');
    gradient.addColorStop(.48, rgba([245, 253, 255], sample.highlight * .18 * illumination.intensity));
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1, 1);

    // Trace curved highlights within each material section. The reflected and transmitted bands have different gains.
    const spread = surface.vertices ? .19 : .125;
    for (const [i, band] of sample.bands.entries()) {
      if (band.reflected < .005) continue;
      const displacement = Math.sin(band.angle * 1.25) * .13;
      const px = x + displacement;
      const py = y + Math.cos(band.angle * 2 + sample.normal) * .041 + (i - 3) * .006;
      context.lineWidth = (.007 + sample.scatter * .017 + sample.focus * .004);
      context.strokeStyle = rgba(band.rgb, band.reflected * (surface.coating ? 1.62 : 1.29));
      context.beginPath();
      context.moveTo(px - spread, py + surface.curve * .14);
      context.bezierCurveTo(px - .063, py - .122 * surface.curve, px + .076, py + surface.curve * .104,
        px + spread, py - surface.curve * .13);
      context.stroke();
    }
    if (surface.vertices) {
      context.strokeStyle = rgba([238, 251, 255], .24 + sample.reflect * .45);
      context.lineWidth = .006;
      context.stroke(surface.outline);
      context.translate(.016 + Math.sin(illumination.direction) * .012, .024 * Math.cos(sample.normal));
      context.strokeStyle = rgba(sample.bands[4].rgb, sample.bands[4].reflected * 1.6);
      context.stroke(surface.outline);
    }
    context.restore();
  }
}
