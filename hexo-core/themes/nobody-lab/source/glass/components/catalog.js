const polygons = {
  prism: [[-.85, .75], [-.35, -.90], [.83, -.27], [.61, .70]],
  slab: [[-.92, -.42], [-.67, -.76], [.71, -.67], [.94, -.36], [.82, .61], [.51, .77], [-.74, .70], [-.95, .32]],
  cube: [[-.68, -.63], [.26, -.87], [.83, -.52], [.82, .54], [-.10, .81], [-.68, .43]],
  polyhedron: [[-.93, -.10], [-.31, -.82], [.47, -.81], [.94, -.16], [.70, .56], [-.11, .81], [-.80, .52]],
  compound: [[-.96, -.39], [-.78, -.70], [.53, -.75], [.93, -.42], [.88, .45], [.59, .70], [-.72, .68], [-.98, .34]]
};

export function polygonPath(points) {
  const path = new Path2D();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  return path;
}

function outlinePath(kind) {
  if (polygons[kind]) return polygonPath(polygons[kind]);
  const path = new Path2D();
  if (kind === 'sphere' || kind === 'ring') {
    path.arc(0, 0, .83, 0, 2 * Math.PI);
    if (kind === 'ring') {
      path.moveTo(.47, 0);
      path.arc(0, 0, .47, 0, 2 * Math.PI);
    }
  } else if (kind === 'freeform') {
    path.moveTo(-.82, .21);
    path.bezierCurveTo(-1.06, -.40, -.54, -.97, -.13, -.65);
    path.bezierCurveTo(.35, -.32, .77, -.93, .88, -.02);
    path.bezierCurveTo(.97, .51, .45, .65, .10, .69);
    path.bezierCurveTo(-.34, .73, -.68, .63, -.82, .21);
    path.closePath();
  } else {
    const convex = kind === 'convex';
    const edge = convex ? .68 : .84;
    const bulge = convex ? 1.20 : .36;
    path.moveTo(-edge, -.61);
    path.bezierCurveTo(-bulge, -.33, -bulge, .42, -edge, .65);
    path.bezierCurveTo(-.29, .80, .29, .80, edge, .65);
    path.bezierCurveTo(bulge, .42, bulge, -.33, edge, -.61);
    path.bezierCurveTo(.29, -.80, -.29, -.80, -edge, -.61);
    path.closePath();
  }
  return path;
}

const forms = {
  sphere: [.82, 1.00, 1.2, (x, y) => x * .96 + y * .33],
  convex: [.74, 1.38, 1.6, (x, y) => x * .69 + y * .2],
  concave: [.63, 1.38, -1.6, (x, y) => -x * .66 - y * .28],
  prism: [.62, 1.17, 0, x => x > .15 ? .66 : -.39],
  slab: [.49, 1.72, 0, (x, y) => Math.abs(y) > .67 ? y * .47 : x * .12],
  ring: [.64, 1.00, .92, (x, y) => .75 * x + .44 * y],
  cube: [.89, 1.12, 0, x => x > .24 ? .66 : -.25],
  polyhedron: [.83, 1.16, 0, (x, y) => (x < -.25 ? -.62 : .30) + y * .43],
  freeform: [.72, 1.24, 1.1, (x, y) => Math.sin(x * 2 + y * 2) * .72],
  compound: [.57, 1.82, 0, (x, y) => x * .24 + y * .14]
};
export const geometry = Object.fromEntries(Object.entries(forms).map(([id, [thickness, aspect, focal, normal]]) => [
  id, { id, thickness, aspect, focal, normal, path: () => outlinePath(id), vertices: polygons[id] }
]));

export const fabrication = {
  bevel: { id: 'bevel', inset: .86, thickness: .16 },
  groove: { id: 'groove', width: 3, normals: [-.77, .77] },
  etch: { id: 'etch', roughness: .78, grainPitch: 4, depth: .11 },
  facet: { id: 'facet', normals: [-.71, -.22, .36, .91] },
  coat: { id: 'coat', filmWeight: .75 },
  laminate: { id: 'laminate', layers: [.21, .44, .73], parallax: .21 }
};

export const families = {
  lens: { geometry: 'convex', material: 'clear', machining: ['bevel'], mass: 'light', optical: .95 },
  prism: { geometry: 'prism', material: 'clear', machining: ['facet', 'bevel'], mass: 'medium', optical: 1.22 },
  slab: { geometry: 'slab', material: 'frosted', machining: ['bevel', 'laminate'], mass: 'medium', optical: .42 },
  polyhedral: { geometry: 'polyhedron', material: 'dichroic', machining: ['facet', 'coat'], mass: 'heavy', optical: 1.15 },
  sphere: { geometry: 'sphere', material: 'tinted', machining: ['bevel'], mass: 'light', optical: .88 },
  ring: { geometry: 'ring', material: 'tinted-frosted', machining: ['bevel', 'coat'], mass: 'fixed', optical: .65 },
  compound: { geometry: 'compound', material: 'frosted', machining: ['bevel', 'groove', 'laminate'], mass: 'fixed', optical: .77 }
};
