import { icon } from '../icons.js?v1.0.19';
import { esc, empty, $, debounce } from '../utils.js?v1.0.19';
import { store } from '../store.js?v1.0.19';
import { exhibitorRow, searchBox } from '../components.js?v1.0.19';

const ui = { q: '' };

function results() {
  const q = ui.q.toLowerCase().trim();
  const list = store.data.exhibitors.filter((x) => !q || `${x.name} ${x.category} ${x.booth}`.toLowerCase().includes(q));
  if (!store.data.exhibitors.length) return empty('Exhibitor list unavailable', 'The conference site has not published an exhibitor list.', 'store');
  return list.length ? `<div class="logo-grid">${list.map((x) => x.sponsorId
    ? `<a class="logo-cell" href="#/exhibitor/${esc(x.id)}">${sponsorLogo(x)}<b>${esc(x.name)}</b>${x.booth ? `<small>${esc(x.booth)}</small>` : ''}</a>`
    : exhibitorRow(x)).join('')}</div>` : empty('No exhibitors found', 'Try another search.', 'store');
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
        ${x.sponsorId || x.logo ? `<div class="exhibitor-logo">${sponsorLogo(x, 80)}</div>` : ''}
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

// Crop bounds in the original 1787 × 2560 sponsor poster.
const SPONSOR_POSTER = 'data/sponsors-2026.jpg?20261214';
const POSTER_LOGOS = new Map([
  ['horizon-pharmaceuticals-pvt-ltd', [500, 471, 1290, 608]],
  ['neutro-pharma', [549, 744, 778, 872]],
  ['cell-laboratories-pvt-ltd', [935, 747, 1241, 865]],
  ['med-life-pharmaceuticals', [311, 1019, 575, 1158]],
  ['hilton-pharma', [671, 1012, 820, 1161]],
  ['genix', [918, 1035, 1171, 1134]],
  ['solace-pharma', [1216, 1033, 1475, 1140]],
  ['cotton-craft', [314, 1326, 535, 1429]],
  ['getz-pharma', [563, 1339, 758, 1413]],
  ['pharmevo', [786, 1323, 998, 1427]],
  ['hiranis-pharmaceuticals-pvt-limited', [1033, 1330, 1226, 1424]],
  ['nabiqasim-pharma', [1266, 1339, 1464, 1413]],
  ['agp', [333, 1514, 507, 1598]],
  ['shaigan', [603, 1492, 711, 1624]],
  ['chiesi', [796, 1530, 998, 1591]],
  ['atco', [1044, 1497, 1183, 1622]],
  ['rech-international', [1278, 1515, 1455, 1603]],
  ['ccl', [100, 1833, 279, 1903]],
  ['searle-pakistan-limited', [340, 1840, 504, 1898]],
  ['herbion-pharma', [573, 1835, 744, 1904]],
  ['genetics-pharmaceuticals', [792, 1846, 994, 1891]],
  ['pfp', [1052, 1813, 1206, 1924]],
  ['matrix', [1294, 1810, 1436, 1926]],
  ['scotmann', [1507, 1832, 1695, 1907]],
  ['helix-pharma', [280, 2010, 449, 2075]],
  ['tabros', [532, 1986, 645, 2101]],
  ['macter', [758, 1987, 889, 2100]],
  ['allied', [967, 1998, 1177, 2083]],
  ['bionix', [1201, 2006, 1408, 2077]],
  ['martin-dow', [1445, 1991, 1618, 2094]],
  ['ferozsons-laboratories-limited', [135, 2192, 327, 2244]],
  ['sami-pharmaceuticals', [437, 2163, 531, 2271]],
  ['gentek-pharma', [614, 2178, 821, 2257]],
  ['pharmedic', [848, 2190, 1040, 2244]],
  ['bosch', [1107, 2159, 1253, 2276]],
  ['jenner-pharmaceuticals', [1350, 2160, 1499, 2274]],
  ['dyson-research-laboratories', [270, 2348, 460, 2427]],
  ['maq', [510, 2355, 685, 2426]],
  ['aster-pharmacy', [741, 2355, 927, 2428]],
  ['mcolson-research-laboratories', [972, 2355, 1166, 2428]],
  ['hi-zone-pharma-pvt-ltd', [1233, 2331, 1379, 2449]],
  ['metier', [1447, 2334, 1637, 2402]],
  ['brookes', [1447, 2403, 1637, 2454]],
]);

function sponsorLogo(sponsor, maxHeight = 64) {
  if (sponsor.logo) return `<img src="${esc(sponsor.logo)}" alt="" loading="lazy">`;
  const bounds = POSTER_LOGOS.get(sponsor.sponsorId || sponsor.id);
  if (!bounds) return '';
  const [left, top, right, bottom] = bounds;
  const width = right - left;
  const height = bottom - top;
  const style = [
    `--crop-width:${width / height * maxHeight}px`,
    `aspect-ratio:${width} / ${height}`,
    `background-size:${1787 / width * 100}% ${2560 / height * 100}%`,
    `background-position:${left / (1787 - width) * 100}% ${top / (2560 - height) * 100}%`,
  ].join(';');
  return `<span class="sponsor-logo-crop" style="${style};background-image:url('${SPONSOR_POSTER}')" aria-hidden="true"></span>`;
}

function sponsorCard(sponsor) {
  const { name, website } = sponsor;
  const content = `${sponsorLogo(sponsor)}<b>${esc(name)}</b>`;
  return website
    ? `<a class="logo-cell" href="${esc(website)}" target="_blank" rel="noopener">${content}</a>`
    : `<div class="logo-cell">${content}</div>`;
}

export function sponsors() {
  const list = store.data.sponsors;
  const poster = store.data.event.sponsorPoster || SPONSOR_POSTER;
  const tiers = [...TIERS, ...new Set(list.map((s) => s.tier).filter((t) => !TIERS.includes(t)))];
  const body = list.length
    ? tiers.map((t) => {
        const ss = list.filter((s) => s.tier === t);
        return ss.length ? `<div class="card"><h3>${esc(t)} partners</h3><div class="logo-grid">${ss.map(sponsorCard).join('')}</div></div>` : '';
      }).join('')
    : `<div class="highlight-card center">${icon('award', 'big')}<h3>Sponsor list unavailable</h3><p>The conference site has not published a sponsor list.</p></div>`;
  return { html: `<div class="page narrow"><h1 class="page-title">Sponsors & partners</h1><p class="lead">The organisations supporting ORTHOCON 2026.</p>${poster ? `<details class="accordion"><summary>Official sponsor poster${icon('chevron')}</summary><a href="${esc(poster)}" target="_blank" rel="noopener"><img src="${esc(poster)}" alt="Official ORTHOCON 2026 sponsor poster" loading="lazy"></a></details>` : ''}${body}</div>` };
}
