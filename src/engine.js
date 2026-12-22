/* Habitat Pets — engine.
   One pet is one self-contained record. Care state lives inside it.
   All time is real elapsed time; the demo clock is a stored offset on the
   record, clearly labelled in the UI, and honest in exports. */

import {
  KINDS, BREEDS, breedById, breedsOf, PERSONALITIES, TRAITS, TRAIT_KEYS,
  NEED_META, NEED_KEYS, STAGES, STAGE_ORDER, BOND_TIERS, bondTier,
  CONTEST_CLASSES, RANKS, UNLOCKS, TOYS, ACCESSORIES, ADVENTURE_SPOTS,
  SCENES, SEASONS, TRICKS, SPEECH, WALK_ROUTES, pick,
} from './roster.js';

export const RECORD_FORMAT = 'habitat.pet';
export const RECORD_VERSION = 1;

/* ------------------------------------------------------------ helpers */

export function uid(prefix = 'pet') {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const now = () => Date.now();

/* effective time for a pet, including its demo clock offset */
export function petNow(pet) {
  return Date.now() + (pet?.times?.clockOffsetMs || 0);
}

export function isDemoClock(pet) {
  return Math.abs(pet?.times?.clockOffsetMs || 0) > 60 * 1000;
}

/* ------------------------------------------------------------ personality & traits */

export function personalityOf(pet) {
  return PERSONALITIES[pet.personality] || PERSONALITIES.gentle;
}

export function traitMods(pet) {
  const t = new Set(pet.traits || []);
  const m = {
    hungerMul: 1, thirstMul: 1, cleanMul: 1, energyMul: 1, happyMul: 1, bondMul: 1,
    feedGain: 1, playGain: 1, petGain: 1, trainGain: 1, adventureFind: 1,
    contestBonus: 0, showBonus: 0, agilityBonus: 0, recovery: 1, happinessFloor: 30,
  };
  if (t.has('food-motivated')) { m.hungerMul *= 1.18; m.feedGain *= 1.2; }
  if (t.has('greedy')) m.feedGain *= 1.18;
  if (t.has('snoozer')) m.energyMul *= 0.78;
  if (t.has('tidy')) m.cleanMul *= 0.72;
  if (t.has('athletic')) { m.agilityBonus += 4; m.playGain *= 1.1; }
  if (t.has('showy')) m.showBonus += 5;
  if (t.has('fastlearner')) m.trainGain *= 1.22;
  if (t.has('scavenger')) m.adventureFind *= 1.25;
  if (t.has('chatterbox')) m.bondMul *= 1.08;
  if (t.has('velcro')) m.bondMul *= 1.1;
  if (t.has('sturdy')) m.recovery *= 1.15;
  if (t.has('dramatic')) m.recovery *= 1.2;
  if (t.has('lightfooted')) m.cleanMul *= 0.86;
  if (t.has('picky')) { m.hungerMul *= 1.1; m.feedGain *= 0.92; }
  return m;
}

/* ------------------------------------------------------------ creation */

function driftCoat(breed, rng) {
  // individuals vary: a small, bounded shift in base tone and mark tone
  const shift = (hex, amt) => {
    const s = hex.replace('#', '');
    const n = (i) => parseInt(s.slice(i, i + 2), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt))).toString(16).padStart(2, '0');
    return `#${f(n(0))}${f(n(2))}${f(n(4))}`;
  };
  const amt = Math.round((rng() - 0.5) * 26);
  const coat = { ...breed.coat };
  coat.base = shift(coat.base, amt);
  coat.belly = shift(coat.belly, Math.round(amt * 0.6));
  coat.shade = shift(coat.shade, Math.round(amt * 0.8));
  return coat;
}

export function rollTraitPool(breed, rng) {
  const pool = [...(breed.traits || [])];
  // add a couple of wildcard traits so individuals differ a lot
  const extras = TRAIT_KEYS.filter((k) => !pool.includes(k));
  for (let i = 0; i < 3 && extras.length; i++) {
    pool.push(extras.splice(Math.floor(rng() * extras.length), 1)[0]);
  }
  return pool;
}

/* Build a store candidate (a pet you can actually adopt).
   Deterministic from its seed so the store is stable between visits. */
export function makeCandidate(breed, seed, opts = {}) {
  const rng = mulberry32(seed);
  const traitsPool = rollTraitPool(breed, rng);
  const traitCount = 1 + (rng() < 0.55 ? 1 : 0) + (breed.rare ? 1 : 0);
  const traits = [];
  for (let i = 0; i < traitCount && traitsPool.length; i++) {
    traits.push(traitsPool.splice(Math.floor(rng() * traitsPool.length), 1)[0]);
  }
  const personalities = breed.personalities || ['gentle', 'curious'];
  const personality = personalities[Math.floor(rng() * personalities.length)];
  const coat = driftCoat(breed, rng);
  const quirk = KINDS[breed.kind].quirks[Math.floor(rng() * KINDS[breed.kind].quirks.length)];
  return {
    candidateId: `cand_${breed.id}_${seed}`,
    breedId: breed.id,
    kind: breed.kind,
    tier: breed.tier,
    traits,
    personality,
    coat,
    quirk,
    stage: opts.stage || 'newborn',
    seed,
  };
}

/* The shop floor: a stable roster of individuals, mixed tiers. */
export function storeRoster(daySeed) {
  const all = [];
  for (const breed of BREEDS) {
    const count = breed.tier === 'paid' ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const seed = hashString(`${breed.id}:${i}:${daySeed}`);
      all.push(makeCandidate(breed, seed));
    }
  }
  return all;
}

export function candidateToPet(candidate, { name, owner, scene = 'home' }, t = now()) {
  const breed = breedById(candidate.breedId);
  return {
    format: RECORD_FORMAT,
    version: RECORD_VERSION,
    id: uid('pet'),
    name: name || 'Unnamed',
    kind: candidate.kind,
    breed: candidate.breedId,
    tier: candidate.tier,
    traits: [...candidate.traits],
    personality: candidate.personality,
    coat: { ...candidate.coat },
    quirk: candidate.quirk,
    stage: 'newborn',
    seed: candidate.seed,
    home: { habitat: 'habitat-pets', scene, residence: defaultResidence(candidate.kind) },
    resident: { id: owner.id, name: owner.name, kind: 'owner' },
    care: {
      needs: { hunger: 78, thirst: 80, cleanliness: 92, energy: 74, happiness: 70, bond: 8 },
      lastTick: t,
      lastSeen: t,
      lastCare: t,
      totalCareActions: 0,
      careStreakDays: 0,
      lastCareDay: null,
      timesFed: 0, timesWatered: 0, timesGroomed: 0, timesPlayed: 0, timesPetted: 0, timesTrained: 0,
      neglectPeak: 0,
      cozyUntil: null,
    },
    lineage: { parents: [], grandparents: [], origin: 'adopted', siblings: [] },
    crossings: [{ at: t, direction: 'in', from: 'habitat-store', to: 'habitat-pets', note: 'Adopted from the Habitat pet store.' }],
    ribbons: [],
    tricks: {},
    unlocks: [],
    accessory: null,
    contest: Object.fromEntries(CONTEST_CLASSES.map((c) => [c.id, { rank: 0, xp: 0, entries: 0, best: 0, wins: 0 }])),
    adventure: null,
    adventuresDone: 0,
    walkLog: [],
    rhythm: {
      windDownDay: null, windDownAt: null,
      disturbedUntil: null, nightDay: null, nightWakes: 0,
    },
    journal: [{ at: t, kind: 'adopted', text: `Adopted from the Habitat pet store. Named ${name || 'Unnamed'}.` }],
    counters: {
      feeds: 0, waters: 0, brushes: 0, washes: 0, plays: 0, pets: 0, trains: 0,
      fetchWins: 0, findWins: 0, weaveWins: 0, contestWins: 0, contests: 0,
      adventures: 0, tricksLearned: 0, trickLevel2: 0, gardenVisits: 0,
      eveningContests: 0, showPlaces: 0, midnightVisits: 0, crossings: 1,
      cozyMinutes: 0, daysCared: 0, walks: 0, lies: 0, windDowns: 0,
    },
    seasons: { active: null, completed: [], progress: {} },
    times: {
      createdAt: t,
      homeAt: t,
      clockOffsetMs: 0,
      stageEnteredAt: { newborn: t, young: null, adult: null },
      lastGrowthCheck: t,
    },
    samples: { peakBond: 8 },
    flags: { demo: false, seeded: false },
  };
}

function defaultResidence(kind) {
  const map = {
    dog: 'The Long Room',
    cat: 'The Windowsill Nook',
    monkey: 'The High Shelf',
  };
  return map[kind] || 'The Long Room';
}

/* ------------------------------------------------------------ growth */

export function stageForAge(msSinceAdoption) {
  if (msSinceAdoption >= STAGES.newborn.toAdultMs) return 'adult';
  if (msSinceAdoption >= STAGES.newborn.toYoungMs) return 'young';
  return 'newborn';
}

export function stageProgress(pet) {
  const elapsed = petNow(pet) - pet.times.createdAt;
  const toYoung = STAGES.newborn.toYoungMs;
  const toAdult = STAGES.newborn.toAdultMs;
  if (elapsed < toYoung) {
    return { stage: 'newborn', next: 'young', pct: clamp((elapsed / toYoung) * 100), remainingMs: toYoung - elapsed };
  }
  if (elapsed < toAdult) {
    return { stage: 'young', next: 'adult', pct: clamp(((elapsed - toYoung) / (toAdult - toYoung)) * 100), remainingMs: toAdult - elapsed };
  }
  return { stage: 'adult', next: null, pct: 100, remainingMs: 0 };
}

/* ------------------------------------------------------------ simulation */

/* One simulated step of care drift. dt in ms. */
function stepNeeds(pet, needs, dt) {
  const p = personalityOf(pet).mods || {};
  const tm = traitMods(pet);
  const stage = STAGES[pet.stage] || STAGES.adult;

  // stage modifier: babies need more attention per hour, adults are steadier
  const stageMul = stage.id === 'newborn' ? 1.18 : stage.id === 'young' ? 1.06 : 1;

  const rate = (key, mul) => {
    const base = NEED_META[key].decayMs;
    return (dt / base) * 100 * mul * stageMul;
  };

  needs.hunger = clamp(needs.hunger - rate('hunger', tm.hungerMul * (p.hungerDecay || 1)), 4, 100);
  needs.thirst = clamp(needs.thirst - rate('thirst', tm.thirstMul), 4, 100);
  needs.cleanliness = clamp(needs.cleanliness - rate('cleanliness', tm.cleanMul * (p.cleanDecay || 1)), 6, 100);
  needs.energy = clamp(needs.energy - rate('energy', tm.energyMul * (p.energyDecay || 1)), 4, 100);

  // happiness: falls on its own, and faster when other needs are low
  const avgOther = (needs.hunger + needs.thirst + needs.cleanliness + needs.energy) / 4;
  const comfort = avgOther / 100;
  const happyMul = tm.happyMul * (p.happinessDecay || 1) * (1 + (1 - comfort) * 1.35);
  needs.happiness = clamp(needs.happiness - rate('happiness', happyMul), 6, 100);

  // bond: drifts very slowly, never below a floor of what you earned
  const floor = Math.max(0, (pet.samples?.peakBond || 0) * 0.45);
  const bondMul = tm.bondMul * (p.bondDecay || 1);
  needs.bond = clamp(needs.bond - rate('bond', bondMul), floor, 100);

  // a happy, well-kept pet nudges itself back up a little (self-soothing)
  if (avgOther > 72 && needs.happiness < 88) {
    needs.happiness = clamp(needs.happiness + (dt / NEED_META.happiness.decayMs) * 100 * 0.28, 6, 100);
  }
  return needs;
}

/* Advance a pet's care to the present. Honest about elapsed time,
   never lethal, always recoverable. */
export function tick(pet, opts = {}) {
  const t = opts.at != null ? opts.at : petNow(pet);
  const last = pet.care.lastTick || t;
  let elapsed = t - last;
  if (elapsed <= 0) {
    pet.care.lastTick = Math.max(last, t);
    return { advancedMs: 0, events: [] };
  }
  const events = [];
  const HOUR = 3600000;
  const MAX_STEPS = 900;
  const steps = Math.min(MAX_STEPS, Math.max(1, Math.ceil(elapsed / (12 * 60 * 1000))));
  const stepMs = elapsed / steps;
  let roughPeak = pet.samples?.neglectRun || 0;
  let cozyMs = 0;

  for (let i = 0; i < steps; i++) {
    stepNeeds(pet, pet.care.needs, stepMs);
    const n = pet.care.needs;
    const worst = Math.min(n.hunger, n.thirst, n.cleanliness, n.energy, n.happiness);
    const lonely = worst < 24;
    roughPeak = lonely ? roughPeak + stepMs : Math.max(0, roughPeak - stepMs * 1.6);
    // cozy minutes: a stretch where nothing is wanted, or lying together right now
    const stepT = last + (i + 1) * stepMs;
    const lying = !!(pet.care.cozyUntil && stepT < pet.care.cozyUntil);
    const comfortable = n.hunger >= 60 && n.thirst >= 60 && n.cleanliness >= 60 && n.energy >= 60 && n.happiness >= 60;
    if (comfortable || lying) cozyMs += stepMs;
  }
  if (cozyMs > 0 && pet.counters) {
    pet.counters.cozyMinutes = (pet.counters.cozyMinutes || 0) + cozyMs / 60000;
  }

  pet.samples = pet.samples || {};
  pet.samples.neglectRun = roughPeak;
  pet.care.neglectPeak = Math.max(pet.care.neglectPeak || 0, roughPeak);
  pet.care.lastTick = t;

  // growth by real elapsed time
  const beforeStage = pet.stage;
  const sp = stageProgress(pet);
  if (sp.stage !== beforeStage) {
    const order = STAGE_ORDER.indexOf(beforeStage);
    const nextOrder = STAGE_ORDER.indexOf(sp.stage);
    if (nextOrder > order) {
      pet.stage = sp.stage;
      pet.times.stageEnteredAt = pet.times.stageEnteredAt || {};
      pet.times.stageEnteredAt[sp.stage] = t;
      pushJournal(pet, 'growth', `${pet.name} grew into a ${STAGES[sp.stage].label.toLowerCase()}.`);
      events.push({ type: 'growth', stage: sp.stage });
    }
  }
  pet.care.daysTogether = Math.floor((t - pet.times.createdAt) / (24 * HOUR));
  /* the shape of the day: the first tick of a night records that the pet
     went to sleep in their spot (a disturbance is noted when it happens) */
  const atDate = new Date(t);
  const partNow = dayPartOfMinute(atDate.getHours() * 60 + atDate.getMinutes());
  pet.rhythm = pet.rhythm || {};
  if (partNow === 'night') {
    const nk = nightKey(t);
    if (pet.rhythm.nightDay !== nk) {
      pet.rhythm.nightDay = nk;
      pushJournal(pet, 'night', `${pet.name} found their spot and went to sleep for the night.`);
    }
  }
  if (elapsed > HOUR * 3) events.push({ type: 'returned', awayMs: elapsed });
  return { advancedMs: elapsed, events };
}

export function pushJournal(pet, kind, text, at) {
  pet.journal = pet.journal || [];
  pet.journal.unshift({ at: at || petNow(pet), kind, text });
  if (pet.journal.length > 220) pet.journal.length = 220;
}

/* ------------------------------------------------------------ the shape of a day */
/* A day has four parts of its own, so the pet has a morning, an afternoon, an
   evening to settle into and a night to sleep through. */

export function dayPartOfMinute(minuteOfDay) {
  const h = minuteOfDay / 60;
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20.5) return 'evening';
  return 'night';
}

export function dayPart(pet) {
  return dayPartOfMinute(petMinuteOfDay(pet));
}

export function dayPartLabel(part) {
  return { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' }[part] || 'Today';
}

function localDayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nightKey(t) {
  const d = new Date(t);
  if (d.getHours() < 5) d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* disturbed: the quiet night sleep was broken by a hand or a care action */
export function isDisturbed(pet) {
  return !!(pet.rhythm && pet.rhythm.disturbedUntil && petNow(pet) < pet.rhythm.disturbedUntil);
}

function napActive(pet) {
  return !!(pet.care.asleepUntil && petNow(pet) < pet.care.asleepUntil);
}

/* quiet night: asleep in their spot, unless disturbed */
export function isQuietNight(pet) {
  return dayPart(pet) === 'night' && !isDisturbed(pet);
}

export function isAsleep(pet) {
  if (isQuietNight(pet)) return true;
  return napActive(pet) && (dayPart(pet) !== 'night' || !isDisturbed(pet));
}

export function isSettledForNight(pet) {
  if (!pet.rhythm || !pet.rhythm.windDownDay) return false;
  const part = dayPart(pet);
  if (part !== 'evening' && part !== 'night') return false;
  const t = petNow(pet);
  if (pet.rhythm.windDownDay === localDayKey(t)) return true;
  const d = new Date(t);
  if (d.getHours() < 5) return pet.rhythm.windDownDay === localDayKey(t - 24 * 3600 * 1000);
  return false;
}

export function eveningWindDownOpen(pet) {
  return dayPart(pet) === 'evening' && !isSettledForNight(pet) && !isCozy(pet);
}

/* the evening wind-down: lamps low, one last look round, and the spot */
export function careWindDown(pet) {
  const t = petNow(pet);
  const part = dayPart(pet);
  if (part !== 'evening' && part !== 'night') {
    return { text: 'The wind-down belongs to the evening.', early: true };
  }
  const key = localDayKey(t);
  if ((pet.rhythm && pet.rhythm.windDownDay === key) || isSettledForNight(pet)) {
    return { text: `${pet.name} is already settled for the night.`, already: true };
  }
  pet.rhythm = pet.rhythm || {};
  pet.rhythm.windDownDay = key;
  pet.rhythm.windDownAt = t;
  const n = pet.care.needs;
  n.happiness = clamp(n.happiness + 4);
  n.energy = clamp(n.energy + 2);
  addBond(pet, 1.8);
  pet.counters.windDowns = (pet.counters.windDowns || 0) + 1;
  pushJournal(pet, 'care', `Evening wind-down: lamps low, curtains drawn, ${pet.name} settled in their spot.`);
  return { text: `${pet.name} is settling down for the night.` };
}

function noteDisturbance(pet) {
  if (isCozy(pet)) return;
  if (dayPart(pet) !== 'night') return;
  if (isDisturbed(pet)) return;
  const t = petNow(pet);
  pet.rhythm = pet.rhythm || {};
  pet.rhythm.disturbedUntil = t + 10 * 60 * 1000;
  pet.rhythm.nightWakes = (pet.rhythm.nightWakes || 0) + 1;
  pushJournal(pet, 'night', `${pet.name} stirred when you came close.`);
}

/* ------------------------------------------------------------ state read */

export function overallMood(pet) {
  const n = pet.care.needs;
  if (isAsleep(pet)) return 'sleepy';
  const worst = Math.min(n.hunger, n.thirst, n.cleanliness, n.energy, n.happiness);
  if (n.energy < 18) return 'sleepy';
  if (n.hunger < 26) return 'hungry';
  if (n.happiness < 30 || worst < 22) return 'sad';
  if (n.happiness > 76 && n.hunger > 45 && n.thirst > 40) return 'happy';
  return 'content';
}

export function moodLine(pet, partInput) {
  const part = partInput || dayPart(pet);
  if (isQuietNight(pet)) return pick(SPEECH.quietNight);
  if (part === 'night' && isDisturbed(pet)) return pick(SPEECH.disturbed);
  const mood = overallMood(pet);
  const n = pet.care.needs;
  if (mood === 'sleepy') return pick(SPEECH.asleep);
  if (mood === 'hungry') return pick(SPEECH.hungry);
  if (mood === 'sad') {
    if (n.cleanliness < 26) return pick(SPEECH.dirty);
    if (n.thirst < 26) return pick(SPEECH.thirsty);
    return pick(SPEECH.sad);
  }
  if (mood === 'happy') {
    const happySlot = {
      morning: SPEECH.happyMorning, afternoon: SPEECH.happyAfternoon,
      evening: SPEECH.happyEvening, night: SPEECH.happy,
    }[part];
    return pick(happySlot || SPEECH.happy);
  }
  if (isSettledForNight(pet) && part === 'evening') return pick(SPEECH.settled);
  const slot = {
    morning: SPEECH.greetMorning, afternoon: SPEECH.greetAfternoon,
    evening: SPEECH.greetEvening, night: SPEECH.greetNight,
  }[part] || SPEECH.greetDay;
  return pick(slot);
}

/* scruffy: visual honesty about neglect */
export function scruffiness(pet) {
  const n = pet.care.needs;
  const dirty = 1 - n.cleanliness / 100;
  const sad = Math.max(0, 1 - n.happiness / 60);
  return Math.max(0, Math.min(1, dirty * 0.8 + sad * 0.4));
}

export function dirtyLevel(pet) {
  return Math.max(0, Math.min(1, (100 - pet.care.needs.cleanliness) / 100));
}

/* ------------------------------------------------------------ care actions */

const CARE_COOLDOWN = 25 * 1000; // ms, stops frantic spam without blocking real care

export function canDoCare(pet) {
  const t = petNow(pet);
  const last = pet.care.lastActionAt || {};
  return (key) => {
    const at = last[key];
    return !at || t - at > CARE_COOLDOWN;
  };
}

function markAction(pet, key) {
  pet.care.lastActionAt = pet.care.lastActionAt || {};
  pet.care.lastActionAt[key] = petNow(pet);
  pet.care.lastCare = petNow(pet);
  pet.care.totalCareActions = (pet.care.totalCareActions || 0) + 1;
  const dayKey = new Date(petNow(pet)).toISOString().slice(0, 10);
  if (pet.care.lastCareDay !== dayKey) {
    pet.care.lastCareDay = dayKey;
    pet.counters.daysCared = (pet.counters.daysCared || 0) + 1;
  }
  if (key !== 'sleep') noteDisturbance(pet);
}

function addBond(pet, amount) {
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const stageMul = pet.stage === 'newborn' ? 1.15 : 1;
  const gain = amount * (p.bondGain || 1) * tm.bondMul * stageMul;
  pet.care.needs.bond = clamp(pet.care.needs.bond + gain, 0, 100);
  pet.samples = pet.samples || {};
  pet.samples.peakBond = Math.max(pet.samples.peakBond || 0, pet.care.needs.bond);
}

export function careFeed(pet, foodId = 'kibble') {
  const tm = traitMods(pet);
  const foods = {
    kibble: { hunger: 34, happiness: 3, label: 'a bowl of kibble' },
    wet: { hunger: 40, happiness: 6, label: 'a dish of soft food' },
    treat: { hunger: 12, happiness: 12, label: 'a small treat' },
    fruit: { hunger: 20, thirst: 6, happiness: 8, label: 'a piece of fruit' },
  };
  const f = foods[foodId] || foods.kibble;
  const n = pet.care.needs;
  n.hunger = clamp(n.hunger + (f.hunger || 0) * tm.feedGain);
  if (f.thirst) n.thirst = clamp(n.thirst + f.thirst);
  n.happiness = clamp(n.happiness + (f.happiness || 0) * tm.feedGain);
  n.cleanliness = clamp(n.cleanliness - (foodId === 'wet' ? 3 : 1));
  addBond(pet, 1.5);
  pet.counters.feeds++;
  pet.care.timesFed++;
  markAction(pet, 'feed');
  return { text: `Fed ${pet.name} ${f.label}.`, gain: f };
}

export function careWater(pet) {
  const n = pet.care.needs;
  n.thirst = clamp(n.thirst + 42);
  n.happiness = clamp(n.happiness + 2);
  addBond(pet, 0.8);
  pet.counters.waters++;
  pet.care.timesWatered++;
  markAction(pet, 'water');
  return { text: `Fresh water for ${pet.name}.` };
}

export function careGroom(pet, mode = 'brush') {
  const tm = traitMods(pet);
  const n = pet.care.needs;
  if (mode === 'wash') {
    n.cleanliness = clamp(n.cleanliness + 62 * (1 / tm.cleanMul <= 1 ? 1 : 1));
    n.happiness = clamp(n.happiness + (pet.personality === 'mischievous' ? 2 : 6));
    n.energy = clamp(n.energy - 3);
    pet.counters.washes++;
    addBond(pet, 2.2);
    markAction(pet, 'wash');
    return { text: `Gave ${pet.name} a proper wash.`, mode };
  }
  n.cleanliness = clamp(n.cleanliness + 26);
  n.happiness = clamp(n.happiness + 5);
  addBond(pet, 1.8);
  pet.counters.brushes++;
  markAction(pet, 'brush');
  return { text: `Brushed ${pet.name}\u2019s coat.`, mode };
}

export function careSleep(pet) {
  const n = pet.care.needs;
  pet.care.asleepUntil = petNow(pet) + 1000 * 60 * 60 * 4;
  n.energy = clamp(n.energy + 46);
  n.happiness = clamp(n.happiness + 3);
  addBond(pet, 1.2);
  pushJournal(pet, 'care', `${pet.name} went down for a nap.`);
  markAction(pet, 'sleep');
  return { text: `${pet.name} settled down for a nap.` };
}

export function carePet(pet) {
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const n = pet.care.needs;
  const gain = 7 * (p.petGain || 1) * tm.petGain;
  n.happiness = clamp(n.happiness + gain);
  addBond(pet, 1.6);
  pet.counters.pets++;
  pet.care.timesPetted++;
  markAction(pet, 'pet');
  return { text: 'Petted.' };
}

/* ------------------------------------------------------------ lying together */

export function isCozy(pet) {
  return !!(pet.care.cozyUntil && petNow(pet) < pet.care.cozyUntil);
}

export function careLie(pet) {
  const t = petNow(pet);
  pet.care.cozyUntil = t + 1000 * 60 * 8; // eight minutes of lying together
  const n = pet.care.needs;
  n.happiness = clamp(n.happiness + 5);
  n.energy = clamp(n.energy + 3);
  addBond(pet, 2.2);
  pet.counters.lies = (pet.counters.lies || 0) + 1;
  markAction(pet, 'lie');
  pushJournal(pet, 'care', `Lay down beside ${pet.name}. The room went quiet.`);
  return { text: `Lying down beside ${pet.name}.`, until: pet.care.cozyUntil };
}

export function careGetUp(pet) {
  const was = isCozy(pet);
  pet.care.cozyUntil = null;
  if (was) {
    addBond(pet, 0.6);
    pushJournal(pet, 'care', `Got up again after lying beside ${pet.name}.`);
  }
  return { text: 'Up again.' };
}

/* play result from a mini game */
export function carePlay(pet, { game, score = 0, won = false, toyId = null }) {
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const n = pet.care.needs;
  const toy = toyId && TOYS[toyId] ? TOYS[toyId] : null;
  const baseHappy = (won ? 18 : 11) + Math.min(8, Math.floor(score / 40));
  const gain = baseHappy * (p.playGain || 1) * tm.playGain * (toy ? 1.14 : 1);
  n.happiness = clamp(n.happiness + gain);
  n.energy = clamp(n.energy - (won ? 7 : 5));
  n.cleanliness = clamp(n.cleanliness - (pet.traits.includes('lightfooted') ? 2 : 4));
  n.hunger = clamp(n.hunger - 4);
  if (toy && toy.gain) {
    for (const [k, v] of Object.entries(toy.gain)) {
      if (k === 'happiness' || k === 'energy') continue;
      n[k] = clamp((n[k] || 0) + v);
    }
  }
  addBond(pet, won ? 3.4 : 2);
  pet.counters.plays++;
  pet.care.timesPlayed++;
  if (game === 'fetch' && won) pet.counters.fetchWins++;
  if (game === 'hide' && won) pet.counters.findWins++;
  if (game === 'weave' && won) pet.counters.weaveWins++;
  markAction(pet, `play-${game}`);
  pushJournal(pet, 'play', `${game === 'fetch' ? 'Played fetch' : game === 'hide' ? 'Played find-it' : 'Ran a weave course'} with ${pet.name}${won ? ' \u2014 won' : ''}.`);
  return { text: game === 'fetch' ? 'Fetch played.' : 'Played.', gain };
}

/* ------------------------------------------------------------ training */

export function trickLevel(pet, trickId) {
  return (pet.tricks && pet.tricks[trickId]) || 0;
}

export function trainPet(pet, trickId) {
  const trick = TRICKS.find((t) => t.id === trickId);
  if (!trick) return { ok: false, text: 'No such trick.' };
  const tm = traitMods(pet);
  const level = trickLevel(pet, trickId);
  if (level >= trick.levelMax) {
    return { ok: false, text: `${pet.name} already knows ${trick.name} perfectly.`, maxed: true };
  }
  const n = pet.care.needs;
  const readiness = (n.energy / 100) * 0.5 + (n.happiness / 100) * 0.5;
  const affinity = {
    sit: 1.0, recall: 1.05, paw: 0.95, spin: 0.98, rollover: 0.9, bow: 0.92,
    'fetch-trick': pet.kind === 'dog' ? 1.15 : 0.95,
    quiet: pet.kind === 'dog' ? 0.88 : 1.0,
  }[trickId] || 1;
  const personalityEdge = pet.personality === 'eager' || pet.personality === 'proud' ? 1.1 : 1;
  const chance = clamp(0.34 + readiness * 0.36 + (affinity - 1) * 0.2 + (personalityEdge - 1) * 0.4, 0.12, 0.9) * Math.min(1.35, tm.trainGain);
  const roll = Math.random();
  const success = roll < chance;
  n.energy = clamp(n.energy - 4);
  n.happiness = clamp(n.happiness + (success ? 7 : 2));
  addBond(pet, success ? 2.4 : 1.2);
  pet.counters.trains++;
  pet.care.timesTrained++;
  markAction(pet, 'train');
  if (success) {
    pet.tricks = pet.tricks || {};
    const newLevel = level + 1;
    const wasNew = level === 0;
    pet.tricks[trickId] = newLevel;
    if (wasNew) pet.counters.tricksLearned++;
    if (newLevel >= 2 && level < 2) pet.counters.trickLevel2 = (pet.counters.trickLevel2 || 0) + 1;
    pushJournal(pet, 'train', `${pet.name} learned ${trick.name}${newLevel > 1 ? ` (level ${newLevel})` : ''}.`);
    return { ok: true, level: newLevel, trick, rolled: roll, chance };
  }
  return { ok: false, trick, rolled: roll, chance };
}

/* teach the pet its own name: a quick recognition round */
export function nameRecognition(pet) {
  return pet.name && pet.name.trim().length > 0 ? (pet.care.nameKnown || 0) : 0;
}

export function markNameKnown(pet, value = 1) {
  pet.care.nameKnown = Math.min(1, (pet.care.nameKnown || 0) + value);
  if (pet.care.nameKnown >= 1) {
    pet.counters.nameLearned = 1;
    pushJournal(pet, 'train', `${pet.name} turned its head every time you said the name.`);
  }
}

/* ------------------------------------------------------------ contests */

export function petContestScore(pet, classId) {
  const n = pet.care.needs;
  const cls = CONTEST_CLASSES.find((c) => c.id === classId);
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const bond = n.bond;
  const trickPower = Object.values(pet.tricks || {}).reduce((a, b) => a + b, 0);
  let score = 0;
  if (classId === 'obedience') {
    score = trickPower * 7 + bond * 0.42 + n.energy * 0.1 + n.happiness * 0.08;
  } else if (classId === 'agility') {
    score = n.energy * 0.34 + n.happiness * 0.2 + bond * 0.26 + trickPower * 3 + (tm.agilityBonus || 0) * 2;
  } else {
    score = n.cleanliness * 0.42 + n.happiness * 0.22 + bond * 0.2 + trickPower * 2 + (tm.showBonus || 0) * 2;
  }
  score += p.contestBonus || 0;
  if (classId === 'show' && p.showBonus) score += p.showBonus;
  // stage maturity helps a little in every class
  score += pet.stage === 'adult' ? 6 : pet.stage === 'young' ? 2 : 0;
  return Math.round(score);
}

export function runContest(pet, classId) {
  const cls = CONTEST_CLASSES.find((c) => c.id === classId);
  if (!cls) return null;
  const state = pet.contest[classId] || { rank: 0, xp: 0, entries: 0, best: 0, wins: 0 };
  const n = pet.care.needs;
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};

  // readiness gate: a tired, filthy, sad pet does badly, honestly
  const readiness = (n.energy * 0.3 + n.cleanliness * 0.2 + n.happiness * 0.3 + n.hunger * 0.1 + n.thirst * 0.1) / 100;
  const score = Math.round(petContestScore(pet, classId) * (0.72 + readiness * 0.5) * (0.9 + Math.random() * 0.22));

  // rival field scales with your rank
  const rankBase = 34 + state.rank * 26;
  const field = [];
  for (let i = 0; i < 5; i++) {
    field.push(Math.round(rankBase + Math.random() * 34 - 8));
  }
  field.push(score);
  field.sort((a, b) => b - a);
  const place = field.indexOf(score) + 1;

  const xpGain = place === 1 ? 34 : place === 2 ? 22 : place === 3 ? 14 : 7;
  state.entries++;
  state.xp += xpGain;
  state.best = Math.max(state.best, score);
  if (place === 1) { state.wins++; pet.counters.contestWins++; }
  pet.counters.contests++;
  const hour = new Date(petNow(pet)).getHours();
  if (hour >= 19 || hour < 5) pet.counters.eveningContests = (pet.counters.eveningContests || 0) + 1;
  if (classId === 'show' && place <= 3) pet.counters.showPlaces = (pet.counters.showPlaces || 0) + 1;

  // promotion
  const need = 60 + state.rank * 45;
  let promoted = false;
  if (state.rank < RANKS.length - 1 && state.xp >= need) {
    state.rank++;
    state.xp = 0;
    promoted = true;
    pushJournal(pet, 'contest', `Promoted to ${RANKS[state.rank]} in ${cls.name}.`);
  }

  if (place <= 3) {
    pet.ribbons = pet.ribbons || [];
    pet.ribbons.unshift({
      id: uid('rib'), at: petNow(pet), class: classId, className: cls.name,
      place, rank: RANKS[state.rank], score,
    });
    if (pet.ribbons.length > 60) pet.ribbons.length = 60;
  }

  pet.care.needs.energy = clamp(n.energy - 10);
  pet.care.needs.cleanliness = clamp(n.cleanliness - (classId === 'agility' ? 12 : 5));
  pet.care.needs.happiness = clamp(n.happiness + (place <= 3 ? 12 : 4));
  addBond(pet, place === 1 ? 3.6 : place <= 3 ? 2.2 : 1.1);
  pet.contest[classId] = state;

  pushJournal(pet, 'contest', `${cls.name} \u2014 placed ${place}${place === 1 ? 'st (won)' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'}.`);

  return {
    classId, className: cls.name, score, place, field, xpGain, promoted,
    rankBefore: RANKS[Math.max(0, state.rank - (promoted ? 1 : 0))],
    rankAfter: RANKS[state.rank],
    nextNeed: 60 + state.rank * 45, xp: state.xp,
  };
}

export function rankProgress(pet, classId) {
  const state = pet.contest[classId] || { rank: 0, xp: 0 };
  const need = 60 + state.rank * 45;
  const atMax = state.rank >= RANKS.length - 1;
  return { rank: RANKS[state.rank], rankIndex: state.rank, xp: state.xp, need, pct: atMax ? 100 : clamp((state.xp / need) * 100), atMax };
}

/* ------------------------------------------------------------ adventures */

export function sendAdventure(pet, spotId) {
  const spot = ADVENTURE_SPOTS.find((s) => s.id === spotId);
  if (!spot) return null;
  const t = petNow(pet);
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const minutes = Math.round(spot.minutes * (0.85 + Math.random() * 0.3));
  const travel = { ...spot };
  pet.adventure = {
    id: uid('adv'), spotId, startedAt: t, dueAt: t + minutes * 60000,
    minutes, createdAt: t,
  };
  pet.care.needs.happiness = clamp(pet.care.needs.happiness + 6);
  addBond(pet, 1.2);
  pushJournal(pet, 'adventure', `${pet.name} set off for ${spot.name}. Back in about ${minutes} minutes.`);
  return { spot: travel, dueAt: pet.adventure.dueAt, minutes, petLine: pick(SPEECH.adventureAway) };
}

export function adventureReady(pet) {
  if (!pet.adventure) return false;
  return petNow(pet) >= pet.adventure.dueAt;
}

export function adventureProgress(pet) {
  if (!pet.adventure) return 0;
  const { startedAt, dueAt } = pet.adventure;
  return clamp(((petNow(pet) - startedAt) / Math.max(1, dueAt - startedAt)) * 100);
}

export function collectAdventure(pet) {
  if (!adventureReady(pet)) return null;
  const adv = pet.adventure;
  const spot = ADVENTURE_SPOTS.find((s) => s.id === adv.spotId) || ADVENTURE_SPOTS[0];
  const tm = traitMods(pet);
  const findsWanted = Math.random() < 0.35 * tm.adventureFind ? 2 : 1;
  const finds = [];
  const pool = [...spot.finds];
  for (let i = 0; i < findsWanted && pool.length; i++) {
    finds.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  const n = pet.care.needs;
  n.hunger = clamp(n.hunger - 22);
  n.thirst = clamp(n.thirst - 26);
  n.cleanliness = clamp(n.cleanliness - 24);
  n.energy = clamp(n.energy - 16);
  n.happiness = clamp(n.happiness + 16);
  addBond(pet, 2.6);
  pet.adventuresDone = (pet.adventuresDone || 0) + 1;
  pet.counters.adventures = (pet.counters.adventures || 0) + 1;

  const stories = adventureStory(pet, spot, finds);
  pet.adventure = null;
  pet.adventureLog = pet.adventureLog || [];
  pet.adventureLog.unshift({ at: petNow(pet), spot: spot.name, finds, story: stories });
  if (pet.adventureLog.length > 40) pet.adventureLog.length = 40;
  pushJournal(pet, 'adventure', `${pet.name} came back from ${spot.name} with ${finds.join(' and ')}.`);
  return { spot, finds, story: stories, petLine: pick(SPEECH.adventureBack) };
}

function adventureStory(pet, spot, finds) {
  const openings = [
    `Set off down the path before the light got going.`,
    `Left at a trot and did not look back until the gate.`,
    `Took the long way round, the way with the good smells.`,
  ];
  const middles = {
    meadow: [
      `The grass was taller than expected. Something rustled and turned out to be a leaf.`,
      `Met a dog three fields over. Exchanged a long, formal sniff.`,
      `Found a patch of sun and lay in it for longer than was strictly necessary.`,
    ],
    creekside: [
      `The water was cold enough to be a surprise every time.`,
      `Crossed on the flat stones without falling in. Mostly.`,
      `Watched something silver move under the bridge for a while.`,
    ],
    oldorchard: [
      `An apple fell while standing underneath it. Took this as a gift.`,
      `The bees were busy and completely uninterested.`,
      `Sat in the shade and listened to the whole orchard hum.`,
    ],
    hilltop: [
      `Climbed the last bit fast, then stood at the top and looked at everything.`,
      `The bench was warm. Sat on it and watched the town below.`,
      `Could see the roof of home from up there, which was reassuring.`,
    ],
  }[spot.id] || [`Wandered.`];
  const closes = [
    `Came home tired, muddy and extremely pleased with itself.`,
    `Returned at a run, skidding the last few steps.`,
    `Walked back slowly, carrying things with great care.`,
  ];
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  return `${pickOne(openings)} ${pickOne(middles)} Brought back ${finds.join(' and ')}. ${pickOne(closes)}`;
}

/* ------------------------------------------------------------ walks */

export function careWalk(pet, { routeId = 'block', finds = [] } = {}) {
  const route = WALK_ROUTES.find((r) => r.id === routeId) || WALK_ROUTES[0];
  const n = pet.care.needs;
  n.happiness = clamp(n.happiness + 16);
  n.energy = clamp(n.energy - 9);
  n.cleanliness = clamp(n.cleanliness - 12);
  n.hunger = clamp(n.hunger - 5);
  n.thirst = clamp(n.thirst - 6);
  addBond(pet, 3.2);
  pet.counters.walks = (pet.counters.walks || 0) + 1;
  pet.walkLog = pet.walkLog || [];
  const kept = finds.filter(Boolean).slice(0, 6);
  pet.walkLog.unshift({ at: petNow(pet), route: route.name, routeId: route.id, finds: kept, minutes: route.minutes });
  if (pet.walkLog.length > 30) pet.walkLog.length = 30;
  pushJournal(pet, 'walk', `Went for a walk: ${route.name}${kept.length ? `, and brought back ${kept.join(' and ')}` : ''}.`);
  return { route, finds: kept, gain: 16 };
}

/* ------------------------------------------------------------ unlocks */

export function unlockStatus(pet) {
  const c = pet.counters || {};
  const have = new Set(pet.unlocks || []);
  return UNLOCKS.map((u) => {
    const need = u.cost;
    let progress = 1, label = 'Ready';
    if (need.contests != null) { progress = (c.contests || 0) / need.contests; label = `${Math.min(c.contests || 0, need.contests)}/${need.contests} contests`; }
    else if (need.play != null) { progress = (c.plays || 0) / need.play; label = `${Math.min(c.plays || 0, need.play)}/${need.play} plays`; }
    else if (need.tricks != null) { progress = (c.tricksLearned || 0) / need.tricks; label = `${Math.min(c.tricksLearned || 0, need.tricks)}/${need.tricks} tricks`; }
    else if (need.bond != null) { progress = pet.care.needs.bond / need.bond; label = `${Math.round(pet.care.needs.bond)}/${need.bond} bond`; }
    else if (need.adventures != null) { progress = (c.adventures || 0) / need.adventures; label = `${Math.min(c.adventures || 0, need.adventures)}/${need.adventures} adventures`; }
    else if (need.ranks != null) { progress = Math.max(...Object.values(pet.contest || {}).map((s) => s.rank), 0) / need.ranks; label = `reach ${need.ranks} promotion`; }
    else if (need.crossovers != null) { progress = (c.crossings || 0) / need.crossovers; label = `${Math.min(c.crossings || 0, need.crossovers)}/${need.crossovers} crossings`; }
    const earned = have.has(u.id) || progress >= 1;
    return { ...u, earned, progress: clamp(progress * 100), label };
  });
}

export function claimUnlocks(pet) {
  const before = new Set(pet.unlocks || []);
  const list = unlockStatus(pet);
  pet.unlocks = list.filter((u) => u.earned).map((u) => u.id);
  const newOnes = pet.unlocks.filter((id) => !before.has(id));
  if (newOnes.length) {
    for (const id of newOnes) {
      const u = UNLOCKS.find((x) => x.id === id);
      if (u) pushJournal(pet, 'unlock', `Unlocked ${u.name}.`);
    }
  }
  return newOnes;
}

export function unlockedScenes(pet) {
  return Object.values(SCENES).filter((s) => !s.unlock || (pet.unlocks || []).includes(s.unlock));
}

export function availableToys(pet) {
  return Object.values(TOYS).filter((t) => (pet.unlocks || []).includes(t.id));
}

export function availableAccessories(pet) {
  return Object.values(ACCESSORIES).filter((a) => (pet.unlocks || []).includes(a.id));
}

/* ------------------------------------------------------------ seasons */

export function seasonForDate(d = new Date()) {
  const m = d.getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export function seasonState(pet) {
  const key = seasonForDate(new Date(petNow(pet)));
  pet.seasons = pet.seasons || { active: key, completed: [], progress: {} };
  if (pet.seasons.active !== key) {
    pet.seasons.active = key;
    pet.seasons.progress = {};
  }
  return SEASONS.find((s) => s.id === key) || SEASONS[0];
}

export function seasonQuests(pet) {
  const season = seasonState(pet);
  const c = pet.counters || {};
  const done = new Set(pet.seasons.completed || []);
  return season.quests.map((q) => {
    const cur = q.track === 'cozyHour' ? Math.min(1, Math.floor((c.cozyMinutes || 0) / 60)) : (c[q.track] || 0);
    return { ...q, current: Math.min(cur, q.need), complete: done.has(q.id) || cur >= q.need };
  });
}

export function claimSeasonQuests(pet) {
  const quests = seasonQuests(pet);
  const newly = quests.filter((q) => q.complete && !(pet.seasons.completed || []).includes(q.id));
  pet.seasons.completed = [...(pet.seasons.completed || []), ...newly.map((q) => q.id)];
  for (const q of newly) pushJournal(pet, 'season', `Season quest complete: ${q.title}. Reward: ${q.reward}.`);
  return newly;
}

/* ------------------------------------------------------------ book & collection */

export function bookState(pets, metBreeds = {}) {
  const byBreed = new Map();
  for (const p of pets) {
    const rec = byBreed.get(p.breed) || { adopted: 0, met: 0 };
    rec.adopted++;
    byBreed.set(p.breed, rec);
  }
  return BREEDS.map((b) => {
    const rec = byBreed.get(b.id) || { adopted: 0, met: 0 };
    return {
      breed: b,
      adopted: rec.adopted,
      met: metBreeds[b.id] || 0,
      seen: rec.adopted > 0 || (metBreeds[b.id] || 0) > 0,
    };
  });
}

/* ------------------------------------------------------------ personality / bond text */

export function bondSummary(pet) {
  const t = bondTier(pet.care.needs.bond);
  return { ...t, value: Math.round(pet.care.needs.bond) };
}

export function petSummary(pet) {
  const breed = breedById(pet.breed);
  return {
    name: pet.name,
    kindLabel: KINDS[pet.kind]?.label || pet.kind,
    breedLabel: breed?.name || pet.breed,
    stageLabel: STAGES[pet.stage]?.label || pet.stage,
    personalityLabel: PERSONALITIES[pet.personality]?.label || pet.personality,
    tier: pet.tier,
  };
}

/* how well does this pet remember you specifically */
export function memoryCloseness(pet) {
  const bond = pet.care.needs.bond;
  const days = pet.care.daysTogether || 0;
  return clamp(bond * 0.7 + Math.min(30, days * 1.2));
}

export function greetingFor(pet, phase) {
  const mood = overallMood(pet);
  const part = dayPart(pet);
  const p = personalityOf(pet);
  const base = moodLine(pet, part);
  const mem = memoryCloseness(pet);
  const nameUse = mem > 50 ? `${pet.resident.name}. ` : '';
  return { line: base, nameUse, mood, personality: p.label };
}

/* ------------------------------------------------------------ export / import */

export function exportPet(pet) {
  const clone = JSON.parse(JSON.stringify(pet));
  // strip transient UI-only fields
  delete clone.care.asleepUntil;
  delete clone.care.cozyUntil;
  if (clone.rhythm) delete clone.rhythm.disturbedUntil;
  clone.care.lastTick = petNow(pet);
  clone.exportedAt = now();
  clone.format = RECORD_FORMAT;
  clone.version = RECORD_VERSION;
  return clone;
}

export function exportString(pet, pretty = true) {
  return JSON.stringify(exportPet(pet), null, pretty ? 2 : 0);
}

/* validate + normalise an incoming record. Returns {ok, pet, errors} */
export function importPet(raw) {
  let obj = raw;
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw); } catch (e) { return { ok: false, errors: ['That is not valid JSON.'] }; }
  }
  if (!obj || typeof obj !== 'object') return { ok: false, errors: ['Empty record.'] };
  const errors = [];
  if (obj.format && obj.format !== RECORD_FORMAT) errors.push(`Unknown format "${obj.format}".`);
  if (obj.version && obj.version > RECORD_VERSION) errors.push(`Record version ${obj.version} is newer than this app understands.`);
  if (!obj.name || typeof obj.name !== 'string') errors.push('Missing a name.');
  if (!obj.breed || !breedById(obj.breed)) errors.push(`Unknown breed "${obj.breed}".`);
  if (!obj.kind || !KINDS[obj.kind]) errors.push(`Unknown kind "${obj.kind}".`);
  if (errors.length) return { ok: false, errors };

  const breed = breedById(obj.breed);
  const t = now();
  const base = candidateToPet(
    { breedId: obj.breed, kind: obj.kind, tier: obj.tier || breed.tier, traits: obj.traits || [], personality: obj.personality || 'gentle', coat: obj.coat || breed.coat, seed: obj.seed || 1, quirk: obj.quirk },
    { name: obj.name, owner: obj.resident || { id: 'owner_sam', name: 'Sam' }, scene: obj.home?.scene || 'home' },
    obj.times?.createdAt || t
  );
  // deep merge with defaults so old/partial records still work
  const merged = deepMerge(base, obj);
  merged.id = obj.id || base.id;
  merged.format = RECORD_FORMAT;
  merged.version = RECORD_VERSION;
  merged.care.needs = { ...base.care.needs, ...(obj.care?.needs || {}) };
  for (const k of NEED_KEYS) merged.care.needs[k] = clamp(Number(merged.care.needs[k]) || 0);
  merged.times = { ...base.times, ...(obj.times || {}) };
  merged.times.clockOffsetMs = Number(obj.times?.clockOffsetMs) || 0;
  merged.counters = { ...base.counters, ...(obj.counters || {}) };
  merged.contest = { ...base.contest, ...(obj.contest || {}) };
  merged.ribbons = Array.isArray(obj.ribbons) ? obj.ribbons.slice(0, 60) : [];
  merged.journal = Array.isArray(obj.journal) ? obj.journal.slice(0, 220) : base.journal;
  merged.crossings = Array.isArray(obj.crossings) ? obj.crossings.slice(0, 60) : base.crossings;
  merged.tricks = obj.tricks && typeof obj.tricks === 'object' ? obj.tricks : {};
  merged.unlocks = Array.isArray(obj.unlocks) ? obj.unlocks : [];
  merged.walkLog = Array.isArray(obj.walkLog) ? obj.walkLog.slice(0, 30) : [];
  merged.care.cozyUntil = null;
  merged.rhythm = deepMerge(base.rhythm, obj.rhythm || {});
  merged.rhythm.disturbedUntil = null;
  merged.lineage = obj.lineage || { parents: [], grandparents: [], origin: 'imported' };
  if (!merged.lineage.parents) merged.lineage.parents = [];
  if (!merged.lineage.grandparents) merged.lineage.grandparents = [];
  merged.adventure = obj.adventure || null;
  merged.seasons = obj.seasons || { active: null, completed: [], progress: {} };
  merged.stage = obj.stage || stageForAge(now() - merged.times.createdAt);
  // a crossing arrives: log it, do not reset anything
  merged.crossings.unshift({
    at: t, direction: 'in', from: obj.home?.habitat || 'habitat-store', to: 'habitat-pets',
    note: 'Arrived from the Habitat pet store as the same pet.',
  });
  merged.counters.crossings = (merged.counters.crossings || 0) + 1;
  merged.care.lastTick = Math.min(merged.care.lastTick || t, t);
  return { ok: true, pet: merged, errors: [] };
}

function deepMerge(base, patch) {
  if (Array.isArray(base) || Array.isArray(patch)) return patch !== undefined ? patch : base;
  if (typeof base !== 'object' || base === null) return patch !== undefined ? patch : base;
  if (typeof patch !== 'object' || patch === null) return base;
  const out = { ...base };
  for (const k of Object.keys(patch)) {
    out[k] = deepMerge(base[k], patch[k]);
  }
  return out;
}

/* ------------------------------------------------------------ demo seeding */

export function seedDemoPet({ name, breedId, owner, stage = 'young', bond = 46, at = null }) {
  const breed = breedById(breedId);
  const t = at || now();
  const cand = makeCandidate(breed, hashString(`${breedId}-seed`));
  const pet = candidateToPet(cand, { name, owner }, t);
  pet.flags.seeded = true;
  pet.stage = stage;
  pet.care.needs = { hunger: 71, thirst: 74, cleanliness: 63, energy: 68, happiness: 74, bond };
  pet.samples.peakBond = bond;
  pet.tricks = { sit: 2, recall: 1 };
  pet.counters.tricksLearned = 2;
  pet.counters.trickLevel2 = 1;
  pet.counters.feeds = 9; pet.counters.plays = 7; pet.counters.brushes = 3;
  pet.counters.contests = 2; pet.counters.contestWins = 1; pet.counters.adventures = 1;
  pet.contest.obedience = { rank: 1, xp: 28, entries: 3, best: 62, wins: 1 };
  pet.ribbons = [{
    id: uid('rib'), at: t - 86400000, class: 'obedience', className: 'Obedience', place: 2, rank: 'Novice', score: 58,
  }];
  pet.journal = [
    { at: t - 60000, kind: 'note', text: 'This pet came with the demo account. It is a seed pet, not one you raised.' },
    { at: t - 3600000, kind: 'care', text: `${name} had a long nap in the afternoon sun.` },
    { at: t - 86400000, kind: 'contest', text: `Obedience \u2014 placed 2nd.` },
  ];
  pet.times.createdAt = t - 40 * 3600000;
  pet.times.stageEnteredAt = { newborn: t - 40 * 3600000, young: t - 20 * 3600000, adult: null };
  pet.crossings = [{ at: t - 40 * 3600000, direction: 'in', from: 'habitat-store', to: 'habitat-pets', note: 'Adopted from the Habitat pet store.' }];
  return pet;
}

/* ------------------------------------------------------------ misc */

export function needLabel(key) { return NEED_META[key]?.label || key; }

export function needsSummary(pet) {
  const n = pet.care.needs;
  return NEED_KEYS.map((k) => ({ key: k, label: NEED_META[k].label, value: Math.round(n[k]), color: NEED_META[k].color, icon: NEED_META[k].icon }));
}

export function formatDuration(ms) {
  if (ms <= 0) return 'now';
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 36) return `${h} hr${h === 1 ? '' : 's'}`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'}`;
}

export function timeOfDayPhase(minuteOfDay) {
  const h = minuteOfDay / 60;
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20.5) return 'dusk';
  return 'night';
}

export function petMinuteOfDay(pet) {
  const d = new Date(petNow(pet));
  return d.getHours() * 60 + d.getMinutes();
}

export function setDemoClock(pet, offsetMs) {
  pet.times.clockOffsetMs = offsetMs;
  pet.flags.demo = Math.abs(offsetMs) > 60000;
  pet.care.lastTick = petNow(pet);
}

export function advanceDemoClock(pet, deltaMs) {
  const cur = pet.times.clockOffsetMs || 0;
  setDemoClock(pet, cur + deltaMs);
  return pet.times.clockOffsetMs;
}

/* age text */
export function ageText(pet) {
  const ms = petNow(pet) - pet.times.createdAt;
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor(ms / 3600000);
  if (days >= 1) return `${days} day${days === 1 ? '' : 's'} together`;
  if (hours >= 1) return `${hours} hour${hours === 1 ? '' : 's'} together`;
  return 'just met';
}
