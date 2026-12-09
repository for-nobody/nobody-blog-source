import { clamp, materials, sampleLight } from './world.mjs';

import { wavelengths, refractiveIndex, snell, fresnel, throughLens } from '/shared/transport.js';
export { wavelengths, refractiveIndex, snell, fresnel } from '/shared/transport.js';

const neutral = [79, 108, 149];
const originBand = 3;

function hit(ray, x) {
  return { x, y: ray.y + (x - ray.x) * Math.tan(ray.angle) };
}

function surfaceReflection(object, light, viewAngle, facing = 0) {
  const angle = facing + object.pose.angle;
  const cos = Math.cos(viewAngle - angle);
  const index = materials[object.material].index;
  return fresnel(index, cos) * (light.rim.intensity + light.area.intensity + light.intensity * .4);
}

function splitPrism(angle, object, wavelength) {
  const index = refractiveIndex(materials[object.material], wavelength);
  const entry = object.pose.angle;
  const interior = snell(angle, entry, 1, index);
  return { interior, outgoing: snell(interior, entry + object.angle, index, 1) };
}

function transportMain(world, light, segments) {
  const { key } = light;
  const lens = world.objects.get('convex');
  const prism = world.objects.get('prism');
  const sphere = world.objects.get('sphere');
  const target = world.receivers.get('screen');
  const hits = [];
  if (!lens || !prism || !sphere || !target || light.intensity <= 0) return hits;
  const count = world.quality > .8 ? 23 : 13;
  for (let i = 0; i < count; i++) {
    const entrance = { x: key.x, y: key.y + (i / (count - 1) - .5) * key.aperture, angle: key.direction };
    const atLens = hit(entrance, lens.pose.x);
    segments.push({ from: entrance, to: atLens, rgb: neutral, flux: .115 * light.intensity });
    const aperture = atLens.y - lens.pose.y;
    if (Math.abs(aperture) > lens.height / 2 || world.blocked === 'convex') continue;
    const angle = throughLens(aperture, entrance.angle, lens.focal * (1 + (lens.pose.z - lens.anchor.z) * .22), lens.pose.angle);
    const atPrism = hit({ ...atLens, angle }, prism.pose.x);
    segments.push({ from: atLens, to: atPrism, rgb: neutral, flux: .11 * light.intensity });
    if (Math.abs(atPrism.y - prism.pose.y) > prism.height / 2 || world.blocked === 'prism') continue;
    for (const [band, wave] of wavelengths.entries()) {
      const { interior, outgoing } = splitPrism(angle, prism, wave.nm);
      if (outgoing === null) continue;
      const prismThickness = prism.width * .28 - Math.tan(prism.angle) * (atPrism.y - prism.pose.y);
      const exit = hit({ ...atPrism, angle: interior }, atPrism.x + prismThickness);
      const atSphere = hit({ ...exit, angle: outgoing }, sphere.pose.x);
      const flux = light.spectrum[band] * materials[lens.material].transmission * materials[prism.material].transmission;
      const principal = i === (count - 1) / 2;
      segments.push({ from: exit, to: atSphere, rgb: wave.rgb, flux: (principal ? .44 : .037) * flux });
      const v = atSphere.y - sphere.pose.y;
      if (Math.abs(v) > sphere.width / 2 || world.blocked === 'sphere') continue;
      const bandPower = (refractiveIndex(materials[sphere.material], wave.nm) - 1) / (materials[sphere.material].index - 1);
      const sphereAngle = throughLens(v, outgoing, sphere.focal / bandPower, sphere.pose.angle) - (v / 56) ** 3 * .023;
      const atTarget = hit({ ...atSphere, angle: sphereAngle }, target.pose.x);
      segments.push({ from: atSphere, to: atTarget, rgb: wave.rgb, flux: (principal ? .33 : .045) * flux });
      if (Math.abs(atTarget.y - target.pose.y) <= target.height / 2) {
        hits.push({ y: atTarget.y, band, flux: flux * materials[sphere.material].transmission / count });
      }
    }
  }
  return hits;
}

const facets = [
  { id: 'hair', point: [-3, -49], normal: -.8, roughness: .16 },
  { id: 'face', point: [6, -20], normal: -.3, roughness: .02 },
  { id: 'shoulder', point: [5, 33], normal: .47, roughness: .09 }
];

function transportBranch(world, light, segments) {
  const giant = world.objects.get('giant');
  const bust = world.objects.get('bust');
  const target = world.receivers.get('branch-screen');
  if (!giant || !bust || !target) return { hits: [], parts: {} };
  const hits = [];
  const parts = {};
  for (const facet of facets) {
    const [offsetX, offsetY] = facet.point;
    const atBust = { x: bust.pose.x + offsetX, y: bust.pose.y + offsetY };
    const incident = light.direction * .62 + (giant.pose.y - 455) / (giant.focal * 1.8) + giant.pose.angle * .36
      + (giant.pose.x - giant.anchor.x) * .0007;
    const entranceY = atBust.y - (atBust.x - giant.pose.x) * Math.tan(incident);
    const atGiant = { x: 0, y: atBust.y - atBust.x * Math.tan(incident) };
    const aperture = 1 - clamp(Math.abs(entranceY - giant.pose.y) / (giant.height / 2), 0, 1);
    const illumination = light.intensity * aperture * Math.max(0, Math.cos(incident - facet.normal));
    const flux = world.blocked === 'giant' ? 0 : illumination * .35;
    const reflect = surfaceReflection(bust, light, 1.05 + incident, facet.normal) * aperture;
    const interior = snell(incident, facet.normal, 1, 1.52);
    const angle = snell(interior, facet.normal * .65, 1.52, 1) ?? incident;
    const atTarget = hit({ ...atBust, angle }, target.pose.x);
    parts[facet.id] = { ...atBust, incident, angle, roughness: facet.roughness, flux, reflect, landing: atTarget.y };
    if (flux <= 0) continue;
    segments.push({ from: atGiant, to: atBust, rgb: neutral, flux: flux * .22 });
    for (const [band, wave] of wavelengths.entries()) {
      const dispersion = refractiveIndex(materials[bust.material], wave.nm) - 1.52;
      const landing = hit({ ...atBust, angle: angle + dispersion * facet.normal }, target.pose.x);
      const power = flux * light.spectrum[band] / Math.max(light.intensity, .001) / 7;
      segments.push({ from: atBust, to: landing, rgb: wave.rgb, flux: power * .42 });
      if (Math.abs(landing.y - target.pose.y) < target.height / 2) hits.push({ y: landing.y, band, flux: power });
    }
  }
  return { hits, parts };
}

function summarizeHits(hits) {
  const power = hits.reduce((sum, ray) => sum + ray.flux, 0);
  const bands = wavelengths.map((_, band) => {
    const samples = hits.filter(ray => ray.band === band);
    const flux = samples.reduce((sum, ray) => sum + ray.flux, 0);
    if (!flux) return { flux: 0, center: null, width: null, concentration: 0 };
    const center = samples.reduce((sum, ray) => sum + ray.y * ray.flux, 0) / flux;
    const width = Math.sqrt(samples.reduce((sum, ray) => sum + (ray.y - center) ** 2 * ray.flux, 0) / flux);
    return { flux, center, width, concentration: flux / Math.max(2, width) };
  });
  return { power, bands };
}

export function measureFocus(focal, distances) {
  const offsets = [-40, -20, 0, 20, 40];
  return distances.map(distance => ({
    distance, spread: 2 * Math.max(...offsets.map(offset => Math.abs(offset + Math.tan(throughLens(offset, 0, focal)) * distance)))
  }));
}

export function surfaceSample(object, light, viewAngle = 0) {
  const material = materials[object.material];
  const average = material.absorption.reduce((sum, value) => sum + value, 0) / 3;
  const reflection = surfaceReflection(object, light, viewAngle, .11);
  const thickness = object.kind === 'lens' || object.kind === 'sphere' ? object.width * .56 : object.width * .23;
  const dispersion = material.dispersion * thickness;
  const displacement = (material.index - 1) * thickness * (1 + object.pose.angle * 4 + viewAngle * .25);
  return { reflection, thickness, dispersion, displacement, roughness: material.roughness,
    transmission: material.transmission * average, color: material.absorption };
}

function pointerLens(world, light, segments, surfaces) {
  const { pointer } = world;
  const none = { object: null, strength: 0, radius: 0, focal: 34, rays: [] };
  if (world.region !== 'field' || !pointer.visible || world.reduced || light.intensity <= 0) return none;
  const radius = 37;
  let nearest = radius;
  let target;
  for (const object of world.objects.values()) {
    if (object.receiver || object.id === 'giant' || !object.visible) continue;
    const { x, y } = object.pose;
    const distance = Math.hypot(Math.max(0, Math.abs(pointer.x - x) - object.width / 2),
      Math.max(0, Math.abs(pointer.y - y) - object.height / 2));
    if (distance < nearest) {
      nearest = distance;
      target = object;
    }
  }
  if (!target || world.blocked === target.id) return none;
  const { x, y } = target.pose;
  const surface = surfaces[target.id];
  const accent = segments.reduce((sum, { from, to, flux }) => {
    if (pointer.x < from.x || pointer.x > to.x || from.x === to.x) return sum;
    const beamY = from.y + (to.y - from.y) * (pointer.x - from.x) / (to.x - from.x);
    return sum + flux * Math.max(0, 1 - Math.abs(pointer.y - beamY) / radius);
  }, 0);
  const proximity = (1 - nearest / radius) ** 2;
  const strength = (light.area.intensity * .70 + clamp(accent, 0, 1.4) * .55)
    * proximity * surface.transmission * (1 - surface.roughness * .54);
  const focal = 34;
  const center = {
    x: clamp(pointer.x + (x - target.anchor.x) * .55, x - target.width * .48, x + target.width * .48),
    y: clamp(pointer.y + (y - target.anchor.y) * .9, y - target.height * .47, y + target.height * .47)
  };
  const roughness = surface.roughness;
  const rays = wavelengths.map((wave, band) => {
    const color = wave.rgb.map((component, index) => component * surface.color[index]);
    const width = (band - originBand) * (target.kind === 'prism' ? 4.2 : 1.5);
    const from = { x: center.x - focal * .6, y: center.y + width - focal * Math.sin(light.direction) };
    const to = { x: center.x + focal * .6, y: center.y + width * .30 + 9 * Math.sin(light.direction) };
    return { from, to, rgb: color, flux: strength * light.spectrum[band] / light.intensity };
  });
  return { object: target.id, material: target.material, strength, center, radius, focal, roughness, rays };
}

export function solveOptics(world, viewAngle = 0) {
  const light = sampleLight(world.clock, world.settings);
  const segments = [];
  const main = transportMain(world, light, segments);
  const { hits: branch, parts } = transportBranch(world, light, segments);
  const surfaces = Object.fromEntries([...world.objects.values()].map(object => [object.id, surfaceSample(object, light, viewAngle)]));
  const prism = world.objects.get('prism');
  const dispersionFan = prism && wavelengths.map(({ nm }) => ({
    nm, angle: splitPrism(light.direction, prism, nm).outgoing
  }));
  return { light, segments, surfaces, main: summarizeHits(main), branch: summarizeHits(branch), parts, dispersionFan,
    pointer: pointerLens(world, light, segments, surfaces) };
}
