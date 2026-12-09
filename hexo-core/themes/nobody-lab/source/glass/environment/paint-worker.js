import { paintEnvironment } from './painter.js';

const distance = new OffscreenCanvas(1, 1).getContext('2d', { alpha: false });
const display = new OffscreenCanvas(1, 1).getContext('2d');
const skin = new OffscreenCanvas(1, 1).getContext('2d');

function fit(context, [width, height]) {
  if (context.canvas.width === width && context.canvas.height === height) return;
  context.canvas.width = width;
  context.canvas.height = height;
}

self.onmessage = ({ data }) => {
  const start = performance.now();
  fit(display, data.displaySize);
  fit(skin, data.skinSize);
  if (data.redrawDistance) fit(distance, data.displaySize);
  paintEnvironment({ distance, display, skin }, data);
  const sky = data.redrawDistance ? distance.canvas.transferToImageBitmap() : null;
  const beams = display.canvas.transferToImageBitmap();
  const portrait = data.surfaces.length ? skin.canvas.transferToImageBitmap() : null;
  self.postMessage({ id: data.id, sky, beams, portrait, paint: performance.now() - start }, [sky, beams, portrait].filter(Boolean));
};
