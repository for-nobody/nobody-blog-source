import { initializeSite } from '../core/site.js';
import { initializeMotion } from './motion.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initialize(root) {
    const icons = document.createElement('link');
    icons.rel = 'stylesheet';
    icons.media = 'print';
    icons.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css';
    icons.addEventListener('load', () => { icons.media = 'all'; }, { once: true });
    document.head.append(icons);

    const overlay = root.querySelector('#circleRevealOverlay');
    let revealing = false;
    initializeSite(root, {
        reveal(button, show) {
            if (!overlay || reducedMotion.matches || document.hidden) {
                show();
                return;
            }
            if (revealing) return;
            revealing = true;
            const { left, top, width, height } = button.getBoundingClientRect();
            overlay.style.left = left + width / 2 + 'px';
            overlay.style.top = top + height / 2 + 'px';
            overlay.classList.add('expanding');
            setTimeout(() => {
                show();
                overlay.classList.replace('expanding', 'collapsing');
                setTimeout(() => {
                    overlay.classList.remove('collapsing');
                    revealing = false;
                }, 350);
            }, 250);
        }
    });
    initializeDecorations(root);
    initializeMotion(root);
}

function initializeDecorations(root) {
    if (reducedMotion.matches) return;
    const particles = root.querySelector('[data-particles]');
    const count = window.matchMedia('(max-width: 768px)').matches ? 40 : 80;
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < count; index++) {
        const particle = document.createElement('div');
        particle.className = 'star-particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.setProperty('--dur', (2 + Math.random() * 6) + 's');
        particle.style.setProperty('--delay', Math.random() * 5 + 's');
        fragment.append(particle);
    }
    particles.append(fragment);

    const counter = root.querySelector('.stat-num-glitch[data-target]');
    const total = Number(counter?.dataset.target);
    if (!total || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        function animate(now) {
            const progress = reducedMotion.matches ? 1 : Math.min(1, (now - start) / 600);
            counter.textContent = Math.floor(total * progress);
            if (progress < 1) requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
    });
    observer.observe(counter);
}
