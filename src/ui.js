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

let liveTimer = null;
let alertTimer = null;

/* Screen-reader announcements through the page's live regions. Polite by
   default; urgent for errors and immediate results. */
export function announce(text, { urgent = false } = {}) {
  const region = document.getElementById(urgent ? 'sr-alert' : 'sr-live');
  if (!region) return;
  const body = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!body) return;
  region.textContent = '';
  if (urgent && alertTimer) clearTimeout(alertTimer);
  if (!urgent && liveTimer) clearTimeout(liveTimer);
  const t = setTimeout(() => { region.textContent = body; }, 30);
  if (urgent) alertTimer = t; else liveTimer = t;
}

export function toast(text, { kind = 'care', avatar = null, ms = 3800 } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const node = el(`<div class="toast toast--${kind}">
    ${avatar ? `<div class="toast__av">${avatar}</div>` : `<div class="toast__av">${icon(ICON_FOR[kind] || 'paw')}</div>`}
    <div class="grow">${text}</div>
  </div>`);
  host.appendChild(node);
  announce(node.textContent, { urgent: kind === 'care' && /low|hungry|thirsty|could not|did not|cannot/i.test(node.textContent || '') });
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
let activeTrap = null;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function focusableIn(container) {
  if (!container) return [];
  return [...container.querySelectorAll(FOCUSABLE)].filter((n) => (
    !n.hidden
    && n.getAttribute('aria-hidden') !== 'true'
    && (n.offsetParent !== null || n === document.activeElement)
  ));
}

/* Keep keyboard focus inside a dialog or overlay, close it on Escape and
   put focus back where it was when the dialog goes away. */
export function trapFocus(container, { onEscape, initial = null } = {}) {
  if (!container) return () => {};
  const previous = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
  if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1');
  const focusInside = (prefer) => {
    const list = focusableIn(container);
    const target = (prefer && container.contains(prefer) ? prefer : list[0]) || container;
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) {} }
  };
  const onKey = (e) => {
    if (e.key === 'Escape') {
      if (onEscape) { e.preventDefault(); e.stopPropagation(); onEscape(); }
      return;
    }
    if (e.key !== 'Tab') return;
    const list = focusableIn(container);
    if (!list.length) { e.preventDefault(); try { container.focus({ preventScroll: true }); } catch (err) {} return; }
    const first = list[0];
    const last = list[list.length - 1];
    const activeEl = document.activeElement;
    if (!container.contains(activeEl)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
    if (e.shiftKey && activeEl === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && activeEl === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', onKey, true);
  setTimeout(() => { if (document.body.contains(container)) focusInside(initial); }, 20);
  return () => {
    document.removeEventListener('keydown', onKey, true);
    if (previous && document.contains(previous) && typeof previous.focus === 'function') {
      try { previous.focus({ preventScroll: true }); } catch (e) {}
    } else {
      const main = document.getElementById('main');
      if (main) { try { main.focus({ preventScroll: true }); } catch (e) {} }
    }
  };
}

export function openSheet({ title, sub, body, actions = [], onMount, dismissible = true, wide = false, onDismiss = null }) {
  const root = document.getElementById('modal-root');
  if (!root) return null;
  if (!root.hidden) closeSheet();
  root.hidden = false;
  root.innerHTML = '';
  const titleId = title ? 'sheet-title' : '';
  const subId = sub ? 'sheet-sub' : '';
  const scrim = el('<div class="modal__scrim" aria-hidden="true"></div>');
  const labelAttrs = title ? `aria-labelledby="${titleId}"` : 'aria-label="Dialog"';
  const descAttr = sub ? ` aria-describedby="${subId}"` : '';
  const sheet = el(`<div class="modal${wide ? ' modal--wide' : ''}" role="dialog" aria-modal="true" ${labelAttrs}${descAttr} tabindex="-1">
    <div class="modal__grip" aria-hidden="true"></div>
    ${title ? `<div class="modal__title" id="${titleId}" role="heading" aria-level="2">${esc(title)}</div>` : ''}
    ${sub ? `<div class="modal__sub" id="${subId}">${sub}</div>` : ''}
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
  const dismiss = () => {
    if (!dismissible) return;
    if (onDismiss) { try { onDismiss(); } catch (e) {} }
    closeSheet();
  };
  scrim.addEventListener('click', dismiss);
  document.body.style.overflow = 'hidden';

  const entry = { root, close: closeSheet };
  modalStack.push(entry);
  activeTrap = trapFocus(sheet, { onEscape: dismiss });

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
  const t = activeTrap;
  activeTrap = null;
  if (t) { try { t(); } catch (e) {} }
  const main = document.getElementById('main');
  if (!document.activeElement && main) { try { main.focus({ preventScroll: true }); } catch (e) {} }
}

export function confirmSheet({ title, sub, body = '', confirmLabel = 'Yes', cancelLabel = 'Not now', danger = false }) {
  return new Promise((resolve) => {
    openSheet({
      title, sub, body,
      onDismiss: () => resolve(false),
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

/* Words for a felt sense of care when exact numbers are turned off */
const FEELING_WORDS = {
  hunger: ['Full', 'Comfortable', 'Peckish', 'Hungry'],
  thirst: ['Fresh', 'Comfortable', 'Dry', 'Thirsty'],
  cleanliness: ['Clean', 'Neat', 'Dusty', 'Mucky'],
  energy: ['Bright', 'Steady', 'Slow', 'Tired'],
  happiness: ['Happy', 'Content', 'Quiet', 'Low'],
  bond: ['Close', 'Warm', 'Learning', 'New'],
};

export function feelingWord(key, value) {
  const words = FEELING_WORDS[key] || ['Good', 'Okay', 'Low', 'Very low'];
  const v = Number(value) || 0;
  if (v >= 75) return words[0];
  if (v >= 50) return words[1];
  if (v >= 25) return words[2];
  return words[3];
}

export function meterHTML({ key, label, value, color, icon: ic, showValue = true, felt = false, quiet = false }) {
  const low = value < 25 && !quiet;
  const rounded = Math.round(value);
  const word = feelingWord(key, rounded);
  const spoken = felt ? `${label}: ${word}` : `${label}: ${rounded} out of 100${low ? ', low' : ''}`;
  return `<div class="meter ${low ? 'is-low' : ''}" data-meter="${key}" role="meter" aria-label="${esc(spoken)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${rounded}" title="${esc(label)}: ${felt ? word : rounded}">
    <div class="meter__icon" aria-hidden="true">${icon(ic || 'paw')}</div>
    <div class="meter__label" aria-hidden="true">${esc(label)}</div>
    ${showValue ? `<div class="meter__val ${felt ? 'meter__val--word' : ''}" aria-hidden="true">${felt ? esc(word) : rounded}</div>` : ''}
    <div class="meter__track" aria-hidden="true"><div class="meter__fill" style="width:${pct(value)}%;background:${color}"></div></div>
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
