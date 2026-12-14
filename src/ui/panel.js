import { sections } from '../content/resume.js';

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function createPanel() {
  const panel = document.querySelector('.panel');
  const body = panel.querySelector('.panel-body');
  const close = panel.querySelector('.panel-close');
  const tooltip = document.querySelector('.tooltip');
  let lastPointer = { x: -999, y: -999 };

  function render(key) {
    const s = sections[key];
    if (!s) return '';
    const items = s.items
      .map((it) => {
        const heading = it.heading
          ? it.link
            ? `<h3><a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.heading)}</a></h3>`
            : `<h3>${esc(it.heading)}</h3>`
          : '';
        const meta = it.meta ? `<p class="meta">${esc(it.meta)}</p>` : '';
        const bullets = it.bullets ? `<ul>${it.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : '';
        return `<section>${heading}${meta}${bullets}</section>`;
      })
      .join('');
    return `<p class="eyebrow">${esc(s.object)}</p><h2>${esc(s.title)}</h2><p class="subtitle">${esc(s.subtitle)}</p>${items}`;
  }

  function hide() {
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
  }

  close.addEventListener('click', hide);
  window.addEventListener('keydown', (e) => e.key === 'Escape' && hide());

  return {
    open(key) {
      body.innerHTML = render(key);
      panel.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
    },
    hide,
    get isOpen() {
      return panel.classList.contains('open');
    },
    tooltip(key, e) {
      if (e) lastPointer = { x: e.clientX, y: e.clientY };
      if (!key || this.isOpen) {
        tooltip.classList.remove('show');
        return;
      }
      tooltip.textContent = `${sections[key].object} · ${sections[key].title}`;
      tooltip.classList.add('show');
      tooltip.style.transform = `translate(${lastPointer.x + 16}px, ${lastPointer.y + 16}px)`;
    },
  };
}
