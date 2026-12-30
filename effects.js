// Textured versions of a gradient, painted on a canvas. Each effect mostly decides where
// along the gradient (t, 0 top to 1 bottom) a given pixel reads its colour.
const EFFECTS = ['Clean', 'Grain', 'Dither', 'Halftone', 'Smoke', 'Ribbed glass', 'Silk', 'Pixel', 'Liquid metal', 'Thread',
    'Reeded', 'Frosted', 'Hammered', 'Glass block', 'Prism', 'Fish scale', 'Bullseye', 'Wave', 'Rain', 'Crackle'];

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
// irregular cells: offset to the nearest cell centre, distance to the cell's edge, random value of the cell
function cells(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    let near = 9, dx, dy, id, edge = 9;
    const centres = [];
    for (let b = j - 1; b <= j + 1; b++) {
        for (let a = i - 1; a <= i + 1; a++) {
            const u = x - a - hash(a, b), v = y - b - hash(b + 57, a), d = Math.hypot(u, v);
            centres.push([u, v, d]);
            if (d < near) {
                near = d; dx = u; dy = v; id = hash(a + 31, b + 17);
            }
        }
    }
    for (const [u, v, d] of centres) {
        if (d > near) edge = Math.min(edge, (d * d - near * near) / 2 / Math.hypot(u - dx, v - dy));
    }
    return { dx, dy, edge, id };
}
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
        // glass: the slope of the surface bends where the colour is read, and is lit from the top left
        'Reeded': (x, y) => {
            const f = (x % 16) / 8 - 1;
            return [at(y / h + f * Math.abs(f) * 0.2 + Math.sin(x / 60 + seed) * 0.08), -f * 30 + 60 * Math.exp(-(((f + 0.55) / 0.13) ** 2))];
        },
        'Frosted': (x, y, px, py) => {
            const blur = fbm(x / 5 + seed, y / 5) - 0.5, g = hash(px + seed, py) - 0.5;
            return [at(y / h + blur * 0.16 + g * 0.2 + (noise(x / 60 + seed, y / 60) - 0.5) * 0.25), 12 + blur * 46 + g * 44];
        },
        'Hammered': (x, y) => {
            const { dx, dy, edge } = cells(x / 17 + seed, y / 17);
            return [at(y / h + dy * 0.24), -(dx + dy) * 58 + 95 * Math.exp(-((dx + 0.25) ** 2 + (dy + 0.25) ** 2) * 45) - 26 * Math.exp(-edge * 28)];
        },
        'Glass block': (x, y) => {
            const size = 29, u = (x % size) / size * 2 - 1, v = (y % size) / size * 2 - 1;
            const rim = Math.max(Math.abs(u), Math.abs(v));
            if (rim > 0.93) return [at(y / h), -48];
            const bevel = rim > 0.7 ? (Math.abs(u) > Math.abs(v) ? -Math.sign(u) : -Math.sign(v)) * 40 : 0;
            return [at(y / h - v * 0.13), bevel + (bevel ? 0 : 16 - (u + v) * 16)];
        },
        'Prism': (x, y) => {
            const a = x / 26 + y / 38, b = x / 26 - y / 38;
            const u = a - Math.floor(a) - 0.5, v = b - Math.floor(b) - 0.5;
            const right = u + v > 0, low = u - v > 0; // which of the diamond's four facets
            const ridge = Math.min(Math.abs(u + v), Math.abs(u - v)) < 0.035 ? 26 : 0;
            return [at(y / h + (low ? 0.09 : -0.09) + (right ? 0.05 : -0.05)), (right ? -20 : 18) + (low ? -20 : 18) + ridge];
        },
        'Fish scale': (x, y) => {
            const r = 15;
            let row = Math.floor(y / r), u, v, d;
            const from = () => {
                const shift = row % 2 ? r : 0;
                u = (((x + shift) % (2 * r)) - r) / r;
                v = y / r - row;
                d = Math.hypot(u, v);
            };
            from();
            if (d > 1) { row++; from(); } // outside this scale: the one below shows
            const under = v < 0 ? -34 * (1 + v) : 0;
            return [at((row * r) / h + v * 0.1), under - u * 16 + (d > 0.88 && v >= 0 ? 44 : 0) + (v >= 0 ? 10 - v * 22 : 0)];
        },
        'Bullseye': (x, y) => {
            const u = x - w / 2, v = y - h / 2, d = Math.hypot(u, v) || 1;
            const slope = Math.sin(d / 17 * 2 * Math.PI), facing = -(u + v) / d / Math.SQRT2;
            return [at(y / h + slope * 0.07 * v / d + 0.05 * slope), slope * facing * 62 + slope * 10];
        },
        'Wave': (x, y) => {
            const phase = (x + Math.sin(y / 27 + seed) * 9) / 19 * 2 * Math.PI, slope = Math.sin(phase);
            return [at(y / h + slope * 0.09), slope * 36 + 60 * Math.max(0, Math.sin(phase - 0.4)) ** 14];
        },
        'Rain': (x, y, px, py) => {
            const mist = [at(y / h + (fbm(x / 40 + seed, y / 40) - 0.5) * 0.2), (hash(px, py) - 0.5) * 12 - 8];
            for (const [size, tall, chance] of [[17, 74, 0.75], [8, 13, 0.6]]) {
                const col = Math.floor(x / size), slide = y + hash(col + seed, size) * tall, row = Math.floor(slide / tall);
                const r1 = hash(col + seed, row + size), r2 = hash(row + size, col + seed);
                if (r1 > chance) continue;
                const r = size * (0.2 + r2 * 0.2);
                const u = (x - (col + 0.5) * size) / r, v = (slide - (row + 1) * tall + r * 1.5) / (r * 1.25);
                const d = Math.hypot(u, v);
                if (d < 1) return [at(y / h - v * 0.3), (u + v) * 26 - d ** 6 * 34 + 150 * Math.exp(-((u + 0.35) ** 2 + (v + 0.4) ** 2) * 22)];
                // the wet trail a big drop leaves above itself
                if (size > 8 && v < 0 && Math.abs(u) < 0.5) return [at(y / h + u * 0.2), (1 - 4 * u * u) * 34 * (slide / tall - row)];
            }
            return mist;
        },
        'Crackle': (x, y) => {
            const wx = x / 30 + seed + noise(x / 9, y / 9) * 0.18, wy = y / 30 + noise(y / 9, x / 9 + 40) * 0.18;
            const { dx, dy, edge, id } = cells(wx, wy);
            return [at(y / h + (id - 0.5) * 0.24 + dy * 0.05), (id - 0.5) * 24 - dx * 18 + (edge < 0.022 ? 105 : edge < 0.06 ? -34 : 0)];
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
