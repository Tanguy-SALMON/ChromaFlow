// keyboard shortcuts and the help box that lists those working on this page (dither theme only)
{
if (window.RT) {
    const file = location.pathname.split('/').pop() || 'index.html';
    const $ = (s) => document.querySelector(s);
    const step = (dir) => {
        const all = [...document.querySelectorAll('.gradient-card, .color-card')].filter((x) => x.getClientRects().length);
        if (!all.length) return;
        const at = all.indexOf(document.activeElement);
        const next = all[at < 0 ? 0 : (at + dir + all.length) % all.length];
        next.tabIndex = next.tabIndex < 0 ? 0 : next.tabIndex;
        next.focus();
        next.scrollIntoView({ block: 'nearest' });
    };
    let effect = -1;
    const nextEffect = () => {
        const all = [...document.querySelectorAll('#effectGrid button')];
        if (!all.length) return;
        const on = all.findIndex((b) => b.matches('[aria-pressed=true], [aria-current=true], .active, .selected'));
        effect = ((on < 0 ? effect : on) + 1) % all.length;
        all[effect].click();
    };
    const go = (url) => () => { location.href = url; };

    // [key, label, works here?, action]; checked at each press since pages build their DOM late
    const KEYS = [
        ['j k', 'next / previous card', () => $('.gradient-card, .color-card')],
        ['n', 'new palette', () => $('#generateMore'), () => $('#generateMore').click()],
        ['e', 'next effect', () => $('#effectGrid button'), nextEffect],
        ['b', 'base colour', () => $('#picker'), () => $('#picker').showPopover()],
        ['m', '3-colour mode', () => true, () => {
            if (file !== 'index.html') location.href = 'index.html#three';
            else location.hash = location.hash === '#three' ? '' : '#three';
        }],
        ['s', 'saved', () => true, go('index.html#saved')],
        ['d', 'paletter', () => file !== 'paletter.html', go('paletter.html')],
        ['h', 'home', () => file !== 'index.html' || location.hash, go('index.html')],
        ['/', 'search', () => $('#rt-q'), () => $('#rt-q').focus()],
        ['?', 'hide this help', () => true],
    ];

    const panel = document.createElement('aside');
    panel.className = 'rt-keys';
    panel.setAttribute('aria-label', 'Keyboard shortcuts');
    let open = false; // folded by default: the full list covers the cards
    try { open = localStorage.getItem('rt.keys') === 'open'; } catch { /* this page only */ }
    let awake = true, idle; // folds away after 10 s without a key
    const show = () => {
        const full = open && awake;
        const rows = full ? KEYS.filter((k) => k[2]()) : [['?', 'keyboard help']];
        panel.replaceChildren(...rows.map(([key, what]) => {
            const row = document.createElement('div'), kbd = document.createElement('kbd');
            kbd.textContent = key;
            row.append(kbd, what);
            return row;
        }));
        panel.classList.toggle('closed', !full);
    };
    const wake = () => {
        clearTimeout(idle);
        awake = true;
        idle = setTimeout(() => { awake = false; show(); }, 10000);
    };

    addEventListener('keydown', (e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.target.closest?.('input, textarea, select, [contenteditable]') || $('dialog[open], :popover-open')) return;
        const folded = !awake;
        wake();
        const key = e.key;
        if (key === '?') {
            open = folded ? true : !open;
            try { localStorage.setItem('rt.keys', open ? 'open' : 'closed'); } catch { /* this page only */ }
        } else if (key === 'j' || key === 'k') {
            step(key === 'j' ? 1 : -1);
        } else {
            const hit = KEYS.find((k) => k[0] === key && k[3] && (key === 'h' || k[2]()));
            if (hit) { e.preventDefault(); hit[3](); }
        }
        show();
    });
    addEventListener('hashchange', show);
    addEventListener('load', show);
    document.body.append(panel);
    wake();
    show();
}
}
