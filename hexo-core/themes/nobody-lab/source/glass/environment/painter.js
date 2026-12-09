import { geometry } from '../components/catalog.js';
import { drawDistance, drawField } from './render.js';
import { drawSculpture, sculptureGeometry } from './sculpture.js';

const paths = Object.fromEntries(Object.entries(geometry).map(([name, form]) => [name, form.path()]));
const patches = new Map(sculptureGeometry().map(surface => [surface.id, surface]));

export function paintEnvironment(contexts, input) {
  const { distance, display, skin } = contexts;
  const { ratio, field, frame, surfaces, withRim, redrawDistance } = input;
  const sculpture = surfaces.map(surface => ({ ...surface, surface: patches.get(surface.id) }));
  if (redrawDistance) drawDistance(distance, ratio, field, frame, paths);
  drawField(display, ratio, field, frame, sculpture, paths, withRim);
  if (sculpture.length) drawSculpture(skin.canvas, skin, field, frame, sculpture);
}
