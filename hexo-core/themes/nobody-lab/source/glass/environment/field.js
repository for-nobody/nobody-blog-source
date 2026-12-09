import { geometry, fabrication } from '../components/catalog.js';
import { materials, surfaceResponse } from '../optics/materials.js';
import { refractiveIndex, snell, throughLens, wavelengths } from '../optics/transport.js';
import { clamp, createWorld, projectLight, sampleWorld } from '../optics/world.js';

export const homeRegion = {
  gallery: [
    ['ring', .19, .43, .074, -.34], ['convex', .36, .24, .035, .37],
    ['polyhedron', .42, .41, .043, -.27], ['ring', .55, .12, .029, -.22],
    ['freeform', .92, .38, .068, .52], ['prism', .88, .16, .033, -.41],
    ['sphere', .53, .36, .022, 0], ['slab', .09, .69, .043, -.28],
    ['ring', .16, .31, .025, .24], ['concave', .63, .26, .025, -.33]
  ],
  apparatus: [
    { id: 'lens', form: 'convex', material: 'clear', mass: 'light', x: .17, y: .66, z: 2, size: .107, angle: -.2 },
    { id: 'prism', form: 'prism', material: 'flint', mass: 'medium', x: .31, y: .64, z: 2.4, size: .115, angle: -.22 },
    { id: 'sphere', form: 'sphere', material: 'clear', mass: 'fixed', x: .448, y: .67, z: 2, size: .094, angle: .18 },
    { id: 'coupler', form: 'ring', material: 'dichroic', mass: 'medium', x: .40, y: .44, z: 4, size: .102, angle: -.32 },
    { id: 'screen', form: 'slab', material: 'frosted', mass: 'fixed', x: .557, y: .72, z: 1, size: .141, angle: -.25, receiver: true },
    { id: 'monument', form: 'convex', material: 'flint', mass: 'fixed', x: .17, y: .03, z: 6 },
    { id: 'bust', form: 'freeform', material: 'clear', mass: 'heavy', x: .73, y: .51, z: 3, motionScale: .21 },
    { id: 'bust-screen', material: 'frosted', mass: 'fixed', x: .89, y: .85, z: 1, receiver: true },
    { id: 'boundary-prism', form: 'prism', material: 'dichroic', mass: 'fixed', x: 1.36, y: .60, z: 5 }
  ],
  mobile: { lens: [.15, .683], prism: [.30, .67], sphere: [.46, .688], coupler: [.232, .46],
    screen: [.63, .738], monument: [.26, .025], bust: [.66, .47], 'bust-screen': [.81, .79], 'boundary-prism': [1.31, .60] }
};

export function createField(config, width, height, time) {
  const mobile = width <= 680;
  const unit = Math.min(width, height * 1.53);
  const bustWidth = Math.min(width * (mobile ? .70 : .36), height * (mobile ? .45 : .57));
  const lensWidth = Math.max(width * (mobile ? 1.60 : 1.21), height * 1.16);
  const engine = createWorld({ now: time });
  for (const definition of config.apparatus) {
    const [x, y] = mobile ? config.mobile[definition.id] : [definition.x, definition.y];
    engine.register({ ...definition, x: x * width, y: y * height, size: definition.size * unit });
  }
  const bust = engine.world.objects.get('bust');
  // A long, weak impulse acts on the whole sculpture. Local optical focus has a separate aperture.
  Object.assign(bust.config, { mass: 54, radius: bustWidth * .49, attraction: .008, limit: 2.5, travel: 1.7,
    stiffness: 355, damping: 186, retention: .38 });
  return { ...engine, width, height, unit, mobile, bustWidth, lensWidth, config };
}

const point = (x, y) => ({ x, y });
const at = (origin, x, angle) => point(x, origin.y + (x - origin.x) * Math.tan(angle));

export function solveField(field, time, absolute, elapsed, trim, illumination, fixed, event = {}) {
  const { world, width, height, unit } = field;
  field.step(elapsed, time, absolute);
  const shared = sampleWorld(absolute);
  const p = world.clock.phase * Math.PI * 2;
  const { field: establishment = 1, placement = 0, defocus = 0, bloom = 0 } = event;
  const light = projectLight(shared.light, {
    angle: illumination.angle - defocus * .13,
    intensity: illumination.intensity * (.54 + .46 * establishment)
  });
  const { pose: lens, size: aperture } = world.objects.get('lens');
  const { pose: prism } = world.objects.get('prism');
  const { pose: sphere, size: sphereSize } = world.objects.get('sphere');
  const { pose: coupler, size: couplerSize } = world.objects.get('coupler');
  const { pose: screen, anchor } = world.receivers.get('screen');
  const giant = world.objects.get('monument');
  const bust = world.objects.get('bust');
  const boundary = world.objects.get('boundary-prism');
  const depth = fixed || !world.pointer.visible ? 0 : clamp((world.pointer.x / width - .5) * 2, -1, 1);
  const pose = shared.apparatus;
  Object.assign(giant.pose, { x: giant.anchor.x + depth * 9 + pose.monument.x - unit * .16 * placement,
    y: giant.anchor.y + pose.monument.y - unit * .09 * placement, angle: pose.monument.angle - placement * .13 });
  Object.assign(boundary.pose, { x: boundary.anchor.x + depth * 7 + pose.boundary.x + unit * .07 * placement,
    y: boundary.anchor.y, angle: pose.boundary.angle + defocus * .22 });
  bust.pose.x += depth * 3 + unit * .07 * placement;
  bust.pose.y += pose.bust.y + unit * .066 * placement;
  bust.pose.angle += pose.bust.angle + placement * .088;
  lens.y += unit * .062 * placement;
  lens.angle -= defocus * .24;
  prism.y -= unit * .053 * placement;
  prism.angle += defocus * .30;
  // An off-screen area emitter feeds the monumental lens; a separate collimated bundle enters the linear chain.
  const emitter = point(giant.pose.x - .16 * width + (light.area.x - 128) * unit * .00014,
    giant.pose.y - .36 * height + (light.area.y + 260) * unit * .00028);
  const source = point(-.065 * width, lens.y + .032 * height + (light.key.y - 249) * unit * .00075 +
    light.direction * unit * .44);
  const linear = [];
  const secondary = [];
  const bustLight = [];
  const angles = [];
  const fiber = materials.flint;
  for (const [band, spectrum] of wavelengths.entries()) {
    const index = refractiveIndex(fiber, spectrum.nm);
    const entryNormal = -.37 + prism.angle;
    const exitNormal = .31 + prism.angle * .62;
    const aim = Math.atan2(prism.y - lens.y, prism.x - lens.x) + light.direction * .29;
    const rays = [];
    for (const sample of [-1, -.43, .12, .62, 1]) {
      const entry = point(lens.x, lens.y + sample * aperture * .19);
      const focal = aperture * geometry.convex.focal * (materials.clear.index - 1) / (index - 1);
      const focused = throughLens(entry.y - lens.y + trim * aperture * .57, aim, focal, lens.angle - trim * .42);
      const first = at(entry, prism.x, focused);
      const incoming = snell(focused, entryNormal, 1, index);
      const outgoing = incoming === null ? null : snell(incoming, exitNormal, index, 1);
      if (outgoing === null) continue;
      const exit = point(first.x + aperture * .16, first.y + Math.tan(incoming) * aperture * .16);
      const desired = Math.atan2(sphere.y - prism.y, sphere.x - prism.x);
      const offset = outgoing - focused + .346;
      const calibrated = desired + (focused - aim) * .19 + offset * .83;
      const sphereHit = at(exit, sphere.x, calibrated);
      if (Math.abs(sphereHit.y - sphere.y) > sphereSize * .77) continue;
      const front = throughLens(sphereHit.y - sphere.y, calibrated, sphereSize * (geometry.sphere.focal + .31 - (index - 1.5)), sphere.angle);
      const bend = Math.atan2(anchor.y - sphere.y, anchor.x - sphere.x) + (front - desired) * .66;
      const hit = at(sphereHit, screen.x, bend);
      rays.push([source, entry, first, exit, sphereHit, hit]);
      if (sample === .12) angles.push([spectrum.nm, outgoing, hit.y]);
    }
    linear.push({ ...spectrum, energy: light.spectrum[band] * (.77 + bloom * .63), rays });

    const giantPoint = point(giant.pose.x + width * (.065 + band * .013), giant.pose.y + height * .17);
    const incident = Math.atan2(giantPoint.y - emitter.y, giantPoint.x - emitter.x) - Math.PI / 2 + light.direction;
    const face = geometry.convex.normal((band - 3) / 8, .25) + giant.pose.angle;
    const inside = snell(incident, face, 1, index);
    const leaving = snell(inside ?? 0, face - .38, index, 1) ?? incident;
    const inner = point(coupler.x + couplerSize * (.16 + Math.sin(leaving) * .30), coupler.y + (leaving + .35) * height * .175);
    const normal = geometry.ring.normal(.25, Math.sin(leaving)) + coupler.angle;
    const release = throughLens(inner.y - coupler.y, leaving, couplerSize * 2.6, normal);
    const direction = release * .43 + light.direction * .35;
    const strike = point(bust.pose.x + (band - 3) * field.bustWidth * .038,
      bust.pose.y + direction * height * .27 + field.bustWidth * .18);
    const energy = light.spectrum[band] * (.74 + .15 * Math.cos(release) + bloom * .37);
    secondary.push({ ...spectrum, energy, ray: [emitter, giantPoint, inner, strike], direction });
    bustLight.push({ ...spectrum, energy, direction, hit: strike });
  }
  return { light, shared, linear, secondary, bustLight, angles, p, depth, trim,
    alignmentError: Math.abs(angles.find(([nm]) => nm === 535)?.[2] - screen.y) / unit };
}

export function faceResponse(surface, frame, facing, focus) {
  const material = materials[surface.material];
  const light = frame.light;
  const normal = surface.normal + facing;
  const incoming = frame.bustLight[3].direction + light.direction;
  const sample = surfaceResponse(material, { light: { ...light, direction: incoming }, view: .27, normal,
    thickness: surface.depth, coating: surface.coating ? fabrication.coat.filmWeight : 0 });
  const highlight = Math.exp(-((normal * 2 - incoming - .27) ** 2) / (.19 + material.roughness * .55));
  const bands = sample.filter.map((band, index) => {
    const input = frame.bustLight[index];
    const enter = snell(input.direction + light.direction, normal, 1, band.index);
    const exit = enter === null ? null : snell(enter, normal + surface.wedge, band.index, 1);
    return { ...band, angle: exit ?? input.direction, reflected: (band.reflection * (.21 + highlight * 2.1) + focus * .24 * input.energy),
      energy: band.transmission * input.energy * (exit === null ? 0 : .27 + .53 * focus + highlight * .18) };
  });
  return { ...sample, normal, highlight, focus, bands };
}
