import { icon, iconFilled } from '../icons.js';
import { esc, empty, $, debounce } from '../utils.js';
import { store, isBookmarked } from '../store.js';
import { abstractRow, searchBox, demoNotice } from '../components.js';

const ui = { q: '', kind: 'All' };

function results() {
  const q = ui.q.toLowerCase().trim();
  const list = store.data.abstracts.filter((a) => (ui.kind === 'All' || a.kind === ui.kind) && (!q || `${a.title} ${a.field} ${a.authors} ${a.body}`.toLowerCase().includes(q)));
  return list.length ? `<div class="card-grid">${list.map(abstractRow).join('')}</div>` : empty('No abstracts found', 'Try a different keyword.', 'file');
}

export function abstracts() {
  const d = store.data;
  const kinds = ['All', ...new Set(d.abstracts.map((a) => a.kind).filter(Boolean))];
  return {
    html: `<div class="page">
      <h1 class="page-title">Abstracts & posters</h1>
      <p class="lead">Browse scientific research abstracts and e-poster presentations.</p>
      <div class="filters">${searchBox('ab-q', 'Search research topics…', ui.q)}</div>
      <div class="chips">${kinds.map((k) => `<button class="chip ${ui.kind === k ? 'active' : ''}" data-kind="${esc(k)}">${k === 'All' ? 'All' : esc(k) + 's'}</button>`).join('')}</div>
      <div id="ab-list">${results()}</div>
      ${demoNotice(d, 'Research titles and summaries shown are sample entries, not accepted ORTHOCON submissions.')}
    </div>`,
    mount(root) {
      $('#ab-q', root).oninput = debounce((e) => { ui.q = e.target.value; $('#ab-list', root).innerHTML = results(); });
      root.querySelectorAll('[data-kind]').forEach((b) => (b.onclick = () => { ui.kind = b.dataset.kind; window.__rerender(); }));
    },
  };
}

export function abstractDetail({ id }) {
  const a = store.data.abstracts.find((x) => String(x.id) === id);
  if (!a) return { html: `<div class="page">${empty('Abstract not found', 'It may have been removed.', 'file')}</div>` };
  const on = isBookmarked(a.id);
  return {
    title: 'Abstract',
    html: `<div class="page narrow">
      <section class="detail-hero">
        <span class="tag on-dark">${esc(a.field)}${a.kind ? ' · ' + esc(a.kind) : ''}</span>
        <h1>${esc(a.title)}</h1>
        <p>${icon('users')} ${esc(a.authors)}</p>
      </section>
      <div class="card"><h3>Abstract</h3><p class="pre">${esc(a.body)}</p></div>
      <div class="btn-row">
        <button class="btn ${on ? 'outline' : ''}" data-bookmark="${esc(a.id)}" data-rerender>${on ? iconFilled('bookmark') + ' Saved' : icon('bookmark') + ' Bookmark'}</button>
        ${a.pdf ? `<a class="btn outline" href="${esc(a.pdf)}" target="_blank" rel="noopener">${icon('download')} Open PDF</a>` : ''}
      </div>
    </div>`,
  };
}
