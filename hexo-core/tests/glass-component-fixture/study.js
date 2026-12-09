import { mountOpticalComponents } from '/glass/components/runtime.js';
import { functionColors, seeds } from '/glass/components/color.js';
import { families, geometry, fabrication } from '/glass/components/catalog.js';
import { materials, componentMaterials } from '/glass/optics/materials.js';

const names = {
    clear: '透明', frosted: '磨砂', tinted: '有色', 'tinted-frosted': '有色磨砂', dichroic: '二向色', opal: '乳白',
    sphere: '球体', convex: '凸透镜', concave: '凹透镜', prism: '棱镜', slab: '不规则平板',
    ring: '环', cube: '立方体', polyhedron: '多面体', freeform: '自由曲面', compound: '复合器件',
    bare: '未加工', bevel: '倒角', groove: 'V 形沟槽', etch: '蚀刻', facet: '精密切面', coat: '镀膜', laminate: '夹层'
};
const environments = {
    cold: { intensity: .98, angle: -.22, temperature: 6490, view: .24, spectrum: [1.26, 1.22, 1.14, 1, .88, .80, .77] },
    warm: { intensity: 1.05, angle: .25, temperature: 4930, view: .92, spectrum: [.76, .90, 1, 1.03, 1.3, 1.4, 1.34] },
    spectrum: { intensity: 1.42, angle: .33, temperature: 5900, view: 1.27, spectrum: [1.9, 1.4, .76, 1.42, .90, 1.67, 1.81] },
    reflection: { intensity: .32, angle: -.31, temperature: 5480, view: 1.33, spectrum: [.83, 1.2, .95, .85, .56, .94, .77] }
};
const root = document.querySelector('#bench');
const captureTime = Date.UTC(2026, 0, 1);

function addSample(group, id, settings) {
    const sample = document.createElement('figure');
    sample.className = 'sample';
    Object.assign(sample.dataset, { optic: 'slab', opticId: group + '-' + id, ...settings });
    const face = document.createElement('span');
    face.className = 'device';
    face.dataset.opticView = '';
    face.setAttribute('aria-hidden', 'true');
    const label = document.createElement('figcaption');
    label.textContent = names[id];
    sample.append(face, label);
    document.getElementById(group).append(sample);
}

for (const id of componentMaterials) addSample('materials', id, { opticMaterial: id, opticWork: 'bevel' });
for (const id of Object.keys(geometry)) addSample('geometry', id, { opticGeometry: id, opticMaterial: 'clear', opticWork: 'bevel' });
for (const id of ['bare', ...Object.keys(fabrication)])
    addSample('fabrication', id, { opticMaterial: 'clear', opticWork: id === 'bare' ? '' : id });

for (const [name, value] of Object.entries(functionColors)) {
    const tile = document.createElement('li');
    tile.dataset.token = name;
    tile.style.background = value;
    const light = ['container', 'surface', 'onSelected', 'focusBase', 'errorSurface', 'disabledSurface', 'pressed', 'expanded'].includes(name);
    tile.style.color = light ? functionColors.ink : functionColors.onSelected;
    const label = document.createElement('strong');
    label.textContent = name;
    tile.append(label, value);
    document.querySelector('#tokens').append(tile);
}

let frozen = false;
let controller = mountOpticalComponents(root, { clock: () => frozen ? captureTime : Date.now() });
function light(name, view = environments[name].view) {
    root.dataset.appearance = name;
    document.querySelector('#illuminant').value = name;
    controller.setAppearance({ ...environments[name], view }, root);
}
function art(off) {
    root.dataset.art = off ? 'off' : 'on';
    document.querySelector('#art-switch').setAttribute('aria-pressed', String(off));
}
light('cold');
document.querySelector('#illuminant').addEventListener('change', event => light(event.target.value));
document.querySelector('#art-switch').addEventListener('click', () => art(root.dataset.art !== 'off'));
for (const [id, prop] of [['slab', 'aria-expanded'], ['polyhedral', 'aria-pressed']]) {
    const control = document.getElementById(id);
    const panel = document.getElementById(control.getAttribute('aria-controls'));
    function set(active) {
        control.setAttribute(prop, String(active));
        panel.hidden = !active;
    }
    control.addEventListener('click', () => set(panel.hidden));
    panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') { set(false); control.focus(); }
    });
}

window.componentStudy = {
    snapshot: () => controller.snapshot(),
    light, art,
    describe: () => ({
        colors: functionColors, seeds, materials, course: Object.keys(fabrication),
        shapes: Object.values(geometry).map(({ id, thickness, aspect, focal }) => ({ id, thickness, aspect, focal })),
        families
    }),
    freeze(value = true) { frozen = value; },
    update(id, properties) {
        const element = root.querySelector('[data-optic-id="' + id + '"]');
        controller.remove(element);
        Object.assign(element.dataset, properties);
        controller.add(element);
    },
    remount() {
        controller.dispose();
        controller = mountOpticalComponents(root, { clock: () => frozen ? captureTime : Date.now() });
        light(root.dataset.appearance);
    },
    dispose: () => controller.dispose()
};
