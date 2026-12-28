// Saved gradients live in this browser only: [["#rrggbb", "#rrggbb"], ...]
const SAVED_KEY = 'chromaflow.saved';

function loadSaved() {
    try {
        const list = JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
        // stored values end up in CSS, so keep only well-formed pairs
        return list.filter(g => Array.isArray(g) && g.length === 2 && g.every(c => /^#[0-9a-f]{6}$/i.test(c)));
    } catch {
        return [];
    }
}

const isSaved = (a, b) => loadSaved().some(g => g[0] === a && g[1] === b);

// Adds the gradient, or removes it if already there. Returns the new state.
function toggleSaved(a, b) {
    const list = loadSaved();
    const i = list.findIndex(g => g[0] === a && g[1] === b);
    if (i < 0) list.unshift([a, b]); else list.splice(i, 1);
    try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(list));
    } catch {
        alert('This browser refused to save (storage full or blocked).');
        return i >= 0;
    }
    return i < 0;
}
