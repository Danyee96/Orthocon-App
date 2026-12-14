import { icon } from '../icons.js?v1.0.18';
import { esc, empty, $, debounce } from '../utils.js?v1.0.18';
import { store } from '../store.js?v1.0.18';
import { exhibitorRow, searchBox } from '../components.js?v1.0.18';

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

// Crop bounds in the original 1787 × 2560 sponsor poster.
const POSTER_LOGOS = new Map([
  ['horizon-pharmaceuticals-pvt-ltd', [498, 454, 1292, 590]],
  ['neutro-pharma', [549, 730, 778, 856]],
  ['cell-laboratories-pvt-ltd', [935, 732, 1241, 851]],
  ['med-life-pharmaceuticals', [311, 1004, 575, 1144]],
  ['hilton-pharma', [671, 998, 820, 1145]],
  ['genix', [918, 1020, 1171, 1121]],
  ['solace-pharma', [1246, 1004, 1446, 1141]],
  ['cotton-craft', [314, 1311, 535, 1413]],
  ['getz-pharma', [563, 1324, 758, 1398]],
  ['pharmevo', [786, 1309, 998, 1414]],
  ['hiranis-pharmaceuticals-pvt-limited', [1033, 1315, 1218, 1410]],
  ['nabiqasim-pharma', [1266, 1325, 1464, 1399]],
  ['agp', [333, 1499, 507, 1584]],
  ['shaigan', [603, 1477, 711, 1611]],
  ['chiesi', [796, 1515, 998, 1575]],
  ['atco', [1044, 1482, 1183, 1608]],
  ['rech-international', [1278, 1500, 1455, 1589]],
  ['ccl', [100, 1820, 279, 1889]],
  ['searle-pakistan-limited', [340, 1826, 504, 1881]],
  ['herbion-pharma', [573, 1821, 744, 1890]],
  ['genetics-pharmaceuticals', [839, 1789, 945, 1917]],
  ['pfp', [1098, 1834, 1161, 1869]],
  ['matrix', [1294, 1796, 1436, 1911]],
  ['scotmann', [1507, 1818, 1695, 1893]],
  ['helix-pharma', [224, 1993, 386, 2060]],
  ['tabros', [473, 1974, 585, 2085]],
  ['macter', [699, 1974, 840, 2086]],
  ['allied', [956, 2008, 1048, 2045]],
  ['bionix', [1188, 2009, 1287, 2045]],
  ['martin-dow', [1386, 1977, 1558, 2080]],
  ['ferozsons-laboratories-limited', [77, 2179, 269, 2229]],
  ['sami-pharmaceuticals', [378, 2149, 472, 2255]],
  ['gentek-pharma', [553, 2163, 779, 2242]],
  ['pharmedic', [789, 2174, 980, 2229]],
  ['bosch', [1045, 2144, 1193, 2260]],
  ['jenner-pharmaceuticals', [1290, 2146, 1440, 2259]],
  ['rifa-life-sciences', [1515, 2168, 1689, 2236]],
  ['dyson-research-laboratories', [333, 2334, 541, 2413]],
  ['maq', [572, 2340, 747, 2412]],
  ['aster-pharmacy', [804, 2341, 990, 2413]],
  ['mcolson-research-laboratories', [1037, 2342, 1230, 2412]],
  ['hi-zone-pharma-pvt-ltd', [1296, 2317, 1442, 2435]],
]);

function sponsorCard(sponsor) {
  const { id, name, website, logo } = sponsor;
  const bounds = POSTER_LOGOS.get(id);
  let graphic = '';
  if (logo) {
    graphic = `<img src="${esc(logo)}" alt="" loading="lazy">`;
  } else if (bounds) {
    const [left, top, right, bottom] = bounds;
    const width = right - left;
    const height = bottom - top;
    const crop = `--crop-width:${width / height * 64}px;aspect-ratio:${width} / ${height}`;
    const position = `width:${1787 / width * 100}%;left:${-left / width * 100}%;top:${-top / height * 100}%`;
    graphic = `<span class="sponsor-logo-crop" style="${crop}"><img src="data/sponsors-2026.jpg" alt="" style="${position}" loading="lazy"></span>`;
  }
  const content = `${graphic}<b>${esc(name)}</b>`;
  return website
    ? `<a class="logo-cell" href="${esc(website)}" target="_blank" rel="noopener">${content}</a>`
    : `<div class="logo-cell">${content}</div>`;
}

export function sponsors() {
  const list = store.data.sponsors;
  const poster = store.data.event.sponsorPoster;
  const tiers = [...TIERS, ...new Set(list.map((s) => s.tier).filter((t) => !TIERS.includes(t)))];
  const body = list.length
    ? tiers.map((t) => {
        const ss = list.filter((s) => s.tier === t);
        return ss.length ? `<div class="card"><h3>${esc(t)} partners</h3><div class="logo-grid">${ss.map(sponsorCard).join('')}</div></div>` : '';
      }).join('')
    : `<div class="highlight-card center">${icon('award', 'big')}<h3>Sponsor list unavailable</h3><p>The conference site has not published a sponsor list.</p></div>`;
  return { html: `<div class="page narrow"><h1 class="page-title">Sponsors & partners</h1><p class="lead">The organisations supporting ORTHOCON 2026.</p>${poster ? `<details class="accordion"><summary>Official sponsor poster${icon('chevron')}</summary><a href="${esc(poster)}" target="_blank" rel="noopener"><img src="${esc(poster)}" alt="Official ORTHOCON 2026 sponsor poster" loading="lazy"></a></details>` : ''}${body}</div>` };
}
