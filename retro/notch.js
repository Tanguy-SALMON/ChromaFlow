// Dither theme: floating bar (colour search, effect and view shortcuts) and nav hover cards.
(() => {
    if (!window.RT) return;
    const make = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    };
    const button = (cls, text, onClick) => {
        const b = make('button', cls, text);
        b.type = 'button';
        if (onClick) b.addEventListener('click', onClick);
        return b;
    };

    const bar = make('nav', 'rt-notch');
    bar.setAttribute('aria-label', 'Shortcuts');
    const goo = make('div', 'rt-goo');
    const q = make('input');
    Object.assign(q, { id: 'rt-q', type: 'search', placeholder: 'Find a colour', autocomplete: 'off', spellcheck: false });
    q.setAttribute('aria-label', 'Find a colour');
    const pop = make('div', 'rt-pop');
    pop.id = 'rt-pop';
    pop.hidden = true;
    let open = null, active = 0, effectButton = null;

    const close = () => {
        open = null;
        pop.hidden = true;
        q.setAttribute('aria-expanded', 'false');
        q.removeAttribute('aria-activedescendant');
        effectButton?.setAttribute('aria-expanded', 'false');
    };
    const show = (id, role, label, items) => {
        close();
        open = id;
        pop.setAttribute('role', role);
        pop.setAttribute('aria-label', label);
        pop.replaceChildren(...items);
        pop.hidden = false;
    };

    if (typeof colorsWithHex !== 'undefined') {
        for (const [k, v] of [['role', 'combobox'], ['aria-expanded', 'false'], ['aria-controls', 'rt-pop'], ['aria-autocomplete', 'list']]) q.setAttribute(k, v);
        goo.append(q);
        bar.append(goo);
        const options = () => [...pop.querySelectorAll('[role=option]')];
        const mark = () => options().forEach((o, i) => {
            o.classList.toggle('rt-act', i === active);
            o.setAttribute('aria-selected', String(i === active));
            if (i === active) q.setAttribute('aria-activedescendant', o.id);
        });
        const list = () => {
            const s = q.value.trim().toLowerCase();
            const hits = colorsWithHex.filter(c => c.name.toLowerCase().includes(s) || c.hex.toLowerCase().includes(s)).slice(0, 12);
            show('find', 'listbox', 'Colours', hits.length ? hits.map((c, i) => {
                const a = make('a'), square = make('i', 'rt-sw');
                a.href = 'index.html?base=' + c.hex.slice(1);
                a.id = 'rt-o-' + i;
                a.tabIndex = -1;
                a.setAttribute('role', 'option');
                square.style.background = c.hex;
                a.append(square, c.name);
                return a;
            }) : [make('span', 'rt-none', 'No colour by that name')]);
            q.setAttribute('aria-expanded', 'true');
            active = 0;
            mark();
        };
        q.addEventListener('focus', list);
        q.addEventListener('input', list);
        q.addEventListener('keydown', e => {
            const o = options();
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (open !== 'find') list();
                else if (o.length) {
                    active = (active + (e.key === 'ArrowDown' ? 1 : o.length - 1)) % o.length;
                    mark();
                }
            } else if (e.key === 'Enter' && open === 'find' && o[active]) {
                e.preventDefault();
                location.href = o[active].href;
            }
        });
    }

    if (document.getElementById('effects') && typeof EFFECTS !== 'undefined') {
        const name = make('b', null, effect);
        effectButton = button('rt-grp', 'Effect ', () => {
            if (open === 'effect') return close();
            show('effect', 'group', 'Effect', EFFECTS.map(option => {
                const b = button(null, option, () => {
                    document.querySelector(`#effectGrid button[value="${option}"]`)?.click();
                    name.textContent = effect;
                    for (const other of pop.children) other.setAttribute('aria-pressed', String(other === b));
                });
                b.setAttribute('aria-pressed', String(option === effect));
                return b;
            }));
            effectButton.setAttribute('aria-expanded', 'true');
        });
        effectButton.append(name);
        effectButton.setAttribute('aria-expanded', 'false');
        // the effect can also be changed from the classic picker
        document.getElementById('effects').addEventListener('click', () => { name.textContent = effect; });
        bar.append(effectButton);
    }

    if (document.getElementById('modeLink')) {
        const group = make('div', 'rt-colours');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', 'Colours');
        const two = button(null, '2', () => { location.hash = ''; });
        const three = button(null, '3', () => { location.hash = '#three'; });
        const mark = () => {
            two.setAttribute('aria-pressed', String(location.hash !== '#three' && location.hash !== '#saved'));
            three.setAttribute('aria-pressed', String(location.hash === '#three'));
        };
        addEventListener('hashchange', mark);
        mark();
        group.append(make('span', null, 'Colours'), two, three);
        bar.append(group);
    }

    const more = document.getElementById('generateMore');
    if (more) bar.append(button('rt-new', 'New palette', () => more.click()));
    const picker = document.getElementById('picker');
    // deferred: the click that opens the popover must not also light-dismiss it
    if (picker) bar.append(button('rt-base', 'Base', () => { close(); setTimeout(() => picker.togglePopover(true)); }));

    // objects.html has nothing to put in the bar
    if (bar.firstChild) {
        bar.append(pop);
        document.body.append(bar);
    }
    bar.addEventListener('focusout', e => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) close(); });
    addEventListener('pointerdown', e => { if (!bar.contains(e.target)) close(); });
    // keep focus in the field, or Safari closes the list before the click lands
    pop.addEventListener('mousedown', e => e.preventDefault());

    // nav hover cards: one card that glides under the hovered or focused header link
    const card = make('div', 'rt-navmenu');
    card.hidden = true;
    document.body.append(card);
    const MENUS = {
        '2 colours': 'Two-colour gradients, generated as you scroll',
        '3 colours': 'Gradients with a third colour',
        'Saved': 'Your saved gradients, kept in this browser',
        'Dictionary': 'Named colours and their hex codes',
        'GitHub': 'Source code, MIT licence',
    };
    let shut;
    const hide = () => { shut = setTimeout(() => { card.hidden = true; }, 180); };
    const reveal = a => {
        const title = a.textContent.trim();
        clearTimeout(shut);
        if (!MENUS[title]) { card.hidden = true; return; }
        const row = make('a');
        row.href = a.getAttribute('href');
        if (a.target) { row.target = a.target; row.rel = a.rel; }
        row.append(make('b', null, title), make('span', null, MENUS[title]));
        card.replaceChildren(row);
        card.hidden = false;
        const r = a.getBoundingClientRect(), w = card.offsetWidth;
        card.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
        card.style.top = r.bottom + 10 + 'px';
    };
    for (const a of document.querySelectorAll('.nav a')) {
        a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') reveal(a); });
        a.addEventListener('focus', () => reveal(a));
        a.addEventListener('pointerleave', hide);
        a.addEventListener('blur', hide);
    }
    card.addEventListener('pointerenter', () => clearTimeout(shut));
    card.addEventListener('pointerleave', hide);
    card.addEventListener('focusin', () => clearTimeout(shut));
    card.addEventListener('focusout', hide);
    addEventListener('scroll', () => { card.hidden = true; }, { passive: true });
    addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        card.hidden = true;
        if (open || document.activeElement === q) { q.value = ''; close(); q.blur(); }
    });
})();
