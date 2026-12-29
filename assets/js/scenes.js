// Ambientes del catálogo: cada app tiene su mundo, su personaje y un teléfono con el juego real.
// Los clips (assets/video) solo se descargan cuando la app está a la vista.
import { ICONS } from './icons.js?v=10';

const GLOOPY = `<svg viewBox="4 6 112 102"><rect x="16" y="22" width="88" height="84" rx="26" fill="#c93f7e"/><rect x="16" y="16" width="88" height="82" rx="26" fill="#ff6fa8"/><rect x="30" y="25" width="36" height="9" rx="4.5" fill="#fff" opacity=".5"/><ellipse cx="31" cy="73" rx="6" ry="4" fill="#fff" opacity=".28"/><ellipse cx="89" cy="73" rx="6" ry="4" fill="#fff" opacity=".28"/><g class="w-eyes"><circle cx="44" cy="56" r="11" fill="#fff"/><circle cx="76" cy="56" r="11" fill="#fff"/><circle cx="46" cy="59" r="6" fill="#2a1440"/><circle cx="78" cy="59" r="6" fill="#2a1440"/><circle cx="48" cy="56" r="2" fill="#fff"/><circle cx="80" cy="56" r="2" fill="#fff"/></g><path d="M50 74Q60 84 70 74" stroke="#2a1440" stroke-width="4.5" fill="none" stroke-linecap="round"/></svg>`;
const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 27 : 46, a = -Math.PI / 2 + i * Math.PI / 5; return `${(50 + r * Math.cos(a)).toFixed(1)},${(54 + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
const CHISPI = `<svg viewBox="0 2 100 100"><polygon points="${star}" fill="#ffd23f" stroke="#ffb400" stroke-width="6" stroke-linejoin="round"/><g class="w-eyes"><circle cx="40" cy="52" r="5" fill="#2b2350"/><circle cx="60" cy="52" r="5" fill="#2b2350"/><circle cx="41.5" cy="50.5" r="1.6" fill="#fff"/><circle cx="61.5" cy="50.5" r="1.6" fill="#fff"/></g><path d="M42 63Q50 72 58 63" fill="none" stroke="#2b2350" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="62" r="4.5" fill="#ff8fb0" opacity=".6"/><circle cx="68" cy="62" r="4.5" fill="#ff8fb0" opacity=".6"/></svg>`;

const COL = { b: ['#4b97ff', '#2f6fd0'], y: ['#ffd23f', '#d9a400'], g: ['#62d856', '#3fa53a'], t: ['#25d0c0', '#159c90'], o: ['#ff9a3c', '#d9701a'], v: ['#a66bff', '#7a3fd4'], p: ['#ff6fa8', '#c93f7e'] };
const block = (x, y, c) => `<g transform="translate(${x * 60} ${y * 60})"><rect x="2" y="7" width="56" height="53" rx="14" fill="${COL[c][1]}"/><rect x="2" y="1" width="56" height="53" rx="14" fill="${COL[c][0]}"/><rect x="11" y="8" width="22" height="6" rx="3" fill="#fff" opacity=".45"/><circle cx="21" cy="29" r="6.5" fill="#fff"/><circle cx="39" cy="29" r="6.5" fill="#fff"/><circle cx="22.5" cy="31" r="3.6" fill="#2a1440"/><circle cx="40.5" cy="31" r="3.6" fill="#2a1440"/></g>`;
const piece = (cls, w, h, cells) => `<svg class="fall ${cls}" viewBox="0 0 ${w * 60} ${h * 60 + 2}">${cells.map(c => block(...c)).join('')}</svg>`;
// La pila del fondo encaja como en el juego: 14 columnas, alturas distintas
const pile = () => { const hs = [3, 2, 2, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2], cs = 'vbytgopbvtyogp'; let s = ''; hs.forEach((h, x) => { for (let y = 0; y < h; y++) s += block(x, 2 - y, cs[(x * 5 + y * 3) % 14]); }); return `<svg class="pile" viewBox="0 0 840 180" preserveAspectRatio="xMidYMax slice">${s}</svg>`; };

const BACK = {
  'gloopy': () => pile()
    + piece('f1', 2, 2, [[0, 0, 'y'], [1, 0, 'y'], [0, 1, 'y'], [1, 1, 'y']])
    + piece('f2', 3, 2, [[0, 0, 'b'], [0, 1, 'b'], [1, 1, 'b'], [2, 1, 'b']])
    + piece('f3', 1, 3, [[0, 0, 't'], [0, 1, 't'], [0, 2, 't']]),
  'mundo-chispa': () => `<svg class="rainbow" viewBox="0 0 400 200">${['#FF7A8A', '#FFB257', '#FFE066', '#7EDB8E', '#6FC3FF', '#B79BFF'].map((c, i) => `<path d="M${14 + i * 15} 200A${186 - i * 15} ${186 - i * 15} 0 0 1 ${386 - i * 15} 200" stroke="${c}"/>`).join('')}</svg>
    <svg class="cloud c1" viewBox="0 0 200 90"><path d="M30 84a28 28 0 0 1 2-56 44 44 0 0 1 82-8 34 34 0 0 1 54 24 21 21 0 0 1 0 40z"/></svg>
    <svg class="cloud c2" viewBox="0 0 200 90"><path d="M30 84a28 28 0 0 1 2-56 44 44 0 0 1 82-8 34 34 0 0 1 54 24 21 21 0 0 1 0 40z"/></svg>
    <svg class="hills" viewBox="0 0 1200 220" preserveAspectRatio="none"><path fill="#A9E59A" d="M0 120Q220 20 520 110T1200 60V220H0z"/><path fill="#7FD07E" d="M0 170Q300 90 640 165T1200 130V220H0z"/></svg>`,
  'glucodiario': () => `<svg class="ecg" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice"><path class="ecg__bg" d="M0 110H250l18-18 18 18h30l12 16 24-104 26 138 16-50h36l20-22 22 22H700l18-18 18 18h30l12 16 24-104 26 138 16-50h36l20-22 22 22H1200"/><path class="ecg__fg" pathLength="100" d="M0 110H250l18-18 18 18h30l12 16 24-104 26 138 16-50h36l20-22 22 22H700l18-18 18 18h30l12 16 24-104 26 138 16-50h36l20-22 22 22H1200"/></svg>`
};
const FRIEND = { 'gloopy': GLOOPY, 'mundo-chispa': CHISPI };

export const sceneBack = id => `<div class="world__back" aria-hidden="true">${(BACK[id] || (() => ''))()}</div>`;

export function phoneHTML(a, l, t, esc) {
  const base = `assets/video/${a.id}/${l}`;
  const screen = a.clips
    ? `<img src="${base}.webp" alt="" loading="lazy" width="384" height="${a.clipH}"><video muted playsinline preload="none" tabindex="-1"></video><video muted playsinline preload="none" tabindex="-1"></video>`
    : Array.from({ length: a.shots[l] }, (_, i) => `<img class="slide${i ? '' : ' is-on'}" src="assets/img/apps/${a.id}/${l}-${i + 1}.webp" alt="" loading="lazy" width="540" height="960">`).join('');
  return `<div class="phone" data-phone="${a.id}" data-base="${base}" data-n="${a.clips || 0}" style="--ph:${a.clips ? 384 / a.clipH : 438 / 800}">
    ${FRIEND[a.id] ? `<button class="friend" type="button" tabindex="-1" aria-hidden="true">${FRIEND[a.id]}</button>` : ''}
    <div class="phone__screen" role="img" aria-label="${esc(a.name)}">${screen}</div>
    <button class="phone__play" type="button" aria-label="${t('app.pause')}">${ICONS.pause}</button>
  </div>`;
}

// Un solo teléfono en movimiento por app visible; se detiene al salir de pantalla o con el botón
export function setupPhones(t, reduced) {
  setupPhones.io?.disconnect(); setupPhones.stop?.forEach(f => f());
  const stop = setupPhones.stop = [];
  const ctl = new Map();
  document.querySelectorAll('.phone').forEach(ph => {
    const btn = ph.querySelector('.phone__play'), n = Number(ph.dataset.n), vids = [...ph.querySelectorAll('video')], slides = [...ph.querySelectorAll('.slide')];
    let on = !reduced && !document.documentElement.classList.contains('lite'), seen = false, clip = 0, cur = 0, timer = 0, slide = 0;
    const label = () => { btn.innerHTML = on ? ICONS.pause : ICONS.play; btn.setAttribute('aria-label', t(on ? 'app.pause' : 'app.play')); };
    const load = (v, i) => { const src = `${ph.dataset.base}-${i % n + 1}.webm`; if (!v.src.endsWith(src)) v.src = src; };
    const play = () => {
      clearInterval(timer);
      if (!(on && seen)) { vids.forEach(v => v.pause()); return; }
      if (slides.length) { timer = setInterval(() => { slides[slide].classList.remove('is-on'); slide = (slide + 1) % slides.length; slides[slide].classList.add('is-on'); }, 3400); return; }
      const v = vids[cur]; load(v, clip);
      v.play().catch(e => { if (e.name === 'NotAllowedError') { on = false; label(); } });
    };
    vids.forEach((v, i) => {
      v.muted = true;
      v.addEventListener('playing', () => { v.classList.add('is-on'); vids[1 - i].classList.remove('is-on'); vids[1 - i].preload = 'auto'; load(vids[1 - i], clip + 1); });
      v.addEventListener('ended', () => { clip++; cur = 1 - cur; vids[cur].currentTime = 0; play(); });
    });
    btn.addEventListener('click', () => { on = !on; label(); play(); });
    const fr = ph.querySelector('.friend');
    fr?.addEventListener('click', () => { fr.classList.remove('is-acting'); void fr.offsetWidth; fr.classList.add('is-acting'); });
    label();
    ctl.set(ph, s => { if (s === seen) return; seen = s; play(); });
    stop.push(() => { on = false; clearInterval(timer); });
  });
  const io = setupPhones.io = new IntersectionObserver(es => es.forEach(e => ctl.get(e.target)?.(e.isIntersecting)), { threshold: .3 });
  ctl.forEach((_, ph) => io.observe(ph));
}
