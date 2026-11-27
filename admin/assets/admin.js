/* ORTHOCON Admin Dashboard
   Schema-driven editor: to add a field, add it to SECTIONS below. */
(function () {
  'use strict';
  const root = document.getElementById('admin');
  const CSRF = root.dataset.csrf, USER = root.dataset.user, BASE = root.dataset.base;

  /* ───────── Schema ───────── */
  const CATEGORIES = ['International', 'National', 'Committee'];
  const TIERS = ['Platinum', 'Gold', 'Silver', 'Supporting'];

  const SECTIONS = [
    { key: 'dashboard', label: 'Dashboard', icon: '◧' },
    {
      key: 'event', label: 'Event settings', icon: '⚙', type: 'form', group: 'Conference',
      fields: [
        { k: 'name', label: 'Conference name' },
        { k: 'edition', label: 'Edition line', help: 'e.g. 37th International Pak Orthocon' },
        { k: 'organiser', label: 'Organiser' },
        { k: 'theme', label: 'Theme', type: 'textarea', rows: 2 },
        { k: 'startDate', label: 'Start date', type: 'date', half: true },
        { k: 'endDate', label: 'End date', type: 'date', half: true },
        { k: 'venue', label: 'Venue', half: true },
        { k: 'city', label: 'City / country', half: true },
        { k: 'mapsUrl', label: 'Google Maps link', type: 'url' },
        { k: 'programmePdf', label: 'Full programme PDF', type: 'file', accept: 'application/pdf', help: 'Upload a new PDF any time; the app’s “Full programme (PDF)” button always opens this file.' },
        { k: 'highlights', label: 'Conference highlights / focus', type: 'textarea', rows: 3 },
        { k: 'website', label: 'Conference website', type: 'url' },
        { k: 'registerUrl', label: 'Registration link', type: 'url', half: true },
        { k: 'abstractUrl', label: 'Abstract submission link', type: 'url', half: true },
        { k: 'secretariat.address', label: 'Secretariat address', type: 'textarea', rows: 2 },
        { k: 'secretariat.phones', label: 'Secretariat phones', type: 'list', help: 'Separate numbers with commas', half: true },
        { k: 'secretariat.email', label: 'Secretariat email', type: 'email', half: true },
      ],
    },
    {
      key: 'sessions', label: 'Programme sessions', icon: '▣', type: 'list', path: 'sessions', idPrefix: 's', group: 'Conference',
      title: (x) => x.title, sort: (a, b) => (a.date + a.start).localeCompare(b.date + b.start),
      columns: [['date', 'Date'], ['start', 'Time', (x) => `${x.start || ''}–${x.end || ''}`], ['title', 'Title'], ['hall', 'Hall'], ['track', 'Track']],
      filter: { k: 'date', label: 'All days' },
      fields: [
        { k: 'title', label: 'Session title', required: true },
        { k: 'date', label: 'Date', type: 'date', required: true, third: true },
        { k: 'start', label: 'Start', type: 'time', required: true, third: true },
        { k: 'end', label: 'End', type: 'time', required: true, third: true },
        { k: 'hall', label: 'Hall / room', half: true, suggest: 'sessions.hall' },
        { k: 'type', label: 'Session type', half: true, suggest: 'sessions.type', help: 'e.g. Plenary, Workshop, Free papers' },
        { k: 'track', label: 'Track (used for filters)', suggest: 'sessions.track' },
        { k: 'speakers', label: 'Speakers / faculty', type: 'speakers' },
        { k: 'description', label: 'Description', type: 'textarea', rows: 4 },
      ],
    },
    {
      key: 'speakers', label: 'Speakers & committee', icon: '♙', type: 'list', path: 'speakers', idFrom: 'name', group: 'Conference',
      title: (x) => x.name,
      columns: [['photo', '', (x) => thumb(x.photo)], ['name', 'Name'], ['role', 'Role'], ['country', 'Country'], ['category', 'Category']],
      filter: { k: 'category', label: 'All categories' },
      fields: [
        { k: 'name', label: 'Full name (with title)', required: true },
        { k: 'role', label: 'Speciality / role', half: true },
        { k: 'country', label: 'Country', half: true },
        { k: 'category', label: 'Category', type: 'select', options: CATEGORIES, help: '“Committee” shows on the Organizing Committee page' },
        { k: 'photo', label: 'Photo', type: 'image' },
        { k: 'bio', label: 'Biography', type: 'textarea', rows: 5 },
      ],
    },
    {
      key: 'abstracts', label: 'Abstracts & posters', icon: '▤', type: 'list', path: 'abstracts', idPrefix: 'a', group: 'Research',
      title: (x) => x.title,
      columns: [['title', 'Title'], ['authors', 'Authors'], ['field', 'Field'], ['kind', 'Type']],
      filter: { k: 'kind', label: 'All types' },
      fields: [
        { k: 'title', label: 'Title', required: true },
        { k: 'authors', label: 'Authors' },
        { k: 'field', label: 'Field / speciality', half: true, suggest: 'abstracts.field' },
        { k: 'kind', label: 'Type', type: 'select', options: ['Oral', 'Poster'], half: true },
        { k: 'body', label: 'Abstract text', type: 'textarea', rows: 8 },
        { k: 'pdf', label: 'PDF / e-poster file', type: 'file', accept: 'application/pdf,image/*' },
      ],
    },
    {
      key: 'exhibitors', label: 'Exhibitors', icon: '▥', type: 'list', path: 'exhibitors', idPrefix: 'e', group: 'Exhibition',
      title: (x) => x.name,
      columns: [['logo', '', (x) => thumb(x.logo)], ['name', 'Name'], ['category', 'Category'], ['booth', 'Booth']],
      fields: [
        { k: 'name', label: 'Company name', required: true },
        { k: 'category', label: 'Category / products', half: true },
        { k: 'booth', label: 'Booth / stall', half: true },
        { k: 'logo', label: 'Logo', type: 'image' },
        { k: 'website', label: 'Website', type: 'url' },
        { k: 'description', label: 'Description', type: 'textarea', rows: 4 },
      ],
    },
    {
      key: 'sponsors', label: 'Sponsors', icon: '✧', type: 'list', path: 'sponsors', idPrefix: 'sp', group: 'Exhibition',
      title: (x) => x.name,
      columns: [['logo', '', (x) => thumb(x.logo)], ['name', 'Name'], ['tier', 'Tier']],
      filter: { k: 'tier', label: 'All tiers' },
      fields: [
        { k: 'name', label: 'Sponsor name', required: true },
        { k: 'tier', label: 'Tier', type: 'select', options: TIERS },
        { k: 'logo', label: 'Logo', type: 'image' },
        { k: 'website', label: 'Website', type: 'url' },
      ],
    },
    {
      key: 'floorPlans', label: 'Floor plans', icon: '⌖', type: 'list', path: 'event.floorPlans', idPrefix: 'f', group: 'Exhibition',
      title: (x) => x.name,
      columns: [['image', '', (x) => thumb(x.image)], ['name', 'Floor / area']],
      fields: [
        { k: 'name', label: 'Floor / area name', required: true, help: 'e.g. Main level, Exhibition level' },
        { k: 'image', label: 'Floor plan image', type: 'image', required: true },
      ],
    },
    {
      key: 'announcements', label: 'Announcements', icon: '♪', type: 'list', path: 'announcements', idPrefix: 'n', group: 'Attendees',
      title: (x) => x.title, sort: (a, b) => String(b.date).localeCompare(String(a.date)),
      columns: [['date', 'Date'], ['title', 'Title'], ['body', 'Message', (x) => esc(String(x.body || '').slice(0, 80))]],
      fields: [
        { k: 'title', label: 'Title', required: true },
        { k: 'date', label: 'Date', type: 'date', default: () => new Date().toISOString().slice(0, 10) },
        { k: 'body', label: 'Message', type: 'textarea', rows: 4 },
      ],
      help: 'New announcements show a red badge on the bell icon in the app.',
    },
    {
      key: 'faqs', label: 'FAQs', icon: '?', type: 'list', path: 'faqs', group: 'Attendees', noId: true,
      title: (x) => x.q, columns: [['q', 'Question'], ['a', 'Answer', (x) => esc(String(x.a || '').slice(0, 90))]],
      fields: [{ k: 'q', label: 'Question', required: true }, { k: 'a', label: 'Answer', type: 'textarea', rows: 4 }],
    },
    { key: 'import', label: 'CSV import', icon: '⇪', group: 'Tools' },
    { key: 'backups', label: 'Backups', icon: '↺', group: 'Tools' },
    { key: 'account', label: 'Account', icon: '⚿', group: 'Tools' },
  ];

  /* ───────── State & helpers ───────── */
  const S = { content: null, section: location.hash.slice(1) || 'dashboard', q: '', filter: '', saving: false, savedOnServer: false };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const url = (u) => (!u ? '' : /^(https?:)?\/\//.test(u) || u.startsWith('data:') ? u : BASE + u);
  const thumb = (u) => (u ? `<img class="thumb" src="${esc(url(u))}" alt="">` : '<span class="thumb empty"></span>');
  const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  const set = (obj, path, val) => { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach((k) => (o = o[k] ??= {})); o[ks.at(-1)] = val; };
  const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/\b(prof|dr|maj|gen|retd|mr|ms|mrs)\b\.?/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
  const sectionDef = (k) => SECTIONS.find((s) => s.key === k);
  const list = (sec) => { let a = get(S.content, sec.path); if (!Array.isArray(a)) { a = []; set(S.content, sec.path, a); } return a; };

  function uniqueId(sec, item) {
    const arr = list(sec);
    const used = new Set(arr.map((x) => String(x.id)));
    let base = sec.idFrom ? slug(item[sec.idFrom] || '') : sec.idPrefix || 'x';
    if (sec.idFrom && !used.has(base)) return base;
    let n = sec.idFrom ? 2 : arr.length + 1;
    while (used.has(sec.idFrom ? `${base}-${n}` : `${base}${n}`)) n++;
    return sec.idFrom ? `${base}-${n}` : `${base}${n}`;
  }

  async function api(action, { method = 'GET', body, params = '' } = {}) {
    const opts = { method, headers: { 'X-CSRF-Token': CSRF }, credentials: 'same-origin' };
    if (body instanceof FormData) opts.body = body;
    else if (body) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
    const r = await fetch(`api.php?action=${action}${params}`, opts);
    const j = await r.json().catch(() => ({ error: 'Server error' }));
    if (r.status === 401) { alert(j.error); location.reload(); }
    if (!r.ok || j.error) throw new Error(j.error || 'Request failed');
    return j;
  }

  async function save(msg = 'Saved. Live in the app now.') {
    S.saving = true; status('Saving…', 'busy');
    try { const r = await api('save', { method: 'POST', body: { content: S.content } }); S.content.updated = r.updated; S.savedOnServer = true; status(msg, 'ok'); return true; }
    catch (e) { status(e.message, 'err'); alert('Could not save: ' + e.message); return false; }
    finally { S.saving = false; }
  }

  let stTimer;
  function status(text, kind = '') {
    const el = $('#status'); if (!el) return;
    el.className = 'status ' + kind; el.textContent = text;
    clearTimeout(stTimer); if (kind === 'ok') stTimer = setTimeout(() => { el.className = 'status'; el.textContent = lastSaved(); }, 3500);
  }
  const lastSaved = () => (S.content?.updated && S.savedOnServer ? 'Last saved ' + new Date(S.content.updated).toLocaleString() : 'Not saved yet. Showing sample data');

  async function upload(file) {
    const fd = new FormData(); fd.append('file', file);
    status('Uploading ' + file.name + '…', 'busy');
    const r = await api('upload', { method: 'POST', body: fd });
    status('Uploaded', 'ok');
    return r.url;
  }

  /* ───────── Layout ───────── */
  function layout() {
    const groups = [];
    SECTIONS.forEach((s) => { const g = s.group || ''; let x = groups.find((y) => y[0] === g); if (!x) groups.push((x = [g, []])); x[1].push(s); });
    root.innerHTML = `
      <aside class="side">
        <div class="brand"><img src="${BASE}assets/icons/icon-192.png" alt=""><div><b>ORTHOCON</b><small>Content dashboard</small></div></div>
        <nav>${groups.map(([g, ss]) => `${g ? `<p class="nav-h">${g}</p>` : ''}${ss.map((s) => `<a href="#${s.key}" data-sec="${s.key}"><span class="ic">${s.icon}</span>${s.label}${s.path ? `<em data-count="${s.key}"></em>` : ''}</a>`).join('')}`).join('')}</nav>
        <div class="side-foot"><a class="btn ghost block" href="${BASE}" target="_blank">Open app ↗</a><a class="logout" href="?logout=1">Sign out (${esc(USER)})</a></div>
      </aside>
      <div class="main">
        <header class="top"><button class="menu" id="menu" aria-label="Menu">☰</button><h1 id="h"></h1><span id="status" class="status"></span></header>
        <section id="body" class="body"></section>
      </div>
      <div id="drawer"></div>`;
    $('#menu').onclick = () => document.body.classList.toggle('nav-open');
    root.querySelector('.side nav').onclick = () => document.body.classList.remove('nav-open');
    window.onhashchange = () => { S.section = location.hash.slice(1) || 'dashboard'; S.q = ''; S.filter = ''; render(); };
  }

  function counts() {
    SECTIONS.filter((s) => s.path).forEach((s) => { const el = root.querySelector(`[data-count="${s.key}"]`); if (el) el.textContent = list(s).length; });
  }

  function render() {
    const sec = sectionDef(S.section) || SECTIONS[0];
    root.querySelectorAll('[data-sec]').forEach((a) => a.classList.toggle('on', a.dataset.sec === sec.key));
    $('#h').textContent = sec.label;
    status(lastSaved());
    counts();
    const body = $('#body');
    if (sec.key === 'dashboard') body.innerHTML = dashboard();
    else if (sec.type === 'form') return renderForm(sec, body);
    else if (sec.type === 'list') return renderList(sec, body);
    else if (sec.key === 'import') return renderImport(body);
    else if (sec.key === 'backups') return renderBackups(body);
    else if (sec.key === 'account') return renderAccount(body);
    bindDashboard(body);
  }

  /* ───────── Dashboard ───────── */
  function dashboard() {
    const c = S.content;
    const cards = SECTIONS.filter((s) => s.path && s.key !== 'floorPlans').map((s) => `<a class="stat" href="#${s.key}"><span>${s.icon}</span><b>${list(s).length}</b><small>${s.label}</small></a>`).join('');
    return `
      ${c.isDemo ? `<div class="banner warn"><div><b>Sample-data notices are ON.</b> The app shows “sample data” notes on programme, abstracts and exhibitors. Turn this off once real content is in.</div><button class="btn" id="demo-off">Turn off notices</button></div>` : ''}
      ${!S.savedOnServer ? `<div class="banner"><div><b>Welcome!</b> The dashboard has been pre-filled with sample content. Edit or replace it, and the first save makes it live.</div></div>` : ''}
      <div class="stats">${cards}</div>
      <div class="cards2">
        <div class="panel"><h3>Quick actions</h3>
          <a class="qa" href="#sessions">＋ Add a programme session</a>
          <a class="qa" href="#import">⇪ Import programme from CSV / Excel</a>
          <a class="qa" href="#event">⇧ Upload the latest programme PDF</a>
          <a class="qa" href="#announcements">♪ Post an announcement</a>
        </div>
        <div class="panel"><h3>How updates reach attendees</h3>
          <p>Every save goes live immediately. Open apps pick up changes when they are reopened, brought back to the foreground, or every 10 minutes.</p>
          <p>Attendees keep a copy on their phone, so the app still works offline at the venue.</p>
          <label class="check"><input type="checkbox" id="demo-toggle" ${c.isDemo ? 'checked' : ''}> Show “sample data” notices in the app</label>
        </div>
      </div>`;
  }
  function bindDashboard(body) {
    const off = async (v) => { S.content.isDemo = v; await save(v ? 'Sample notices turned on' : 'Sample notices turned off'); render(); };
    $('#demo-off', body)?.addEventListener('click', () => off(false));
    $('#demo-toggle', body)?.addEventListener('change', (e) => off(e.target.checked));
  }

  /* ───────── Field rendering ───────── */
  function suggestions(path) {
    const [p, k] = path.split('.');
    return [...new Set((S.content[p] || []).map((x) => x[k]).filter(Boolean))].sort();
  }

  function fieldHTML(f, val, idx) {
    const id = `f_${idx}`;
    const req = f.required ? 'required' : '';
    const cls = `field ${f.half ? 'half' : ''} ${f.third ? 'third' : ''}`;
    const help = f.help ? `<small class="help">${esc(f.help)}</small>` : '';
    const lab = `<label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>`;
    switch (f.type) {
      case 'textarea': return `<div class="${cls}">${lab}<textarea id="${id}" data-k="${f.k}" rows="${f.rows || 3}" ${req}>${esc(val)}</textarea>${help}</div>`;
      case 'select': return `<div class="${cls}">${lab}<select id="${id}" data-k="${f.k}"><option value="">—</option>${f.options.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${help}</div>`;
      case 'list': return `<div class="${cls}">${lab}<input id="${id}" data-k="${f.k}" data-list value="${esc((val || []).join(', '))}">${help}</div>`;
      case 'speakers': {
        const chosen = (val || []).map(String);
        const all = [...(S.content.speakers || [])].sort((a, b) => a.name.localeCompare(b.name));
        return `<div class="${cls}">${lab}<div class="picker" data-k="${f.k}" data-speakers>
          <input class="picker-search" placeholder="Search speakers to add…">
          <div class="picked">${chosen.map((id) => { const s = all.find((x) => String(x.id) === id); return s ? `<span class="pill" data-id="${esc(id)}">${esc(s.name)} <button type="button" aria-label="Remove">×</button></span>` : ''; }).join('')}</div>
          <div class="picker-list">${all.map((s) => `<button type="button" data-add="${esc(s.id)}" ${chosen.includes(String(s.id)) ? 'hidden' : ''}>${esc(s.name)} <small>${esc(s.category || '')}</small></button>`).join('')}</div>
        </div><small class="help">Speaker not listed? Add them under “Speakers & committee” first.</small></div>`;
      }
      case 'image':
      case 'file': {
        const isPdf = /\.pdf($|\?)/i.test(val || '');
        return `<div class="${cls}">${lab}<div class="upload" data-k="${f.k}">
          <div class="preview">${val ? (f.type === 'image' && !isPdf ? `<img src="${esc(url(val))}" alt="">` : `<a href="${esc(url(val))}" target="_blank">📄 ${esc(String(val).split('/').pop())}</a>`) : '<span class="muted">No file</span>'}</div>
          <div class="upload-row"><label class="btn ghost small">Choose file<input type="file" accept="${f.accept || 'image/*'}" hidden></label>
          <input class="upload-url" placeholder="…or paste a link" value="${esc(val)}">${val ? '<button type="button" class="btn ghost small" data-clear>Remove</button>' : ''}</div>
        </div>${help}</div>`;
      }
      default: {
        const dl = f.suggest ? `<datalist id="dl_${idx}">${suggestions(f.suggest).map((s) => `<option value="${esc(s)}">`).join('')}</datalist>` : '';
        return `<div class="${cls}">${lab}<input id="${id}" data-k="${f.k}" type="${f.type || 'text'}" value="${esc(val)}" ${req} ${f.suggest ? `list="dl_${idx}"` : ''}>${dl}${help}</div>`;
      }
    }
  }

  function bindFields(form) {
    // Uploads
    form.querySelectorAll('.upload').forEach((box) => {
      const urlIn = box.querySelector('.upload-url');
      const prev = box.querySelector('.preview');
      const showPrev = (v) => { prev.innerHTML = v ? (/\.(png|jpe?g|webp|gif)($|\?)/i.test(v) ? `<img src="${esc(url(v))}" alt="">` : `<a href="${esc(url(v))}" target="_blank">📄 ${esc(v.split('/').pop())}</a>`) : '<span class="muted">No file</span>'; };
      box.querySelector('input[type=file]').onchange = async (e) => {
        const file = e.target.files[0]; if (!file) return;
        try { const u = await upload(file); urlIn.value = u; showPrev(u); } catch (err) { alert(err.message); status(err.message, 'err'); }
      };
      urlIn.oninput = () => showPrev(urlIn.value.trim());
      box.querySelector('[data-clear]')?.addEventListener('click', () => { urlIn.value = ''; showPrev(''); });
    });
    // Speaker picker
    form.querySelectorAll('[data-speakers]').forEach((pk) => {
      const picked = pk.querySelector('.picked'), lst = pk.querySelector('.picker-list'), search = pk.querySelector('.picker-search');
      const sync = () => { const ids = [...picked.querySelectorAll('[data-id]')].map((p) => p.dataset.id); lst.querySelectorAll('[data-add]').forEach((b) => (b.hidden = ids.includes(b.dataset.add) || !b.textContent.toLowerCase().includes(search.value.toLowerCase()))); };
      search.oninput = sync;
      search.onfocus = () => pk.classList.add('open');
      document.addEventListener('click', (e) => { if (!pk.contains(e.target)) pk.classList.remove('open'); });
      lst.onclick = (e) => { const b = e.target.closest('[data-add]'); if (!b) return; picked.insertAdjacentHTML('beforeend', `<span class="pill" data-id="${esc(b.dataset.add)}">${esc(b.firstChild.textContent.trim())} <button type="button">×</button></span>`); search.value = ''; sync(); search.focus(); };
      picked.onclick = (e) => { if (e.target.tagName === 'BUTTON') { e.target.parentElement.remove(); sync(); } };
    });
  }

  function readFields(form, fields, target) {
    fields.forEach((f) => {
      let v;
      if (f.type === 'speakers') v = [...form.querySelectorAll('[data-speakers] .picked [data-id]')].map((p) => p.dataset.id);
      else if (f.type === 'image' || f.type === 'file') v = form.querySelector(`.upload[data-k="${f.k}"] .upload-url`).value.trim();
      else {
        const el = form.querySelector(`[data-k="${f.k}"]`);
        v = el.hasAttribute('data-list') ? el.value.split(',').map((s) => s.trim()).filter(Boolean) : el.value.trim();
      }
      set(target, f.k, v);
    });
    return target;
  }

  /* ───────── Event settings form ───────── */
  function renderForm(sec, body) {
    const obj = get(S.content, sec.key) || {};
    body.innerHTML = `<form class="panel form" id="frm" novalidate><div class="grid">${sec.fields.map((f, i) => fieldHTML(f, get(obj, f.k) ?? '', i)).join('')}</div>
      <div class="form-actions"><button class="btn primary">Save settings</button></div></form>`;
    const form = $('#frm');
    bindFields(form);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const next = readFields(form, sec.fields, structuredClone(obj));
      S.content[sec.key] = { ...obj, ...next, floorPlans: obj.floorPlans || [] };
      await save();
    };
  }

  /* ───────── Lists ───────── */
  function renderList(sec, body) {
    const arr = list(sec);
    const q = S.q.toLowerCase();
    let rows = arr.map((x, i) => ({ x, i })).filter(({ x }) => (!q || JSON.stringify(x).toLowerCase().includes(q)) && (!S.filter || String(x[sec.filter?.k]) === S.filter));
    if (sec.sort) rows.sort((a, b) => sec.sort(a.x, b.x));
    const filterVals = sec.filter ? [...new Set(arr.map((x) => x[sec.filter.k]).filter(Boolean))].sort() : [];
    body.innerHTML = `
      ${sec.help ? `<p class="muted">${esc(sec.help)}</p>` : ''}
      <div class="toolbar">
        <input id="q" type="search" placeholder="Search ${esc(sec.label.toLowerCase())}…" value="${esc(S.q)}">
        ${sec.filter ? `<select id="flt"><option value="">${esc(sec.filter.label)}</option>${filterVals.map((v) => `<option ${v === S.filter ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>` : ''}
        <button class="btn primary" id="add">＋ Add new</button>
      </div>
      <div class="panel table-wrap">
        <table class="tbl"><thead><tr>${sec.columns.map(([, l]) => `<th>${esc(l)}</th>`).join('')}<th class="act"></th></tr></thead>
        <tbody>${rows.map(({ x, i }) => `<tr data-i="${i}">${sec.columns.map(([k, , fn]) => `<td data-label="${esc(sec.columns.find((c) => c[0] === k)[1])}">${fn ? fn(x) : esc(x[k])}</td>`).join('')}<td class="act"><button data-dup="${i}" title="Duplicate">⧉</button><button data-del="${i}" title="Delete">🗑</button></td></tr>`).join('') || `<tr><td colspan="${sec.columns.length + 1}" class="empty">Nothing here yet. Click “Add new”.</td></tr>`}</tbody></table>
      </div>
      <p class="muted small">${rows.length} of ${arr.length} shown</p>`;
    $('#q').oninput = (e) => { S.q = e.target.value; const pos = e.target.selectionStart; renderList(sec, body); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#flt')?.addEventListener('change', (e) => { S.filter = e.target.value; renderList(sec, body); });
    $('#add').onclick = () => openEditor(sec, -1);
    body.querySelector('tbody').onclick = async (e) => {
      const del = e.target.closest('[data-del]'), dup = e.target.closest('[data-dup]');
      if (del) {
        const item = arr[+del.dataset.del];
        if (!confirm(`Delete “${sec.title(item) || 'this item'}”? A backup is kept automatically.`)) return;
        arr.splice(+del.dataset.del, 1);
        if (sec.key === 'speakers') (S.content.sessions || []).forEach((s) => (s.speakers = (s.speakers || []).filter((id) => String(id) !== String(item.id))));
        await save('Deleted'); return renderList(sec, body);
      }
      if (dup) { const copy = structuredClone(arr[+dup.dataset.dup]); if (!sec.noId) copy.id = uniqueId(sec, copy); arr.splice(+dup.dataset.dup + 1, 0, copy); await save('Duplicated'); return openEditor(sec, +dup.dataset.dup + 1); }
      const tr = e.target.closest('tr[data-i]'); if (tr) openEditor(sec, +tr.dataset.i);
    };
  }

  function openEditor(sec, index) {
    const arr = list(sec);
    const isNew = index < 0;
    const item = isNew ? Object.fromEntries(sec.fields.map((f) => [f.k, f.default ? f.default() : f.type === 'speakers' ? [] : ''])) : structuredClone(arr[index]);
    if (isNew && sec.key === 'sessions' && S.filter) item.date = S.filter;
    const d = $('#drawer');
    d.innerHTML = `<div class="dr-back"></div><aside class="dr"><header><h2>${isNew ? 'Add' : 'Edit'} ${esc(sec.label.replace(/s$/, '').toLowerCase())}</h2><button class="x" aria-label="Close">×</button></header>
      <form id="dform" novalidate><div class="grid">${sec.fields.map((f, i) => fieldHTML(f, get(item, f.k) ?? '', 'd' + i)).join('')}</div>
      <footer><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary">${isNew ? 'Add' : 'Save changes'}</button></footer></form></aside>`;
    document.body.classList.add('drawer-open');
    const form = $('#dform');
    bindFields(form);
    const close = () => { d.innerHTML = ''; document.body.classList.remove('drawer-open'); };
    d.querySelector('.dr-back').onclick = close; d.querySelector('.x').onclick = close; d.querySelector('[data-close]').onclick = close;
    form.querySelector('input,textarea')?.focus();
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const next = readFields(form, sec.fields, item);
      if (sec.key === 'sessions' && next.end && next.start && next.end <= next.start) return alert('End time must be after start time.');
      if (sec.key === 'floorPlans' && !next.image) return alert('Please upload a floor plan image.');
      if (isNew) { if (!sec.noId) next.id = uniqueId(sec, next); arr.push(next); } else arr[index] = next;
      if (await save(isNew ? 'Added. Live in the app now.' : undefined)) { close(); render(); }
    };
  }

  /* ───────── CSV import ───────── */
  const TEMPLATES = {
    sessions: ['date', 'start', 'end', 'title', 'hall', 'type', 'track', 'speakers', 'description'],
    speakers: ['name', 'role', 'country', 'category', 'bio'],
    abstracts: ['title', 'authors', 'field', 'kind', 'body'],
    exhibitors: ['name', 'category', 'booth', 'website', 'description'],
  };
  const SAMPLE = {
    sessions: ['2026-12-17', '09:00', '10:00', 'Opening ceremony', 'Main Hall', 'Plenary', 'General', 'Prof. M. Shoaib; Prof. M. Arif Khan', 'Welcome address'],
    speakers: ['Prof. Jane Doe', 'Spine Surgery', 'UK', 'International', 'Short biography'],
    abstracts: ['Outcomes of ...', 'A. Khan, B. Ali', 'Spine', 'Oral', 'Abstract text'],
    exhibitors: ['Company name', 'Implants', 'Stall 12', 'https://example.com', 'About the company'],
  };

  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',' ) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  const normDate = (v) => { v = v.trim(); let m = v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return v; };
  const normTime = (v) => { v = v.trim().toLowerCase(); const m = v.match(/^(\d{1,2})[:.](\d{2})\s*(am|pm)?$/); if (!m) return v; let h = +m[1]; if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0; return `${String(h).padStart(2, '0')}:${m[2]}`; };

  function renderImport(body) {
    body.innerHTML = `
      <div class="panel">
        <h3>Import from a spreadsheet</h3>
        <p class="muted">Prepare the data in Excel or Google Sheets using the template columns, then use <b>File → Save as / Download → CSV</b> and upload it here. Dates can be <code>2026-12-17</code> or <code>17/12/2026</code>; times <code>09:00</code> or <code>9:00 AM</code>. In the sessions sheet, list speakers by full name separated by <b>;</b>. Any new names are created as speakers automatically.</p>
        <div class="grid">
          <div class="field third"><label>What are you importing?</label><select id="imp-type">${Object.keys(TEMPLATES).map((t) => `<option value="${t}">${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select></div>
          <div class="field third"><label>Mode</label><select id="imp-mode"><option value="append">Add to existing items</option><option value="replace">Replace all existing items</option></select></div>
          <div class="field third"><label>Template</label><button class="btn ghost" id="tpl" type="button">⇩ Download CSV template</button></div>
          <div class="field"><label>CSV file</label><input type="file" id="imp-file" accept=".csv,text/csv"></div>
        </div>
        <div id="imp-preview"></div>
      </div>`;
    let parsed = null;
    $('#tpl').onclick = () => {
      const t = $('#imp-type').value;
      const csv = [TEMPLATES[t], SAMPLE[t]].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = `orthocon-${t}-template.csv`; a.click();
    };
    const preview = () => {
      const t = $('#imp-type').value, box = $('#imp-preview');
      if (!parsed) return (box.innerHTML = '');
      const head = parsed[0].map((h) => h.trim().toLowerCase());
      const missing = TEMPLATES[t].filter((c) => ['title', 'name', 'date', 'start'].includes(c) && !head.includes(c));
      const rows = parsed.slice(1);
      box.innerHTML = `${missing.length ? `<div class="banner warn">Missing required column(s): <b>${missing.join(', ')}</b>. Check you picked the right type and template.</div>` : ''}
        <p><b>${rows.length}</b> rows found. Preview of the first rows:</p>
        <div class="table-wrap"><table class="tbl"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 8).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <button class="btn primary" id="do-imp" ${missing.length ? 'disabled' : ''}>Import ${rows.length} ${t}</button>`;
      $('#do-imp')?.addEventListener('click', () => doImport(t, head, rows));
    };
    $('#imp-file').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; parsed = parseCSV(await f.text()); preview(); };
    $('#imp-type').onchange = preview;
  }

  async function doImport(type, head, rows) {
    const mode = $('#imp-mode').value;
    if (mode === 'replace' && !confirm(`Replace ALL existing ${type}? A backup is kept automatically.`)) return;
    const sec = sectionDef(type);
    const arr = list(sec);
    if (mode === 'replace') arr.length = 0;
    const spSec = sectionDef('speakers');
    let created = 0;
    const speakerId = (name) => {
      const n = name.trim(); if (!n) return null;
      const sp = S.content.speakers.find((s) => s.name.toLowerCase() === n.toLowerCase());
      if (sp) return sp.id;
      const s = { name: n, role: '', country: '', category: 'National', photo: '', bio: '' };
      s.id = uniqueId(spSec, s); S.content.speakers.push(s); created++;
      return s.id;
    };
    rows.forEach((r) => {
      const o = {}; head.forEach((h, i) => (o[h] = (r[i] ?? '').trim()));
      let item;
      if (type === 'sessions') item = { date: normDate(o.date || ''), start: normTime(o.start || ''), end: normTime(o.end || ''), title: o.title, hall: o.hall || '', type: o.type || '', track: o.track || '', speakers: (o.speakers || '').split(/[;|]/).map(speakerId).filter(Boolean), description: o.description || '' };
      else if (type === 'speakers') { item = { name: o.name, role: o.role || '', country: o.country || '', category: CATEGORIES.find((c) => c.toLowerCase() === (o.category || '').toLowerCase()) || 'International', photo: '', bio: o.bio || '' }; const ex = arr.find((s) => s.name.toLowerCase() === item.name.toLowerCase()); if (ex) { Object.assign(ex, item, { photo: ex.photo }); return; } }
      else if (type === 'abstracts') item = { title: o.title, authors: o.authors || '', field: o.field || '', kind: /poster/i.test(o.kind) ? 'Poster' : 'Oral', body: o.body || '', pdf: '' };
      else item = { name: o.name, category: o.category || '', booth: o.booth || '', website: o.website || '', description: o.description || '', logo: '' };
      if (!(item.title || item.name)) return;
      item.id = uniqueId(sec, item); arr.push(item);
    });
    if (await save(`Imported ${rows.length} ${type}${created ? ` · ${created} new speakers created` : ''}`)) location.hash = type;
  }

  /* ───────── Backups ───────── */
  async function renderBackups(body) {
    body.innerHTML = '<div class="panel"><p class="muted">Loading…</p></div>';
    const { backups } = await api('backups');
    body.innerHTML = `<div class="panel"><h3>Automatic backups</h3><p class="muted">A copy is saved before every change (last ${backups.length ? backups.length : 0} kept). Restoring replaces the current content. The current version is backed up first, so you can undo.</p>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Saved at</th><th>Size</th><th class="act"></th></tr></thead><tbody>${backups.map((b) => `<tr><td>${new Date(b.time).toLocaleString()}</td><td>${(b.size / 1024).toFixed(1)} KB</td><td class="act"><button class="btn ghost small" data-restore="${esc(b.name)}">Restore</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">No backups yet. They appear after your first edits.</td></tr>'}</tbody></table></div>
      <h3 style="margin-top:24px">Export</h3><button class="btn ghost" id="export">⇩ Download current content (JSON)</button></div>`;
    body.onclick = async (e) => {
      const b = e.target.closest('[data-restore]');
      if (b && confirm('Restore this backup? Current content will be replaced.')) { await api('restore', { method: 'POST', params: '&name=' + encodeURIComponent(b.dataset.restore) }); await load(); status('Backup restored', 'ok'); render(); }
      if (e.target.id === 'export') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.content, null, 2)], { type: 'application/json' })); a.download = 'orthocon-content.json'; a.click(); }
    };
  }

  /* ───────── Account ───────── */
  function renderAccount(body) {
    body.innerHTML = `<form class="panel form" id="pw" style="max-width:480px"><h3>Change password</h3><p class="muted">Signed in as <b>${esc(USER)}</b>.</p>
      <div class="field"><label>Current password</label><input type="password" name="current" required autocomplete="current-password"></div>
      <div class="field"><label>New password (min 8 characters)</label><input type="password" name="new" required minlength="8" autocomplete="new-password"></div>
      <div class="form-actions"><button class="btn primary">Update password</button></div></form>`;
    $('#pw').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      try { await api('password', { method: 'POST', body: { current: f.current.value, new: f.new.value } }); f.reset(); status('Password updated', 'ok'); }
      catch (err) { alert(err.message); }
    };
  }

  /* ───────── Boot ───────── */
  async function load() { const r = await api('get'); S.content = r.content; S.savedOnServer = r.saved; S.content.event ||= {}; }
  window.addEventListener('beforeunload', (e) => { if (S.saving) { e.preventDefault(); e.returnValue = ''; } });
  (async () => {
    layout();
    $('#body').innerHTML = '<div class="panel"><p class="muted">Loading content…</p></div>';
    try { await load(); render(); } catch (e) { $('#body').innerHTML = `<div class="banner warn">Could not load content: ${esc(e.message)}</div>`; }
  })();
})();
