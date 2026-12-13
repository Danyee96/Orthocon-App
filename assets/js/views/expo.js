import { icon } from '../icons.js?v1.0.10';
import { esc, empty, $, debounce } from '../utils.js?v1.0.10';
import { store } from '../store.js?v1.0.10';
import { exhibitorRow, searchBox } from '../components.js?v1.0.10';

const ui = { q: '' };

function results() {
  const q = ui.q.toLowerCase().trim();
  const list = store.data.exhibitors.filter((x) => !q || `${x.name} ${x.category} ${x.booth}`.toLowerCase().includes(q));
  if (!store.data.exhibitors.length) return empty('Exhibitor list unavailable', 'The conference site has not published an exhibitor list.', 'store');
  return list.length ? `<div class="card-grid">${list.map(exhibitorRow).join('')}</div>` : empty('No exhibitors found', 'Try another search.', 'store');
}

export function exhibitors() {
  return {
    html: `<div class="page">
      <h1 class="page-title">Exhibitors</h1>
      <p class="lead">Explore the exhibition and discover solutions from the orthopaedic industry.</p>
      <div class="filters">${searchBox('ex-q', 'Search exhibitors…', ui.q)}</div>
      <div id="ex-list">${results()}</div>
    </div>`,
    mount(root) { $('#ex-q', root).oninput = debounce((e) => { ui.q = e.target.value; $('#ex-list', root).innerHTML = results(); }); },
  };
}

export function exhibitorDetail({ id }) {
  const x = store.data.exhibitors.find((e) => String(e.id) === id);
  if (!x) return { html: `<div class="page">${empty('Exhibitor not found', 'This profile may have been removed.', 'store')}</div>` };
  return {
    title: 'Exhibitor',
    html: `<div class="page narrow">
      <section class="detail-hero">
        ${x.logo ? `<div class="logo-box"><img src="${esc(x.logo)}" alt="${esc(x.name)} logo"></div>` : ''}
        <span class="tag on-dark">Exhibition</span>
        <h1>${esc(x.name)}</h1>
        ${x.booth ? `<p>${icon('pin')} ${esc(x.booth)}</p>` : ''}
        ${x.category ? `<p>${icon('layers')} ${esc(x.category)}</p>` : ''}
      </section>
      ${x.description ? `<div class="card"><h3>Overview</h3><p class="pre">${esc(x.description)}</p></div>` : ''}
      <div class="btn-row">
        ${x.website ? `<a class="btn" href="${esc(x.website)}" target="_blank" rel="noopener">${icon('globe')} Visit website</a>` : ''}
        <a class="btn outline" href="#/venue">${icon('pin')} Exhibition area</a>
      </div>
    </div>`,
  };
}

const TIERS = ['Diamond', 'Platinum', 'Gold', 'Silver', 'Bronze', 'Supporting'];

export function sponsors() {
  const list = store.data.sponsors;
  const poster = store.data.event.sponsorPoster;
  const tiers = [...TIERS, ...new Set(list.map((s) => s.tier).filter((t) => !TIERS.includes(t)))];
  const body = list.length
    ? tiers.map((t) => {
        const ss = list.filter((s) => s.tier === t);
        return ss.length ? `<div class="card"><h3>${esc(t)} partners</h3><div class="logo-grid">${ss.map((s) => `<a class="logo-cell" ${s.website ? `href="${esc(s.website)}" target="_blank" rel="noopener"` : ''}>${s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.name)}" loading="lazy">` : `<b>${esc(s.name)}</b>`}</a>`).join('')}</div></div>` : '';
      }).join('')
    : `<div class="highlight-card center">${icon('award', 'big')}<h3>Sponsor list unavailable</h3><p>The conference site has not published a sponsor list.</p></div>`;
  return { html: `<div class="page narrow"><h1 class="page-title">Sponsors & partners</h1><p class="lead">The organisations supporting ORTHOCON 2026.</p>${poster ? `<details class="accordion"><summary>Official sponsor poster${icon('chevron')}</summary><a href="${esc(poster)}" target="_blank" rel="noopener"><img src="${esc(poster)}" alt="Official ORTHOCON 2026 sponsor poster" loading="lazy"></a></details>` : ''}${body}</div>` };
}
