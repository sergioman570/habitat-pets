/* Habitat Pets — engine.
   One pet is one self-contained record. Care state lives inside it.
   All time is real elapsed time; the demo clock is a stored offset on the
   record, clearly labelled in the UI, and honest in exports. */

import {
  KINDS, BREEDS, breedById, breedsOf, PERSONALITIES, TRAITS, TRAIT_KEYS,
  NEED_META, NEED_KEYS, STAGES, STAGE_ORDER, BOND_TIERS, bondTier,
  CONTEST_CLASSES, CONTEST_CRITERIA, PROMOTION_NEED, PROMOTION_PAR, JUDGE_VERDICTS,
  RANKS, UNLOCKS, TOYS, ACCESSORIES, ADVENTURE_SPOTS, ADVENTURE_MOMENTS,
  SCENES, SEASONS, SEASON_FINDS, SEASONAL_CLASSES, TRICKS, HERBARIUM, SPEECH, WALK_ROUTES, GAMES, ROUTINE_MOMENTS, PLAYDATE_ACTS, FURNISHINGS, ROOM_SPOTS, pick,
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
    training: {},
    unlocks: [],
    accessory: null,
    decor: [],
    contest: Object.fromEntries(CONTEST_CLASSES.map((c) => [c.id, { rank: 0, xp: 0, entries: 0, best: 0, wins: 0 }])),
    adventure: null,
    adventuresDone: 0,
    walkLog: [],
    photos: [],
    /* what this pet has learned about its caregiver, over time */
    memory: {
      names: { caregiver: owner.name || 'You', pet: name || 'the pet' },
      visits: { morning: 0, afternoon: 0, evening: 0, night: 0 },
      lastVisitAt: null, lastVisitPart: null, lastVisitDay: null,
      counts: { visits: 0, pettings: 0, feeds: 0, plays: 0, walks: 0, adventures: 0, contests: 0, trainings: 0, greetings: 0 },
      places: { scenes: {}, routes: {}, spots: {}, contests: {} },
      foods: {}, games: {}, tricks: {},
      firsts: { met: t, firstFeed: null, firstPlay: null, firstTrick: null, firstWalk: null, firstAdventure: null, firstContest: null, firstLie: null },
      recent: [],
    },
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
  const favourite = noteRest(pet);
  if (favourite) n.happiness = clamp(n.happiness + 3);
  pet.counters.windDowns = (pet.counters.windDowns || 0) + 1;
  pushJournal(pet, 'care', `Evening wind-down: lamps low, curtains drawn, ${pet.name} settled in their spot.`);
  return { text: `${pet.name} is settling down for the night.`, favourite };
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
  {
    const mem = memoryOf(pet);
    bump(mem.foods, foodId);
    mem.counts.feeds++;
    if (!mem.firsts.firstFeed) mem.firsts.firstFeed = petNow(pet);
  }
  const favourite = favouriteFor(pet, 'food') === foodId;
  if (favourite) n.happiness = clamp(n.happiness + 3);
  markAction(pet, 'feed');
  return { text: `Fed ${pet.name} ${f.label}.`, gain: f, favourite };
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
  const favourite = noteRest(pet);
  if (favourite) n.happiness = clamp(n.happiness + 3);
  pushJournal(pet, 'care', `${pet.name} went down for a nap.`);
  markAction(pet, 'sleep');
  return { text: `${pet.name} settled down for a nap.`, favourite };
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
  memoryOf(pet).counts.pettings++;
  markAction(pet, 'pet');
  return { text: 'Petted.' };
}

/* a daily routine step: a small lift and a warm line, never a telling-off */
export function routineMomentLift(pet, momentId) {
  const moment = ROUTINE_MOMENTS.find((m) => m.id === momentId);
  if (!moment) return null;
  const n = pet.care.needs;
  n.happiness = clamp(n.happiness + 5);
  addBond(pet, 2);
  return { moment, line: moment.line, happiness: 5, bond: 2 };
}

/* ------------------------------------------------------------ playdates */

/* A short outing with a neighbour met in the herbarium. One act, a small lift
   for the pet, a line for its history and a pressed entry for the breed's
   page in the book. */
export function carePlaydate(pet, friend, actId = 'leaf') {
  if (!pet || !friend || !friend.breedId) return null;
  const act = PLAYDATE_ACTS.find((a) => a.id === actId) || PLAYDATE_ACTS[0];
  const breed = breedById(friend.breedId);
  const friendName = friend.name || (breed ? `the ${breed.name} from next door` : 'your neighbour');
  const fill = (s) => String(s == null ? '' : s)
    .replace(/\{friend\}/g, friendName)
    .replace(/\{pet\}/g, pet.name);
  const say = (v) => fill(Array.isArray(v) ? pick(v) : String(v == null ? '' : v));
  const n = pet.care.needs;
  const before = n.happiness;
  const happy = act.happiness != null ? act.happiness : 6;
  const bond = act.bond != null ? act.bond : 2.4;
  n.happiness = clamp(n.happiness + happy);
  addBond(pet, bond);
  pet.counters.playdates = (pet.counters.playdates || 0) + 1;
  const journal = say(act.journal);
  pushJournal(pet, 'play', journal);
  const coatSrc = friend.coat && friend.coat.base ? friend.coat : (breed ? breed.coat : null);
  const entry = {
    id: uid('enc'),
    at: petNow(pet),
    breedId: friend.breedId,
    how: 'playdate',
    howLabel: act.how,
    where: act.where,
    name: friend.name || null,
    petId: null,
    personality: friend.personality || null,
    traits: Array.isArray(friend.traits) ? [...friend.traits] : [],
    quirk: friend.quirk || null,
    coat: coatSrc ? { base: coatSrc.base, belly: coatSrc.belly, shade: coatSrc.shade, ear: coatSrc.ear } : null,
    stage: friend.stage || null,
    adopted: false,
    note: { by: pet.name, role: 'resident', text: say(act.note) },
    playdate: { act: act.id, actLabel: act.label, withPet: pet.name, withPetId: pet.id },
  };
  return {
    act,
    friendName,
    gain: { happiness: Math.round(n.happiness - before), bond },
    yourLine: say(act.yours),
    reply: say(act.reply),
    close: say(act.close),
    journal,
    encounter: entry,
  };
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
  const favourite = noteRest(pet);
  if (favourite) n.happiness = clamp(n.happiness + 3);
  pet.counters.lies = (pet.counters.lies || 0) + 1;
  markAction(pet, 'lie');
  pushJournal(pet, 'care', `Lay down beside ${pet.name}. The room went quiet.`);
  return { text: `Lying down beside ${pet.name}.`, until: pet.care.cozyUntil, favourite };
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
  {
    const mem = memoryOf(pet);
    bump(mem.games, game);
    if (toy) bump(mem.toys, toyId);
    mem.counts.plays++;
    if (!mem.firsts.firstPlay) mem.firsts.firstPlay = petNow(pet);
  }
  const favourite = !!(toy && favouriteFor(pet, 'toy') === toyId);
  if (favourite) n.happiness = clamp(n.happiness + 3);
  if (game === 'fetch' && won) pet.counters.fetchWins++;
  if (game === 'hide' && won) pet.counters.findWins++;
  if (game === 'weave' && won) pet.counters.weaveWins++;
  markAction(pet, `play-${game}`);
  pushJournal(pet, 'play', `${game === 'fetch' ? 'Played fetch' : game === 'hide' ? 'Played find-it' : 'Ran a weave course'} with ${pet.name}${won ? ' \u2014 won' : ''}.`);
  return { text: game === 'fetch' ? 'Fetch played.' : 'Played.', gain, favourite };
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
  {
    const mem = memoryOf(pet);
    mem.counts.trainings++;
    if (!mem.firsts.firstTrick && success) mem.firsts.firstTrick = petNow(pet);
  }
  markAction(pet, 'train');
  if (success) {
    pet.tricks = pet.tricks || {};
    const newLevel = level + 1;
    const wasNew = level === 0;
    pet.tricks[trickId] = newLevel;
    if (wasNew) pet.counters.tricksLearned++;
    if (newLevel >= 2 && level < 2) pet.counters.trickLevel2 = (pet.counters.trickLevel2 || 0) + 1;
    bump(memoryOf(pet).tricks, trickId);
    pushJournal(pet, 'train', `${pet.name} learned ${trick.name}${newLevel > 1 ? ` (level ${newLevel})` : ''}.`);
    return { ok: true, level: newLevel, trick, rolled: roll, chance };
  }
  return { ok: false, trick, rolled: roll, chance };
}

/* ------------------------------------------------------------ the training course */
/* A trick is learned by practice you can see, not by a dice roll. One rep is
   three moments: place the pet, give the cue when the tells say they are
   ready, and time the reward on the hold. What you score is what the pet
   learns, and the practice stays on the record between sessions. */

export const COURSE_REPS = 3;

export function trickNeed(level) {
  return 100 + Math.max(0, level) * 35;
}

/* the private practice record for one trick, normalised on read */
export function trainingRecord(pet, trickId) {
  if (!pet.training || typeof pet.training !== 'object') pet.training = {};
  let rec = pet.training[trickId];
  if (!rec || typeof rec !== 'object') rec = { progress: 0, sessions: 0, best: 0 };
  rec.progress = Math.max(0, Number(rec.progress) || 0);
  rec.sessions = Math.max(0, Number(rec.sessions) || 0);
  rec.best = Math.max(0, Number(rec.best) || 0);
  pet.training[trickId] = rec;
  return rec;
}

/* how far this trick has come toward its next level */
export function trickProgress(pet, trickId) {
  const trick = TRICKS.find((t) => t.id === trickId) || null;
  const level = trickLevel(pet, trickId);
  const maxed = !!trick && level >= trick.levelMax;
  const need = trickNeed(level);
  const rec = trainingRecord(pet, trickId);
  const progress = maxed ? need : Math.min(rec.progress, need);
  return {
    trickId, level, maxed, need,
    progress: maxed ? need : progress,
    pct: maxed ? 100 : clamp((progress / need) * 100),
    sessions: rec.sessions, best: rec.best,
  };
}

/* the pet's state shapes the course: a tired or distracted pet gives narrower
   moments to read, an eager or settled one gives you more room */
export function courseConditions(pet, trickId) {
  const n = pet.care.needs;
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const trick = TRICKS.find((t) => t.id === trickId) || null;
  const level = trickLevel(pet, trickId);
  const readySlack = clamp(0.8 + (n.energy / 100) * 0.32 + (p.trainGain ? 0.04 : 0), 0.68, 1.3);
  const holdSlack = clamp(
    0.74 + (n.happiness / 100) * 0.24 + (n.energy / 100) * 0.08
    + (pet.personality === 'eager' ? 0.1 : pet.personality === 'proud' ? 0.06 : 0)
    - (pet.stage === 'newborn' ? 0.12 : 0),
    0.58, 1.3
  );
  const progressMul = clamp(tm.trainGain * (p.trainGain || 1), 0.85, 1.9);
  return { trick, level, readySlack, holdSlack, progressMul };
}

/* the three moments of one rep, scored honestly */
export function trainingCueScore(cueTiming) {
  if (cueTiming === 'ready') return 40;
  if (cueTiming === 'early') return 18;
  return 12;
}

export function trainingRewardScore(rewardTiming) {
  if (rewardTiming === 'perfect') return 50;
  if (rewardTiming === 'good') return 38;
  if (rewardTiming === 'early') return 20;
  if (rewardTiming === 'late') return 12;
  return 0;
}

export function trainingRepScore({ placement = 1, cueTiming = 'early', rewardTiming = 'missed' } = {}) {
  const placementPoints = Math.round(clamp(Number(placement) || 0, 0, 1) * 10);
  const cuePoints = trainingCueScore(cueTiming);
  const rewardPoints = trainingRewardScore(rewardTiming);
  const total = placementPoints + cuePoints + rewardPoints;
  let grade = 'poor';
  if (total >= 88) grade = 'perfect';
  else if (total >= 68) grade = 'good';
  else if (total >= 42) grade = 'mixed';
  return { placementPoints, cuePoints, rewardPoints, total, grade };
}

/* turn the reps of a finished session into practice and (when it is earned)
   the next level of the trick. Returns the full account of the session. */
export function finishTrainingSession(pet, trickId, rawReps = []) {
  const trick = TRICKS.find((t) => t.id === trickId);
  if (!trick) return { ok: false, error: 'No such trick.' };
  const reps = (Array.isArray(rawReps) ? rawReps : []).slice(0, 6).map((r) => trainingRepScore(r || {}));
  if (!reps.length) return { ok: false, error: 'No completed reps.' };
  const scored = reps.reduce((a, r) => a + r.total, 0);
  const rec = trainingRecord(pet, trickId);
  const cond = courseConditions(pet, trickId);
  const before = trickLevel(pet, trickId);

  /* every session costs a little energy and returns a little joy */
  const n = pet.care.needs;
  n.energy = clamp(n.energy - 6);
  const good = reps.filter((r) => r.grade === 'good' || r.grade === 'perfect').length;
  n.happiness = clamp(n.happiness + 2 + good * 2);
  addBond(pet, 1.2 + good * 0.6);
  pet.counters.trains++;
  pet.care.timesTrained++;
  const mem = memoryOf(pet);
  mem.counts.trainings++;
  markAction(pet, 'train');

  rec.sessions++;
  rec.best = Math.max(rec.best, ...reps.map((r) => r.total), 0);

  let level = before;
  let gained = 0;
  const leveled = [];
  if (level < trick.levelMax) {
    gained = Math.max(0, Math.round(scored * 0.35 * cond.progressMul));
    rec.progress += gained;
    while (level < trick.levelMax && rec.progress >= trickNeed(level)) {
      rec.progress -= trickNeed(level);
      level++;
      leveled.push(level);
    }
    if (level >= trick.levelMax) rec.progress = 0;
    if (level !== before) {
      pet.tricks = pet.tricks || {};
      pet.tricks[trickId] = level;
      if (before === 0) pet.counters.tricksLearned++;
      if (level >= 2 && before < 2) pet.counters.trickLevel2 = (pet.counters.trickLevel2 || 0) + 1;
      bump(mem.tricks, trickId, level - before);
      if (!mem.firsts.firstTrick) mem.firsts.firstTrick = petNow(pet);
      for (const lv of leveled) {
        pushJournal(pet, 'train', `${pet.name} learned ${trick.name}${lv > 1 ? ` (level ${lv})` : ''}.`);
      }
    }
  } else {
    rec.progress = 0;
  }

  return {
    ok: true, trick, reps, scored, gained,
    levelBefore: before, levelAfter: level, leveled,
    maxed: level >= trick.levelMax,
    progress: rec.progress, need: trickNeed(level),
    sessions: rec.sessions, best: rec.best,
  };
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

/* A contest is a short routine, judged criterion by criterion. Each one is
   scored from the pet's real state and the judge says something specific
   about it, so the result can be explained rather than rolled. */

function bandFor(frac) {
  if (frac >= 0.86) return 'great';
  if (frac >= 0.66) return 'good';
  if (frac >= 0.42) return 'mixed';
  return 'poor';
}

function criterionFraction(pet, classId, c) {
  const n = pet.care.needs;
  const tm = traitMods(pet);
  const p = personalityOf(pet).mods || {};
  const stageMul = pet.stage === 'adult' ? 1 : pet.stage === 'young' ? 0.92 : 0.82;
  switch (c.id) {
    case 'recall': {
      const lvl = trickLevel(pet, 'recall');
      return clamp(0.22 + 0.5 * (n.bond / 100) + 0.09 * lvl, 0, 1);
    }
    case 'sitstay': {
      const lvl = trickLevel(pet, 'sit');
      return lvl ? clamp(0.5 + 0.16 * lvl, 0, 1) : 0.12;
    }
    case 'heelwork':
      return clamp(0.25 + 0.45 * (n.energy / 100) + 0.25 * (n.bond / 100), 0, 1);
    case 'focus':
      return clamp(0.2 + 0.45 * (n.happiness / 100) + 0.2 * (n.bond / 100) + (p.contestBonus || 0) * 0.02, 0, 1);
    case 'startline':
      return clamp(0.15 + 0.7 * (n.energy / 100), 0, 1);
    case 'weave':
      return clamp(0.2 + 0.6 * (n.happiness / 100) + 0.15 * (n.energy / 100), 0, 1);
    case 'hurdle':
      return clamp(0.18 + 0.5 * (n.energy / 100) + (tm.agilityBonus || 0) * 0.04, 0, 1);
    case 'retrieve': {
      const lvl = trickLevel(pet, 'fetch-trick');
      return clamp(0.2 + 0.4 * (n.bond / 100) + 0.12 * lvl, 0, 1);
    }
    case 'coat':
      return clamp(0.05 + 0.9 * (n.cleanliness / 100), 0, 1);
    case 'carriage':
      return clamp(0.25 + 0.5 * (n.energy / 100), 0, 1) * stageMul;
    case 'poise':
      return clamp(0.2 + 0.45 * (n.happiness / 100) + 0.25 * (n.bond / 100), 0, 1);
    case 'temperament':
      return clamp(0.35 + 0.4 * (n.happiness / 100) + (tm.showBonus || 0) * 0.04 + (p.showBonus || 0) * 0.02, 0, 1);
    default:
      return 0.5;
  }
}

/* The judged routine: one row per criterion, each with its points, the judge's
   line about it, and whether it is a strength or a flaw. */
export function contestClassById(classId) {
  return CONTEST_CLASSES.find((c) => c.id === classId)
    || SEASONAL_CLASSES.find((c) => c.id === classId)
    || null;
}

export function contestCriteriaFor(classId) {
  if (CONTEST_CRITERIA[classId]) return CONTEST_CRITERIA[classId];
  const seasonal = SEASONAL_CLASSES.find((c) => c.id === classId);
  return seasonal ? seasonal.criteria : [];
}

export function seasonalClassFor(seasonId) {
  return SEASONAL_CLASSES.find((c) => c.season === seasonId) || null;
}

/* the classes in the ring for a given season: the three that always run,
   and the one that only comes round once a year */
export function contestClassesForSeason(seasonId) {
  return [...CONTEST_CLASSES, ...SEASONAL_CLASSES.filter((c) => c.season === seasonId)];
}

export function contestRoutine(pet, classId) {
  const criteria = contestCriteriaFor(classId) || [];
  const rows = criteria.map((c) => {
    const frac = clamp(criterionFraction(pet, classId, c), 0, 1);
    const band = bandFor(frac);
    return {
      id: c.id, label: c.label, max: c.max, how: c.how,
      points: Math.round(frac * c.max),
      band,
      line: c[band],
    };
  });
  const total = rows.reduce((a, r) => a + r.points, 0);
  const max = rows.reduce((a, r) => a + r.max, 0);
  return { classId, rows, total, max };
}

export function petContestScore(pet, classId) {
  return contestRoutine(pet, classId).total;
}

export function runContest(pet, classId) {
  const cls = contestClassById(classId);
  if (!cls) return null;
  const state = pet.contest[classId] || { rank: 0, xp: 0, entries: 0, best: 0, wins: 0, qualifying: 0 };
  if (typeof state.qualifying !== 'number') state.qualifying = 0;
  const n = pet.care.needs;

  const routine = contestRoutine(pet, classId);
  /* a small wobble for nerves, not a dice roll: the routine decides the score */
  const nerves = Math.round((Math.random() - 0.5) * 4);
  const score = clamp(routine.total + nerves, 0, 100);

  // rival field scales with your rank
  const rankBase = 34 + state.rank * 26;
  const entries = [];
  for (let i = 0; i < 5; i++) entries.push({ score: Math.round(rankBase + Math.random() * 30 - 6), isPet: false });
  entries.push({ score, isPet: true });
  /* on an exact tie the pet takes the better place, and the pet is marked by
     identity rather than by score so equal scores are never shown as the pet */
  entries.sort((a, b) => (b.score - a.score) || (a.isPet ? -1 : 1));
  const place = entries.findIndex((e) => e.isPet) + 1;
  const field = entries.map((e) => e.score);

  const par = PROMOTION_PAR[state.rank] != null ? PROMOTION_PAR[state.rank] : 46;
  const needQual = PROMOTION_NEED[state.rank] != null ? PROMOTION_NEED[state.rank] : 3;
  const qualifies = place <= 3 && score >= par;

  const xpGain = place === 1 ? 34 : place === 2 ? 22 : place === 3 ? 14 : 7;
  state.entries++;
  state.xp = (state.xp || 0) + xpGain;
  state.best = Math.max(state.best || 0, score);
  if (place === 1) { state.wins++; pet.counters.contestWins++; }
  if (qualifies) state.qualifying++;
  pet.counters.contests++;
  {
    const mem = memoryOf(pet);
    bump(mem.places.contests, classId);
    mem.counts.contests++;
    if (!mem.firsts.firstContest) mem.firsts.firstContest = petNow(pet);
  }
  const hour = new Date(petNow(pet)).getHours();
  if (hour >= 19 || hour < 5) pet.counters.eveningContests = (pet.counters.eveningContests || 0) + 1;
  if (classId === 'show' && place <= 3) pet.counters.showPlaces = (pet.counters.showPlaces || 0) + 1;

  /* promotion: consistency across events at this rank, not one lucky score */
  let promoted = false;
  if (state.rank < RANKS.length - 1 && state.qualifying >= needQual) {
    state.rank++;
    state.qualifying = 0;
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

  pushJournal(pet, 'contest', `${cls.name} \u2014 placed ${place}${place === 1 ? 'st (won)' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'} with ${score} points.`);

  /* why it placed where it did: the strongest criterion, the one that cost
     the most, and the gap to the place above */
  const rows = routine.rows;
  const best = rows.reduce((a, b) => (b.points > a.points ? b : a), rows[0] || { points: 0, label: '', max: 1 });
  const worst = rows.reduce((a, b) => (b.points < a.points ? b : a), rows[0] || { points: 0, label: '', max: 1 });
  const gap = place === 1 ? 0 : field[place - 2] - score;
  const verdictBucket = place === 1 ? 'first' : place === 2 ? 'second' : place === 3 ? 'third' : place === 4 ? 'fourth' : place === 5 ? 'fifth' : 'sixth';
  const verdict = pick(JUDGE_VERDICTS[verdictBucket] || JUDGE_VERDICTS.fourth);

  return {
    classId, className: cls.name, score, place, field, xpGain, promoted,
    rankBefore: RANKS[Math.max(0, state.rank - (promoted ? 1 : 0))],
    rankAfter: RANKS[state.rank],
    nextNeed: PROMOTION_NEED[state.rank] != null ? PROMOTION_NEED[state.rank] : 3,
    qualifying: state.qualifying,
    par,
    qualified: qualifies,
    routine,
    best, worst, gap, verdict,
    xp: state.xp,
  };
}

export function rankProgress(pet, classId) {
  const state = pet.contest[classId] || { rank: 0, xp: 0, qualifying: 0 };
  const rankIndex = state.rank || 0;
  const atMax = rankIndex >= RANKS.length - 1;
  const need = PROMOTION_NEED[rankIndex] != null ? PROMOTION_NEED[rankIndex] : 3;
  const have = Math.min(state.qualifying || 0, need);
  const par = PROMOTION_PAR[rankIndex] != null ? PROMOTION_PAR[rankIndex] : 46;
  return {
    rank: RANKS[rankIndex], rankIndex, need, have, par,
    pct: atMax ? 100 : (have / need) * 100,
    atMax, xp: state.xp || 0,
  };
}

/* ------------------------------------------------------------ adventures */
/* An outing is a handful of little moments the pet sends back. You choose
   how it responds to what it finds; those choices shape the finds it carries
   home and the story you read afterwards. Nothing waits on a timer. */

export const ADVENTURE_MOMENT_COUNT = 3;

function adventurePool(spotId) {
  const list = ADVENTURE_MOMENTS[spotId];
  return Array.isArray(list) ? list : [];
}

function drawAdventureMoments(spotId, random = Math.random) {
  const pool = [...adventurePool(spotId)];
  const ids = [];
  while (ids.length < ADVENTURE_MOMENT_COUNT && pool.length) {
    const i = Math.floor(random() * pool.length);
    ids.push(pool.splice(i, 1)[0].id);
  }
  return ids;
}

function adventureMomentDef(spotId, momentId) {
  return adventurePool(spotId).find((m) => m.id === momentId) || null;
}

export function sendAdventure(pet, spotId, opts = {}) {
  const spot = ADVENTURE_SPOTS.find((s) => s.id === spotId);
  if (!spot) return null;
  const t = petNow(pet);
  const minutes = Math.round(spot.minutes * (0.85 + Math.random() * 0.3));
  const moments = drawAdventureMoments(spotId, opts.random);
  pet.adventure = {
    id: uid('adv'), spotId, startedAt: t, minutes, createdAt: t,
    moments, step: 0, picks: [],
  };
  pet.care.needs.happiness = clamp(pet.care.needs.happiness + 4);
  addBond(pet, 0.8);
  pushJournal(pet, 'adventure', `${pet.name} set off for ${spot.name}. A note has already come back.`);
  return { spot: { ...spot }, minutes, petLine: pick(SPEECH.adventureAway), moment: adventureMoment(pet) };
}

/* the moment the pet is waiting on your answer for. Older, timer-shaped
   adventures are brought into the same shape the first time they are read. */
export function adventureMoment(pet) {
  const adv = pet.adventure;
  if (!adv) return null;
  if (!Array.isArray(adv.moments)) {
    adv.moments = drawAdventureMoments(adv.spotId);
    adv.step = 0;
    adv.picks = [];
  }
  const total = adv.moments.length;
  const idx = Math.max(0, adv.step || 0);
  if (!total || idx >= total) return null;
  const moment = adventureMomentDef(adv.spotId, adv.moments[idx]);
  if (!moment) {
    return { index: idx, total, id: adv.moments[idx], text: 'Something is moving out there, but it has not sent word back yet.', choices: [] };
  }
  return {
    index: idx, total, id: moment.id, text: moment.text,
    choices: moment.choices.map((c) => ({ id: c.id, label: c.label })),
  };
}

export function adventureWaiting(pet) {
  return !!adventureMoment(pet);
}

/* the old name for "the pet is out there and is waiting on you" */
export function adventureReady(pet) {
  return adventureWaiting(pet);
}

export function adventureProgress(pet) {
  const adv = pet.adventure;
  if (!adv) return 0;
  if (Array.isArray(adv.moments) && adv.moments.length) {
    return clamp(((adv.step || 0) / adv.moments.length) * 100);
  }
  return 100;
}

/* how you answer one moment: it changes what the pet does now, what it
   carries home, and the sentence that ends up in the story */
export function respondToAdventure(pet, choiceId) {
  const adv = pet.adventure;
  if (!adv || !Array.isArray(adv.moments)) return null;
  const idx = adv.step || 0;
  const momentId = adv.moments[idx];
  const moment = adventureMomentDef(adv.spotId, momentId);
  if (!moment) return null;
  const choice = moment.choices.find((c) => c.id === choiceId);
  if (!choice) return null;

  adv.picks = Array.isArray(adv.picks) ? adv.picks : [];
  adv.picks.push({ momentId, choiceId: choice.id });
  adv.step = idx + 1;

  const effect = choice.effect || {};
  const n = pet.care.needs;
  if (effect.hunger) n.hunger = clamp(n.hunger + effect.hunger);
  if (effect.thirst) n.thirst = clamp(n.thirst + effect.thirst);
  if (effect.cleanliness) n.cleanliness = clamp(n.cleanliness + effect.cleanliness);
  if (effect.energy) n.energy = clamp(n.energy + effect.energy);
  if (effect.happiness) n.happiness = clamp(n.happiness + effect.happiness);

  const total = adv.moments.length;
  if (adv.step < total) {
    return {
      done: false, reply: choice.reply, storyLine: choice.story,
      moment: adventureMoment(pet), index: adv.step, total,
    };
  }
  const report = completeAdventure(pet);
  return { done: true, reply: choice.reply, storyLine: choice.story, report };
}

/* compose the report from the path the two of you took */
function composeAdventureStory(spot, path, finds) {
  const openings = {
    meadow: 'Set off down the path with the grass up to the shoulder and the day wide open.',
    creekside: 'Took the low path along the water, where the air is cold and the stones are flat.',
    oldorchard: 'Went in under the old trees, where the shade smells of apples and the bees mind their own business.',
    hilltop: 'Took the long way up to the top of the hill with the whole town somewhere below.',
  };
  const opening = openings[spot.id] || 'Set off down the path to see what there was to see.';
  const middle = path.map((p) => p.story).filter(Boolean).join(' ');
  const closing = finds.length
    ? `Came home tired, muddy and extremely pleased, carrying ${finds.join(' and ')}.`
    : 'Came home tired, empty-mouthed and extremely pleased with the day.';
  return [opening, middle, closing].filter(Boolean).join(' ');
}

export function completeAdventure(pet) {
  const adv = pet.adventure;
  if (!adv) return null;
  const spot = ADVENTURE_SPOTS.find((s) => s.id === adv.spotId) || ADVENTURE_SPOTS[0];
  const picks = Array.isArray(adv.picks) ? adv.picks : [];
  const path = [];
  const finds = [];
  for (const p of picks) {
    const moment = adventureMomentDef(spot.id, p.momentId);
    const choice = moment ? moment.choices.find((c) => c.id === p.choiceId) : null;
    if (!moment || !choice) continue;
    if (choice.find && !finds.includes(choice.find)) finds.push(choice.find);
    path.push({
      momentId: moment.id, moment: moment.text,
      choiceId: choice.id, choice: choice.label,
      reply: choice.reply, story: choice.story, find: choice.find || null,
    });
  }
  /* the season leaves something of its own out on every path */
  const seasonNow = seasonForDate(new Date(petNow(pet)));
  const seasonalFind = seasonalAdventureFind(spot.id, seasonNow);
  if (seasonalFind && !finds.includes(seasonalFind)) finds.push(seasonalFind);
  const story = composeAdventureStory(spot, path, finds);

  const n = pet.care.needs;
  n.hunger = clamp(n.hunger - 22);
  n.thirst = clamp(n.thirst - 26);
  n.cleanliness = clamp(n.cleanliness - 18);
  n.energy = clamp(n.energy - 14);
  n.happiness = clamp(n.happiness + 14);
  addBond(pet, 2.6);
  pet.adventuresDone = (pet.adventuresDone || 0) + 1;
  pet.counters.adventures = (pet.counters.adventures || 0) + 1;
  {
    const mem = memoryOf(pet);
    bump(mem.places.spots, adv.spotId);
    mem.counts.adventures++;
    if (!mem.firsts.firstAdventure) mem.firsts.firstAdventure = petNow(pet);
  }

  pet.adventure = null;
  pet.adventureLog = pet.adventureLog || [];
  pet.adventureLog.unshift({
    at: petNow(pet), spot: spot.name, spotId: spot.id, finds, story, season: seasonNow,
    path: path.map((p) => ({ moment: p.moment, choice: p.choice, reply: p.reply, story: p.story, find: p.find })),
  });
  if (pet.adventureLog.length > 40) pet.adventureLog.length = 40;
  pushJournal(pet, 'adventure', `${pet.name} came back from ${spot.name}${finds.length ? ` with ${finds.join(' and ')}` : ''}.`);
  return { spot, finds, story, path, season: seasonNow, seasonalFind, petLine: pick(SPEECH.adventureBack), momentCount: path.length };
}

/* answer every remaining moment with the first choice — keeps old callers working */
export function collectAdventure(pet) {
  if (!pet.adventure) return null;
  let report = null;
  let guard = 0;
  while (pet.adventure && guard < 8) {
    guard++;
    const moment = adventureMoment(pet);
    if (!moment || !moment.choices.length) break;
    const res = respondToAdventure(pet, moment.choices[0].id);
    if (!res) break;
    if (res.done) { report = res.report; break; }
  }
  if (!report && pet.adventure) report = completeAdventure(pet);
  return report;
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
  {
    const mem = memoryOf(pet);
    bump(mem.places.routes, route.id);
    mem.counts.walks++;
    if (!mem.firsts.firstWalk) mem.firsts.firstWalk = petNow(pet);
  }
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

/* ------------------------------------------------------------ room layout */

/* the saved layout for the home room: at most one placement per furnishing,
   each on a floor or table spot its piece can sit on */
export function decorList(pet) {
  const raw = pet && Array.isArray(pet.decor) ? pet.decor : [];
  const out = [];
  const usedItems = new Set();
  const usedSpots = new Set();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const item = FURNISHINGS.find((f) => f.id === entry.item);
    const spot = ROOM_SPOTS.find((s) => s.id === entry.spot);
    if (!item || !spot) continue;
    if (!item.kinds.includes(spot.kind)) continue;
    if (usedItems.has(item.id) || usedSpots.has(spot.id)) continue;
    usedItems.add(item.id);
    usedSpots.add(spot.id);
    out.push({ item: item.id, spot: spot.id });
  }
  return out;
}

export function setDecor(pet, placements) {
  if (!pet) return [];
  pet.decor = decorList({ decor: Array.isArray(placements) ? placements : [] });
  return pet.decor;
}

export function unlockedFurnishings(pet) {
  const have = new Set((pet && pet.unlocks) || []);
  return FURNISHINGS.filter((f) => !f.unlock || have.has(f.unlock));
}

/* where a furnishing sits in the home room, or null when it is not placed
   (or when the pet is in another scene) */
export function decorSpot(pet, itemId) {
  if (!pet || ((pet.home && pet.home.scene) || 'home') !== 'home') return null;
  const entry = decorList(pet).find((p) => p.item === itemId);
  if (!entry) return null;
  const spot = ROOM_SPOTS.find((s) => s.id === entry.spot);
  if (!spot) return null;
  const item = FURNISHINGS.find((f) => f.id === itemId);
  return { ...spot, item: itemId, itemName: item ? item.name : itemId };
}

/* ------------------------------------------------------------ seasons */

const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'];

export function seasonForDate(d = new Date()) {
  const m = d.getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export function nextSeasonId(seasonId) {
  const i = SEASON_ORDER.indexOf(seasonId);
  return SEASON_ORDER[(i + 1) % SEASON_ORDER.length];
}

/* how many days until the year turns to the next season */
export function seasonDaysLeft(pet) {
  const d = new Date(petNow(pet));
  const m = d.getMonth();
  let y = d.getFullYear();
  let nextMonth;
  if (m >= 2 && m <= 4) nextMonth = 5;
  else if (m >= 5 && m <= 7) nextMonth = 8;
  else if (m >= 8 && m <= 10) nextMonth = 11;
  else {
    nextMonth = 2;
    if (m >= 11) y += 1;
  }
  const next = new Date(y, nextMonth, 1);
  const days = Math.ceil((next.getTime() - d.getTime()) / 86400000);
  return Math.max(1, days);
}

export function seasonState(pet) {
  const key = seasonForDate(new Date(petNow(pet)));
  pet.seasons = pet.seasons || { active: key, completed: [], progress: {} };
  if (!pet.seasons.active) pet.seasons.active = key;
  if (pet.seasons.active !== key) {
    pet.seasons.active = key;
    pet.seasons.progress = {};
    pet.seasons.baseline = null;
  }
  /* where this season's chain starts counting from, so a new season means a
     fresh chain rather than a shelf of already-ticked boxes */
  if (!pet.seasons.baseline || typeof pet.seasons.baseline !== 'object') {
    pet.seasons.baseline = { ...(pet.counters || {}) };
  }
  if (!Array.isArray(pet.seasons.completed)) pet.seasons.completed = [];
  return SEASONS.find((s) => s.id === key) || SEASONS[0];
}

/* the chain: a quest opens only once the one before it is complete, and it
   counts only what has been done since this season arrived */
export function seasonQuests(pet) {
  const season = seasonState(pet);
  const c = pet.counters || {};
  const base = pet.seasons.baseline || {};
  const done = new Set(pet.seasons.completed || []);
  let priorComplete = true;
  return season.quests.map((q, i) => {
    let cur;
    if (q.track === 'cozyHour') {
      const mins = Math.max(0, (c.cozyMinutes || 0) - (base.cozyMinutes || 0));
      cur = Math.min(1, Math.floor(mins / 60));
    } else {
      cur = Math.max(0, (c[q.track] || 0) - (base[q.track] || 0));
    }
    const reached = cur >= q.need;
    const unlocked = i === 0 || priorComplete;
    const complete = done.has(q.id) || (unlocked && reached);
    priorComplete = complete;
    return { ...q, index: i, current: Math.min(cur, q.need), complete, unlocked, chainLength: season.quests.length };
  });
}

export function claimSeasonQuests(pet) {
  const quests = seasonQuests(pet);
  const newly = quests.filter((q) => q.complete && !(pet.seasons.completed || []).includes(q.id));
  if (!newly.length) return [];
  pet.seasons.completed = [...(pet.seasons.completed || []), ...newly.map((q) => q.id)];
  for (const q of newly) pushJournal(pet, 'season', `Season quest complete: ${q.title}. Reward: ${q.reward}.`);
  return newly;
}

/* what this season leaves out on the path for the pet to bring home */
export function seasonalAdventureFind(spotId, seasonId) {
  const table = SEASON_FINDS[seasonId];
  return (table && table[spotId]) || null;
}

/* ------------------------------------------------------------ the herbarium */
/* Each breed is a page; each meeting is pressed into it. The page remembers
   where and how you met, who they were, what they were like, and a note the
   household made about them at the time. */

export const ENCOUNTER_KINDS = {
  met: { how: 'Met on the pet store floor', where: 'Habitat pet store, the little room with the window' },
  adopted: { how: 'Adopted and brought home', where: 'Habitat pet store, then the front door, then home' },
  crossed: { how: 'Crossed in from Habitat', where: 'The crossing gate between Habitat and here' },
  imported: { how: 'Came in as a record', where: 'A record carried in from somewhere else' },
  seeded: { how: 'Seed pet from the demo account', where: 'The demo shelf on the demo owner account' },
  playdate: { how: 'Playdate in the garden', where: 'Next door, in a neighbour garden' },
};

/* a note the household (or the one you just met) made at the time */
export function herbariumNote(how, breed, others = [], random = Math.random) {
  const line = (arr) => String(pick(arr, random)).replace(/\{breed\}/g, breed ? breed.name : 'them');
  const other = Array.isArray(others) && others.length
    ? others[Math.floor(random() * others.length)]
    : null;
  if (how === 'met' || how === 'playdate') {
    if (other) return { by: other.name || 'Your pet', role: 'resident', text: line(HERBARIUM.metResident) };
    return { by: null, role: 'met', text: line(HERBARIUM.metOwn) };
  }
  if (other) return { by: other.name || 'Your pet', role: 'resident', text: line(HERBARIUM.newResident) };
  return { by: null, role: 'arrival', text: line(HERBARIUM.arrival) };
}

/* one diary entry: who, where, how, what they were like and the note */
export function makeEncounter({ breedId, how = 'met', at, pet = null, candidate = null, name = null, others = [], random = Math.random } = {}) {
  const breed = breedById(breedId);
  if (!breed) return null;
  const kind = ENCOUNTER_KINDS[how] || ENCOUNTER_KINDS.met;
  const src = pet || candidate || {};
  const coatSrc = src.coat || breed.coat;
  return {
    id: uid('enc'),
    at: at != null ? at : now(),
    breedId,
    how: ENCOUNTER_KINDS[how] ? how : 'met',
    howLabel: kind.how,
    where: kind.where,
    name: name || (pet && pet.name) || null,
    petId: pet ? pet.id : null,
    candidateId: candidate ? candidate.candidateId : null,
    personality: src.personality || null,
    traits: Array.isArray(src.traits) ? [...src.traits] : [],
    quirk: src.quirk || null,
    coat: { base: coatSrc.base, belly: coatSrc.belly, shade: coatSrc.shade, ear: coatSrc.ear },
    stage: pet ? pet.stage : (candidate ? 'newborn' : null),
    adopted: ['adopted', 'crossed', 'imported', 'seeded'].includes(how),
    note: herbariumNote(how, breed, others, random),
  };
}

/* ------------------------------------------------------------ book & collection */

export function bookState(pets, metBreeds = {}, encounters = {}) {
  const byBreed = new Map();
  for (const p of pets || []) {
    const rec = byBreed.get(p.breed) || { adopted: 0 };
    rec.adopted++;
    byBreed.set(p.breed, rec);
  }
  return BREEDS.map((b) => {
    const rec = byBreed.get(b.id) || { adopted: 0 };
    const raw = encounters && encounters[b.id];
    const list = Array.isArray(raw) ? raw.slice().sort((a, c) => (a.at || 0) - (c.at || 0)) : [];
    const legacyMet = metBreeds[b.id] || 0;
    return {
      breed: b,
      adopted: rec.adopted,
      met: legacyMet,
      encounters: list,
      meetings: list.length,
      seen: rec.adopted > 0 || legacyMet > 0 || list.length > 0,
      firstAt: list.length ? (list[0].at || null) : null,
      lastAt: list.length ? (list[list.length - 1].at || null) : null,
    };
  });
}

/* ------------------------------------------------------------ the camera */

export const PHOTO_ALBUM_MAX = 30;

export function photoAlbum(pet) {
  if (!pet) return [];
  if (!Array.isArray(pet.photos)) pet.photos = [];
  return pet.photos;
}

/* keep a picture in the album on this pet's record, newest first */
export function addPhoto(pet, shot = {}) {
  if (!pet) return null;
  const image = typeof shot.image === 'string' ? shot.image : '';
  if (!image || !/^data:image\//.test(image)) return null;
  const album = photoAlbum(pet);
  const entry = {
    id: uid('photo'),
    at: shot.at != null ? shot.at : petNow(pet),
    image,
    sceneId: shot.sceneId || (pet.home && pet.home.scene) || 'home',
    sceneName: shot.sceneName || '',
    phase: shot.phase || 'day',
    dayPart: shot.dayPart || 'day',
    mood: shot.mood || 'content',
    stage: shot.stage || pet.stage,
    dateLabel: shot.dateLabel || '',
    width: shot.width || 480,
    height: shot.height || 600,
  };
  album.unshift(entry);
  if (album.length > PHOTO_ALBUM_MAX) album.length = PHOTO_ALBUM_MAX;
  return entry;
}

export function removePhoto(pet, photoId) {
  if (!pet || !Array.isArray(pet.photos)) return false;
  const before = pet.photos.length;
  pet.photos = pet.photos.filter((p) => p && p.id !== photoId);
  return pet.photos.length !== before;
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

/* ------------------------------------------------------------ memory of you */

/* The pet keeps a small, honest record of the caregiver: when you usually
   turn up, the names you use, the places you have been together and the
   things you always do. Dialogue and behaviour read from it, and a pet that
   has known you a long time greets you differently from one that has not. */

const MEMORY_PARTS = ['morning', 'afternoon', 'evening', 'night'];

export function memoryOf(pet) {
  if (!pet.memory || typeof pet.memory !== 'object') pet.memory = {};
  const m = pet.memory;
  m.names = m.names || {};
  if (!m.names.caregiver) m.names.caregiver = (pet.resident && pet.resident.name) || 'You';
  if (!m.names.pet) m.names.pet = pet.name || 'the pet';
  m.visits = m.visits || {};
  for (const k of MEMORY_PARTS) if (typeof m.visits[k] !== 'number') m.visits[k] = 0;
  m.counts = m.counts || {};
  for (const k of ['visits', 'pettings', 'feeds', 'plays', 'walks', 'adventures', 'contests', 'trainings', 'greetings']) {
    if (typeof m.counts[k] !== 'number') m.counts[k] = 0;
  }
  m.places = m.places || {};
  for (const k of ['scenes', 'routes', 'spots', 'contests']) {
    if (!m.places[k] || typeof m.places[k] !== 'object') m.places[k] = {};
  }
  m.foods = m.foods || {};
  m.games = m.games || {};
  m.tricks = m.tricks || {};
  m.toys = m.toys || {};
  m.rests = m.rests || {};
  m.firsts = m.firsts || { met: (pet.times && pet.times.createdAt) || Date.now() };
  if (!m.firsts.met) m.firsts.met = (pet.times && pet.times.createdAt) || Date.now();
  m.recent = Array.isArray(m.recent) ? m.recent : [];
  return m;
}

function bump(map, key, by = 1) {
  if (!key) return;
  map[key] = (map[key] || 0) + by;
}

function topKey(map, min = 1) {
  let best = null, n = 0;
  for (const [k, v] of Object.entries(map || {})) {
    if (v > n) { n = v; best = k; }
  }
  return n >= min ? best : null;
}

/* one note in the pet's recent shared moments, newest first */
export function remember(pet, kind, label) {
  const m = memoryOf(pet);
  m.recent.unshift({ kind, label, at: petNow(pet) });
  if (m.recent.length > 10) m.recent.length = 10;
  return m;
}

/* a visit: counted at most once per part of the day, so the pet learns when
   you usually appear without inflating the count while the app sits open */
export function noteVisit(pet, at) {
  const m = memoryOf(pet);
  const t = at != null ? at : petNow(pet);
  const d = new Date(t);
  const part = dayPartOfMinute(d.getHours() * 60 + d.getMinutes());
  const day = localDayKey(t);
  if (m.lastVisitDay === day && m.lastVisitPart === part) return false;
  m.visits[part] = (m.visits[part] || 0) + 1;
  m.counts.visits++;
  m.lastVisitAt = t;
  m.lastVisitPart = part;
  m.lastVisitDay = day;
  return true;
}

export function usualVisitPart(pet) {
  const m = memoryOf(pet);
  const best = topKey(m.visits, 2);
  return best || null;
}

export function favouriteOf(pet, kind) {
  const m = memoryOf(pet);
  const map = {
    food: m.foods, game: m.games, trick: m.tricks,
    scene: m.places.scenes, route: m.places.routes, spot: m.places.spots, contest: m.places.contests,
  }[kind];
  return topKey(map, kind === 'food' || kind === 'game' || kind === 'trick' ? 2 : 1);
}

/* ------------------------------------------------------------ favourite things */
/* Each pet learns three particular favourites from what the player actually
   uses: a food it is fed, a toy it plays with and a resting spot it settles
   in. Nothing is set in a menu: use is counted quietly, the pet hints at it
   first, and once it has settled on one it is known for good. */
export const FAVOURITE_KINDS = ['food', 'toy', 'rest'];
export const FAVOURITE_THRESHOLD = { food: 3, toy: 2, rest: 3 };

const REST_PHRASES = {
  left: 'in the left corner',
  window: 'under the window',
  rug: 'on the rug',
  right: 'in the right corner',
  table: 'on the side table',
  sill: 'on the windowsill',
};

export function favouriteMap(pet, kind) {
  const m = memoryOf(pet);
  if (kind === 'food') return m.foods;
  if (kind === 'toy') return m.toys;
  if (kind === 'rest') return m.rests;
  return null;
}

/* the pet's known favourite of a kind, or null while it is still learning */
export function favouriteFor(pet, kind) {
  const map = favouriteMap(pet, kind);
  if (!map) return null;
  return topKey(map, FAVOURITE_THRESHOLD[kind] || 2);
}

/* the readable name of a favourite thing */
export function favouriteLabel(kind, id) {
  if (!id) return '';
  if (kind === 'food') return labelFor('food', id) || id;
  if (kind === 'toy') return (TOYS[id] && TOYS[id].name) || id;
  if (kind === 'rest') return REST_PHRASES[id] || id;
  return id;
}

/* the option the pet is leaning towards before it has settled on a favourite */
export function favouriteHint(pet, kind) {
  const map = favouriteMap(pet, kind);
  if (!map) return null;
  if (favouriteFor(pet, kind)) return null;
  const top = topKey(map, 1);
  if (!top) return null;
  return { id: top, name: favouriteLabel(kind, top), count: map[top] || 0 };
}

/* where the pet rests in the home room: its bed if one is laid out, else the
   floor spot nearest the resting place it chose for itself */
export function restingSpotId(pet) {
  const bed = decorList(pet).find((p) => p.item === 'bed');
  if (bed) return bed.spot;
  const h = hashString(`${pet.id}:rest`);
  const x = -0.55 + ((h % 1000) / 1000) * 0.95;
  const sx = 200 + x * 96;
  const floors = ROOM_SPOTS.filter((s) => s.kind === 'floor');
  let best = floors.length ? floors[0].id : 'rug';
  let bestD = Infinity;
  for (const s of floors) {
    const d = Math.abs(s.x - sx);
    if (d < bestD) { bestD = d; best = s.id; }
  }
  return best;
}

/* remember a rest at the pet's resting spot and report whether it was the
   favourite one */
export function noteRest(pet) {
  const spotId = restingSpotId(pet);
  bump(memoryOf(pet).rests, spotId);
  return favouriteFor(pet, 'rest') === spotId;
}

/* a small readable account of the pet's own favourites, for the profile */
export function favouriteSummary(pet) {
  const rows = FAVOURITE_KINDS.map((kind) => {
    const knownId = favouriteFor(pet, kind);
    const hint = favouriteHint(pet, kind);
    const title = kind === 'food' ? 'Favourite food' : kind === 'toy' ? 'Favourite toy' : 'Favourite resting spot';
    return {
      kind,
      title,
      known: !!knownId,
      name: knownId ? favouriteLabel(kind, knownId) : null,
      hint: hint ? hint.name : null,
    };
  });
  const known = rows.filter((r) => r.known);
  return {
    rows,
    known,
    knownCount: known.length,
    note: known.length
      ? known.map((r) => `${r.title}: ${r.name}`).join(' \u00b7 ')
      : 'Still finding out what they love.',
  };
}

/* lines the pet says about its own favourites: a hint first, then the truth */
export function favouriteLines(pet) {
  const out = [];
  for (const kind of FAVOURITE_KINDS) {
    const id = favouriteFor(pet, kind);
    if (id) {
      const bucket = kind === 'food' ? 'favFood' : kind === 'toy' ? 'favToy' : 'favRest';
      out.push(fillFavouriteLine(pick(SPEECH[bucket]), kind, favouriteLabel(kind, id)));
      continue;
    }
    const hint = favouriteHint(pet, kind);
    if (hint && hint.name) {
      const bucket = kind === 'food' ? 'favHintFood' : kind === 'toy' ? 'favHintToy' : 'favHintRest';
      out.push(fillFavouriteLine(pick(SPEECH[bucket]), kind, hint.name));
    }
  }
  return out.filter(Boolean);
}

function fillFavouriteLine(line, kind, name) {
  return String(line).replace(new RegExp(`\\{${kind}\\}`, 'g'), name);
}

/* the names the pet uses for things */
function labelFor(kind, id) {
  if (!id) return null;
  if (kind === 'food') return { kibble: 'kibble', wet: 'soft food', treat: 'treat', fruit: 'fruit' }[id] || id;
  if (kind === 'game') return GAMES[id] ? GAMES[id].name : id;
  if (kind === 'trick') {
    const t = TRICKS.find((x) => x.id === id);
    return t ? t.name : id;
  }
  if (kind === 'route') {
    const r = WALK_ROUTES.find((x) => x.id === id);
    return r ? r.name : id;
  }
  if (kind === 'spot') {
    const s = ADVENTURE_SPOTS.find((x) => x.id === id);
    return s ? s.name : id;
  }
  if (kind === 'scene') return SCENES[id] ? SCENES[id].name : id;
  if (kind === 'contest') {
    const c = contestClassById(id);
    return c ? c.name : id;
  }
  return id;
}

/* how close is this pet to this particular person */
export function memoryTier(pet) {
  const c = memoryCloseness(pet);
  if (c >= 82) return 'devoted';
  if (c >= 56) return 'familiar';
  if (c >= 30) return 'known';
  return 'stranger';
}

/* thread the caregiver's name and the things done together into a line */
function fillMemory(line, pet) {
  const m = memoryOf(pet);
  const names = {
    you: m.names.caregiver, pet: m.names.pet,
    place: labelFor('spot', favouriteOf(pet, 'spot')) || labelFor('scene', favouriteOf(pet, 'scene')) || 'the creek',
    route: labelFor('route', favouriteOf(pet, 'route')) || 'Round the Block',
    food: labelFor('food', favouriteOf(pet, 'food')) || 'kibble',
    game: labelFor('game', favouriteOf(pet, 'game')) || 'fetch',
    trick: labelFor('trick', favouriteOf(pet, 'trick')) || 'sit',
  };
  return String(line).replace(/\{(\w+)\}/g, (_, k) => names[k] != null ? names[k] : '');
}

/* what this pet can actually say about you right now — stranger pets claim
   nothing, a familiar one mentions things you really did together */
export function memoryLines(pet) {
  const m = memoryOf(pet);
  const tier = memoryTier(pet);
  if (tier === 'stranger') return [];
  const out = [];
  const say = (bucket) => out.push(fillMemory(pick(SPEECH[bucket]), pet));

  if (tier === 'known' || tier === 'familiar' || tier === 'devoted') {
    if (m.counts.visits >= 3 && usualVisitPart(pet)) say('memoryTime');
    if (m.names.caregiver && m.counts.visits >= 2) say('memoryName');
    if (favouriteOf(pet, 'food') && (m.foods[favouriteOf(pet, 'food')] || 0) >= 3) say('memoryFood');
    if (favouriteOf(pet, 'game') && (m.games[favouriteOf(pet, 'game')] || 0) >= 2) say('memoryGame');
    if (favouriteOf(pet, 'trick') && (m.tricks[favouriteOf(pet, 'trick')] || 0) >= 2) say('memoryTrick');
    if (favouriteOf(pet, 'route')) say('memoryWalk');
    if (favouriteOf(pet, 'spot') || favouriteOf(pet, 'scene')) say('memoryPlace');
  }
  if (tier === 'familiar' || tier === 'devoted') {
    if (m.counts.visits >= 4) say('memoryFirst');
    if (m.counts.pettings >= 6) say('memoryComfort');
  }
  return [...new Set(out)];
}

/* the greeting a pet gives you depends on how well it knows you */
export function greetingLine(pet, opts = {}) {
  const rnd = opts.random || Math.random;
  const tier = memoryTier(pet);
  if (tier === 'stranger') return pick(SPEECH.greetStranger, rnd);
  const mem = [...memoryLines(pet), ...favouriteLines(pet)];
  const roll = rnd();
  if (mem.length && roll < (tier === 'devoted' ? 0.55 : 0.4)) {
    return mem[Math.min(mem.length - 1, Math.floor(rnd() * mem.length))];
  }
  if (tier === 'devoted' && roll > 0.8) return pick(SPEECH.greetDevoted, rnd);
  if (tier === 'familiar' && roll > 0.82) return pick(SPEECH.greetKnown, rnd);
  return moodLine(pet);
}

/* everything the pet might say while you sit with it */
export function petSpeechLines(pet) {
  const lines = [greetingLine(pet), moodLine(pet), ...memoryLines(pet), ...favouriteLines(pet)];
  return [...new Set(lines.filter(Boolean))];
}

/* a readable account of what the pet has learned, for the profile screen */
export function memorySummary(pet) {
  const m = memoryOf(pet);
  const tier = memoryTier(pet);
  const usual = usualVisitPart(pet);
  const rows = [];
  rows.push({ key: 'tier', label: 'Knows you', value: { stranger: 'Not yet', known: 'A little', familiar: 'Well', devoted: 'Very well' }[tier] });
  rows.push({ key: 'name', label: 'Your name in their head', value: m.names.caregiver });
  rows.push({ key: 'time', label: 'When you usually come', value: usual ? dayPartLabel(usual).toLowerCase() : 'Still learning your hours' });
  rows.push({ key: 'visits', label: 'Times you came back', value: String(m.counts.visits) });
  const food = favouriteOf(pet, 'food');
  const game = favouriteOf(pet, 'game');
  const trick = favouriteOf(pet, 'trick');
  const route = favouriteOf(pet, 'route');
  const spot = favouriteOf(pet, 'spot');
  const scene = favouriteOf(pet, 'scene');
  if (food) rows.push({ key: 'food', label: 'The food you always bring', value: `${labelFor('food', food)} (${m.foods[food]} times)` });
  if (game) rows.push({ key: 'game', label: 'The game you always play', value: `${labelFor('game', game)} (${m.games[game]} times)` });
  if (trick) rows.push({ key: 'trick', label: 'What you taught them', value: labelFor('trick', trick) });
  if (route) rows.push({ key: 'route', label: 'A walk you took together', value: labelFor('route', route) });
  if (spot) rows.push({ key: 'spot', label: 'Somewhere you sent them', value: labelFor('spot', spot) });
  if (scene) rows.push({ key: 'scene', label: 'A place you share', value: labelFor('scene', scene) });
  if (m.firsts.met) rows.push({ key: 'met', label: 'The day you met', value: new Date(m.firsts.met).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) });
  return { tier, rows, recent: m.recent.slice(0, 6), lines: memoryLines(pet) };
}

/* record a place the two of you have been */
export function noteScene(pet, sceneId) {
  const m = memoryOf(pet);
  bump(m.places.scenes, sceneId);
  remember(pet, 'scene', `The two of you were in the ${labelFor('scene', sceneId)}.`);
}

/* how well does this pet remember you specifically */
export function memoryCloseness(pet) {
  const bond = pet.care.needs.bond;
  const days = pet.care.daysTogether || 0;
  const m = memoryOf(pet);
  const visits = Math.min(18, (m.counts.visits || 0) * 0.5);
  return clamp(bond * 0.7 + Math.min(30, days * 1.2) + visits);
}

export function greetingFor(pet, phase) {
  const mood = overallMood(pet);
  const part = dayPart(pet);
  const p = personalityOf(pet);
  const line = greetingLine(pet);
  const mem = memoryCloseness(pet);
  const nameUse = mem > 50 ? `${pet.resident.name}. ` : '';
  return { line, nameUse, mood, personality: p.label, tier: memoryTier(pet) };
}

/* ------------------------------------------------------------ returning after time away */
/* Coming back after days away should feel like a warm welcome, not a report
   card. The account is short, in the pet's own voice, built from what really
   happened while you were gone, and never scolds. The way back is one tap. */
export const LONG_ABSENCE_MS = 24 * 60 * 60 * 1000;

export function absenceLabel(ms) {
  const day = 24 * 60 * 60 * 1000;
  const days = Math.floor(Math.max(0, ms) / day);
  if (days >= 7) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? 'a week' : `${weeks} weeks`;
  }
  if (days >= 1) {
    return ['', 'a day', 'two days', 'three days', 'four days', 'five days', 'six days'][Math.min(6, days)];
  }
  const hours = Math.floor(Math.max(0, ms) / (60 * 60 * 1000));
  return hours <= 1 ? 'a little while' : `${hours} hours`;
}

export function returnAccount(pet, opts = {}) {
  const away = Math.max(0, Number(opts.awayMs) || 0);
  const events = Array.isArray(opts.events) ? opts.events : [];
  const n = pet.care.needs;
  const nowSeason = seasonForDate(new Date(petNow(pet)));
  const prevSeason = pet.seasons && pet.seasons.active;
  const season = SEASONS.find((s) => s.id === nowSeason) || SEASONS[0];
  const grew = events.find((e) => e && e.type === 'growth');
  const trick = favouriteOf(pet, 'trick');
  const doing = trick
    ? `Mostly I napped in my spot, did my rounds of the room, and practised ${labelFor('trick', trick)} a little.`
    : 'Mostly I napped in my spot, did my rounds of the room, and watched the window.';
  const low = [];
  if (n.hunger < 35) low.push('hungry');
  if (n.thirst < 35) low.push('thirsty');
  if (n.cleanliness < 40) low.push('dusty');
  if (n.energy < 25) low.push('sleepy');
  const notes = [];
  if (grew) {
    const stageLabel = STAGES[grew.stage] ? STAGES[grew.stage].label.toLowerCase() : String(grew.stage || 'bigger');
    notes.push({ kind: 'growth', text: `I grew while you were away. I am ${stageLabel} now, and still the same me.` });
  }
  if (prevSeason && prevSeason !== nowSeason) {
    notes.push({ kind: 'season', text: `The season turned too. It is ${season.name} now \u2014 ${season.coming || season.theme}` });
  }
  if (pet.adventure) {
    const spot = ADVENTURE_SPOTS.find((s) => s.id === pet.adventure.spotId);
    notes.push({ kind: 'adventure', text: `A note from ${spot ? spot.name : 'the path'} is still waiting for you.` });
  }
  return {
    name: pet.name,
    long: away >= LONG_ABSENCE_MS,
    awayMs: away,
    duration: absenceLabel(away),
    greeting: pick(SPEECH.welcomeBack),
    doing,
    needsLine: low.length ? pick(SPEECH.welcomeBackLow) : pick(SPEECH.welcomeBackGood),
    lowNeeds: low,
    notes,
    quickLine: 'One tap settles it: a proper meal, fresh water, a wash, a cuddle, and a nap if they are sleepy.',
  };
}

/* the quick way back after time away: ordinary care actions in one go */
export function settleBackIn(pet) {
  const before = { ...pet.care.needs };
  const fave = favouriteOf(pet, 'food');
  const meal = fave === 'kibble' || fave === 'wet' ? fave : 'wet';
  const steps = [];
  careFeed(pet, meal); steps.push('feed');
  careWater(pet); steps.push('water');
  const wash = pet.care.needs.cleanliness < 55;
  careGroom(pet, wash ? 'wash' : 'brush'); steps.push(wash ? 'wash' : 'brush');
  carePet(pet); carePet(pet); steps.push('pet');
  if (pet.care.needs.energy < 35) { careSleep(pet); steps.push('nap'); }
  pushJournal(pet, 'care', `You came back and settled ${pet.name} back in: a meal, fresh water, a ${wash ? 'wash' : 'brush'} and a cuddle.`);
  return { steps, meal, wash, before, after: { ...pet.care.needs } };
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
  merged.training = {};
  if (Array.isArray(obj.photos)) {
    merged.photos = obj.photos
      .filter((ph) => ph && typeof ph === 'object' && typeof ph.image === 'string' && /^data:image\//.test(ph.image))
      .slice(0, PHOTO_ALBUM_MAX);
  } else {
    merged.photos = [];
  }
  if (obj.training && typeof obj.training === 'object' && !Array.isArray(obj.training)) {
    for (const [k, v] of Object.entries(obj.training)) {
      if (!v || typeof v !== 'object') continue;
      if (!TRICKS.some((t) => t.id === k)) continue;
      merged.training[k] = {
        progress: Math.max(0, Number(v.progress) || 0),
        sessions: Math.max(0, Number(v.sessions) || 0),
        best: Math.max(0, Number(v.best) || 0),
      };
    }
  }
  merged.unlocks = Array.isArray(obj.unlocks) ? obj.unlocks : [];
  merged.decor = decorList({ decor: Array.isArray(obj.decor) ? obj.decor : [] });
  merged.walkLog = Array.isArray(obj.walkLog) ? obj.walkLog.slice(0, 30) : [];
  merged.memory = deepMerge(base.memory, obj.memory || {});
  memoryOf(merged);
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
  /* a seed pet arrives already knowing a few things about its caregiver,
     so the demo account shows memory working rather than an empty slate */
  {
    const m = memoryOf(pet);
    m.names.caregiver = owner.name || 'Sam';
    m.visits = { morning: 5, afternoon: 2, evening: 4, night: 1 };
    m.counts.visits = 12;
    m.counts.pettings = 9; m.counts.feeds = 9; m.counts.plays = 7;
    m.foods = { kibble: 6, treat: 3 };
    m.games = { fetch: 4, hide: 3 };
    m.tricks = { sit: 2, recall: 1 };
    m.places.routes = { block: 2 };
    m.places.spots = { meadow: 1 };
    m.places.scenes = { home: 8 };
    m.places.contests = { obedience: 2 };
    m.firsts = { met: t - 40 * 3600000, firstFeed: t - 39 * 3600000, firstPlay: t - 38 * 3600000,
      firstTrick: t - 30 * 3600000, firstWalk: t - 20 * 3600000, firstAdventure: t - 12 * 3600000,
      firstContest: t - 24 * 3600000, firstLie: null };
    m.recent = [
      { kind: 'walk', label: 'Walked the Round the Block together.', at: t - 20 * 3600000 },
      { kind: 'play', label: 'Played fetch.', at: t - 2 * 3600000 },
    ];
  }
  pet.contest.obedience = { rank: 1, xp: 28, entries: 3, best: 62, wins: 1, qualifying: 1 };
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
