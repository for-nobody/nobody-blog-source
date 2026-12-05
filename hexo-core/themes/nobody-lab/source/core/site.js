function initializeArchive(root) {
    const archive = root.querySelector('[data-article-archive]');
    if (!archive) return;
    const filters = archive.querySelector('[data-archive-filters]');
    const tree = archive.querySelector('[data-archive-tree]');
    if (!filters || !tree) return;

    const cards = [...archive.querySelectorAll('[data-archive-item]')];
    const empty = archive.querySelector('[data-filter-empty]');
    filters.addEventListener('click', event => {
        const button = event.target.closest('[data-filter]');
        if (!button) return;
        for (const filter of filters.querySelectorAll('[data-filter]')) {
            filter.setAttribute('aria-pressed', String(filter === button));
        }
        cards.forEach(card => {
            card.hidden = button.dataset.filter !== 'all' &&
                !card.dataset.category.split(' ').includes(button.dataset.filter);
        });
        empty.hidden = cards.some(card => !card.hidden);
    });
    filters.hidden = false;

    let active;
    let pinned = false;
    function open(category) {
        if (active) {
            active.button.setAttribute('aria-expanded', 'false');
            active.panel.hidden = true;
        }
        active = category;
        pinned = false;
        if (active) {
            active.button.setAttribute('aria-expanded', 'true');
            active.panel.hidden = false;
        }
    }

    for (const group of tree.querySelectorAll('[data-archive-branch]')) {
        const button = group.querySelector('[data-tree-toggle]');
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        const category = { button, panel };
        group.addEventListener('pointerenter', event => {
            if (event.pointerType === 'mouse' && !pinned && active !== category &&
                !active?.panel.contains(document.activeElement)) open(category);
        });
        group.addEventListener('pointerleave', () => {
            if (active === category && !pinned && !group.contains(document.activeElement)) open(null);
        });
        group.addEventListener('focusout', event => {
            if (active === category && !pinned && !group.contains(event.relatedTarget) && !group.matches(':hover')) open(null);
        });
        button.addEventListener('click', () => {
            if (active === category && pinned) open(null);
            else {
                if (active !== category) open(category);
                pinned = true;
            }
        });
    }
    tree.addEventListener('keydown', event => {
        if (event.key === 'Escape' && active) {
            event.preventDefault();
            active.button.focus();
            open(null);
        }
    });
    document.addEventListener('click', event => {
        if (active && !tree.contains(event.target)) open(null);
    });
    tree.hidden = false;
}

function initializeProjects(root, reveal) {
    const controls = root.querySelector('[data-project-controls]');
    if (!controls) return;
    const buttons = [...controls.querySelectorAll('[data-project-toggle]')];
    const panels = root.querySelectorAll('[data-project-panel]');
    const defaultPanel = root.querySelector('[data-project-default]');
    let current;

    function show(button) {
        const selectedId = button?.getAttribute('aria-controls') ?? defaultPanel.id;
        for (const panel of panels) {
            const selected = panel.id === selectedId;
            if (!selected && panel.contains(document.activeElement)) (button ?? current)?.focus();
            panel.inert = !selected;
            panel.setAttribute('aria-hidden', String(!selected));
        }
        for (const tag of buttons) tag.setAttribute('aria-pressed', String(tag === button));
        current = button;
    }

    for (const button of buttons) {
        button.disabled = false;
        button.addEventListener('click', () => {
            const next = current === button ? null : button;
            if (reveal) reveal(button, () => show(next));
            else show(next);
        });
    }
    show(null);
    defaultPanel.hidden = false;
    controls.hidden = false;
}

export function initializeSite(root, { reveal } = {}) {
    initializeArchive(root);
    initializeProjects(root, reveal);
    const progress = root.querySelector('[data-reading-progress]');
    if (progress) {
        function updateProgress() {
            const distance = document.documentElement.scrollHeight - window.innerHeight;
            const percent = distance > 0 ? Math.max(0, Math.min(100, window.scrollY / distance * 100)) : 0;
            progress.style.width = percent + '%';
        }
        window.addEventListener('scroll', updateProgress, { passive: true });
        window.addEventListener('resize', updateProgress);
        window.addEventListener('pageshow', updateProgress);
        updateProgress();
    }

    function syncVisibility() {
        document.documentElement.toggleAttribute('data-inactive', document.hidden);
    }
    document.addEventListener('visibilitychange', syncVisibility);
    syncVisibility();
}
