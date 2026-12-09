import { clamp } from './world.js';
import { fresnel, refractiveIndex, wavelengths } from './transport.js';

export const materials = {
  clear: { index: 1.48, dispersion: .010, roughness: .025, transmission: .96, absorption: [1, 1, 1], scatter: .025, coating: 0, receiver: .06 },
  frosted: { index: 1.48, dispersion: .010, roughness: .7, transmission: .76, absorption: [.87, .93, 1], scatter: .68, coating: 0, receiver: .48 },
  tinted: { index: 1.49, dispersion: .012, roughness: .045, transmission: .86, absorption: [.38, .94, .83], scatter: .047, coating: 0, receiver: .13 },
  'tinted-frosted': { index: 1.51, dispersion: .014, roughness: .61, transmission: .72, absorption: [.65, .85, .99], scatter: .61, coating: 0, receiver: .55 },
  dichroic: { index: 1.52, dispersion: .024, roughness: .09, transmission: .83, absorption: [.95, .94, .94], scatter: .09, coating: .72, receiver: .22 },
  opal: { index: 1.47, dispersion: .007, roughness: .94, transmission: .59, absorption: [.96, .985, 1], scatter: .94, coating: 0, receiver: .8 },
  flint: { index: 1.52, dispersion: .024, roughness: .035, transmission: .94, absorption: [1, .98, .96], scatter: .04, coating: 0, receiver: .13 }
};

export const componentMaterials = ['clear', 'frosted', 'tinted', 'tinted-frosted', 'dichroic', 'opal'];

export function surfaceResponse(material, { light, view, normal, thickness, coating = 0 }) {
  const degrees = Math.abs(view - normal);
  const cosine = clamp(Math.cos(degrees), .10, 1);
  const depth = thickness / cosine;
  const fresnelWeight = fresnel(material.index, cosine);
  const filmWeight = Math.max(material.coating, coating);
  const incidence = clamp(Math.cos(light.direction - normal), .08, 1);
  const scatter = 1 - (1 - material.scatter) ** depth;
  const pigment = material.absorption.map(value => value ** depth);
  const filter = wavelengths.map(({ nm, rgb }, band) => {
    const filmPhase = 2 * Math.PI * 596 * cosine / nm;
    const filmReflection = filmWeight * (.14 + .51 * (1 + Math.cos(filmPhase * 2)) / 2);
    const index = refractiveIndex(material, nm);
    const weight = rgb.reduce((sum, value, channel) => sum + value * pigment[channel], 0) /
      rgb.reduce((sum, value) => sum + value, 0);
    const energy = light.spectrum[band];
    const share = clamp(fresnelWeight + (1 - fresnelWeight) * filmReflection, 0, 1);
    return { nm, rgb, index, energy, reflection: share * energy, transmission: (1 - share) * material.transmission * weight * energy };
  });
  const reflect = filter.reduce((sum, band) => sum + band.reflection, 0) / filter.length;
  const transmit = filter.reduce((sum, band) => sum + band.transmission, 0) / filter.length;
  return { thickness, depth, incidence, pigment, roughness: material.roughness, scatter, receiver: material.receiver,
    reflect, transmit, filmWeight, filter, bend: (material.index - 1) * thickness * (1 + .60 * Math.sin(view - normal)) };
}
