import { icon } from '../icons.js?v1.0.20';
import { esc, fmt, sectionTitle } from '../utils.js?v1.0.20';
import { store } from '../store.js?v1.0.20';
import { isInstalled } from '../pwa.js?v1.0.20';
import { sessionCard, personTile } from '../components.js?v1.0.20';

function countdown(start) {
  const [y, m, d] = start.split('-').map(Number);
  const diff = Math.ceil((new Date(y, m - 1, d) - new Date()) / 86400000);
  if (diff > 1) return `${diff} days to go`;
  if (diff === 1) return 'Starts tomorrow';
  if (diff === 0) return 'Happening today';
  return '';
}

function upNext(sessions) {
  const stamp = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date()).replace(' ', '');
  const next = sessions.filter((s) => s.date + (s.end || s.start) >= stamp);
  return (next.length ? next : sessions).slice(0, 3);
}

const quick = (ic, label, href) => `<a class="quick" href="${href}">${icon(ic)}<span>${label}</span></a>`;

export function home() {
  const d = store.data, ev = d.event;
  const intl = d.speakers.filter((s) => s.category === 'International');
  const cd = ev.startDate ? countdown(ev.startDate) : '';
  return {
    html: `
    <section class="hero">
      <div class="hero-inner">
        <span class="hero-chip">${esc(ev.organiser || 'Pakistan Orthopaedic Association')}</span>
        <p class="hero-eyebrow">${esc(ev.edition || '')}</p>
        <h1>ORTHOCON <em>2026</em></h1>
        <p class="hero-theme">${esc(ev.theme || '')}</p>
        <div class="hero-meta">
          <span>${icon('calendar')} ${ev.startDate ? esc(fmt.range(ev.startDate, ev.endDate)) : ''}</span>
          <span>${icon('pin')} ${esc(ev.venue || '')}, ${esc((ev.city || '').split(',')[0])}</span>
        </div>
        <div class="hero-actions">
          ${ev.registerUrl ? `<a class="btn light" href="${esc(ev.registerUrl)}" target="_blank" rel="noopener">${icon('ticket')} Register now</a>` : ''}
          <a class="btn glass" href="#/programme">${icon('calendar')} View programme</a>
          ${isInstalled() ? '' : `<a class="btn glass" href="#/install">${icon('install')} Install app</a>`}
        </div>
        ${cd ? `<span class="countdown">${icon('clock')} ${cd}</span>` : ''}
      </div>
    </section>
    <div class="page home-body">
      <div class="home-grid">
        <div>
          ${sectionTitle('Explore the conference')}
          <div class="quick-grid">
            ${quick('calendar', 'Scientific Program', '#/programme')}
            ${quick('users', 'National / International Speakers', '#/speakers')}
            ${quick('calendar', 'Social Programme', '#/social')}
            ${quick('award', 'Sponsors', '#/sponsors')}
            ${quick('pin', 'Venue', '#/venue')}
            ${quick('star', 'My Agenda', '#/agenda')}
          </div>
          ${sectionTitle('Up next', 'Full programme', '#/programme')}
          ${upNext(d.sessions).map((s) => sessionCard(s, { showDate: true })).join('')}
        </div>
        <div>
          ${sectionTitle('International faculty', 'View all', '#/speakers')}
          <div class="tile-grid">${intl.map((person) => personTile(person)).join('')}</div>
          <div class="highlight-card">
            <span class="topic">${icon('sparkle')} 2026 highlights</span>
            <h3>Conference highlights</h3>
            <p>${esc(ev.highlights || '')}</p>
            ${ev.abstractUrl && !ev.abstractStatus ? `<a class="btn outline" href="${esc(ev.abstractUrl)}" target="_blank" rel="noopener">${icon('file')} Submit abstract / e-poster</a>` : ''}
          </div>
        </div>
      </div>
    </div>`,
  };
}
