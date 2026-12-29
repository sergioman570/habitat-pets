/* Habitat Pets — shared UI helpers */

import { icon } from './icons.js';
import { sfx, haptic } from './audio.js';
import * as S from './store.js';

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function frag(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
}

/* ---------------------------------------------------------------- toasts */

const ICON_FOR = {
  care: 'heart', good: 'sparkle', play: 'ball', contest: 'medal',
  adventure: 'map', unlock: 'gift', growth: 'sparkle', bond: 'heart',
};

export function toast(text, { kind = 'care', avatar = null, ms = 3800 } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const node = el(`<div class="toast toast--${kind}">
    ${avatar ? `<div class="toast__av">${avatar}</div>` : `<div class="toast__av">${icon(ICON_FOR[kind] || 'paw')}</div>`}
    <div class="grow">${text}</div>
  </div>`);
  host.appendChild(node);
  const kill = () => {
    node.classList.add('is-out');
    setTimeout(() => node.remove(), 260);
  };
  node.addEventListener('click', kill);
  setTimeout(kill, ms);
  // keep at most 3 on screen
  while (host.children.length > 3) host.firstElementChild.remove();
}

/* a pet-voiced notification */
export function petNotice(pet, line, opts = {}) {
  const moodWord = opts.mood || 'care';
  toast(`<b>${esc(pet.name)}</b> &mdash; ${esc(line)}`, { kind: moodWord, ms: opts.ms || 4600 });
}

/* ---------------------------------------------------------------- modal */

let modalStack = [];

export function openSheet({ title, sub, body, actions = [], onMount, dismissible = true, wide = false }) {
  const root = document.getElementById('modal-root');
  root.hidden = false;
  root.innerHTML = '';
  const scrim = el('<div class="modal__scrim"></div>');
  const sheet = el(`<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title || 'Dialog')}">
    <div class="modal__grip"></div>
    ${title ? `<div class="modal__title">${esc(title)}</div>` : ''}
    ${sub ? `<div class="modal__sub">${sub}</div>` : ''}
    <div class="modal__body"></div>
    ${actions.length ? '<div class="modal__actions"></div>' : ''}
  </div>`);
  sheet.querySelector('.modal__body').innerHTML = body || '';
  const actWrap = sheet.querySelector('.modal__actions');
  if (actWrap) {
    actions.forEach((a) => {
      const b = el(`<button class="btn ${a.variant ? `btn--${a.variant}` : ''}" type="button">${esc(a.label)}</button>`);
      b.addEventListener('click', () => {
        sfx('tap');
        if (a.onClick) {
          const keep = a.onClick();
          if (keep === false) return;
        }
        closeSheet();
      });
      actWrap.appendChild(b);
    });
  }
  root.appendChild(scrim);
  root.appendChild(sheet);
  if (dismissible) scrim.addEventListener('click', closeSheet);
  document.body.style.overflow = 'hidden';

  const entry = { root, close: closeSheet };
  modalStack.push(entry);

  if (onMount) {
    setTimeout(() => onMount(sheet.querySelector('.modal__body'), sheet), 0);
  }
  return entry;
}

export function closeSheet() {
  const root = document.getElementById('modal-root');
  if (!root || root.hidden) return;
  root.hidden = true;
  root.innerHTML = '';
  modalStack = [];
  document.body.style.overflow = '';
}

export function confirmSheet({ title, sub, body = '', confirmLabel = 'Yes', cancelLabel = 'Not now', danger = false }) {
  return new Promise((resolve) => {
    openSheet({
      title, sub, body,
      actions: [
        { label: cancelLabel, onClick: () => resolve(false) },
        { label: confirmLabel, variant: danger ? 'primary' : 'sage', onClick: () => resolve(true) },
      ],
    });
  });
}

/* ---------------------------------------------------------------- misc */

export function pressable(node, fn) {
  node.addEventListener('click', (e) => {
    sfx('tap');
    fn(e);
  });
  return node;
}

export function bindTap(node, fn) {
  node.addEventListener('click', fn);
  return node;
}

export function pct(v) { return Math.max(0, Math.min(100, v)); }

export function meterHTML({ key, label, value, color, icon: ic, showValue = true }) {
  const low = value < 25;
  return `<div class="meter ${low ? 'is-low' : ''}" data-meter="${key}" title="${esc(label)}: ${Math.round(value)}">
    <div class="meter__icon">${icon(ic || 'paw')}</div>
    <div class="meter__label">${esc(label)}</div>
    ${showValue ? `<div class="meter__val">${Math.round(value)}</div>` : ''}
    <div class="meter__track"><div class="meter__fill" style="width:${pct(value)}%;background:${color}"></div></div>
  </div>`;
}

export function chip(text, kind = '') {
  return `<span class="chip ${kind ? `chip--${kind}` : ''}">${esc(text)}</span>`;
}

export function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallback());
  }
  return Promise.resolve(fallback());
  function fallback() {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
}

export function download(filename, text, type = 'application/json') {
  try {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 400);
    return true;
  } catch (e) { return false; }
}

export function confetti(n = 26) {
  if (S.motionReduced()) return;
  const colors = ['#c96b4a', '#e8b04b', '#7d9a6b', '#7fa9c4', '#d98a92', '#8b7bb8'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.background = colors[i % colors.length];
    c.style.left = `${8 + Math.random() * 84}%`;
    c.style.top = `${-8 - Math.random() * 20}px`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.5}s`;
    c.style.transform = `rotate(${Math.random() * 180}deg)`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3600);
  }
}

export function timeAgo(ms) {
  const d = Date.now() - ms;
  if (ms > Date.now()) {
    const future = ms - Date.now();
    const m = Math.round(future / 60000);
    if (m < 60) return `in ${m} min`;
    return `in ${Math.round(m / 60)} hr`;
  }
  const m = Math.round(d / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const dd = Math.round(h / 24);
  return `${dd} day${dd === 1 ? '' : 's'} ago`;
}

export function fmtClock(ms) {
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function fmtDate(ms) {
  const d = new Date(ms);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function ordSuffix(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
