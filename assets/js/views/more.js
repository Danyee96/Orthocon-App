import { icon } from '../icons.js?v1.0.3';
import { esc, fmt, empty, sectionTitle, $, debounce, confirmSheet, toast } from '../utils.js?v1.0.3';
import { store, clearSaved, markNoticesSeen, refresh, speaker } from '../store.js?v1.0.3';
import { sessionCard, personRow, abstractRow, exhibitorRow, linkRow, searchBox } from '../components.js?v1.0.3';
import { isInstalled, isIOS, canPrompt, promptInstall } from '../pwa.js?v1.0.3';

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
function installCard() {
  if (isInstalled()) return `<div class="card ok">${icon('install')}<div><b>App installed</b><p>Open ORTHOCON from your device’s app launcher.</p></div></div>`;
  if (canPrompt()) return `<div class="card install">${icon('install')}<div><b>Install the ORTHOCON app</b><p>Add it to your home screen for one-tap, full-screen access, including offline.</p><button class="btn" data-install>${icon('download')} Install app</button></div></div>`;
  if (isIOS()) return `<div class="card install">${icon('install')}<div><b>Add to your iPhone home screen</b><p>Tap the <b>Share</b> button ${icon('share')} in Safari, then choose <b>Add to Home Screen</b>.</p></div></div>`;
  return `<div class="card install">${icon('install')}<div><b>Install from your browser</b><p>On Android, open this link in Chrome. In the ⋮ menu, choose <b>Install app</b> or <b>Add to Home screen</b> and confirm.</p></div></div>`;
}

function bindInstall(root) {
  const button = root.querySelector('[data-install]');
  button?.addEventListener('click', () => {
    button.disabled = true;
    void promptInstall();
  });
}

export function install() {
  return {
    html: `<div class="page narrow">
      <h1 class="page-title">Install ORTHOCON 2026</h1>
      ${installCard()}
      <a class="btn outline mt" href="#/">Open conference app</a>
    </div>`,
    mount: bindInstall,
  };
}

export function profile() {
  const src = { live: 'Live content', cache: 'Saved copy on this device', bundled: 'Bundled conference content' }[store.source] || '—';
  return {
    html: `<div class="page narrow">
      <div class="profile-head"><span class="avatar xl">${icon('user')}</span><div><h1 class="page-title">My ORTHOCON</h1><p class="lead">Your agenda and app settings</p></div></div>
      <div class="stat-row"><a class="stat" href="#/agenda"><b>${store.saved.length}</b><span>Saved sessions</span></a><a class="stat" href="#/abstracts"><b>${store.bookmarks.length}</b><span>Saved abstracts</span></a></div>
      ${installCard()}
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
      bindInstall(root);
      root.querySelector('[data-refresh]').onclick = async () => { toast('Checking for updates…'); const ok = await refresh(true); toast(ok ? 'Conference data is up to date' : 'Offline. Showing the saved copy'); window.__rerender(); };
      root.querySelector('[data-clear]').onclick = async () => {
        if (await confirmSheet({ title: 'Clear My Agenda?', text: 'This removes all saved sessions from this device.', ok: 'Clear agenda', danger: true })) { clearSaved(); toast('My Agenda cleared'); window.__rerender(); }
      };
    },
  };
}
