import { icon } from '../icons.js?v1.0.13';
import { esc, fmt, eventDays, empty, sectionTitle, $, debounce } from '../utils.js?v1.0.13';
import { store, isSaved, speaker, sessionMatches } from '../store.js?v1.0.13';
import { sessionCard, personRow, searchBox } from '../components.js?v1.0.13';

// Filter state survives navigation (back to programme keeps your filters).
const ui = { day: null, track: 'All', hall: 'All', q: '' };

function list() {
  const q = ui.q.toLowerCase().trim();
  const items = store.data.sessions.filter((s) =>
    s.track !== 'Social' && s.date === ui.day &&
    (ui.track === 'All' || s.track === ui.track) &&
    (ui.hall === 'All' || s.hall === ui.hall) &&
    (!q || sessionMatches(s, q))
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
  const tracks = ['All', ...new Set(d.sessions.filter((s) => s.track !== 'Social').map((s) => s.track).filter(Boolean))];
  const halls = ['All', ...new Set(d.sessions.filter((s) => s.track !== 'Social').map((s) => s.hall).filter(Boolean))];
  const pdf = d.event.programmePdf;
  return {
    html: `<div class="page">
      <div class="page-head">
        <div><h1 class="page-title">Scientific Program</h1><p class="lead">All times are in Pakistan Standard Time. Star a session to add it to My Agenda.</p></div>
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

function facultyName(id) {
  const person = speaker(id);
  return person ? `<a href="#/speaker/${esc(person.id)}">${esc(person.name)}</a>` : '';
}

function presentationList(items) {
  let previousGroup = '';
  return items.map((item) => {
    const group = item.group && item.group !== previousGroup ? `<h3 class="subheader">${esc(item.group)}</h3>` : '';
    previousGroup = item.group;
    const names = (item.speakers || []).map(facultyName).filter(Boolean).join(', ');
    return group + `<article class="card programme-presentation">
      <p class="muted">${esc(item.start)} – ${esc(item.end)}</p>
      <h3>${esc(item.title)}</h3>
      ${names ? `<p>${names}</p>` : ''}
      ${item.credit ? `<p class="muted">${esc(item.credit)}</p>` : ''}
      ${item.moderator ? `<p><b>Moderator</b> ${facultyName(item.moderator)}</p>` : ''}
    </article>`;
  }).join('');
}

export function session({ id }) {
  const d = store.data;
  const s = d.sessions.find((x) => String(x.id) === id);
  if (!s) return { html: `<div class="page">${empty('Session not found', 'It may have been removed from the programme.', 'calendar')}</div>` };
  const people = (s.speakers || []).map(speaker).filter(Boolean);
  const roles = s.faculty || [];
  const items = s.presentations || [];
  const source = d.event.programmePdf && s.programmePage
    ? `${d.event.programmePdf.split('#')[0]}#page=${s.programmePage}` : '';
  const on = isSaved(s.id);
  const sameSlot = d.sessions.filter((x) => x.id !== s.id && x.date === s.date && s.end && x.end && x.start < s.end && x.end > s.start);
  return {
    title: 'Session',
    html: `<div class="page narrow">
      <section class="detail-hero">
        <span class="tag on-dark">${esc(s.type || s.track)}</span>
        <h1>${esc(s.title)}</h1>
        <p>${icon('calendar')} ${esc(fmt.long(s.date))}</p>
        <p>${icon('clock')} ${esc(s.start)}${s.end ? ' – ' + esc(s.end) : ''}</p>
        <p>${icon('pin')} ${esc([s.hall, s.venue || d.event.venue].filter(Boolean).join(' · '))}</p>
      </section>
      <button class="btn block ${on ? 'outline' : ''}" data-save="${esc(s.id)}" data-rerender>${on ? `${icon('x')} Remove from My Agenda` : `${icon('star')} Add to My Agenda`}</button>
      ${s.description ? `<div class="card"><h3>About this session</h3><p>${esc(s.description)}</p></div>` : ''}
      ${roles.length ? sectionTitle('Session faculty') + `<ul class="card programme-faculty">${roles.map((entry) => `<li><b>${esc(entry.role)}</b> ${facultyName(entry.speaker)}${entry.group ? ` <span class="muted">· ${esc(entry.group)}</span>` : ''}</li>`).join('')}</ul>`
        : !items.length && people.length ? sectionTitle('Faculty & speakers') + people.map(personRow).join('') : ''}
      ${items.length ? sectionTitle('Presentations') + presentationList(items) : ''}
      ${source ? `<a class="btn outline mt" href="${esc(source)}" target="_blank" rel="noopener">${icon('file')} View in programme PDF</a>` : ''}
      ${sameSlot.length ? sectionTitle('Running at the same time') + sameSlot.map((x) => sessionCard(x)).join('') : ''}
      ${s.mapsUrl ? `<a class="btn outline block mt" href="${esc(s.mapsUrl)}" target="_blank" rel="noopener">${icon('pin')} Open in Maps</a>`
        : `<a class="btn outline block mt" href="#/venue">${icon('pin')} View venue map</a>`}
    </div>`,
  };
}
