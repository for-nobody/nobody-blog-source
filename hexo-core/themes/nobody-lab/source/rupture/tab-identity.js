const titles = {
    ACTIVE: 'nobody-lab',
    HIDDEN: 'ERR_000 // NO OBSERVER',
    RETURNING: 'OBSERVER DETECTED'
};
const returnDelay = 3000;
const initialized = new WeakSet();

export function initializeTabIdentity(doc = document) {
    if (initialized.has(doc)) return;
    initialized.add(doc);

    const view = doc.defaultView;
    let state;
    let deadline;
    let timer;
    let generation = 0;
    let suspended = false;

    function enter(next) {
        state = next;
        doc.title = titles[next];
    }

    function cancelRestore() {
        generation++;
        view.clearTimeout(timer);
        timer = undefined;
    }

    function restoreAfter(delay) {
        const expected = ++generation;
        timer = view.setTimeout(() => {
            if (expected !== generation || suspended || state !== 'RETURNING' || doc.visibilityState !== 'visible') return;
            timer = undefined;
            enter('ACTIVE');
        }, delay);
    }

    function sync() {
        if (doc.visibilityState === 'hidden') {
            if (state === 'HIDDEN') return;
            cancelRestore();
            enter('HIDDEN');
        } else if (!suspended && doc.visibilityState === 'visible') {
            if (state === 'HIDDEN') {
                deadline = view.performance.now() + returnDelay;
                enter('RETURNING');
                restoreAfter(returnDelay);
            } else if (state === 'RETURNING' && timer === undefined) {
                const remaining = Math.ceil(deadline - view.performance.now());
                if (remaining > 0) restoreAfter(remaining);
                else enter('ACTIVE');
            } else if (!state) {
                enter('ACTIVE');
            }
        }
    }

    doc.addEventListener('visibilitychange', sync);
    view.addEventListener('pagehide', () => {
        suspended = true;
        cancelRestore();
        sync();
    });
    view.addEventListener('pageshow', () => {
        suspended = false;
        sync();
    });
    sync();
}
