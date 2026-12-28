// Textured versions of a gradient, painted on a canvas. Each effect mostly decides where
// along the gradient (t, 0 top to 1 bottom) a given pixel reads its colour.
const EFFECTS = ['Clean', 'Grain', 'Dither', 'Halftone', 'Smoke', 'Ribbed glass', 'Silk', 'Pixel', 'Liquid metal', 'Thread'];

const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
};
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
    const bottom = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
    return top + (bottom - top) * v;
}
const fbm = (x, y) => (noise(x, y) * 4 + noise(x * 2, y * 2) * 2 + noise(x * 4, y * 4)) / 7;
const clamp = t => Math.min(1, Math.max(0, t));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// w and h are in CSS pixels; scale is the number of canvas pixels per CSS pixel
function paintEffect(colors, effect, w, h, scale) {
    const stops = colors.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    const last = stops.length - 1;
    const at = t => {
        const p = clamp(t) * last, i = Math.min(last - 1, Math.floor(p)), f = p - i;
        return stops[i].map((v, k) => v + (stops[i + 1][k] - v) * f);
    };
    // between two stops, choose one of them (dither and halftone never blend)
    const pick = (t, threshold) => {
        const p = clamp(t) * last, i = Math.min(last - 1, Math.floor(p));
        return stops[p - i > threshold ? i + 1 : i];
    };
    const seed = hash(stops[0][0] + stops[0][2], stops[last][1] + 1) * 100;

    const pixel = {
        'Clean': (x, y) => [at(y / h)],
        'Grain': (x, y, px, py) => {
            const g = hash(px + seed, py);
            return [at(y / h + (g - 0.5) * 0.22), (hash(py, px + seed) - 0.5) * 44];
        },
        'Dither': (x, y) => [pick(y / h, (BAYER[(Math.floor(y / 3) % 4) * 4 + Math.floor(x / 3) % 4] + 0.5) / 16)],
        'Halftone': (x, y) => {
            const cell = 7, u = (x + y) / Math.SQRT2, v = (y - x) / Math.SQRT2;
            const d = Math.hypot(u - (Math.floor(u / cell) + 0.5) * cell, v - (Math.floor(v / cell) + 0.5) * cell) / cell;
            return [pick(y / h, 1 - d * d * 2)];
        },
        'Smoke': (x, y) => {
            const n = fbm(x / 34 + seed, y / 34), m = fbm(x / 17 + n * 3, y / 17 + seed);
            return [at(y / h + (m - 0.5) * 0.9), (n - 0.5) * 70];
        },
        'Ribbed glass': (x, y) => {
            const f = (x % 13) / 13;
            return [at(y / h + (f - 0.5) * 0.28), f < 0.09 ? 46 : f > 0.86 ? -34 : 0];
        },
        'Silk': (x, y) => {
            const wave = Math.sin(x / 31 + y / 53 + seed + 3 * fbm(x / 80 + seed, y / 80));
            return [at(y / h + wave * 0.17), Math.pow(Math.abs(Math.sin(wave * 3 + y / 24)), 6) * 56 - 14];
        },
        'Pixel': (x, y) => {
            const cx = Math.floor(x / 9), cy = Math.floor(y / 9);
            return [at((cy * 9 + 4) / h + (hash(cx + seed, cy) - 0.5) * 0.12)];
        },
        'Liquid metal': (x, y) => {
            const bend = fbm(x / 58 + seed, y / 58) * 4.5 + y / h * 1.6 + x / 190;
            const t = Math.abs((bend % 2) - 1); // ping-pong: the gradient repeats as bands
            return [at(t), Math.pow(1 - Math.abs(Math.sin(bend * Math.PI)), 5) * 190 - 26];
        },
        'Thread': (x, y) => {
            const line = (y + Math.sin(x / 22 + seed + y / 70) * 9) / 3.2;
            const on = line - Math.floor(line) < 0.5;
            return [at(y / h + Math.sin(x / 45 + seed) * 0.08), on ? 34 : -46];
        },
    }[effect];

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const context = canvas.getContext('2d');
    const image = context.createImageData(canvas.width, canvas.height);
    for (let py = 0, o = 0; py < canvas.height; py++) {
        for (let px = 0; px < canvas.width; px++, o += 4) {
            const [rgb, light = 0] = pixel(px / scale, py / scale, px, py);
            image.data[o] = rgb[0] + light;
            image.data[o + 1] = rgb[1] + light;
            image.data[o + 2] = rgb[2] + light;
            image.data[o + 3] = 255;
        }
    }
    context.putImageData(image, 0, 0);
    return canvas;
}

let effect = (() => {
    try {
        const saved = localStorage.getItem('chromaflow.effect');
        return EFFECTS.includes(saved) ? saved : 'Clean';
    } catch {
        return 'Clean';
    }
})();

// textures are painted only when their element comes near the screen
const painter = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting || !target.clientWidth) return;
    painter.unobserve(target);
    const canvas = paintEffect(target.dataset.colors.split(','), effect, target.clientWidth, target.clientHeight, Math.min(2, devicePixelRatio));
    target.style.backgroundImage = `url(${canvas.toDataURL()})`;
}), { rootMargin: '200px' });

function applyEffect(node, colors) {
    node.dataset.colors = colors.join();
    node.dataset.textured = effect !== 'Clean';
    node.style.backgroundImage = `linear-gradient(to bottom, ${colors.join(', ')})`;
    node.style.backgroundSize = '100% 100%';
    painter.unobserve(node);
    if (effect !== 'Clean') painter.observe(node);
}

function setEffect(name) {
    effect = name;
    try {
        localStorage.setItem('chromaflow.effect', name);
    } catch { /* storage blocked: the choice just lasts until reload */ }
    document.querySelectorAll('[data-colors]').forEach(node => applyEffect(node, node.dataset.colors.split(',')));
}
