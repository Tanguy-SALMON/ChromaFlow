// Dither theme: card tooltip and rise-in animation.
{
    if (window.RT) {
        const el = (tag, props, ...kids) => {
            const node = Object.assign(document.createElement(tag), props);
            node.append(...kids);
            return node;
        };
        const tip = el('div', { className: 'rt-tip', hidden: true });
        tip.setAttribute('role', 'tooltip');
        document.body.append(tip);
        let current = null;

        const hide = () => { current = null; tip.hidden = true; };

        const fill = card => {
            const colors = (card.dataset.colors || '').split(',').filter(Boolean);
            const rows = typeof gradientFacts === 'function' && colors.length > 1 ? gradientFacts(colors) : [];
            const dl = el('dl', {});
            for (const [name, value] of rows) {
                if (['Harmony', 'Temperature', 'Lightness'].includes(name) && !String(value).includes('#')) {
                    dl.append(el('dt', { textContent: name }), el('dd', { textContent: value }));
                }
            }
            const bars = el('div', { className: 'rt-bars' }, ...colors.map(color => {
                const bar = el('div', {});
                bar.style.background = color;
                return bar;
            }));
            const name = card.dataset.name || '';
            tip.replaceChildren(el('h3', { textContent: name.includes('#') ? '' : name }), bars, dl);
        };

        const place = (x, y) => {
            const gap = 16;
            const left = x + gap + tip.offsetWidth > innerWidth ? x - gap - tip.offsetWidth : x + gap;
            const top = y + gap + tip.offsetHeight > innerHeight ? y - gap - tip.offsetHeight : y + gap;
            tip.style.left = `${Math.max(0, left)}px`;
            tip.style.top = `${Math.max(0, top)}px`;
        };

        // the native tooltip would show on top of ours
        const untitle = card => {
            if (!card.title) return;
            card.dataset.name = card.title;
            if (!card.hasAttribute('aria-label')) card.setAttribute('aria-label', card.title);
            card.removeAttribute('title');
        };

        const show = (card, x, y) => {
            if (document.querySelector('dialog[open]')) return hide();
            untitle(card);
            if (card !== current) {
                current = card;
                fill(card);
                tip.hidden = false;
            }
            place(x, y);
        };

        const cardOf = e => e.target.closest?.('.gradient-card');
        document.addEventListener('mousemove', e => {
            const card = cardOf(e);
            if (card) show(card, e.clientX, e.clientY);
            else hide();
        });
        document.addEventListener('focusin', e => {
            const card = cardOf(e);
            // focus left by a click must not reopen the tip
            if (!card || !e.target.matches(':focus-visible')) return hide();
            const box = card.getBoundingClientRect();
            show(card, box.right, box.top);
        });
        document.addEventListener('focusout', hide);
        document.addEventListener('mouseleave', hide);
        document.addEventListener('click', hide, true);
        document.addEventListener('scroll', hide, true);

        const RISE = '.gradient-card, .hue-section, .card';
        const risen = new WeakSet();
        const rise = root => {
            const found = [...root.querySelectorAll(RISE)];
            if (root.matches(RISE)) found.unshift(root);
            let i = 0;
            for (const node of found) {
                if (node.matches('.gradient-card')) untitle(node);
                if (risen.has(node)) continue;
                risen.add(node);
                // shortcut: delay capped at 1s so long lists do not stay invisible
                node.style.setProperty('--d', `${Math.min(i++ * 40, 1000)}ms`);
                node.classList.add('rt-rise');
                node.addEventListener('animationend', function done(e) {
                    if (e.target !== node) return;
                    node.classList.remove('rt-rise');
                    node.removeEventListener('animationend', done);
                });
            }
        };
        rise(document.body);
        new MutationObserver(records => {
            for (const record of records) {
                for (const node of record.addedNodes) if (node.nodeType === 1) rise(node);
            }
            if (current && !current.isConnected) hide();
        }).observe(document.body, { childList: true, subtree: true });
    }
}
