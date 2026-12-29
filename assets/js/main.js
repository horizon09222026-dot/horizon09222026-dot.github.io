import { STRINGS, LANGS } from './i18n.js?v=12';
import { CONFIG } from './config.js?v=3';
import { initDawn } from './dawn.js?v=12';
import { sceneBack, phoneHTML, setupPhones } from './scenes.js?v=12';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
};
const params = new URLSearchParams(location.search);

let lang = pickLang();
let apps = [];
const fromId = params.get('from');

// Idioma: ?lang= (lo mandan las apps), luego el elegido antes, luego el del teléfono; si no hay, inglés.
function norm(v) { return String(v || '').toLowerCase().slice(0, 2); }
function pickLang() {
  const q = norm(params.get('lang'));
  if (STRINGS[q]) return q;
  const saved = store.get('hd-lang');
  if (saved && STRINGS[saved]) return saved;
  for (const l of navigator.languages || [navigator.language]) if (STRINGS[norm(l)]) return norm(l);
  return 'en';
}
const t = (key, ...a) => {
  const v = STRINGS[lang][key] ?? STRINGS.en[key] ?? STRINGS.es[key] ?? key;
  return typeof v === 'function' ? v(...a) : v;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- Idioma ---------------- */
function applyI18n() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  $('#langLabel').textContent = lang.toUpperCase();
  $('#langBtn').setAttribute('aria-label', `${t('lang.menu')}: ${LANGS.find(l => l.code === lang).name}`);
  $$('#langMenu [data-lang]').forEach(b => b.setAttribute('aria-checked', b.dataset.lang === lang));
  setupPatreon();
  renderFrom();
}

/* ---------------- Apps ---------------- */
const appText = a => a.i18n[lang] || a.i18n.en || a.i18n.es;
// Capturas y banner en el idioma del visitante; si la app no lo tiene, en inglés y si no, en español
const imgLang = a => a.shots[lang] ? lang : a.shots.en ? 'en' : 'es';
const shotsFor = a => {
  const l = imgLang(a);
  return Array.from({ length: a.shots[l] || 0 }, (_, i) => `assets/img/apps/${a.id}/${l}-${i + 1}.webp`);
};
const langNames = codes => {
  let dn; try { dn = new Intl.DisplayNames([lang], { type: 'language' }); } catch {}
  const names = codes.map(c => dn?.of(c) || LANGS.find(l => l.code === c)?.name || c);
  try { return new Intl.ListFormat([lang], { type: 'conjunction' }).format(names); } catch { return names.join(', '); }
};
const playIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#00D7FE" d="M3.6 2.2 13.4 12l-9.8 9.8c-.4-.2-.6-.7-.6-1.2V3.4c0-.5.2-1 .6-1.2z"/><path fill="#FFCE00" d="M16.7 15.3 13.4 12l3.3-3.3 3.9 2.2c1.1.6 1.1 1.6 0 2.2z"/><path fill="#FF3A44" d="M16.7 15.3 13.4 12l-9.8 9.8c.4.2.9.2 1.4-.1z"/><path fill="#00F076" d="M16.7 8.7 5 2.3c-.5-.3-1-.3-1.4-.1l9.8 9.8z"/></svg>`;

function orderedApps() {
  // Primero lo que ya se puede descargar; la app desde la que llega el visitante va al final
  const rank = a => (a.id === fromId ? 2 : a.status === 'live' ? 0 : 1);
  return [...apps].sort((a, b) => rank(a) - rank(b));
}

function renderApps() {
  $('#worlds').innerHTML = orderedApps().map(a => {
    const x = appText(a);
    const cta = a.status === 'live'
      ? `<a class="btn btn--store" href="https://play.google.com/store/apps/details?id=${a.playId}" target="_blank" rel="noopener">${playIcon}<span><small>${t('app.getOn')}</small><b>Google Play</b></span></a>`
      : `<span class="btn btn--soon"><span class="pulse"></span>${t('app.soon')}</span>`;
    return `<article class="world world--${a.id}" id="app-${a.id}" style="--accent:${a.accent};--accent2:${a.accent2}">
      ${sceneBack(a.id)}
      <div class="world__copy reveal">
        <div class="world__head"><img src="${a.icon}" alt="" width="64" height="64" loading="lazy"><p class="world__kicker">${esc(x.kicker)}</p></div>
        <h3>${esc(a.name)}</h3>
        <p class="world__tagline">${esc(x.tagline)}</p>
        <div class="world__actions">${cta}</div>
        <div class="world__links">
        <button class="world__link" type="button" data-shots="${a.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6" width="12" height="15" rx="2.5"/><path d="M8 3h10a2.5 2.5 0 0 1 2.5 2.5V17"/></svg>${t('app.shots')}</button>
        <details class="world__more">
          <summary>${t('app.details')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
          <p>${esc(x.desc)}</p>
          <ul>${x.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
          ${x.note ? `<p class="world__note">${esc(x.note)}</p>` : ''}
          <button class="world__link" type="button" data-share-app="${a.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>${t('app.share')}</button>
        </details></div>
        <p class="world__meta">${/^\d/.test(x.chips[0]) ? `<span>${esc(x.chips[0])}</span>` : ''}<span>${esc(x.price)}</span><span>${a.langs.length > 1 && !a.langs.includes(lang) ? esc(t('app.availIn', langNames(a.langs))) : t('app.langs', a.langs.length)}</span>${a.privacy ? `<a href="${a.privacy}">${t('app.privacy')}</a>` : ''}</p>
      </div>
      ${phoneHTML(a, imgLang(a), t, esc)}
    </article>`;
  }).join('');
  setupPhones(t, reduced);
  observeReveals();
}

/* ---------------- Visor de capturas ---------------- */
const lb = $('#lightbox'), lbImg = $('#lightboxImg');
let lbList = [], lbIdx = 0, lbName = '';
function showLb(i) {
  lbIdx = (i + lbList.length) % lbList.length;
  lbImg.src = lbList[lbIdx];
  lbImg.alt = `${lbName} – ${t('app.shot', lbIdx + 1, lbList.length)}`;
  $('#lightboxCount').textContent = `${lbIdx + 1} / ${lbList.length}`;
  lbImg.style.animation = 'none'; void lbImg.offsetWidth; lbImg.style.animation = '';
}
document.addEventListener('click', e => {
  const shot = e.target.closest('[data-shots]');
  if (shot) {
    const a = apps.find(x => x.id === shot.dataset.shots);
    lbList = shotsFor(a); lbName = a.name;
    showLb(0);
    lb.showModal();
  }
});
$('.lightbox__nav.prev').addEventListener('click', () => showLb(lbIdx - 1));
$('.lightbox__nav.next').addEventListener('click', () => showLb(lbIdx + 1));
$('[data-close]').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') showLb(lbIdx + 1); if (e.key === 'ArrowLeft') showLb(lbIdx - 1); });
let tx = 0;
lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) showLb(lbIdx + (dx < 0 ? 1 : -1)); }, { passive: true });

/* ---------------- Apariciones y contadores ---------------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    const num = en.target.querySelector('[data-count]');
    if (num) countUp(num);
    io.unobserve(en.target);
  });
}, { threshold: .12, rootMargin: '0px 0px -40px 0px' }) : null;

function observeReveals() {
  $$('.reveal:not(.is-in)').forEach((el, i) => {
    if (!io) { el.classList.add('is-in'); return; }
    if (el.closest('.stats')) el.style.setProperty('--d', `${(i % 4) * .08}s`);
    io.observe(el);
  });
}
function countUp(el) {
  const end = Number(el.dataset.count), suf = el.dataset.suffix || '';
  if (reduced || end === 0) { el.textContent = end + suf; return; }
  const t0 = performance.now(), dur = 1400;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(end * e) + suf;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------------- Navegación ---------------- */
const nav = $('.nav'), bar = $('.progress');
function onScroll() {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  nav.classList.toggle('is-scrolled', y > 10);
  bar.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const sectionIO = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) $$('.nav__links a').forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['apps', 'why', 'support', 'contact'].forEach(id => sectionIO && sectionIO.observe(document.getElementById(id)));

const menuBtn = $('#menuBtn'), menu = $('#mobileMenu');
const setMenu = open => { menu.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', open); nav.classList.toggle('is-scrolled', open || scrollY > 10); };
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
$$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* ---------------- Tema e idioma ---------------- */
$('#themeBtn').addEventListener('click', e => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  const apply = () => { document.documentElement.dataset.theme = next; store.set('hd-theme', next); };
  if (!document.startViewTransition || reduced) return apply();
  const x = e.clientX || innerWidth - 60, y = e.clientY || 30;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' });
  });
});
// Menú de idiomas
const langBtn = $('#langBtn'), langMenu = $('#langMenu');
langMenu.innerHTML = LANGS.map(l => `<button type="button" role="menuitemradio" data-lang="${l.code}" lang="${l.code}"><span>${l.name}</span><small>${l.code.toUpperCase()}</small></button>`).join('');
const setLangMenu = open => {
  langMenu.hidden = !open; langBtn.setAttribute('aria-expanded', open);
  if (open) (langMenu.querySelector('[aria-checked="true"]') || langMenu.firstElementChild).focus();
};
langBtn.addEventListener('click', e => { e.stopPropagation(); setLangMenu(langMenu.hidden); });
document.addEventListener('click', e => { if (!langMenu.hidden && !langMenu.contains(e.target)) setLangMenu(false); });
langMenu.addEventListener('keydown', e => {
  const items = $$('[data-lang]', langMenu), i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
  if (e.key === 'Escape') { setLangMenu(false); langBtn.focus(); }
  if (e.key === 'Tab') setLangMenu(false);
});
langMenu.addEventListener('click', e => {
  const b = e.target.closest('[data-lang]'); if (!b) return;
  setLangMenu(false);
  if (b.dataset.lang === lang) return;
  lang = b.dataset.lang;
  store.set('hd-lang', lang);
  const run = () => { applyI18n(); renderApps(); $$('.reveal').forEach(el => el.classList.add('is-in')); };
  if (document.startViewTransition && !reduced) document.startViewTransition(run); else run();
});

/* ---------------- Llegada desde una app (?from=gloopy) ---------------- */
function renderFrom() {
  $('#heroLive').hidden = fromId === 'mundo-chispa'; // ya la tiene
  const box = $('#fromBanner');
  const a = apps.find(x => x.id === fromId);
  if (!a) { box.hidden = true; return; }
  box.innerHTML = `<img src="${a.icon}" alt=""><span>${t('from.thanks', esc(a.name))}</span>`;
  box.hidden = false;
}

/* ---------------- Apoyo, compartir, contacto ---------------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('is-on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
}
function setupPatreon() {
  const b = $('#patreonBtn'), label = $('#patreonLabel');
  if (CONFIG.PATREON_URL) {
    b.href = CONFIG.PATREON_URL; b.target = '_blank'; b.rel = 'noopener'; b.removeAttribute('aria-disabled');
    label.dataset.i18n = 'support.patreon'; label.textContent = t('support.patreon');
  }
}
$('#patreonBtn').addEventListener('click', e => { if (!CONFIG.PATREON_URL) { e.preventDefault(); toast(t('support.patreonToast')); } });

async function share(url, title, text) {
  if (navigator.share) { try { await navigator.share({ url, title, text }); } catch {} return; }
  try { await navigator.clipboard.writeText(url); toast(t('share.copied')); } catch { prompt('', url); }
}
$('#shareBtn').addEventListener('click', () => share(CONFIG.SITE_URL, t('share.title'), t('share.text')));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-share-app]'); if (!b) return;
  const a = apps.find(x => x.id === b.dataset.shareApp);
  share(`${CONFIG.SITE_URL}ver/${a.id}/${lang}/`, a.name, `${a.name}: ${appText(a).tagline}`);
});
$('#copyMail').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(CONFIG.EMAIL); toast(t('contact.copied')); } catch { prompt('', CONFIG.EMAIL); }
});

/* ---------------- Muro de Supporters (data/supporters.json) ---------------- */
fetch('data/supporters.json', { cache: 'no-cache' })
  .then(r => r.ok ? r.json() : { supporters: [] })
  .then(d => {
    const names = (d.supporters || []).filter(Boolean);
    $('#wallList').innerHTML = names.map(n => `<li>${esc(n)}</li>`).join('');
    $('#wall').hidden = !names.length; // vacío no se muestra
  })
  .catch(() => {});

/* ---------------- Inicio ---------------- */
$('#year').textContent = new Date().getFullYear();
applyI18n();
initDawn();
observeReveals();

fetch('data/apps.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => {
    apps = data.apps;
    renderApps();
    renderFrom();
    // Enlace directo a una app (#app-gloopy) una vez dibujada
    if (location.hash.startsWith('#app-')) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  })
  .catch(() => { $('#worlds').innerHTML = `<p class="world__note">${t('error.load')}</p>`; });
