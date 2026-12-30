// Animated ordered-dither page background, and the field shared with hero.js.
{
    if (window.RT) {
        const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], CELL = 3;
        const field = (x, y, s) => (Math.sin(x / 47 + s) + Math.sin(y / 31 - s * 1.3) + Math.sin((x + y) / 71 + s * .7)) / 6 + .5;
        const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
        const dark = matchMedia('(prefers-color-scheme: dark)');
        const cv = document.createElement('canvas');
        cv.className = 'rt-dither';
        cv.setAttribute('aria-hidden', 'true');
        document.body.prepend(cv);
        const g = cv.getContext('2d');
        const draw = (t) => {
            const s = t / 9000, w = Math.ceil(innerWidth / CELL), h = Math.ceil(innerHeight / CELL);
            if (!w || !h) return;
            if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
            cv.style.width = w * CELL + 'px';
            cv.style.height = h * CELL + 'px';
            const img = g.createImageData(w, h), rgba = dark.matches ? [255, 255, 255, 22] : [29, 29, 31, 24];
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const v = field(x, y, s);
                if (v * v * 16 > bayer(x, y) + 2) img.data.set(rgba, (y * w + x) * 4);
            }
            g.putImageData(img, 0, 0);
        };
        const redraw = () => draw(performance.now());
        let last = 0;
        const tick = (t) => {
            if (!document.hidden && t - last > 110) { last = t; draw(t); }
            requestAnimationFrame(tick);
        };
        redraw();
        addEventListener('resize', redraw);
        dark.addEventListener('change', redraw);
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(tick);
        window.rtField = field;
        window.rtBayer = bayer;
    }
}
