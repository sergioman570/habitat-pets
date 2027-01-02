/* Habitat Pets — app shell, router, and the running game overlay. */

import { icon } from './icons.js';
import { petHeadSVG, petSVG } from './art.js';
import { sceneSVG, clockPhase } from './scenes.js';
import {
  esc, el, toast, petNotice, openSheet, closeSheet, confirmSheet, confetti, timeAgo,
  announce, trapFocus, feelingWord,
} from './ui.js';
import { sfx, setMuted, unlock as unlockAudio, haptic } from './audio.js';
import * as E from './engine.js';
import * as S from './store.js';
import { MINIGAME_MOUNTERS } from './minigames.js';
import {
  KINDS, breedsOf, breedById, GAMES, TOYS, SPEECH, ACCESSORIES, pick, NEED_META, NEED_KEYS,
} from './roster.js';
import {
  homeScreen, storeScreen, contestsScreen, adventuresScreen, bookScreen,
  accountScreen, settingsScreen, signInScreen, petProfileScreen, crossingScreen,
  unlocksScreen, journalScreen, openExportSheet, openImportSheet, petAvatar, openTrainSheet, playCareBeat,
  openWelcomeBack, playdatesScreen, decorateScreen,
} from './screens.js';
import * as B from './behaviour.js';

/* ---------------------------------------------------------------- state */

const TABS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'adopt', label: 'Adopt', icon: 'paw' },
  { id: 'contests', label: 'Contests', icon: 'medal' },
  { id: 'adventures', label: 'Trips', icon: 'map' },
  { id: 'book', label: 'Book', icon: 'book' },
];

const MORE_LINKS = [
  { id: 'playdates', label: 'Playdates', icon: 'paw', sub: 'A short outing with a neighbour from the herbarium' },
  { id: 'unlocks', label: 'Unlocked by play', icon: 'gift', sub: 'Toys, scenes, accessories earned' },
  { id: 'link', label: 'The Habitat link', icon: 'swap', sub: 'Crossing seam, preview and record shape' },
  { id: 'journal', label: 'Their history', icon: 'clock', sub: 'Everything that has happened' },
  { id: 'profile', label: 'Pet profile', icon: 'paw', sub: 'Traits, lineage, ribbons, tricks' },
  { id: 'account', label: 'Account', icon: 'user', sub: 'Pets, data and access' },
  { id: 'settings', label: 'Settings', icon: 'settings', sub: 'Sound, demo clock, display' },
];

const app = {
  route: 'home',
  petId: null,
  account: null,
  pets: [],
  storeCandidates: [],
  storeFilter: { kind: 'all', tier: 'all' },
  gameCleanup: null,
  gameUntrap: null,
  tickTimer: null,
  mounted: false,
};

/* ---------------------------------------------------------------- boot */

function boot() {
  if (app.mounted) return;
  app.mounted = true;
  S.init();
  app.account = S.currentAccount();
  refreshPets();
  app.petId = S.getState().ui.lastPetId || app.pets[0]?.id || null;
  if (!app.petId && app.pets.length) app.petId = app.pets[0].id;
  app.storeCandidates = E.storeRoster(new Date().toISOString().slice(0, 10));

  const root = document.getElementById('app');
  root.hidden = false;
  app.root = root;

  const bootEl = document.getElementById('boot');
  if (bootEl) {
    bootEl.classList.add('is-out');
    setTimeout(() => bootEl.remove(), 460);
  }

  applySound();
  applyMotion();
  const motionMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (motionMQ && motionMQ.addEventListener) motionMQ.addEventListener('change', applyMotion);
  if (!app.account) {
    app.route = 'signin';
  }
  if (app.account && currentPet()) onReturn();
  else render();
  startTickLoop();
  window.addEventListener('resize', debounce(() => softRender(), 220));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) onReturn();
  });
  window.addEventListener('focus', onReturn);
}

function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

function applySound() {
  const s = S.settings();
  setMuted(!s.sound);
}

/* the reduced-motion class mirrors the in-app switch and the device setting,
   so CSS animations, transitions and particles all step back together */
function applyMotion() {
  try {
    document.documentElement.classList.toggle('is-reduced-motion', S.motionReduced());
  } catch (e) {}
}

function refreshPets() {
  app.pets = S.accountPets(app.account);
}

function reloadSession() {
  app.account = S.currentAccount();
  refreshPets();
  applyMotion();
  app.petId = app.pets[0]?.id || null;
  if (!app.account) {
    app.route = 'signin';
  } else if (app.route === 'signin' || (!app.pets.length && app.route !== 'adopt')) {
    app.route = 'home';
  }
  render();
  if (app.account && currentPet()) onReturn();
}

function currentPet() {
  if (!app.petId) return null;
  let pet = app.pets.find((p) => p.id === app.petId);
  if (!pet) {
    pet = app.pets[0] || null;
    app.petId = pet ? pet.id : null;
  }
  return pet;
}

/* ---------------------------------------------------------------- ticking */

function startTickLoop() {
  if (app.tickTimer) clearInterval(app.tickTimer);
  app.tickTimer = setInterval(() => {
    if (document.hidden) return;
    // advance the active pet quietly so meters move while you watch
    const pet = currentPet();
    if (!pet) return;
    maybeDailyReminder();
    const before = JSON.stringify(pet.care.needs);
    E.tick(pet);
    if (JSON.stringify(pet.care.needs) !== before) {
      updateLiveMeters(pet);
      S.save();
    }
  }, 20000);
}

function updateLiveMeters(pet) {
  const s = S.settings();
  const felt = s.careStyle === 'felt';
  const gentle = s.gentleMode !== false;
  NEED_KEYS.forEach((k) => {
    const m = document.querySelector(`[data-meter="${k}"]`);
    if (!m) return;
    const fill = m.querySelector('.meter__fill');
    const val = m.querySelector('.meter__val');
    const raw = pet.care.needs[k];
    const v = Math.round(raw);
    const low = raw < 25;
    const word = feelingWord(k, v);
    const label = NEED_META[k]?.label || k;
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, raw))}%`;
    if (val) {
      val.textContent = felt ? word : String(v);
      val.classList.toggle('meter__val--word', felt);
    }
    m.classList.toggle('is-low', low && !gentle);
    m.setAttribute('aria-valuenow', String(v));
    m.setAttribute('aria-label', felt ? `${label}: ${word}` : `${label}: ${v} out of 100${low && !gentle ? ', low' : ''}`);
    m.setAttribute('title', felt ? `${label}: ${word}` : `${label}: ${v}`);
  });
}

/* the daily reminder is in-app only: it shows once the chosen local time has
   passed while the app is open, and never wakes the phone */
function maybeDailyReminder() {
  const pet = currentPet();
  if (!pet || document.hidden) return;
  const check = S.reminderCheck(new Date());
  if (!check.due) return;
  S.setSetting('lastReminderDay', check.day);
  const gentle = S.settings().gentleMode !== false;
  const line = gentle
    ? `A quiet nudge to check in on <b>${esc(pet.name)}</b> when you have a moment.`
    : `Your ${esc(check.time)} reminder: time to check in on <b>${esc(pet.name)}</b>.`;
  toast(line, { kind: 'care', ms: 5200 });
  haptic('soft');
}

function settleSeasonQuests(pet) {
  if (!pet) return false;
  const newly = E.claimSeasonQuests(pet);
  if (!newly.length) return false;
  for (const q of newly) {
    toast(`Season quest done: <b>${esc(q.title)}</b> \u2014 ${esc(q.reward)}.`, { kind: 'unlock', ms: 5200 });
  }
  sfx('quest');
  haptic('success');
  return true;
}

function onReturn() {
  const pet = currentPet();
  if (!pet) return;
  const res = E.tick(pet);
  const longAway = res.advancedMs >= E.LONG_ABSENCE_MS;
  const backReport = longAway ? E.returnAccount(pet, { awayMs: res.advancedMs, events: res.events }) : null;
  pet.care.lastSeen = E.petNow(pet);
  S.savePet(pet, app.account);

  if (!longAway) {
    for (const ev of res.events) {
      if (ev.type === 'growth') {
        const stage = ev.stage;
        S.save(true);
        openSheet({
          title: `${pet.name} grew up`,
          sub: `Now ${(stage || '').toLowerCase()}.`,
          body: `<div class="stage" style="aspect-ratio:1/1;background:var(--cream-deep);margin-bottom:12px">
            <div style="position:absolute;inset:0;display:grid;place-items:center"><div style="width:72%">${petSVG(breedById(pet.breed), { stageId: stage, mood: 'happy' })}</div></div>
          </div>
          <div class="tiny" style="line-height:1.6">${esc(pick(SPEECH.stageUp))}</div>`,
        });
        sfx('levelup');
        haptic('success');
        confetti(20);
      }
    }
  }
  if (res.advancedMs > 1000 * 60 * 30) {
    E.noteVisit(pet);
    if (!longAway) {
      const mood = E.overallMood(pet);
      if (mood === 'sad' || mood === 'hungry') {
        petNotice(pet, E.moodLine(pet), { mood: 'care' });
      } else if (E.isDemoClock(pet) === false) {
        petNotice(pet, E.greetingLine(pet), { mood: 'care' });
      }
    }
  }
  if (E.adventureWaiting(pet)) {
    const note = E.adventureMoment(pet);
    if (note && note.text) petNotice(pet, note.text, { mood: 'adventure', ms: 6500 });
  }
  const newUnlocks = E.claimUnlocks(pet);
  if (newUnlocks.length) {
    for (const id of newUnlocks) {
      const u = (E.unlockStatus(pet).find((x) => x.id === id));
      if (u) toast(`Earned: <b>${esc(u.name)}</b>. ${esc(u.note)}`, { kind: 'unlock', ms: 5200 });
    }
    sfx('levelup');
    haptic('success');
    S.savePet(pet, app.account);
  }
  if (settleSeasonQuests(pet)) S.savePet(pet, app.account);
  softRender();
  if (backReport) {
    openWelcomeBack(makeCtx(), backReport);
    sfx('chime');
    haptic('success');
  }
  maybeDailyReminder();
}

/* ---------------------------------------------------------------- render */

function render() {
  if (!app.root) return;
  teardownGame();
  closeSheet();
  const screen = buildScreen();
  app.root.innerHTML = `
    ${app.account ? topbarHTML(screen) : ''}
    <main class="shell" id="main" tabindex="-1">${screen.html}</main>
    ${app.account ? tabbarHTML(screen) : ''}
  `;
  const main = app.root.querySelector('#main');
  markHeadings(main);
  if (screen.mount) {
    try { screen.mount(main); } catch (e) { console.error('mount failed', e); }
  }
  bindTopbar();
  bindTabs();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* cheap re-render that keeps scroll position, used after care actions */
function softRender() {
  const y = window.scrollY;
  if (!app.root) return;
  const screen = buildScreen();
  const main = app.root.querySelector('#main');
  if (!main) { render(); return; }
  // if the route itself changed shape (e.g. empty -> pet), do a full render
  main.innerHTML = screen.html;
  markHeadings(main);
  const tb = app.root.querySelector('.topbar');
  if (tb) tb.outerHTML = topbarHTML(screen);
  const tabs = app.root.querySelector('.tabbar');
  if (tabs) tabs.outerHTML = tabbarHTML(screen);
  if (screen.mount) {
    try { screen.mount(main); } catch (e) { console.error(e); }
  }
  bindTopbar();
  bindTabs();
  window.scrollTo(0, y);
}

function buildScreen() {
  const ctx = makeCtx();
  const pet = currentPet();
  if (!app.account) return signInScreen(ctx);
  switch (app.route) {
    case 'home': return homeScreen(ctx);
    case 'adopt': return storeScreen(ctx);
    case 'contests': return contestsScreen(ctx);
    case 'adventures': return adventuresScreen(ctx);
    case 'book': return bookScreen(ctx);
    case 'account': return accountScreen(ctx);
    case 'settings': return settingsScreen(ctx);
    case 'link': return crossingScreen(ctx);
    case 'profile': return petProfileScreen(ctx);
    case 'unlocks': return unlocksScreen(ctx);
    case 'journal': return journalScreen(ctx);
    case 'playdates': return playdatesScreen(ctx);
    case 'decorate': return decorateScreen(ctx);
    case 'signin': return signInScreen(ctx);
    case 'more': return moreScreen(ctx);
    default: return homeScreen(ctx);
  }
}

function focusMain() {
  const main = document.getElementById('main');
  if (!main) return;
  try { main.focus({ preventScroll: true }); } catch (e) {}
}

function markHeadings(container) {
  if (!container) return;
  container.querySelectorAll('.section-title').forEach((el) => {
    if (!el.hasAttribute('role')) {
      el.setAttribute('role', 'heading');
      el.setAttribute('aria-level', '2');
    }
  });
}

function makeCtx() {
  return {
    get account() { return app.account; },
    get pets() { return app.pets; },
    get pet() { return currentPet(); },
    storeCandidates: app.storeCandidates,
    get storeFilter() { return app.storeFilter; },
    set storeFilter(v) { app.storeFilter = v; },
    go: (route) => { app.route = route; sfx('page'); render(); focusMain(); },
    render,
    rerender: () => render(),
    rerenderSoft: () => softRender(),
    save: () => { const p = currentPet(); if (p) { settleSeasonQuests(p); S.savePet(p, app.account); } else S.save(); },
    addPet: (pet) => {
      app.pets = [...app.pets, pet];
      S.savePet(pet, app.account);
      S.markMet(pet.breed, app.account);
    },
    selectPet: (id) => { app.petId = id; S.setUi({ lastPetId: id }); },
    reloadSession,
    applySound,
    applyMotion,
    startGame: (gameId, toyId) => startGame(gameId, toyId),
  };
}

function topbarHTML(screen) {
  const pet = currentPet();
  const account = app.account;
  const isSub = app.route !== 'home' && !TABS.some((t) => t.id === app.route);
  return `<header class="topbar" role="banner">
    <div class="topbar__inner">
      ${isSub ? `<button class="btn btn--icon btn--ghost btn--sm" id="back-btn" type="button" aria-label="Back">${icon('back')}</button>` : ''}
      ${pet && !isSub ? `<button class="avatar-btn" id="pet-switch" type="button" aria-label="Switch pet (currently ${esc(pet.name)})">${petAvatar(pet)}</button>` : ''}
      <div class="grow" style="min-width:0">
        <div class="topbar__title" role="heading" aria-level="1">${esc(screen.title || 'Habitat Pets')}</div>
        ${screen.sub ? `<div class="topbar__sub">${screen.sub}</div>` : ''}
      </div>
      ${account?.demo ? `<span class="chip chip--demo" title="Demo owner account">Demo</span>` : ''}
      <button class="btn btn--icon btn--ghost btn--sm" id="more-btn" type="button" aria-label="More options">${icon('settings')}</button>
    </div>
  </header>`;
}

function tabbarHTML(screen) {
  const pet = currentPet();
  const ready = pet && E.adventureWaiting(pet);
  return `<nav class="tabbar" aria-label="Main navigation">
    <div class="tabbar__inner">
      ${TABS.map((t) => {
        const on = app.route === t.id;
        const dot = (t.id === 'adventures' && ready) ? '<span class="tab__dot" aria-hidden="true"></span>' : '';
        return `<button class="tab ${on ? 'is-on' : ''}" type="button" data-tab="${t.id}" ${on ? 'aria-current="page"' : ''}>
          ${dot}${icon(t.icon, 'gl')}<span>${t.label}</span>${t.id === 'adventures' && ready ? '<span class="sr-only">, trip waiting</span>' : ''}
        </button>`;
      }).join('')}
      <button class="tab ${app.route === 'more' ? 'is-on' : ''}" type="button" data-tab="more" ${app.route === 'more' ? 'aria-current="page"' : ''}>${icon('plus', 'gl')}<span>More</span></button>
    </div>
  </nav>`;
}

function bindTopbar() {
  const root = app.root;
  root.querySelector('#back-btn')?.addEventListener('click', () => {
    sfx('page');
    const homeish = ['account', 'settings', 'link', 'profile', 'unlocks', 'journal', 'more'];
    app.route = homeish.includes(app.route) ? 'home' : 'home';
    render();
    focusMain();
  });
  root.querySelector('#more-btn')?.addEventListener('click', () => {
    sfx('page');
    app.route = 'more';
    render();
    focusMain();
  });
  root.querySelector('#pet-switch')?.addEventListener('click', () => {
    const pets = app.pets;
    if (pets.length < 2) { app.route = 'profile'; render(); focusMain(); return; }
    openSheet({
      title: 'Your pets',
      sub: 'Everyone you look after.',
      body: `<div class="stack">${pets.map((p) => `
        <button class="petcard ${p.id === app.petId ? 'is-sel' : ''}" data-pick="${p.id}">
          <div class="petcard__av">${petAvatar(p)}</div>
          <div class="grow">
            <div class="petcard__name">${esc(p.name)}</div>
            <div class="petcard__meta">${esc(breedById(p.breed).name)} \u00b7 ${esc(p.stage)}</div>
          </div>
        </button>`).join('')}</div>
        <button class="btn btn--ghost btn--block" style="margin-top:12px" id="add-another">${icon('plus')} Meet another pet</button>`,
      onMount: (body) => {
        body.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
          app.petId = b.dataset.pick;
          S.setUi({ lastPetId: app.petId });
          closeSheet();
          app.route = 'home';
          render();
          focusMain();
          onReturn();
        }));
        body.querySelector('#add-another')?.addEventListener('click', () => { closeSheet(); app.route = 'adopt'; render(); focusMain(); });
      },
    });
  });
}

function bindTabs() {
  app.root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    sfx('page');
    app.route = b.dataset.tab;
    render();
    focusMain();
  }));
}

/* ---------------------------------------------------------------- MORE */

function moreScreen(ctx) {
  const pet = currentPet();
  return {
    title: 'More',
    sub: 'Everything else',
    html: `
      ${pet ? `<div class="card pad" style="margin-bottom:14px">
        <div class="row" style="gap:12px">
          <button class="petcard__av" id="more-avatar" type="button" aria-label="Open ${esc(pet.name)}'s profile" style="width:52px;height:52px;border:1px solid var(--line)">${petAvatar(pet)}</button>
          <div class="grow">
            <div style="font-weight:700;font-size:15px">${esc(pet.name)}</div>
            <div class="tiny faint">${esc(breedById(pet.breed).name)} \u00b7 ${esc(pet.stage)} \u00b7 ${esc(E.bondSummary(pet).label)}</div>
          </div>
        </div>
      </div>` : ''}
      <div class="stack">
        ${MORE_LINKS.map((l) => `<button class="listrow" data-more="${l.id}">
          <div class="listrow__ic">${icon(l.icon)}</div>
          <div class="grow"><div class="listrow__t">${esc(l.label)}</div><div class="listrow__s">${esc(l.sub)}</div></div>
          ${icon('chev', 'listrow__chev')}
        </button>`).join('')}
      </div>
      <div class="row" style="gap:8px;margin-top:14px">
        <button class="btn btn--ghost grow" id="more-export">${icon('download')} Export pet</button>
        <button class="btn btn--ghost grow" id="more-import">${icon('upload')} Import pet</button>
      </div>
      <div class="tiny faint center" style="margin-top:18px;line-height:1.6">Habitat Pets \u00b7 a companion, never an agent, never a worker.<br>Nothing here costs anything.</div>
    `,
    mount: (root) => {
      root.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => {
        app.route = b.dataset.more; sfx('page'); render(); focusMain();
      }));
      root.querySelector('#more-avatar')?.addEventListener('click', () => { app.route = 'profile'; render(); focusMain(); });
      root.querySelector('#more-export')?.addEventListener('click', () => openExportSheet(ctx));
      root.querySelector('#more-import')?.addEventListener('click', () => openImportSheet(ctx, 'pet'));
    },
  };
}

/* ---------------------------------------------------------------- games */

function startGame(gameId, toyId) {
  const pet = currentPet();
  if (!pet) return;
  const game = GAMES[gameId];
  sfx('play');
  haptic('light');
  const host = el(`<div class="game-host" role="dialog" aria-modal="true" aria-label="${esc(game.name)} game" tabindex="-1" style="position:fixed;inset:0;z-index:350;background:rgba(40,33,25,0.5);backdrop-filter:blur(4px);display:grid;place-items:end center" >
    <div class="game-sheet" style="width:100%;max-width:560px;background:var(--paper);border-radius:var(--r-lg) var(--r-lg) 0 0;padding:14px 14px calc(16px + env(safe-area-inset-bottom,0px));box-shadow:var(--shadow-lg)">
      <div class="row row--between" style="margin-bottom:10px">
        <div>
          <div style="font-family:var(--font-display);font-size:19px">${esc(game.name)}</div>
          <div class="tiny faint">${esc(game.blurb)} · Touch or keyboard (arrow keys and Space/Enter)</div>
        </div>
        <button class="btn btn--icon btn--ghost btn--sm" id="game-x" type="button" aria-label="Close game">${icon('x')}</button>
      </div>
      <div class="game-wrap" id="game-wrap"></div>
    </div>
  </div>`);
  document.body.appendChild(host);
  document.body.style.overflow = 'hidden';
  app.gameHost = host;

  const wrap = host.querySelector('#game-wrap');
  let printed = false;
  const mount = MINIGAME_MOUNTERS[gameId];
  let petArt = '';
  try {
    const breed = breedById(pet.breed);
    petArt = petSVG(breed, {
      stageId: pet.stage,
      mood: 'happy',
      accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null,
      label: pet.name,
    });
  } catch (e) {}
  const controller = mount(wrap, {
    petArt,
    onEnd: (result) => {
      if (printed) return;
      printed = true;
      showGameResult(result, gameId, toyId, pet);
    },
  });
  app.gameCleanup = () => controller?.destroy?.();
  app.gameUntrap = trapFocus(host, {
    onEscape: () => { host.querySelector('#game-x')?.click(); },
    initial: wrap.querySelector('canvas'),
  });

  host.querySelector('#game-x').addEventListener('click', () => {
    teardownGame();
    softRender();
  });
}

function teardownGame() {
  if (app.gameUntrap) { try { app.gameUntrap(); } catch (e) {} app.gameUntrap = null; }
  if (app.gameCleanup) { try { app.gameCleanup(); } catch (e) {} app.gameCleanup = null; }
  if (app.gameHost) { app.gameHost.remove(); app.gameHost = null; }
  document.body.style.overflow = '';
}

function showGameResult(result, gameId, toyId, pet) {
  const won = !!result.won;
  const res = E.carePlay(pet, { game: gameId, score: result.score || 0, won, toyId });
  S.savePet(pet, app.account);
  if (won) { sfx('levelup'); haptic('success'); confetti(16); } else { sfx('care'); haptic('soft'); }
  const resultLine = won ? `${pet.name} is delighted. Happiness and bond both up.` : `${pet.name} had a nice time anyway. Happiness is up a little.`;
  const favouriteLine = res.favourite ? pick(SPEECH.favToyUse) : '';
  announce(`${won ? 'That went well' : 'Good enough'}. ${resultLine}${favouriteLine ? ' ' + favouriteLine : ''}`);

  const overlay = el(`<div class="game-overlay" role="group" aria-label="Game result">
    <div class="game-overlay__inner">
      <div style="font-size:40px;line-height:1" aria-hidden="true">${won ? '\ud83c\udf89' : '\ud83d\udc3e'}</div>
      <h3 style="margin-top:8px">${won ? 'That went well' : 'Good enough'}</h3>
      <p>${esc(resultLine)}</p>
      ${favouriteLine ? `<p class="game-favline"><span class="fav-mark" role="img" aria-label="favourite">${icon('heart', 'fav-heart')}</span> ${esc(favouriteLine)}</p>` : ''}
      <div class="row" style="gap:8px;justify-content:center;margin-bottom:14px">
        <span class="chip chip--sage">+${Math.round(res.gain)} happy</span>
        <span class="chip chip--sky">+${won ? 3 : 2} bond</span>
      </div>
      <button class="btn btn--primary" id="game-done" type="button">Done</button>
    </div>
  </div>`);
  const wrap = app.gameHost?.querySelector('#game-wrap');
  if (wrap) wrap.appendChild(overlay);
  const doneBtn = overlay.querySelector('#game-done');
  try { doneBtn?.focus({ preventScroll: true }); } catch (e) {}
  doneBtn.addEventListener('click', () => {
    teardownGame();
    B.goToSpot(pet, 'toy-basket');
    softRender();
    focusMain();
    playCareBeat('play', document.getElementById('main'));
  });
}

/* ---------------------------------------------------------------- go */

window.addEventListener('DOMContentLoaded', boot);
if (document.readyState === 'interactive' || document.readyState === 'complete') boot();
// a tap anywhere unlocks audio, once
document.addEventListener('pointerdown', function once() {
  unlockAudio();
  document.removeEventListener('pointerdown', once);
}, { once: true });

// expose a tiny debug handle for manual checking in the browser
window.HabitatPets = { engine: E, store: S, app };
