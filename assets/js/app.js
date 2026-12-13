// ORTHOCON 2026 · App entry: layout, router and global interactions.
import { icon, iconFilled } from './icons.js?v1.0.13';
import { $, esc, toast } from './utils.js?v1.0.13';
import { store, loadData, onChange, toggleSaved, toggleBookmark, isSaved, unreadCount, refresh } from './store.js?v1.0.13';
import { CONFIG } from './config.js?v1.0.13';
import { registerSW, onInstallChange } from './pwa.js?v1.0.13';
import { home } from './views/home.js?v1.0.13';
import { programme, session } from './views/programme.js?v1.0.13';
import { speakers, speakerDetail, committee } from './views/people.js?v1.0.13';
import { abstracts, abstractDetail } from './views/research.js?v1.0.13';
import { exhibitors, exhibitorDetail, sponsors } from './views/expo.js?v1.0.13';
import { agenda, explore, venue, search, notifications, info, faq, install, profile, social } from './views/more.js?v1.0.13';

/* ───────── Routes ─────────
   path → { view, title, tab (bottom-nav highlight), top (top-level screen) } */
const ROUTES = [
  ['/', home, 'ORTHOCON 2026', 'home', true],
  ['/programme', programme, 'Scientific Program', 'programme', true],
  ['/session/:id', session, 'Session', 'programme'],
  ['/explore', explore, 'Explore', 'explore', true],
  ['/speakers', speakers, 'National / International Speakers', 'explore'],
  ['/speaker/:id', speakerDetail, 'Speaker', 'explore'],
  ['/committee', committee, 'Committee', 'explore'],
  ['/social', social, 'Social Programme', 'explore'],
  ['/abstracts', abstracts, 'Abstracts', 'explore'],
  ['/abstract/:id', abstractDetail, 'Abstract', 'explore'],
  ['/exhibitors', exhibitors, 'Exhibitors', 'explore'],
  ['/exhibitor/:id', exhibitorDetail, 'Exhibitor', 'explore'],
  ['/sponsors', sponsors, 'Sponsors', 'explore'],
  ['/venue', venue, 'Venue', 'explore'],
  ['/info', info, 'Information', 'explore'],
  ['/faq', faq, 'FAQs', 'explore'],
  ['/agenda', agenda, 'My Agenda', 'agenda', true],
  ['/profile', profile, 'Profile', 'profile', true],
  ['/install', install, 'Install ORTHOCON', 'profile'],
  ['/search', search, 'Search', ''],
  ['/notifications', notifications, 'Announcements', ''],
].map(([path, view, title, tab, top]) => ({ path, view, title, tab, top: !!top, re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$') }));

const TABS = [
  ['home', 'home', 'Home', '#/'],
  ['programme', 'calendar', 'Scientific Program', '#/programme'],
  ['explore', 'compass', 'Explore', '#/explore'],
  ['agenda', 'star', 'My Agenda', '#/agenda'],
  ['profile', 'user', 'Profile', '#/profile'],
];

const SIDEBAR = [
  ['Conference', [['home', 'Home', '#/'], ['calendar', 'Scientific Program', '#/programme'], ['users', 'National / International Speakers', '#/speakers'], ['calendar', 'Social Programme', '#/social'], ['store', 'Exhibitors', '#/exhibitors'], ['award', 'Sponsors', '#/sponsors'], ['pin', 'Venue & floor plans', '#/venue']]],
  ['My conference', [['star', 'My Agenda', '#/agenda'], ['bell', 'Announcements', '#/notifications'], ['user', 'Profile & app', '#/profile']]],
  ['About', [['users', 'Organizing committee', '#/committee'], ['info', 'Conference information', '#/info'], ['help', 'FAQs', '#/faq']]],
];

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path: decodeURIComponent(path), query: new URLSearchParams(qs || '') };
}

function match(path) {
  for (const r of ROUTES) { const m = path.match(r.re); if (m) return { route: r, params: m.groups || {} }; }
  return { route: ROUTES[0], params: {} };
}

/* ───────── Shell (rendered once) ───────── */
function shell() {
  const ev = store.data.event;
  $('#app').innerHTML = `
  <aside class="sidebar" aria-label="Main navigation">
    <a class="brand" href="#/"><img src="assets/icons/icon-192.png" alt=""><span><b>ORTHOCON <em>26</em></b><small>${esc(ev.edition || '37th International Pak Orthocon')}</small></span></a>
    <nav>${SIDEBAR.map(([h, items]) => `<p class="nav-head">${h}</p>${items.map(([i, t, href]) => `<a class="nav-link" href="${href}" data-nav="${href}">${icon(i)}<span>${t}</span>${href === '#/notifications' ? '<i class="badge" data-badge></i>' : ''}</a>`).join('')}`).join('')}</nav>
    <div class="sidebar-foot">${icon('calendar')}<span>${ev.startDate ? '17 – 20 December 2026' : ''}<br>${esc(ev.venue || '')}, ${esc((ev.city || '').split(',')[0])}</span></div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn back" id="back" aria-label="Back">${icon('back')}</button>
      <a class="mobile-brand" href="#/"><img src="assets/icons/icon-192.png" alt=""></a>
      <h1 class="topbar-title" id="title">ORTHOCON 2026</h1>
      <form class="top-search" id="top-search" role="search">${icon('search')}<input name="q" type="search" placeholder="Search sessions, speakers, abstracts…" autocomplete="off"></form>
      <a class="icon-btn mobile-only" href="#/search" aria-label="Search">${icon('search')}</a>
      <a class="icon-btn" href="#/notifications" aria-label="Announcements">${icon('bell')}<i class="badge dot" data-badge></i></a>
      ${ev.registerUrl ? `<a class="btn small desktop-only" href="${esc(ev.registerUrl)}" target="_blank" rel="noopener">${icon('ticket')} Register</a>` : ''}
    </header>
    <main id="view" tabindex="-1"></main>
  </div>
  <nav class="tabbar" aria-label="Tabs">${TABS.map(([k, i, t, href]) => `<a class="tab" href="${href}" data-tab="${k}">${icon(i)}<span>${t}</span></a>`).join('')}</nav>`;

  $('#back').onclick = () => (navIndex > 0 ? history.back() : (location.hash = '#/'));
  $('#top-search').onsubmit = (e) => { e.preventDefault(); const q = e.target.q.value.trim(); location.hash = '#/search' + (q ? '?q=' + encodeURIComponent(q) : ''); };
}

function refreshBadges() {
  const n = unreadCount();
  document.querySelectorAll('[data-badge]').forEach((b) => { b.textContent = b.classList.contains('dot') ? '' : n || ''; b.hidden = !n; });
}
window.__refreshBadges = refreshBadges;

/* ───────── Router ───────── */
let navIndex = 0;
const scrollMemory = {};
let lastKey = null;

function render({ keepScroll = false, restore = false } = {}) {
  const { path, query } = parseHash();
  const { route, params } = match(path);
  const key = location.hash || '#/';
  const out = route.view(params, query);

  const view = $('#view');
  view.innerHTML = `<div class="view-anim">${out.html}</div>`;
  out.mount?.(view);

  // Chrome: title, back button, active nav
  const title = out.title || route.title;
  $('#title').textContent = route.path === '/' ? 'ORTHOCON 2026' : title;
  document.title = route.path === '/' ? 'ORTHOCON 2026 · 37th International Pak Orthocon' : `${title} · ORTHOCON 2026`;
  document.body.classList.toggle('is-top', route.top);
  document.body.classList.toggle('is-home', route.path === '/');
  document.body.classList.toggle('is-install', route.path === '/install');
  document.querySelectorAll('[data-tab]').forEach((t) => t.classList.toggle('active', t.dataset.tab === route.tab));
  const base = '#' + (path.match(/^\/[^/]*/)?.[0] || '/');
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const href = a.dataset.nav;
    const on = href === base || (href === '#/programme' && base === '#/session') || (href === '#/speakers' && base === '#/speaker') || (href === '#/abstracts' && base === '#/abstract') || (href === '#/exhibitors' && base === '#/exhibitor');
    a.classList.toggle('active', on);
  });
  refreshBadges();

  if (keepScroll) return;
  window.scrollTo(0, restore ? scrollMemory[key] || 0 : 0);
  lastKey = key;
}
window.__rerender = () => render({ keepScroll: true });

window.addEventListener('scroll', () => { if (lastKey) scrollMemory[lastKey] = window.scrollY; }, { passive: true });

window.addEventListener('hashchange', () => {
  const st = history.state;
  let restore = false;
  if (st && typeof st.idx === 'number') { restore = st.idx < navIndex; navIndex = st.idx; }
  else { navIndex += 1; history.replaceState({ idx: navIndex }, ''); }
  render({ restore });
});

/* ───────── Global taps: star / bookmark ───────── */
document.addEventListener('click', (e) => {
  const save = e.target.closest('[data-save]');
  if (save) {
    e.preventDefault();
    const id = save.dataset.save;
    const on = toggleSaved(id);
    toast(on ? 'Added to My Agenda' : 'Removed from My Agenda');
    if (save.hasAttribute('data-rerender') || location.hash.startsWith('#/agenda')) return window.__rerender();
    document.querySelectorAll(`.star[data-save="${CSS.escape(id)}"]`).forEach((b) => {
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      b.innerHTML = on ? iconFilled('star') : icon('star');
    });
    return;
  }
  const bm = e.target.closest('[data-bookmark]');
  if (bm) {
    e.preventDefault();
    const on = toggleBookmark(bm.dataset.bookmark);
    toast(on ? 'Abstract bookmarked' : 'Bookmark removed');
    window.__rerender();
  }
});

/* ───────── Boot ───────── */
(async function boot() {
  history.replaceState({ idx: 0 }, '');
  await loadData();
  shell();
  render();
  document.body.classList.add('ready');
  onChange(() => { window.__rerender(); });
  onInstallChange(() => {
    if (['/profile', '/install'].includes(match(parseHash().path).route.path)) window.__rerender();
  });
  setInterval(() => refresh(), CONFIG.REFRESH_MINUTES * 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  registerSW();
})();
