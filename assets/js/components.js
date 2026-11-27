// Reusable UI pieces shared by several screens.
import { icon, iconFilled } from './icons.js';
import { esc, avatar, fmt } from './utils.js';
import { isSaved, isBookmarked, speaker } from './store.js';

const TRACK_TONE = { Trauma: 'gold', Arthroplasty: 'gold', Spine: 'blue', Research: 'purple', Paediatrics: 'pink' };
export const tone = (track) => TRACK_TONE[track] || '';

export function starBtn(id) {
  const on = isSaved(id);
  return `<button class="star ${on ? 'on' : ''}" data-save="${esc(id)}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} My Agenda">${on ? iconFilled('star') : icon('star')}</button>`;
}

export function sessionCard(s, { showDate = false } = {}) {
  const names = (s.speakers || []).map((id) => speaker(id)?.name).filter(Boolean);
  return `<article class="session">
    <a class="session-time" href="#/session/${esc(s.id)}">${showDate ? `<em>${esc(fmt.short(s.date))}</em>` : ''}<b>${esc(s.start)}</b><span>${esc(s.end)}</span></a>
    <a class="session-body" href="#/session/${esc(s.id)}">
      <h3>${esc(s.title)}</h3>
      <p>${icon('pin')} ${esc(s.hall || 'TBA')}</p>
      ${names.length ? `<p class="session-speakers">${icon('user')} ${esc(names.join(', '))}</p>` : ''}
      <span class="tag ${tone(s.track)}">${esc(s.type || s.track || 'Session')}</span>
    </a>
    ${starBtn(s.id)}
  </article>`;
}

export function personRow(p) {
  const sub = [p.role, p.country].filter(Boolean).join(' · ');
  return `<a class="row-card" href="#/speaker/${esc(p.id)}">${avatar(p)}<span class="row-content"><b>${esc(p.name)}</b><small>${esc(sub)}</small></span>${icon('chevron', 'go')}</a>`;
}

export function personTile(p) {
  return `<a class="person-tile" href="#/speaker/${esc(p.id)}">${avatar(p, 'lg')}<b>${esc(p.name)}</b><small>${esc([p.role, p.country].filter(Boolean).join(' · '))}</small></a>`;
}

export function abstractRow(a) {
  const on = isBookmarked(a.id);
  return `<a class="row-card" href="#/abstract/${esc(a.id)}"><span class="avatar sq">${icon(a.kind === 'Poster' ? 'layers' : 'file')}</span><span class="row-content"><b>${esc(a.title)}</b><small>${esc(a.authors)}</small><span class="tag-row"><span class="tag">${esc(a.field)}</span>${a.kind ? `<span class="tag ghost">${esc(a.kind)}</span>` : ''}${on ? `<span class="tag gold">${iconFilled('bookmark')} Saved</span>` : ''}</span></span>${icon('chevron', 'go')}</a>`;
}

export function exhibitorRow(x) {
  return `<a class="row-card" href="#/exhibitor/${esc(x.id)}">${x.logo ? `<span class="avatar sq logo"><img src="${esc(x.logo)}" alt="" loading="lazy"></span>` : `<span class="avatar sq">${icon('store')}</span>`}<span class="row-content"><b>${esc(x.name)}</b><small>${esc([x.category, x.booth].filter(Boolean).join(' · '))}</small></span>${icon('chevron', 'go')}</a>`;
}

export function linkRow(ic, title, sub, href, ext = false) {
  return `<a class="row-card" href="${esc(href)}" ${ext ? 'target="_blank" rel="noopener"' : ''}><span class="avatar sq">${icon(ic)}</span><span class="row-content"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${icon(ext ? 'external' : 'chevron', 'go')}</a>`;
}

export function searchBox(id, placeholder, value = '') {
  return `<label class="searchbox">${icon('search')}<input id="${id}" type="search" placeholder="${esc(placeholder)}" value="${esc(value)}" autocomplete="off" enterkeyhint="search"></label>`;
}

export function demoNotice(data, text) {
  return data?.isDemo ? `<div class="notice">${icon('info')}<span>${esc(text)}</span></div>` : '';
}
