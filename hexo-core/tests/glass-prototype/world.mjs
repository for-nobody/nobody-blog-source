import { clamp } from '/shared/world.js';
export { clamp, period, rebuildClock, sampleLight, createWorld } from '/shared/world.js';
export { materials } from '/shared/materials.js';

export const dimensions = { width: 1000, height: 590 };

export const apparatus = [
  { id: 'convex', x: 215, y: 249, z: 2, width: 43, height: 138, kind: 'lens', material: 'clear', focal: 172, mass: 'light', label: '凸透镜', hit: [124, 137] },
  { id: 'prism', x: 414, y: 247, z: 2, width: 104, height: 145, kind: 'prism', material: 'flint', angle: -0.37, mass: 'medium', label: '棱镜', hit: [128, 147] },
  { id: 'sphere', x: 634, y: 289, z: 2, width: 112, height: 112, kind: 'sphere', material: 'clear', focal: 288, mass: 'heavy', label: '玻璃球', hit: [124, 124] },
  { id: 'screen', x: 872, y: 317, z: 2, width: 21, height: 196, kind: 'receiver', material: 'frosted', receiver: true },
  { id: 'giant', x: -108, y: 455, z: 4, width: 365, height: 306, kind: 'lens', material: 'clear', focal: 490 },
  { id: 'concave', x: 214, y: 450, z: 1, width: 47, height: 99, kind: 'lens', material: 'clear', focal: -135 },
  { id: 'clear', x: 364, y: 465, z: 1, width: 105, height: 99, kind: 'slab', material: 'clear' },
  { id: 'tinted', x: 497, y: 465, z: 1, width: 105, height: 99, kind: 'slab', material: 'tinted' },
  { id: 'frosted', x: 630, y: 465, z: 1, width: 105, height: 99, kind: 'slab', material: 'frosted' },
  { id: 'bust', x: 786, y: 457, z: 3, width: 125, height: 151, kind: 'bust', material: 'flint' },
  { id: 'branch-screen', x: 949, y: 463, z: 3, width: 19, height: 154, kind: 'receiver', material: 'frosted', receiver: true }
];

export function readSettings(storage) {
  const defaults = { version: 1, intensity: 1, angle: 0 };
  try {
    const record = JSON.parse(storage().getItem('nobody-lab-optical-prototype'));
    if (record?.version !== 1 || !Number.isFinite(record.intensity) || !Number.isFinite(record.angle)) return defaults;
    return { version: 1, intensity: clamp(record.intensity, 0, 1.5), angle: clamp(record.angle, -.34, .34) };
  } catch {
    return defaults;
  }
}

export function saveSettings(storage, settings) {
  try {
    const { version, intensity, angle } = settings;
    storage().setItem('nobody-lab-optical-prototype', JSON.stringify({ version, intensity, angle }));
    return true;
  } catch {
    return false;
  }
}
