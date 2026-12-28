// Swaps a button's label to "Copied" (or "Copy failed") for a moment; styles in fx.css.
function fxFlash(button, ok) {
    if (!button.classList.contains('fx-swap')) {
        const idle = document.createElement('span');
        idle.className = 'fx-lbl on';
        idle.append(...button.childNodes);
        const done = document.createElement('span');
        done.className = 'fx-lbl';
        button.append(idle, done);
        button.classList.add('fx-swap');
        void button.offsetWidth; // lay out first, so the first swap animates too
    }
    const [idle, done] = button.querySelectorAll('.fx-lbl');
    done.innerHTML = ok
        ? '<span class="fx-draw"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg></span>Copied'
        : 'Copy failed';
    const show = on => {
        button.classList.toggle('done', on && ok);
        done.classList.toggle('on', on);
        idle.classList.toggle('on', !on);
        done.setAttribute('aria-hidden', !on);
        idle.setAttribute('aria-hidden', on);
    };
    show(true);
    clearTimeout(button.fxTimer);
    button.fxTimer = setTimeout(() => show(false), 1500);
}
