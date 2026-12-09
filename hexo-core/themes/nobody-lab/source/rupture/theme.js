import { initializeSite } from '../core/site.js';
import { initializeTabIdentity } from './tab-identity.js';

function initializeMotion(shell) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const pause = shell.querySelector('[data-pause-ambient]');
    const replay = shell.querySelector('[data-replay-entrance]');
    const settle = () => {
        if (!shell.hasAttribute('data-motion-settled')) shell.setAttribute('data-motion-settled', '');
    };
    const navigation = performance.getEntriesByType('navigation')[0];
    if (location.hash || scrollY || navigation?.type === 'back_forward') settle();

    // Static hit areas and normal navigation remain available throughout the entrance.
    shell.addEventListener('pointerdown', settle, { capture: true, passive: true });
    shell.addEventListener('keydown', settle, { capture: true });
    window.addEventListener('scroll', settle, { passive: true });
    window.addEventListener('pagehide', settle);
    shell.addEventListener('animationend', event => {
        if (event.pseudoElement !== '::after') return;
        if (event.animationName === 'rupture-signal-recover' ||
            (event.animationName === 'rupture-assemble' && event.target.classList.contains('rupture-post-heading'))) {
            settle();
        }
    });

    const updatePreference = () => {
        if (reduced.matches) settle();
        if (pause) pause.hidden = reduced.matches;
        if (replay) replay.hidden = reduced.matches;
    };
    reduced.addEventListener('change', updatePreference);
    updatePreference();

    if (replay) {
        const entrance = shell.querySelector('.rupture-entry');
        replay.addEventListener('click', () => {
            if (reduced.matches) return;
            settle();
            // Resolve the resting style so a replay during an active entrance restarts its CSS animations.
            if (getComputedStyle(entrance).display === 'none') shell.removeAttribute('data-motion-settled');
        });
    }

    if (pause) {
        const preference = 'nobody-lab-rupture-motion';
        const setPaused = paused => {
            shell.toggleAttribute('data-ambient-paused', paused);
            pause.setAttribute('aria-pressed', String(paused));
        };
        try { setPaused(localStorage.getItem(preference) === 'paused'); } catch { /* Storage is optional. */ }
        pause.addEventListener('click', () => {
            const paused = !shell.hasAttribute('data-ambient-paused');
            setPaused(paused);
            try { localStorage.setItem(preference, paused ? 'paused' : 'playing'); } catch { /* Still pauses locally. */ }
        });

        if ('IntersectionObserver' in window) {
            const scene = shell.querySelector('[data-rupture-scene]');
            const footer = shell.querySelector('.rupture-footer');
            const observation = new IntersectionObserver(entries => {
                for (const entry of entries) {
                    const attribute = entry.target === footer ? 'data-footer-outside' : 'data-ambient-outside';
                    shell.toggleAttribute(attribute, !entry.isIntersecting);
                }
            });
            observation.observe(scene);
            observation.observe(footer);
        }
    }
    shell.setAttribute('data-motion-ready', '');
}

export function initialize(root) {
    initializeSite(root);
    initializeMotion(root.querySelector('.rupture-shell'));
    initializeTabIdentity();
    const outline = root.querySelector('[data-reading-outline]');
    if (!outline) return;
    const wide = matchMedia('(min-width: 1000px)');
    if (wide.matches) outline.open = true;
    outline.setAttribute('data-contents-interactive', '');
    outline.querySelector('summary').addEventListener('click', () => {
        outline.setAttribute('data-manual-disclosure', '');
    }, { once: true });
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
