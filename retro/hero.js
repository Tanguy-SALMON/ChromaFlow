// Dither theme: hero banner on .about#about, page footer, and the hiding header where the page has none.
{
if (window.RT) {
    const make = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const about = document.querySelector('.about#about');

    if (about) {
        about.classList.add('rt-hero');
        const paletter = /paletter/.test(location.pathname);
        about.prepend(make('p', 'rt-eyebrow', `ChromaFlow · ${paletter ? 'colour dictionary' : 'gradient generator'}`));
        const stats = make('dl', 'rt-stats');
        for (const [term, value] of [['Named colours', '2,429'], ['Effects', '20'], ['Gradients', '2 or 3 colours'], ['Price', 'Free, no sign-up']]) {
            const row = make('div');
            row.append(make('dt', '', term), make('dd', '', value));
            stats.append(row);
        }
        about.append(stats);

        const banner = make('canvas', 'rt-dither rt-in');
        const sparks = make('canvas', 'rt-sparkles');
        banner.setAttribute('aria-hidden', 'true');
        sparks.setAttribute('aria-hidden', 'true');
        about.prepend(banner);
        about.append(sparks);
        const bg = banner.getContext('2d');
        const sg = sparks.getContext('2d');
        const CELL = 3;

        const drawBanner = (t) => {
            const box = about.getBoundingClientRect();
            if (!box.width || !window.rtField || !window.rtBayer) return;
            const ox = Math.floor(box.left / CELL), oy = Math.floor(box.top / CELL);
            const w = Math.ceil(box.width / CELL) + 1, h = Math.ceil(box.height / CELL) + 1;
            if (banner.width !== w || banner.height !== h) { banner.width = w; banner.height = h; }
            Object.assign(banner.style, { width: `${w * CELL}px`, height: `${h * CELL}px`, left: `${ox * CELL - box.left}px`, top: `${oy * CELL - box.top}px` });
            const base = /^#?([0-9a-f]{6})$/i.exec(new URLSearchParams(location.search).get('base') || '');
            // fluo stops, all light enough for black text; a base colour is lightened to stay so
            const rgb = base && [0, 2, 4].map((i) => parseInt(base[1].slice(i, i + 2), 16));
            const stops = rgb
                ? [.75, .55, .45].map((m) => rgb.map((c) => c + (255 - c) * m))
                : [[255, 110, 199], [213, 140, 255], [0, 255, 240], [57, 255, 20]];
            const s = still ? 0 : t / 9000;
            const img = bg.createImageData(w, h);
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const X = x + ox, Y = y + oy, v = window.rtField(X, Y, s);
                const p = Math.min(Math.max(x / w, 0), .999) * (stops.length - 1), n = Math.floor(p);
                // dithered step between neighbouring stops, then pale dots following the field
                const c = stops[(p - n) * 16 > window.rtBayer(X, Y) ? n + 1 : n];
                const pale = v * v * 16 > window.rtBayer(X + 2, Y + 1) + 5 ? .55 : 0;
                const o = (y * w + x) * 4;
                for (let i = 0; i < 3; i++) img.data[o + i] = c[i] + (255 - c[i]) * pale;
                img.data[o + 3] = 255;
            }
            bg.putImageData(img, 0, 0);
        };

        let w = 0, h = 0, dots = [];
        const drawSparks = (t) => {
            sg.clearRect(0, 0, w, h);
            sg.fillStyle = '#fff';
            for (const d of dots) {
                sg.globalAlpha = .15 + .75 * Math.abs(Math.sin(t / d.p + d.o));
                sg.beginPath();
                sg.arc(d.x, ((d.y - t * d.v) % h + h) % h, d.r, 0, 7);
                sg.fill();
            }
        };
        new ResizeObserver(() => {
            w = about.clientWidth;
            h = about.clientHeight;
            const k = devicePixelRatio || 1;
            sparks.width = w * k;
            sparks.height = h * k;
            sg.setTransform(k, 0, 0, k, 0, 0);
            dots = Array.from({ length: Math.round(w * h / 2600) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .4 + Math.random() * .9, p: 500 + Math.random() * 1400, o: Math.random() * 7, v: .002 + Math.random() * .008 }));
            drawSparks(0);
            drawBanner(performance.now());
        }).observe(about);

        // rAF stops by itself in a hidden tab; a hidden section has no width
        let last = 0;
        const tick = (t) => {
            if (about.offsetWidth) {
                // under reduced motion the frame is frozen, but the accent still follows the address
                if (t - last > 110) { last = t; drawBanner(t); }
                if (!still) drawSparks(t);
            }
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        // keep the dots fixed to the viewport while the banner scrolls
        addEventListener('scroll', () => { if (about.offsetWidth) requestAnimationFrame(drawBanner); }, { passive: true });
    }

    const foot = make('footer', 'rt-foot');
    const column = (title, ...items) => {
        const col = make('div');
        col.append(make('h2', '', title), ...items);
        foot.append(col);
    };
    const link = (text, href) => {
        const a = make('a', '', text);
        a.href = href;
        return a;
    };
    const repo = 'https://github.com/Tanguy-SALMON/ChromaFlow';
    column('ChromaFlow', make('p', '', 'Gradients and named colours, in your browser.'), make('p', '', 'v2.0'));
    column('Explore', link('Gradients', 'index.html'), link('Three colours', 'index.html#three'), link('Saved', 'index.html#saved'), link('Colour dictionary', 'paletter.html'));
    column('Data', link('llms.txt', 'llms.txt'), link('Sitemap', 'sitemap.xml'));
    column('Project', link('GitHub', repo), link('License', `${repo}/blob/main/LICENSE`));
    document.body.append(foot);

    // index and paletter (the pages with .about) already hide their header on scroll
    const header = document.querySelector('.header');
    if (!about && header) {
        let lastY = scrollY;
        addEventListener('scroll', () => {
            const y = Math.max(scrollY, 0);
            header.classList.toggle('hide', y > lastY && y > 89);
            lastY = y;
        }, { passive: true });
    }
}
}
