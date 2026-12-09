import { initializeSite } from '../core/site.js';
import { mountOpticalEvents } from './optics/events.js';

const scenes = new WeakMap();

export function getGlassScene(root) { return scenes.get(root); }

function initializeOutline(root) {
    const outline = root.querySelector('[data-reading-outline]');
    if (!outline) return;
    const summary = outline.querySelector('summary');
    outline.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !outline.open) return;
        event.preventDefault();
        outline.open = false;
        summary.focus();
    });
    outline.addEventListener('click', event => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (event.target.closest('a[href]') && matchMedia('(max-width: 1049px)').matches) outline.open = false;
    });
}

export function initialize(root) {
    initializeSite(root);
    initializeOutline(root);
    const element = root.querySelector('[data-scene]');
    const id = element.dataset.scene;
    root.dataset.glassScene = id;
    const events = mountOpticalEvents(root, id);
    const binding = { id, optics: null, environment: null, events };
    scenes.set(root, binding);

    let appearance = {};
    const onLighting = next => {
        appearance = next;
        binding.optics?.setAppearance(appearance);
    };
    import('./components/runtime.js').then(({ mountOpticalComponents }) => {
        binding.optics = mountOpticalComponents(root, { appearance });
    }).catch(() => { /* Geometry outlines remain available in CSS. */ });

    if (id === 'origin') {
        const field = root.querySelector('[data-optical-field]');
        import('./environment/runtime.js').then(({ mountEnvironment }) => {
            binding.environment = mountEnvironment(field, { onLighting, events });
        }).catch(() => { field.dataset.fieldMode = 'fallback'; });
    } else {
        import('./environment/regions.js').then(({ mountRegion }) => {
            binding.environment = mountRegion(root, { onLighting, events });
        }).catch(() => { /* Regional color and stable content are already in the document. */ });
    }
}
