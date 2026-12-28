// "Save all as PDF": a lookbook of the saved gradients, printed by the browser.
// Uses the colour helpers of index.html's script, so it only runs from there.
const inkOn = hex => contrast(hex, '#ffffff') >= 3 ? '#ffffff' : '#1d1d1f';

// an element with a background colour and the ink that reads on it
function painted(node, hex) {
    node.style.background = hex;
    node.style.color = inkOn(hex);
    return node;
}

const art = (colors, w, h) => element('img', { src: paintEffect(colors, effect, w, h, 2).toDataURL(), alt: '' });
const span = (className, textContent) => element('span', { className, textContent });

function colourColumn(hex, label) {
    const { r, g, b } = hexToRgb(hex);
    const [h, s, l] = hexToBase(hex);
    const sample = (ink, name) => {
        const box = element('div', { className: 'sample' }, element('b', { textContent: 'Aa' }),
            span('', `${name} ${rating(contrast(hex, ink))}`));
        box.style.background = hex;
        box.style.color = ink;
        return box;
    };
    return element('div', { className: 'colour' },
        painted(element('div', { className: 'chip' }, span('label', label),
            element('strong', { textContent: findClosestColor(hex) }), span('hex', hex.toUpperCase())), hex),
        element('dl', {},
            element('dt', { textContent: 'RGB' }), element('dd', { textContent: `${r} ${g} ${b}` }),
            element('dt', { textContent: 'HSL' }), element('dd', { textContent: `${Math.round(h)}° ${Math.round(s * 100)}% ${Math.round(l * 100)}%` })),
        element('div', { className: 'samples' }, sample('#ffffff', 'White'), sample('#000000', 'Black')),
        element('h4', { textContent: 'Close named colours' }),
        element('ul', {}, ...nearestColors(hex, 3).map(color => {
            const dot = element('i');
            dot.style.background = color.hex;
            return element('li', {}, dot, span('', color.name), span('hex', color.hex.toUpperCase()));
        })));
}

function gradientPage(colors, index, total) {
    const names = colors.map(findClosestColor);
    const title = element('h2', {}, ...names.map((name, i) => span('', i ? `to ${name}` : name)));
    title.style.color = inkOn(colors.at(-1));
    const labels = colors.length === 2 ? ['Top', 'Bottom'] : ['Top', 'Middle', 'Bottom'];
    return element('article', {},
        element('div', { className: 'hero' }, art(colors, 794, 420),
            painted(span('folio', `ChromaFlow  ·  ${index + 1} / ${total}`), colors[0]), title),
        element('div', { className: 'body' },
            element('code', { textContent: `background: linear-gradient(to bottom, ${colors.join(', ')});` }),
            element('div', { className: 'columns' }, ...colors.map((hex, i) => colourColumn(hex, `${labels[i]} colour`))),
            element('div', { className: 'facts' }, ...gradientFacts(colors).map(([name, value]) =>
                element('div', {}, span('label', name), element('b', { textContent: value }))))));
}

function coverPage(all) {
    // shortcut: the cover shows the first 12 gradients, add cover pages if people save more
    const saved = all.slice(0, 12);
    // few gradients get big tiles, so the cover is always full
    const columns = saved.length <= 3 ? saved.length : saved.length === 4 ? 2 : saved.length <= 9 ? 3 : 4;
    return element('article', { className: 'cover' },
        element('header', {}, element('img', { src: 'logo.svg', alt: '' }), span('label', 'ChromaFlow'),
            element('h1', { textContent: 'My gradients' }),
            element('p', { textContent: `${all.length} saved · ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` })),
        element('div', { className: 'contents', style: `grid-template-columns: repeat(${columns}, 1fr)` }, ...saved.map((colors, i) => element('figure', {},
            art(colors, 180, 220),
            element('figcaption', {}, element('b', { textContent: `${i + 1}. ${findClosestColor(colors[0])}` }),
                span('', colors.join('  ').toUpperCase()))))));
}

function savePdf() {
    const saved = loadSaved();
    const report = document.getElementById('report');
    report.replaceChildren(coverPage(saved), ...saved.map((colors, i) => gradientPage(colors, i, saved.length)));
    Promise.all([...report.querySelectorAll('img')].map(img => img.decode().catch(() => {}))).then(() => print());
}
