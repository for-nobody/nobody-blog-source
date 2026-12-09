import { refractiveIndex, snell, wavelengths } from '../optics/transport.js';
import { materials } from '../optics/materials.js';

export function wordmarkProjection(fieldElement, title) {
  const planes = [...fieldElement.querySelectorAll('[data-title-spatial], [data-title-projection]')];
  const contexts = planes.map(plane => plane.getContext('2d'));
  let last = -Infinity;
  let previous;
  let report;
  function fit() {
    last = -Infinity;
    previous = null;
  }

  function draw(frame, field, fixed) {
    if (!title || contexts.some(context => !context)) return;
    const { width, height, mobile, world } = field;
    if (frame.p === previous?.phase && frame.trim === previous.trim && frame.light.direction === previous.angle &&
        frame.light.intensity === previous.intensity) return;
    if (!fixed && performance.now() - last < 140) return;
    last = performance.now();
    previous = { phase: frame.p, trim: frame.trim, angle: frame.light.direction, intensity: frame.light.intensity };
    const scale = Math.min(1, 920 / width, 730 / height);
    const text = title.textContent.trim();
    const font = getComputedStyle(title).fontFamily;
    for (const ctx of contexts) {
      const pixelWidth = Math.ceil(width * scale);
      const pixelHeight = Math.ceil(height * scale);
      if (ctx.canvas.width !== pixelWidth || ctx.canvas.height !== pixelHeight) {
        ctx.canvas.width = pixelWidth;
        ctx.canvas.height = pixelHeight;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, width, height);
    }

    const [far, screen] = contexts;
    const giant = world.objects.get('monument').pose;
    far.save();
    far.translate(-.056 * width + giant.angle * width * .25, height * (mobile ? .52 : .43));
    far.rotate(-.115 + giant.angle * .32);
    far.font = `640 ${width * (mobile ? .34 : .242)}px ${font}`;
    far.lineWidth = Math.max(1, width * .0011);
    far.strokeStyle = 'rgba(74,124,155,.28)';
    far.strokeText(text, 0, 0);
    far.fillStyle = 'rgba(242,252,255,.16)';
    far.fillText(text, 0, 0);
    far.restore();

    const plane = world.receivers.get('screen').pose;
    const ray = frame.linear[3].rays[Math.floor(frame.linear[3].rays.length / 2)];
    const landing = ray?.at(-1) ?? plane;
    const view = Math.min(width, height * 1.7);
    const at = [plane.x - width * (mobile ? .43 : .29), landing.y + height * (mobile ? .109 : .10)];
    const tilt = -.22 + frame.trim * .49 + frame.light.direction * .17;
    screen.save();
    screen.translate(...at);
    screen.rotate(tilt);
    screen.scale(1, .47);
    screen.font = `660 ${Math.round(view * (mobile ? .114 : .092))}px ${font}`;
    const bands = wavelengths.map(({ nm, rgb }, i) => {
      const cast = snell(frame.light.direction, tilt, 1, refractiveIndex(materials.flint, nm));
      const offset = ((cast - frame.light.direction) * 4 + (i - 3) * .13) * view * .015;
      const incoming = frame.light.spectrum[i];
      screen.fillStyle = `rgba(${rgb.join(',')},${Math.min(.31, .105 * incoming)})`;
      screen.fillText(text, offset, (i - 3) * view * .0026);
      return offset;
    });
    screen.restore();
    report = { text, at, tilt, bands, spatialAngle: giant.angle, receiverY: landing.y };
  }
  return { draw, fit, snapshot: () => report };
}
