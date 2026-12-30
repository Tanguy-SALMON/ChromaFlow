// Theme switch shared by every page. The dither theme itself lives in the other files of retro/.
window.RT = document.documentElement.dataset.style === 'dither';
{
    // the links between pages do not carry ?theme=, so a theme asked for in the address is remembered
    const asked = new URLSearchParams(location.search).get('theme');
    if (asked === 'dither' || asked === 'classic') try { localStorage.setItem('chromaflow.theme', asked); } catch { /* this page only */ }
    // square logo, in the header and the tab
    if (RT) for (const e of document.querySelectorAll('img.mark, link[rel="icon"]')) e[e.tagName === 'IMG' ? 'src' : 'href'] = 'logo-square.svg';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn rt-switch';
    b.textContent = `Theme: ${RT ? 'Dither' : 'Classic'}`;
    b.addEventListener('click', () => {
        try { localStorage.setItem('chromaflow.theme', RT ? 'classic' : 'dither'); } catch { /* this page only */ }
        const query = new URLSearchParams(location.search);
        query.set('theme', RT ? 'classic' : 'dither');
        location.search = query;
    });
    document.querySelector('.header').append(b);
}
