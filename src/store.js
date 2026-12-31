/* Habitat Pets — storage, accounts, and the Habitat link.
   Local-first. Everything lives in localStorage; the shape is already the
   shape a backend would take, so a server can be added behind the same
   functions without touching the UI.

   The crossing seam is CROSSING below: exactly one place decides whether
   the pet itself crosses or a copy does. It is saved with the rest of the
   state, visible on the Habitat link screen, and only the demo owner
   account may flip it. */

const KEY = 'habitat-pets/v1';

export const CROSSING = {
  /* the seam's single setting, saved with the rest of the app state */
  get petCrossesItself() {
    return !(state.crossing && state.crossing.petCrossesItself === false);
  },
  set petCrossesItself(on) {
    state.crossing = { ...(state.crossing || {}), petCrossesItself: !!on };
    save(true);
  },
  /* one seam: everything that moves a pet between Habitat and here asks this */
  shouldSendOriginal() {
    return CROSSING.petCrossesItself;
  },
};

/* who may flip the seam: the demo owner account, and nobody else */
export function canFlipCrossing(account = currentAccount()) {
  return !!account && account.role === 'owner';
}

/* the seam in plain words, from the one place that decides it */
export function crossingSeam() {
  const original = CROSSING.shouldSendOriginal();
  return {
    mode: original ? 'original' : 'copy',
    label: original ? 'The pet itself crosses' : 'A copy crosses',
    detail: original
      ? 'The exact record of the pet goes to the store, marked with where it is going. This stored record is marked as away at the store and gets one line in its crossing log.'
      : 'A copy of the exact record goes to the store with the transit fields added. The stored pet stays here, with only one line added to its crossing log.',
    controlledBy: 'The demo owner account flips it; every account can see it here.',
  };
}

export function setCrossingMode(petCrossesItself, account = currentAccount()) {
  if (!canFlipCrossing(account)) {
    return { ok: false, error: 'Only the demo owner account can switch the crossing seam.' };
  }
  CROSSING.petCrossesItself = !!petCrossesItself;
  return { ok: true, mode: CROSSING.petCrossesItself ? 'original' : 'copy' };
}

export const DEMO_ACCOUNT = {
  id: 'owner_sam',
  name: 'Sam',
  handle: 'sam',
  role: 'owner',
  tier: 'unlimited',
  takesPaymentsFor: 'nothing',
  paysForNothing: true,
  demo: true,
  notes: 'Seeded demo owner account on this device. Tries everything like any account, can add seed pets and flip the crossing seam. Pays for nothing because nothing is sold; there is no real sign-in.',
};

/* what an account can actually do, stated plainly for the screen that shows it */
export function accountAccess(account = currentAccount()) {
  const demo = !!account && account.demo === true;
  if (demo) {
    return {
      demo: true,
      label: 'Demo owner account',
      summary: 'A seeded demo account on this device, labelled as a demo wherever it appears. It exists so the whole app can be tried at once.',
      rows: [
        { label: 'Every pet and item', detail: 'Every breed, scene, toy and accessory, and every feature, is open to every account. Nothing is locked behind a payment.' },
        { label: 'Only the demo owner has', detail: 'Adding seed pets, and switching the crossing seam between the pet itself crossing and a copy crossing.' },
        { label: 'Payments', detail: 'Nothing here costs anything for anyone. "Pays for nothing" describes the demo account; it is not a subscription or a purchase.' },
        { label: 'Sign-in', detail: 'No real sign-in and no server. The account lives in this device\u2019s local storage and nothing is sent anywhere.' },
      ],
    };
  }
  return {
    demo: false,
    label: 'Local account',
    summary: 'A local account made on this device. Nothing is sent anywhere.',
    rows: [
      { label: 'Every pet and item', detail: 'Every breed, scene, toy and accessory, and every feature, is open to every account. Nothing is locked behind a payment.' },
      { label: 'Owner-only controls', detail: 'Adding seed pets and switching the crossing seam belong to the demo owner account. The seam setting is visible on the Habitat link screen.' },
      { label: 'Sign-in', detail: 'No real sign-in and no server. The account lives in this device\u2019s local storage.' },
    ],
  };
}

/* ---------------------------------------------------------------- state */

function blank() {
  return {
    format: 'habitat.pets.state',
    version: 1,
    accounts: [],
    session: null,
    settings: {
      sound: true,
      reducedMotion: false,
      units: 'metric',
      showMeters: true,
      careStyle: 'numbers',
      notifications: true,
      gentleMode: true,
      seedLabel: true,
      reminderTime: '',
      lastReminderDay: null,
      lastSeenTip: 0,
    },
    met: {},
    crossing: { petCrossesItself: true },
    ui: { lastPetId: null, lastTab: 'home' },
    routines: {},
    meta: { createdAt: Date.now(), installedAt: Date.now() },
  };
}

let state = blank();
let listeners = new Set();
let saveTimer = null;

export function init() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = migrate(parsed);
    }
  } catch (e) {
    console.warn('Could not read saved state; starting fresh.', e);
    state = blank();
  }
  ensureOwnerAccount();
  return state;
}

function migrate(s) {
  const base = blank();
  const out = { ...base, ...s };
  out.settings = { ...base.settings, ...(s.settings || {}) };
  out.ui = { ...base.ui, ...(s.ui || {}) };
  out.accounts = Array.isArray(s.accounts) ? s.accounts : [];
  out.met = s.met && typeof s.met === 'object' ? s.met : {};
  out.routines = s.routines && typeof s.routines === 'object' ? s.routines : {};
  out.crossing = { petCrossesItself: !(s.crossing && s.crossing.petCrossesItself === false) };
  for (const a of out.accounts) {
    a.pets = Array.isArray(a.pets) ? a.pets : [];
    a.met = a.met || {};
    a.encounters = a.encounters && typeof a.encounters === 'object' ? a.encounters : {};
  }
  return out;
}

function ensureOwnerAccount() {
  let sam = state.accounts.find((a) => a.id === DEMO_ACCOUNT.id);
  if (!sam) {
    state.accounts.unshift({
      ...DEMO_ACCOUNT,
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 120,
      pets: [],
      met: {},
      encounters: {},
      seeds: { seeded: true },
    });
    save();
    return;
  }
  /* keep the seed account labelled as the demo owner even on old saves */
  sam.name = sam.name || DEMO_ACCOUNT.name;
  sam.handle = sam.handle || DEMO_ACCOUNT.handle;
  sam.role = 'owner';
  sam.tier = DEMO_ACCOUNT.tier;
  sam.takesPaymentsFor = DEMO_ACCOUNT.takesPaymentsFor;
  sam.paysForNothing = true;
  sam.demo = true;
  sam.notes = DEMO_ACCOUNT.notes;
}

export function getState() { return state; }

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) fn(state);
}

export function save(immediate = false) {
  if (saveTimer) clearTimeout(saveTimer);
  const write = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not save.', e);
    }
  };
  if (immediate) write();
  else saveTimer = setTimeout(write, 220);
  emit();
}

export function resetAll() {
  state = blank();
  ensureOwnerAccount();
  save(true);
}

/* ---------------------------------------------------------------- accounts */

export function currentAccount() {
  if (!state.session) return null;
  return state.accounts.find((a) => a.id === state.session) || null;
}

export function signUp({ name, handle, password }) {
  const cleanHandle = String(handle || '').trim().toLowerCase();
  if (!String(name || '').trim()) return { ok: false, error: 'A name is needed.' };
  if (!cleanHandle) return { ok: false, error: 'A handle is needed.' };
  if (state.accounts.some((a) => a.handle === cleanHandle)) return { ok: false, error: 'That handle is taken on this device.' };
  const account = {
    id: `owner_${cleanHandle}_${Math.random().toString(36).slice(2, 7)}`,
    name: String(name).trim(),
    handle: cleanHandle,
    role: 'caregiver',
    tier: 'free',
    createdAt: Date.now(),
    pets: [],
    met: {},
    encounters: {},
    passwordHint: password ? String(password).slice(0, 1) + '\u2026' : null,
    localOnly: true,
    notes: 'Local account on this device.',
  };
  state.accounts.push(account);
  state.session = account.id;
  save(true);
  return { ok: true, account };
}

export function signIn({ handle }) {
  const clean = String(handle || '').trim().toLowerCase();
  const account = state.accounts.find((a) => a.handle === clean);
  if (!account) return { ok: false, error: 'No account with that handle on this device.' };
  state.session = account.id;
  save(true);
  return { ok: true, account };
}

export function signInAsOwner() {
  state.session = DEMO_ACCOUNT.id;
  save(true);
  return { ok: true, account: currentAccount() };
}

export function signOut() {
  state.session = null;
  save(true);
}

export function anyAccounts() {
  return state.accounts.filter((a) => a.role !== 'owner');
}

export function accountPets(account = currentAccount()) {
  if (!account) return [];
  return account.pets || [];
}

export function findPet(petId, account = currentAccount()) {
  if (!account) return null;
  return (account.pets || []).find((p) => p.id === petId) || null;
}

export function savePet(pet, account = currentAccount()) {
  if (!account) return null;
  account.pets = account.pets || [];
  const i = account.pets.findIndex((p) => p.id === pet.id);
  if (i >= 0) account.pets[i] = pet;
  else account.pets.push(pet);
  state.ui.lastPetId = pet.id;
  save();
  return pet;
}

export function removePet(petId, account = currentAccount()) {
  if (!account) return;
  account.pets = (account.pets || []).filter((p) => p.id !== petId);
  if (state.ui.lastPetId === petId) state.ui.lastPetId = account.pets[0]?.id || null;
  if (state.routines) delete state.routines[petId];
  save();
}

export function markMet(breedId, account = currentAccount()) {
  if (!account) return;
  account.met = account.met || {};
  account.met[breedId] = (account.met[breedId] || 0) + 1;
  save();
}

export function metMap(account = currentAccount()) {
  return (account && account.met) || {};
}

/* ---------------------------------------------------------------- herbarium encounters */
/* Every meeting is pressed into the account's book under its breed: when,
   where and how it happened, who it was, what they were like, and a note
   the household made about them. */

export function recordEncounter(breedId, entry, account = currentAccount()) {
  if (!account || !breedId || !entry) return null;
  if (!account.encounters || typeof account.encounters !== 'object') account.encounters = {};
  const list = Array.isArray(account.encounters[breedId]) ? account.encounters[breedId] : [];
  const rec = { ...entry, breedId };
  if (!rec.id) rec.id = `enc_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  if (!rec.at) rec.at = Date.now();
  list.push(rec);
  account.encounters[breedId] = list.slice(-40);
  save();
  return rec;
}

export function encountersMap(account = currentAccount()) {
  return (account && account.encounters && typeof account.encounters === 'object') ? account.encounters : {};
}

export function hasEncounter(breedId, match, account = currentAccount()) {
  const list = encountersMap(account)[breedId];
  if (!Array.isArray(list)) return false;
  const keys = Object.keys(match || {});
  if (!keys.length) return false;
  return list.some((e) => keys.every((k) => e[k] === match[k]));
}

/* ---------------------------------------------------------------- settings */

export function settings() { return state.settings; }

/* reduced motion: the in-app switch or the device setting, either one */
export function motionReduced() {
  if (state.settings && state.settings.reducedMotion) return true;
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try { return !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}

/* daily reminder time: stored as "HH:MM" on the device's local clock */
export function normalizeReminderTime(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(value == null ? '' : value).trim());
  if (!m) return '';
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return '';
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

/* in-app only: a daily reminder is due inside the app once the local time
   has passed the chosen time and nothing has been shown today yet */
export function reminderCheck(now = new Date()) {
  const s = state.settings || {};
  const time = normalizeReminderTime(s.reminderTime);
  if (!time || s.notifications === false) return { due: false, time, day: null };
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const dueAt = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  if (minutesNow < dueAt) return { due: false, time, day };
  if (s.lastReminderDay === day) return { due: false, time, day };
  return { due: true, time, day };
}

export function setSetting(key, value) {
  state.settings[key] = value;
  save(true);
  return state.settings;
}

/* ---------------------------------------------------------------- daily routine */
/* a routine belongs to one pet on this device: up to three gentle moments,
   what has been ticked off today, and whether the card is folded away.
   A new day keeps the chosen moments but starts the ticks fresh, with no
   streak to lose and no guilt about what was skipped. */

export function localDayKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function cleanRoutine(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const moments = [];
  if (Array.isArray(src.moments)) {
    for (const m of src.moments) {
      if (typeof m !== 'string' || !m || moments.includes(m)) continue;
      moments.push(m);
      if (moments.length === 3) break;
    }
  }
  return {
    day: typeof src.day === 'string' ? src.day : null,
    moments,
    done: Array.isArray(src.done) ? src.done.filter((m) => moments.includes(m)) : [],
    claimed: Array.isArray(src.claimed) ? src.claimed.filter((m) => moments.includes(m)) : [],
    folded: !!src.folded,
  };
}

export function routineFor(petId, today = localDayKey()) {
  const all = state.routines || {};
  const cur = cleanRoutine(all[petId]);
  const sameDay = cur.day === today;
  return {
    day: today,
    moments: cur.moments,
    done: sameDay ? cur.done : [],
    claimed: sameDay ? cur.claimed : [],
    folded: cur.folded,
  };
}

export function setRoutine(petId, patch = {}, today = localDayKey()) {
  const cur = routineFor(petId, today);
  const next = cleanRoutine({ ...cur, ...patch, day: today });
  state.routines = state.routines || {};
  state.routines[petId] = next;
  save(true);
  return next;
}

export function setUi(patch) {
  state.ui = { ...state.ui, ...patch };
  save();
}

/* ---------------------------------------------------------------- portability */

export function exportAccount(account = currentAccount()) {
  if (!account) return null;
  return {
    format: 'habitat.account',
    version: 1,
    exportedAt: Date.now(),
    account: {
      id: account.id, name: account.name, handle: account.handle, role: account.role,
      tier: account.tier, createdAt: account.createdAt, met: account.met || {},
      encounters: account.encounters || {},
    },
    pets: (account.pets || []).map((p) => {
      const { care, ...rest } = p;
      return p;
    }),
  };
}

export function exportAll() {
  return JSON.stringify({
    format: 'habitat.pets.backup',
    version: 1,
    exportedAt: Date.now(),
    state,
  }, null, 2);
}

export function importBackup(text) {
  try {
    const obj = typeof text === 'string' ? JSON.parse(text) : text;
    if (obj.format === 'habitat.pets.backup' && obj.state) {
      state = migrate(obj.state);
      ensureOwnerAccount();
      save(true);
      return { ok: true };
    }
    if (obj.format === 'habitat.account' && obj.account) {
      const acc = { ...obj.account, pets: obj.pets || [], met: obj.account.met || {}, encounters: obj.account.encounters || {} };
      const i = state.accounts.findIndex((a) => a.id === acc.id);
      if (i >= 0) state.accounts[i] = acc; else state.accounts.push(acc);
      ensureOwnerAccount();
      state.session = acc.id;
      save(true);
      return { ok: true, account: acc };
    }
    return { ok: false, error: 'Not a Habitat backup.' };
  } catch (e) {
    return { ok: false, error: 'That file is not readable JSON.' };
  }
}

/* ---------------------------------------------------------------- the crossing */

/* Log a crossing on the record. Both directions go through here. */
export function logCrossing(pet, { direction, to, from, note }) {
  pet.crossings = pet.crossings || [];
  pet.crossings.unshift({ at: Date.now() + (pet.times?.clockOffsetMs || 0), direction, from, to, note });
  if (pet.crossings.length > 60) pet.crossings.length = 60;
  pet.counters = pet.counters || {};
  pet.counters.crossings = (pet.counters.crossings || 0) + 1;
  return pet;
}

/* Prepare this pet for the trip to Habitat's pet store.
   Returns the exact JSON a store would ingest. */
export function prepareCrossing(pet) {
  const sendOriginal = CROSSING.shouldSendOriginal();
  const clone = JSON.parse(JSON.stringify(pet));
  clone.home = { ...(clone.home || {}), habitat: 'habitat-store' };
  clone.crossing = {
    from: 'habitat-pets',
    to: 'habitat-store',
    at: Date.now() + (pet.times?.clockOffsetMs || 0),
    mode: sendOriginal ? 'original' : 'copy',
  };
  return { mode: sendOriginal ? 'original' : 'copy', record: clone };
}

/* Plain names for the fields of a pet record, so the crossing preview can be
   read by someone who has never seen the JSON. */
const CROSSING_FIELD_LABELS = {
  format: 'Record format', version: 'Record version', id: 'Record id', name: 'Name',
  kind: 'Kind', breed: 'Breed', tier: 'Tier', traits: 'Traits', personality: 'Personality',
  coat: 'Coat colours', quirk: 'Quirk', stage: 'Life stage', seed: 'Breeding seed',
  home: 'Home and room', resident: 'Resident', care: 'Care and needs', lineage: 'Lineage',
  crossings: 'Crossing log', ribbons: 'Ribbons', tricks: 'Tricks', training: 'Training record',
  unlocks: 'Unlocked items', accessory: 'Accessory', contest: 'Contest record',
  adventure: 'Current trip', adventuresDone: 'Trips finished', walkLog: 'Walk log',
  photos: 'Photo album', memory: 'Memory of you', rhythm: 'Day rhythm', journal: 'History',
  counters: 'Counters', seasons: 'Season chain', times: 'Times and clocks', samples: 'Samples',
  flags: 'Flags',
};

export function crossingFieldLabel(key) {
  return CROSSING_FIELD_LABELS[key] || key;
}

function summariseRecordValue(v) {
  if (v === null || v === undefined) return 'empty';
  if (Array.isArray(v)) return `${v.length} item${v.length === 1 ? '' : 's'}`;
  if (typeof v === 'object') return 'included in full';
  if (typeof v === 'string') return v.length > 32 ? `${v.slice(0, 31)}\u2026` : v;
  return String(v);
}

function diffRecordValues(before, after, path, out) {
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  const beforeObj = before && typeof before === 'object' && !Array.isArray(before);
  const afterObj = after && typeof after === 'object' && !Array.isArray(after);
  if (beforeObj && afterObj) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const k of keys) diffRecordValues(before[k], after[k], path ? `${path}.${k}` : k, out);
    return;
  }
  out.push({ path: path || '(record)', before: before === undefined ? null : before, after: after === undefined ? null : after });
}

/* The readable preview of a crossing, built without touching the stored pet:
   the exact record that would cross, a field-by-field diff against what is
   stored here now, and plain lists of what travels and what stays. */
export function crossingPreview(pet) {
  if (!pet) return null;
  const mode = CROSSING.shouldSendOriginal() ? 'original' : 'copy';
  const stored = JSON.parse(JSON.stringify(pet));
  const { record } = prepareCrossing(pet);
  const changes = [];
  diffRecordValues(stored, record, '', changes);
  const keys = Object.keys(record);
  const crosses = keys.map((key) => ({
    key,
    label: crossingFieldLabel(key),
    summary: summariseRecordValue(record[key]),
  }));
  const unchangedKeys = keys.filter((key) => JSON.stringify(stored[key]) === JSON.stringify(record[key]));
  const stays = mode === 'original'
    ? [
      { label: 'Your account', detail: 'Your account name, handle, role and label stay here.' },
      { label: 'The rest of your account', detail: 'Other pets, the herbarium of meetings, settings and the seam setting itself stay here.' },
      { label: 'This stored record', detail: `${pet.name}'s record stays saved here, marked as away at the store, with one crossing line added to its log.` },
    ]
    : [
      { label: 'Your stored pet', detail: `${pet.name} stays here with the same care state, ribbons, tricks, photos and history. Only one crossing line is added to its log.` },
      { label: 'Your account', detail: 'Your account name, handle, role and label stay here.' },
      { label: 'The rest of your account', detail: 'Other pets, the herbarium of meetings, settings and the seam setting itself stay here.' },
    ];
  return {
    mode,
    modeLabel: mode === 'original' ? 'The pet itself crosses' : 'A copy crosses',
    record,
    changes,
    crosses,
    unchangedKeys,
    stays,
  };
}

export function completeCrossingOut(pet) {
  const original = CROSSING.shouldSendOriginal();
  logCrossing(pet, {
    direction: 'out',
    from: 'habitat-pets',
    to: 'habitat-store',
    note: original
      ? 'Crossed to the Habitat pet store as the same pet.'
      : 'A copy crossed to the Habitat pet store; this one stayed.',
  });
  /* only when the pet itself crosses does the stored record move away */
  if (original) pet.home = { ...(pet.home || {}), habitat: 'habitat-store' };
  return pet;
}

export function completeCrossingIn(pet) {
  logCrossing(pet, {
    direction: 'in',
    from: 'habitat-store',
    to: 'habitat-pets',
    note: 'Arrived back from the Habitat pet store as the same pet.',
  });
  pet.home = { ...(pet.home || {}), habitat: 'habitat-pets' };
  return pet;
}
