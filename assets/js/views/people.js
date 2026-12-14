import { icon } from '../icons.js?v1.0.20';
import { esc, empty, sectionTitle, avatar, $, debounce } from '../utils.js?v1.0.20';
import { store } from '../store.js?v1.0.20';
import { sessionCard, personRow, personTile, searchBox } from '../components.js?v1.0.20';

const ui = { cat: 'All', q: '' };

function results() {
  const q = ui.q.toLowerCase().trim();
  const scheduled = new Set(store.data.sessions.flatMap((session) => session.speakers || []));
  const list = store.data.speakers.filter((s) => {
    const national = scheduled.has(s.id) && s.category !== 'International' && s.category !== 'Committee';
    const matchesCategory = ui.cat === 'National' ? national
      : ui.cat === 'All' ? national || s.category === 'International' : s.category === ui.cat;
    return matchesCategory && (!q || `${s.name} ${s.role || ''} ${s.country || ''}`.toLowerCase().includes(q));
  });
  return list.length ? `<div class="tile-grid wide">${list.map((person) => personTile(person, ui.cat === 'All'
    ? person.category === 'International' ? 'International Speaker' : 'National Speaker'
    : '')).join('')}</div>` : empty('No speakers found', 'Try a different name or filter.', 'users');
}

export function speakers() {
  const cats = ['All', 'Committee', 'International', 'National'];
  const label = (c) => (c === 'Committee' ? 'Organizing committee' : c === 'All' ? 'All' : `${c} faculty`);
  return {
    html: `<div class="page">
      <h1 class="page-title">National / International Speakers</h1>
      <p class="lead">Find presenters, session faculty and the organizing committee.</p>
      <div class="filters">${searchBox('sp-q', 'Search a speaker…', ui.q)}</div>
      <div class="chips">${cats.map((c) => `<button class="chip ${ui.cat === c ? 'active' : ''}" data-cat="${esc(c)}">${esc(label(c))}</button>`).join('')}</div>
      <div id="sp-list">${results()}</div>
    </div>`,
    mount(root) {
      $('#sp-q', root).oninput = debounce((e) => { ui.q = e.target.value; $('#sp-list', root).innerHTML = results(); });
      root.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { ui.cat = b.dataset.cat; window.__rerender(); }));
    },
  };
}

export function speakerDetail({ id }) {
  const s = store.data.speakers.find((x) => String(x.id) === id);
  if (!s) return { html: `<div class="page">${empty('Speaker not found', 'This profile may have been removed.', 'users')}</div>` };
  const talks = store.data.sessions.filter((x) => (x.speakers || []).map(String).includes(String(s.id)));
  return {
    title: 'Speaker',
    html: `<div class="page narrow">
      <section class="detail-hero center">
        ${avatar(s, 'xl')}
        <h1>${esc(s.name)}</h1>
        <p class="center-p">${esc([s.role, s.country].filter(Boolean).join(' · '))}</p>
        <span class="tag on-dark">${esc(s.category === 'Committee' ? 'Organizing committee' : s.category === 'Programme' ? 'Programme participant' : `${s.category || ''} faculty`)}</span>
      </section>
      ${s.bio ? `<div class="card"><h3>Biography</h3><p>${esc(s.bio)}</p></div>` : ''}
      ${sectionTitle('Sessions')}
      ${talks.map((t) => sessionCard(t, { showDate: true })).join('') || empty('Sessions coming soon', 'This speaker’s schedule will appear once the programme is published.', 'calendar')}
    </div>`,
  };
}

export function committee() {
  const list = store.data.speakers.filter((s) => s.category === 'Committee');
  const groups = store.data.event.committees || [];
  return {
    html: `<div class="page narrow">
      <h1 class="page-title">Organizing committee</h1>
      <p class="lead">The organizing committee welcomes national and international colleagues to ORTHOCON 2026.</p>
      ${list.map(personRow).join('')}
      ${groups.map((group) => `<details class="accordion"><summary>${esc(group.title)}${icon('chevron')}</summary>
        <ul>${group.people.map((person) => `<li>${esc(person.name)}${person.role === 'Member' ? '' : ` <small>${esc(person.role)}</small>`}</li>`).join('')}</ul>
      </details>`).join('')}
    </div>`,
  };
}
