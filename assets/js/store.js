// Data + on-device state.
// Flow: show cached copy instantly → fetch the live content API in background →
// re-render if anything changed. Falls back to bundled official content.
import { CONFIG } from './config.js?v1.0.19';

const K = (k) => CONFIG.STORAGE_PREFIX + k;
const read = (k, d) => { try { const v = localStorage.getItem(K(k)); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(K(k), JSON.stringify(v)); } catch {} };

export const store = {
  data: null,
  source: 'none',          // 'live' | 'cache' | 'bundled'
  saved: read('saved', []),         // session ids
  bookmarks: read('bookmarks', []), // abstract ids
  seenNotices: read('seen_notices', []),
  listeners: new Set(),
};

export function onChange(fn) { store.listeners.add(fn); }
function emit() { store.listeners.forEach((fn) => fn()); }

function normalise(d) {
  d.speakers ||= []; d.sessions ||= []; d.abstracts ||= []; d.exhibitors ||= [];
  d.sponsors ||= []; d.announcements ||= []; d.faqs ||= []; d.event ||= {};
  const exhibitorsByName = new Map(d.exhibitors.map((entry) => [entry.name.trim().toLowerCase(), entry]));
  const exhibitorsById = new Map(d.exhibitors.map((entry) => [String(entry.id), entry]));
  for (const sponsor of d.sponsors) {
    const name = sponsor.name.trim().toLowerCase();
    const exhibitor = exhibitorsByName.get(name) || exhibitorsById.get(String(sponsor.id));
    if (exhibitor) {
      exhibitor.sponsorId = sponsor.id;
      exhibitor.logo ||= sponsor.logo;
      exhibitor.website ||= sponsor.website;
    } else {
      d.exhibitors.push({ ...sponsor, sponsorId: sponsor.id, category: sponsor.tier });
    }
  }
  d.sessions.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  d._speakerMap = Object.fromEntries(d.speakers.map((s) => [String(s.id), s]));
  return d;
}

async function fetchJSON(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    if (!j?.event || j.isDemo) throw new Error('bad payload');
    return j;
  } finally {
    clearTimeout(timeout);
  }
}

export async function loadData() {
  const cached = read('official_bundle', null);
  if (cached?.event && !cached.isDemo) { store.data = normalise(cached); store.source = 'cache'; }
  else {
    try { store.data = normalise(await fetchJSON(CONFIG.FALLBACK_URL)); store.source = 'bundled'; }
    catch { store.data = normalise({}); }
  }
  refresh(); // don't await – UI renders immediately
}

export async function refresh(manual = false) {
  if (!CONFIG.API_URL) return false;
  try {
    const live = await fetchJSON(CONFIG.API_URL);
    const changed = JSON.stringify(live) !== JSON.stringify(read('official_bundle', null));
    write('official_bundle', live);
    store.source = 'live';
    if (changed || manual) { store.data = normalise(live); emit(); }
    return true;
  } catch {
    return false;
  }
}

export function toggleSaved(id) {
  id = String(id);
  store.saved = store.saved.includes(id) ? store.saved.filter((x) => x !== id) : [...store.saved, id];
  write('saved', store.saved);
  return store.saved.includes(id);
}
export function isSaved(id) { return store.saved.includes(String(id)); }

export function toggleBookmark(id) {
  id = String(id);
  store.bookmarks = store.bookmarks.includes(id) ? store.bookmarks.filter((x) => x !== id) : [...store.bookmarks, id];
  write('bookmarks', store.bookmarks);
  return store.bookmarks.includes(id);
}
export function isBookmarked(id) { return store.bookmarks.includes(String(id)); }

export function clearSaved() { store.saved = []; write('saved', []); }

export function unreadCount() {
  return (store.data?.announcements || []).filter((n) => !store.seenNotices.includes(String(n.id))).length;
}
export function markNoticesSeen() {
  store.seenNotices = (store.data?.announcements || []).map((n) => String(n.id));
  write('seen_notices', store.seenNotices);
}

export function speaker(id) { return store.data?._speakerMap[String(id)]; }


export function sessionMatches(session, query) {
  const names = (session.speakers || []).map((id) => speaker(id)?.name);
  const presentations = (session.presentations || []).flatMap((item) => [item.title, item.group, item.credit]);
  return [session.title, session.hall, session.type, session.track, session.description, ...names, ...presentations]
    .join(' ').toLowerCase().includes(query);
}
