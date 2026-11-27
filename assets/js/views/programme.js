import { icon } from '../icons.js';
import { esc, fmt, eventDays, empty, sectionTitle, $, debounce } from '../utils.js';
import { store, isSaved, speaker } from '../store.js';
import { sessionCard, personRow, searchBox, demoNotice } from '../components.js';

// Filter state survives navigation (back to programme keeps your filters).
const ui = { day: null, track: 'All', hall: 'All', q: '' };

function list() {
  const q = ui.q.toLowerCase().trim();
  const items = store.data.sessions.filter((s) =>
    s.date === ui.day &&
    (ui.track === 'All' || s.track === ui.track) &&
    (ui.hall === 'All' || s.hall === ui.hall) &&
    (!q || [s.title, s.hall, s.type, s.track, s.description, ...(s.speakers || []).map((id) => speaker(id)?.name)].join(' ').toLowerCase().includes(q))
  );
  if (!items.length) return empty('No matching sessions', 'Try another day, track or keyword.', 'calendar');
  return `<div class="card-grid">${items.map((s) => sessionCard(s)).join('')}</div>`;
}

export function programme() {
  const d = store.data;
  const days = eventDays(d.event, d.sessions);
  if (!ui.day || !days.includes(ui.day)) {
    const today = new Date().toISOString().slice(0, 10);
    ui.day = days.includes(today) ? today : days[0];
  }
  const tracks = ['All', ...new Set(d.sessions.map((s) => s.track).filter(Boolean))];
  const halls = ['All', ...new Set(d.sessions.map((s) => s.hall).filter(Boolean))];
  const pdf = d.event.programmePdf;
  return {
    html: `<div class="page">
      <div class="page-head">
        <div><h1 class="page-title">Scientific programme</h1><p class="lead">Browse sessions by day, filter by track and star the talks you want in My Agenda.</p></div>
        ${pdf ? `<a class="btn outline" href="${esc(pdf)}" target="_blank" rel="noopener">${icon('download')} Full programme (PDF)</a>` : ''}
      </div>
      <div class="chips" role="tablist">${days.map((x) => `<button class="chip day ${x === ui.day ? 'active' : ''}" data-day="${x}" role="tab" aria-selected="${x === ui.day}"><small>${fmt.dayName(x)}</small><b>${fmt.dayNum(x)}</b></button>`).join('')}</div>
      <div class="filters">
        ${searchBox('prog-q', 'Search sessions or speakers…', ui.q)}
        <select id="prog-track" class="select" aria-label="Track">${tracks.map((t) => `<option value="${esc(t)}" ${t === ui.track ? 'selected' : ''}>${t === 'All' ? 'All tracks' : esc(t)}</option>`).join('')}</select>
        <select id="prog-hall" class="select" aria-label="Hall">${halls.map((t) => `<option value="${esc(t)}" ${t === ui.hall ? 'selected' : ''}>${t === 'All' ? 'All halls' : esc(t)}</option>`).join('')}</select>
      </div>
      <p class="subheader">${esc(fmt.long(ui.day))}</p>
      <div id="prog-list">${list()}</div>
      ${demoNotice(d, 'These are sample sessions. The official programme will appear here once it is added in WordPress.')}
    </div>`,
    mount(root) {
      const reList = () => ($('#prog-list', root).innerHTML = list());
      root.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => { ui.day = b.dataset.day; window.__rerender(); }));
      $('#prog-q', root).oninput = debounce((e) => { ui.q = e.target.value; reList(); });
      $('#prog-track', root).onchange = (e) => { ui.track = e.target.value; reList(); };
      $('#prog-hall', root).onchange = (e) => { ui.hall = e.target.value; reList(); };
    },
  };
}

export function session({ id }) {
  const d = store.data;
  const s = d.sessions.find((x) => String(x.id) === id);
  if (!s) return { html: `<div class="page">${empty('Session not found', 'It may have been removed from the programme.', 'calendar')}</div>` };
  const people = (s.speakers || []).map(speaker).filter(Boolean);
  const on = isSaved(s.id);
  const sameSlot = d.sessions.filter((x) => x.id !== s.id && x.date === s.date && x.start < s.end && x.end > s.start);
  return {
    title: 'Session',
    html: `<div class="page narrow">
      <section class="detail-hero">
        <span class="tag on-dark">${esc(s.type || s.track)}</span>
        <h1>${esc(s.title)}</h1>
        <p>${icon('calendar')} ${esc(fmt.long(s.date))}</p>
        <p>${icon('clock')} ${esc(s.start)} – ${esc(s.end)}</p>
        <p>${icon('pin')} ${esc(s.hall || 'TBA')} · ${esc(d.event.venue || '')}</p>
      </section>
      <button class="btn block ${on ? 'outline' : ''}" data-save="${esc(s.id)}" data-rerender>${on ? `${icon('x')} Remove from My Agenda` : `${icon('star')} Add to My Agenda`}</button>
      ${s.description ? `<div class="card"><h3>About this session</h3><p>${esc(s.description)}</p></div>` : ''}
      ${people.length ? sectionTitle('Faculty & speakers') + people.map(personRow).join('') : ''}
      ${sameSlot.length ? sectionTitle('Running at the same time') + sameSlot.map((x) => sessionCard(x)).join('') : ''}
      <a class="btn outline block mt" href="#/venue">${icon('pin')} View venue map</a>
    </div>`,
  };
}
