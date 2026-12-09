import { clamp } from './world.js';

export const wavelengths = [
  { nm: 435, rgb: [112, 71, 242] }, { nm: 470, rgb: [43, 125, 251] },
  { nm: 505, rgb: [22, 192, 181] }, { nm: 535, rgb: [64, 172, 64] },
  { nm: 570, rgb: [217, 160, 24] }, { nm: 605, rgb: [239, 98, 19] },
  { nm: 655, rgb: [217, 39, 83] }
];
export function refractiveIndex(material, wavelength) {
  const microns = wavelength / 1000;
  return material.index + material.dispersion * (1 / microns ** 2 - 1 / .55 ** 2);
}

export function snell(angle, normal, from, to) {
  const sine = Math.sin(angle - normal) * from / to;
  return Math.abs(sine) <= 1 ? normal + Math.asin(sine) : null;
}

export function fresnel(index, cosine) {
  const normal = ((index - 1) / (index + 1)) ** 2;
  return normal + (1 - normal) * (1 - clamp(cosine, 0, 1)) ** 5;
}

export function throughLens(height, angle, focal, poseAngle = 0) {
  return Math.atan(Math.tan(angle) - height / focal) + poseAngle * .29;
}
