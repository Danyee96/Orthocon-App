import { icon } from '../icons.js?v1.0.7';
import { esc, fmt, empty, sectionTitle, $, debounce, confirmSheet, toast } from '../utils.js?v1.0.7';
import { store, clearSaved, markNoticesSeen, refresh, speaker } from '../store.js?v1.0.7';
import { sessionCard, personRow, abstractRow, exhibitorRow, linkRow, searchBox } from '../components.js?v1.0.7';
import { isInstalled, canPrompt, promptInstall } from '../pwa.js?v1.0.7';

/* ───────── My Agenda ───────── */
const agendaUi = { day: 'All' };
export function agenda() {
  const d = store.data;
  const mine = d.sessions.filter((s) => store.saved.includes(String(s.id)));
  const days = [...new Set(mine.map((s) => s.date))].sort();
  if (agendaUi.day !== 'All' && !days.includes(agendaUi.day)) agendaUi.day = 'All';
  const shown = mine.filter((s) => agendaUi.day === 'All' || s.date === agendaUi.day);
  // Group by day
  const byDay = {};
  shown.forEach((s) => (byDay[s.date] ||= []).push(s));
  const clash = (s) => mine.some((x) => x.id !== s.id && x.date === s.date && s.end && x.end && x.start < s.end && x.end > s.start);
  return {
    html: `<div class="page narrow">
      <h1 class="page-title">My Agenda</h1>
      <p class="lead">Your personal conference plan. Star any session to add it here. It's saved on this device.</p>
      <div class="stat-row"><div class="stat"><b>${mine.length}</b><span>Saved sessions</span></div><div class="stat"><b>${days.length}</b><span>Conference days</span></div></div>
      ${mine.length ? `<div class="chips"><button class="chip ${agendaUi.day === 'All' ? 'active' : ''}" data-aday="All">All days</button>${days.map((x) => `<button class="chip ${agendaUi.day === x ? 'active' : ''}" data-aday="${x}">${esc(fmt.short(x))}</button>`).join('')}</div>` : ''}
      ${Object.entries(byDay).map(([day, ss]) => `<p class="subheader">${esc(fmt.long(day))}</p>${ss.map((s) => (clash(s) ? `<div class="clash">${icon('clock')} Overlaps with another saved session</div>` : '') + sessionCard(s)).join('')}`).join('') || empty('Your agenda is empty', 'Open the programme and star the sessions you would like to attend.', 'star')}
      <a class="btn outline block mt" href="#/programme">${icon('plus')} Explore programme</a>
    </div>`,
    mount(root) { root.querySelectorAll('[data-aday]').forEach((b) => (b.onclick = () => { agendaUi.day = b.dataset.aday; window.__rerender(); })); },
  };
}

/* ───────── Explore (hub) ───────── */
export function explore() {
  const items = [
    ['users', 'Faculty & speakers', 'National and international experts', '#/speakers'],
    ['file', 'Abstracts & posters', 'Scientific research and e-posters', '#/abstracts'],
    ['store', 'Exhibition', 'Explore the exhibitor area', '#/exhibitors'],
    ['award', 'Sponsors & partners', 'Meet our event partners', '#/sponsors'],
    ['pin', 'Venue & floor plans', 'Find your way around Serena Hotel', '#/venue'],
    ['users', 'Organizing committee', 'Meet the conference organisers', '#/committee'],
    ['info', 'Conference information', 'Theme, secretariat and contacts', '#/info'],
    ['help', 'FAQs', 'Answers to common questions', '#/faq'],
  ];
  return { html: `<div class="page"><h1 class="page-title">Explore</h1><p class="lead">Everything about ORTHOCON 2026 in one place.</p><div class="card-grid">${items.map(([i, t, s, h]) => linkRow(i, t, s, h)).join('')}</div></div>` };
}

/* ───────── Venue ───────── */
export function venue() {
  const ev = store.data.event;
  const plans = ev.floorPlans || [];
  return {
    html: `<div class="page narrow">
      <h1 class="page-title">Venue & floor plans</h1>
      <div class="highlight-card">
        <span class="topic">${icon('pin')} Official venue</span>
        <h3>${esc(ev.venue || '')}</h3>
        <p>${esc(ev.city || '')} · ${ev.startDate ? esc(fmt.range(ev.startDate, ev.endDate)) : ''}</p>
        ${ev.mapsUrl ? `<a class="btn outline" href="${esc(ev.mapsUrl)}" target="_blank" rel="noopener">${icon('pin')} Open in Maps</a>` : ''}
      </div>
      ${sectionTitle('Floor plans')}
      ${plans.length
        ? plans.map((p) => `<figure class="card plan"><figcaption>${esc(p.name)}</figcaption><a href="${esc(p.image)}" target="_blank" rel="noopener"><img src="${esc(p.image)}" alt="${esc(p.name)} floor plan" loading="lazy"></a></figure>`).join('')
        : empty('Floor plans unavailable', 'The conference site has not published a floor plan.', 'pin')}
    </div>`,
  };
}

/* ───────── Global search ───────── */
const searchUi = { q: '' };
function searchResults() {
  const q = searchUi.q.toLowerCase().trim();
  const d = store.data;
  if (!q) return `<p class="subheader">Popular searches</p><div class="chips wrap">${['Spine', 'Robotics', 'Trauma', 'Arthroplasty', 'Paediatrics'].map((t) => `<button class="chip" data-q="${t}">${t}</button>`).join('')}</div>`;
  const ss = d.sessions.filter((s) => [s.title, s.track, s.type, s.hall, s.description, ...(s.speakers || []).map((id) => speaker(id)?.name)].join(' ').toLowerCase().includes(q));
  const sp = d.speakers.filter((s) => `${s.name} ${s.role} ${s.country}`.toLowerCase().includes(q));
  const ab = d.abstracts.filter((a) => `${a.title} ${a.field} ${a.authors}`.toLowerCase().includes(q));
  const ex = d.exhibitors.filter((x) => `${x.name} ${x.category}`.toLowerCase().includes(q));
  const out =
    (ss.length ? sectionTitle(`Sessions (${ss.length})`) + ss.map((s) => sessionCard(s, { showDate: true })).join('') : '') +
    (sp.length ? sectionTitle(`Speakers (${sp.length})`) + sp.map(personRow).join('') : '') +
    (ab.length ? sectionTitle(`Abstracts (${ab.length})`) + ab.map(abstractRow).join('') : '') +
    (ex.length ? sectionTitle(`Exhibitors (${ex.length})`) + ex.map(exhibitorRow).join('') : '');
  return out || empty('No results', 'Try a different keyword.', 'search');
}
export function search(params, query) {
  if (query.get('q') !== null) searchUi.q = query.get('q');
  return {
    html: `<div class="page narrow"><h1 class="page-title">Search</h1><p class="lead">Search sessions, speakers, abstracts and exhibitors.</p>${searchBox('g-q', 'Try spine, robotics, Bedri…', searchUi.q)}<div id="g-results">${searchResults()}</div></div>`,
    mount(root) {
      const input = $('#g-q', root);
      const run = () => ($('#g-results', root).innerHTML = searchResults());
      input.oninput = debounce((e) => { searchUi.q = e.target.value; run(); });
      root.addEventListener('click', (e) => { const c = e.target.closest('[data-q]'); if (c) { searchUi.q = c.dataset.q; input.value = c.dataset.q; run(); } });
      if (!searchUi.q && window.matchMedia('(min-width: 1024px)').matches) input.focus();
    },
  };
}

/* ───────── Notifications ───────── */
export function notifications() {
  const list = [...store.data.announcements].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const unseen = new Set(list.filter((n) => !store.seenNotices.includes(String(n.id))).map((n) => String(n.id)));
  markNoticesSeen();
  setTimeout(() => window.__refreshBadges?.(), 0);
  return {
    html: `<div class="page narrow"><h1 class="page-title">Announcements</h1><p class="lead">Updates from the organising committee.</p>${list.map((n) => `<article class="notice-card ${unseen.has(String(n.id)) ? 'new' : ''}"><span class="avatar sq">${icon('bell')}</span><div><b>${esc(n.title)}</b><p class="pre">${esc(n.body)}</p>${n.date ? `<small>${esc(fmt.long(String(n.date).slice(0, 10)))}</small>` : ''}</div></article>`).join('') || empty('No announcements yet', 'Updates from the committee will appear here.', 'bell')}</div>`,
  };
}

/* ───────── Conference info ───────── */
export function info() {
  const ev = store.data.event, sec = ev.secretariat || {};
  const registration = ev.registration;
  const external = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  return {
    html: `<div class="page narrow">
      <section class="detail-hero">
        <span class="tag on-dark">${esc(ev.edition || '')}</span>
        <h1>Conference information</h1>
        <p>${icon('calendar')} ${ev.startDate ? esc(fmt.range(ev.startDate, ev.endDate)) : ''}</p>
        <p>${icon('pin')} ${esc(ev.venue || '')}, ${esc(ev.city || '')}</p>
      </section>
      ${sectionTitle('Theme')}<div class="card"><p><b>${esc(ev.theme || '')}</b></p></div>
      ${ev.highlights ? sectionTitle('Conference focus') + `<div class="card"><p>${esc(ev.highlights)}</p></div>` : ''}
      ${registration ? `${sectionTitle('Registration')}
      <div class="card">
        <dl>${(registration.fees || []).map((fee) => `<dt><b>${esc(fee.category)}</b></dt><dd>${esc(fee.amount)}</dd>`).join('')}</dl>
        <p>${esc(registration.package)}</p>
        <p>${esc(registration.breakfast)}</p>
        ${ev.registerUrl ? `<p>${external(ev.registerUrl, 'Official registration form and payment instructions')}</p>` : ''}
      </div>` : ''}
      ${ev.workshops?.length ? `<div id="workshops">${sectionTitle('Pre-conference workshops')}
        ${ev.workshops.map((w) => `<article class="card"><h3>${esc(w.title)}</h3><p>${esc(w.description)}</p><p>${external(w.url, 'Official workshop flyer')}</p></article>`).join('')}
      </div>` : ''}
      ${ev.organisations?.length ? `${sectionTitle('About the organisers')}
        ${ev.organisations.map((o) => `<article class="card"><h3>${esc(o.name)}</h3><p>${esc(o.description)}</p></article>`).join('')}` : ''}
      ${ev.links?.length ? `${sectionTitle('Official conference resources')}
        <ul class="card">${ev.links.map((link) => `<li>${external(link.url, link.title)}</li>`).join('')}</ul>` : ''}
      ${sectionTitle('Conference secretariat')}
      <div class="card contact">
        ${sec.address ? `<p>${icon('pin')} ${esc(sec.address)}</p>` : ''}
        ${(sec.phones || []).map((p) => `<p>${icon('phone')} <a href="tel:${esc(p.replace(/\s/g, ''))}">${esc(p)}</a></p>`).join('')}
        ${sec.email ? `<p>${icon('mail')} <a href="mailto:${esc(sec.email)}">${esc(sec.email)}</a></p>` : ''}
      </div>
      <div class="btn-row">
        ${ev.registerUrl ? `<a class="btn" href="${esc(ev.registerUrl)}" target="_blank" rel="noopener">${icon('ticket')} Register</a>` : ''}
        ${ev.website ? `<a class="btn outline" href="${esc(ev.website)}" target="_blank" rel="noopener">${icon('globe')} Conference website</a>` : ''}
      </div>
    </div>`,
  };
}

/* ───────── FAQ ───────── */
export function faq() {
  return { html: `<div class="page narrow"><h1 class="page-title">FAQs</h1><p class="lead">Quick answers to common questions.</p>${store.data.faqs.map((f, i) => `<details class="accordion" ${i === 0 ? 'open' : ''}><summary>${esc(f.q)}${icon('chevron')}</summary><p class="pre">${esc(f.a)}</p></details>`).join('') || empty('No FAQs yet', 'Common questions will be answered here.', 'help')}</div>` };
}

/* ───────── Profile / app ───────── */
const IPHONE_BROWSERS = {
  safari: { name: 'Safari' },
  chrome: { name: 'Chrome', share: 'Tap Share at the right of the address bar.' },
  firefox: { name: 'Firefox', share: 'Find and tap Share in the address bar.' },
  other: { name: 'Another browser', share: 'Open the browser’s menu and look for Share. If the menu has no Share action or Home Screen option, open this page in Safari and follow the Safari steps.' },
};

const SAFARI_STEPS = [
  { title: 'Open the Safari menu', text: 'Tap the three dots beside the address bar. If your toolbar already shows Share, tap it and skip to step 3.', file: 'safari-menu.jpg', width: 1290, height: 308, alt: 'The three-dot Safari menu beside the address bar is outlined in red.' },
  { title: 'Tap Share', text: 'Choose Share near the top of the Safari menu.', file: 'safari-share.jpg', width: 873, height: 1269, alt: 'Share is outlined in red at the top of the Safari menu.' },
  { title: 'Choose Add to Home Screen', text: 'Scroll down the share sheet and tap Add to Home Screen. If the action is hidden, tap Edit Actions and enable it.', file: 'safari-home-screen.jpg', width: 1290, height: 2616, alt: 'Add to Home Screen is outlined in red in the Safari share sheet.' },
];

function safariInstructions() {
  return `<section aria-labelledby="iphone-steps">
    <h2 id="iphone-steps">Install from Safari</h2>
    <ol class="install-steps">
      ${SAFARI_STEPS.map(({ title, text, file, width, height, alt }) => `<li class="card">
        <h3>${title}</h3><p>${text}</p>
        <a class="install-screenshot" href="assets/install/${file}" target="_blank" rel="noopener">
          <img src="assets/install/${file}" width="${width}" height="${height}" alt="${alt}" loading="lazy">
        </a>
      </li>`).join('')}
      <li class="card"><h3>Tap Add</h3><p>Turn on <b>Open as Web App</b> if you see it, then tap <b>Add</b> in the top right. Look for ORTHOCON on your Home Screen.</p></li>
    </ol>
  </section>`;
}

function iphoneInstructions(browser) {
  return `<div class="btn-row" aria-label="iPhone browser">
    ${Object.entries(IPHONE_BROWSERS).map(([key, value]) => `<a class="btn ${key === browser ? '' : 'outline'}" href="#/install?device=iphone&browser=${key}" ${key === browser ? 'aria-current="step"' : ''}>${value.name}</a>`).join('')}
  </div>
  ${browser === 'safari' ? safariInstructions() : Object.hasOwn(IPHONE_BROWSERS, browser) ? `<section aria-labelledby="iphone-steps">
    <h2 id="iphone-steps">Install from ${IPHONE_BROWSERS[browser].name === 'Another browser' ? 'another browser' : IPHONE_BROWSERS[browser].name}</h2>
    <ol class="install-steps">
      <li class="card"><h3>Open Share</h3><p>${IPHONE_BROWSERS[browser].share}</p>
        <div class="install-diagram" aria-hidden="true">
          <div class="install-browser-bar">
            <span class="install-address">app.orthocon2026.com</span>
            <span class="install-target">${icon('share')} Share</span>
          </div>
        </div>
      </li>
      <li class="card"><h3>Choose Add to Home Screen</h3><p>Scroll down in the iPhone share sheet. If the action is hidden, tap <b>Edit Actions</b> and enable it.</p>
        <div class="install-diagram" aria-hidden="true">
          <div class="install-sheet">
            <span class="install-sheet-handle"></span>
            <span class="install-control">Copy Link</span>
            <span class="install-target">${icon('plus')} Add to Home Screen</span>
          </div>
        </div>
      </li>
      <li class="card"><h3>Confirm with Add</h3><p>If you see <b>Open as Web App</b>, turn it on. Tap <b>Add</b> in the top right, then look for the ORTHOCON icon on your Home Screen.</p>
        <div class="install-diagram" aria-hidden="true">
          <div class="install-confirm">
            <div class="install-browser-bar"><span>Add to Home Screen</span><span class="install-target">Add</span></div>
            <div class="install-browser-bar"><img src="assets/icons/icon-192.png" width="32" height="32" alt=""><span>ORTHOCON</span></div>
          </div>
        </div>
      </li>
    </ol>
  </section>` : ''}`;
}

function androidInstructions() {
  return `<div class="card install">${icon('install')}<div><h2>Install from Chrome’s menu</h2>
    <p>Open this page in Chrome on Android. Tap <b>⋮</b>, then choose <b>Add to Home screen</b> or <b>Install app</b> and confirm.</p>
    <p>If you opened the link inside a messaging app, use its menu to open the page in Chrome first.</p>
  </div></div>`;
}

export function install(_params, query) {
  const device = query.get('device');
  const browser = query.get('browser');
  return {
    html: `<div class="install-screen">
      <div class="install-content">
        <img class="install-logo" src="assets/icons/icon-192.png" width="84" height="84" alt="">
        <h1>ORTHOCON 2026</h1>
        ${isInstalled() ? `<div class="card ok">${icon('install')}<div><b>App installed</b><p>Open ORTHOCON from your device’s app launcher.</p></div></div>` : `
          <div class="install-options">
            <button class="btn install-platform" type="button" data-android aria-pressed="${device === 'android'}">${icon('download')} Install on Android</button>
            ${device === 'android' && !canPrompt() ? androidInstructions() : ''}
            <a class="btn install-platform" href="#/install?device=iphone" ${device === 'iphone' ? 'aria-current="step"' : ''}>${icon('phone')} Install on iPhone</a>
            ${device === 'iphone' ? `<section class="install-browser-guide"><h2>Which browser are you using?</h2>${iphoneInstructions(browser)}</section>` : ''}
          </div>
        `}
      </div>
      <footer class="install-footer"><a href="#/">Back to conference app</a></footer>
    </div>`,
    mount(root) {
      const button = root.querySelector('[data-android]');
      button?.addEventListener('click', () => {
        if (!canPrompt()) {
          location.hash = '#/install?device=android';
          return;
        }
        // Invoke the native prompt in the original tap handler.
        button.disabled = true;
        const installRoute = location.hash;
        void promptInstall().then((accepted) => {
          if (!accepted && location.hash === installRoute) location.hash = '#/install?device=android';
        });
      });
    },
  };
}

export function profile() {
  const src = { live: 'Live content', cache: 'Saved copy on this device', bundled: 'Bundled conference content' }[store.source] || '—';
  return {
    html: `<div class="page narrow">
      <div class="profile-head"><span class="avatar xl">${icon('user')}</span><div><h1 class="page-title">My ORTHOCON</h1><p class="lead">Your agenda and app settings</p></div></div>
      <div class="stat-row"><a class="stat" href="#/agenda"><b>${store.saved.length}</b><span>Saved sessions</span></a><a class="stat" href="#/abstracts"><b>${store.bookmarks.length}</b><span>Saved abstracts</span></a></div>
      ${isInstalled() ? '' : `<a class="btn outline mt" href="#/install">${icon('install')} Install app</a>`}
      <div class="list-card">
        <a class="list-row" href="#/agenda">${icon('star')}My Agenda${icon('chevron', 'go')}</a>
        <a class="list-row" href="#/notifications">${icon('bell')}Announcements${icon('chevron', 'go')}</a>
        <a class="list-row" href="#/info">${icon('info')}Conference information${icon('chevron', 'go')}</a>
        <a class="list-row" href="#/faq">${icon('help')}FAQs${icon('chevron', 'go')}</a>
        <button class="list-row" data-refresh>${icon('refresh')}Refresh conference data<small>${esc(src)}</small></button>
        <button class="list-row danger" data-clear>${icon('trash')}Clear my agenda</button>
      </div>
      <p class="muted center small">ORTHOCON 2026 · ${esc(store.data.event.edition || '')}</p>
    </div>`,
    mount(root) {
      root.querySelector('[data-refresh]').onclick = async () => { toast('Checking for updates…'); const ok = await refresh(true); toast(ok ? 'Conference data is up to date' : 'Offline. Showing the saved copy'); window.__rerender(); };
      root.querySelector('[data-clear]').onclick = async () => {
        if (await confirmSheet({ title: 'Clear My Agenda?', text: 'This removes all saved sessions from this device.', ok: 'Clear agenda', danger: true })) { clearSaved(); toast('My Agenda cleared'); window.__rerender(); }
      };
    },
  };
}
