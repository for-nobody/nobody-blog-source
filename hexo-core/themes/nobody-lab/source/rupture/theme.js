import { initializeSite } from '../core/site.js';

export function initialize(root) {
    initializeSite(root);
    const outline = root.querySelector('[data-reading-outline]');
    if (!outline) return;
    const wide = matchMedia('(min-width: 1000px)');
    if (wide.matches) outline.open = true;
    outline.setAttribute('data-contents-interactive', '');
    outline.addEventListener('click', event => {
        if (!wide.matches && event.target.closest('a[href^="#"]')) outline.open = false;
    });
    outline.addEventListener('keydown', event => {
        if (event.key === 'Escape' && outline.open) {
            event.preventDefault();
            outline.open = false;
            outline.querySelector('summary').focus();
        }
    });
}
