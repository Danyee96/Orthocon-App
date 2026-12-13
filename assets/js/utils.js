import { icon } from './icons.js?v1.0.17';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const parse = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };

export const fmt = {
  short: (iso) => { const d = parse(iso); return `${DAY[d.getDay()]} · ${d.getDate()} ${MON[d.getMonth()]}`; },
  long: (iso) => { const d = parse(iso); return `${DAY_LONG[d.getDay()]}, ${d.getDate()} ${MON_LONG[d.getMonth()]} ${d.getFullYear()}`; },
  dayNum: (iso) => parse(iso).getDate(),
  dayName: (iso) => DAY[parse(iso).getDay()],
  range: (a, b) => { const x = parse(a), y = parse(b); return `${x.getDate()} – ${y.getDate()} ${MON_LONG[y.getMonth()]} ${y.getFullYear()}`; },
};

export function eventDays(ev, sessions = []) {
  const set = new Set(sessions.map((s) => s.date));
  if (ev.startDate && ev.endDate) {
    for (let d = parse(ev.startDate); d <= parse(ev.endDate); d.setDate(d.getDate() + 1)) {
      set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
  }
  return [...set].sort();
}

export function initials(name) {
  // Drop titles/initials ("Prof.", "M.", "(Retd.)") and use the first two real words.
  const words = String(name).replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => w && !/\.$/.test(w));
  return (words.length ? words : [String(name)]).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

export function avatar(person, size = '') {
  return person?.photo && person.category !== 'International'
    ? `<span class="avatar ${size}"><img src="${esc(person.photo)}" alt="" loading="lazy"></span>`
    : `<span class="avatar ${size}">${esc(initials(person?.name || '?'))}</span>`;
}

export function empty(title, text, ic = 'file') {
  return `<div class="empty">${icon(ic)}<h3>${esc(title)}</h3><p>${esc(text)}</p></div>`;
}

export function sectionTitle(text, link = '', href = '') {
  return `<div class="section-title"><h2>${esc(text)}</h2>${link ? `<a href="${href}">${esc(link)} ${icon('chevron')}</a>` : ''}</div>`;
}

let toastTimer;
export function toast(text, action) {
  const t = $('#toast');
  t.innerHTML = `<div class="toast" role="status"><span>${esc(text)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}</div>`;
  if (action) t.querySelector('button').onclick = () => { t.innerHTML = ''; action.run(); };
  clearTimeout(toastTimer);
  if (!action) toastTimer = setTimeout(() => (t.innerHTML = ''), 2400);
}

// In-app confirmation sheet (replaces browser confirm()).
export function confirmSheet({ title, text, ok = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    const root = $('#sheet');
    root.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-grip"></div><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="sheet-actions"><button class="btn ghost" data-v="0">Cancel</button><button class="btn ${danger ? 'danger' : ''}" data-v="1">${esc(ok)}</button></div></div>`;
    const close = (v) => { root.innerHTML = ''; resolve(v); };
    root.querySelector('.sheet-backdrop').onclick = () => close(false);
    root.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => close(b.dataset.v === '1')));
  });
}

export function debounce(fn, ms = 160) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
