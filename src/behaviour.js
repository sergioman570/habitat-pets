/* Habitat Pets — the idle brain.
   Between care actions a pet is not a menu: it chooses its own mannerism.
   Wandering to a spot, sitting and watching you, grooming itself, sniffing
   something off-screen, dozing off, following a finger, asking for attention
   with a nudge. The choice reacts to mood, stage, personality, the time of
   day and the needs themselves, so a hungry bold adult behaves visibly
   differently from a tired shy newborn. Nothing here is random noise: every
   weight is readable, and the same brain runs in the room and in the
   validator. */

import { STAGES, pick } from './roster.js';
import * as E from './engine.js';

export const BEHAVIOUR_IDS = ['wander', 'watch', 'groom', 'sniff', 'doze', 'follow', 'nudge', 'settle'];

export const BEHAVIOURS = {
  wander: {
    id: 'wander', label: 'Wandering to a spot',
    lines: [
      'Going to check the other side of the room. Back shortly.',
      'This is me, walking about with purpose.',
      'Slow lap of the floor. Very important business.',
    ],
  },
  watch: {
    id: 'watch', label: 'Sitting and watching you',
    lines: [
      'I am going to sit here and watch you for a while.',
      'Do not mind me. I am just keeping an eye on you.',
      'You carry on. I will sit here and supervise.',
    ],
  },
  groom: {
    id: 'groom', label: 'Grooming itself',
    lines: [
      'Lick, lick. There was something on my paw. Gone now.',
      'A little tidy up. Do not look.',
      'My coat got out of order. I am fixing it.',
    ],
  },
  sniff: {
    id: 'sniff', label: 'Sniffing something off-screen',
    lines: [
      'There is a smell coming from over there. I am going to find out what it is.',
      'Sniff. Sniff. Something interesting is outside this room.',
      'Wait. I think I can smell the day.',
    ],
  },
  doze: {
    id: 'doze', label: 'Dozing off',
    lines: [
      'Just closing my eyes for a moment. Not sleeping. Resting my eyes.',
      'I am going to be very still for a little while.',
      'A short doze. Wake me if anything happens.',
    ],
  },
  follow: {
    id: 'follow', label: 'Following a finger',
    lines: [
      'I see your finger. I am coming with it.',
      'Where your hand goes, I go. That is the rule.',
      'You move it, I follow it. Simple.',
    ],
  },
  nudge: {
    id: 'nudge', label: 'Asking for attention with a nudge',
    lines: [
      'Excuse me. Excuse me. I would like to be noticed now.',
      'Nudge. That was me. I am down here.',
      'A small nudge, because you have been looking at something else.',
    ],
  },
  settle: {
    id: 'settle', label: 'Settling down for the evening',
    lines: [
      'This is the spot. I am going to be here for the evening.',
      'Turning once, then down. The day is closing.',
      'I am settling in. The room can be quiet now.',
    ],
  },
};

/* how fast a behaviour carries the pet across the floor, in room-widths a second */
const SPEED = { wander: 0.42, follow: 1.1, sniff: 0.5, nudge: 1.0, watch: 0, groom: 0, doze: 0, settle: 0.55 };

const RANGE = {
  wander: [8000, 13000],
  watch: [9000, 17000],
  groom: [6500, 10000],
  sniff: [5500, 9000],
  doze: [16000, 34000],
  follow: [10000, 18000],
  nudge: [5000, 8000],
  settle: [11000, 17000],
};

/* the room is 400 units wide and the pet's centre can travel about 96 units
   either side of the middle, so a room spot maps onto a brain x like this */
const ROOM_HALF_TRAVEL = 96;
export function sceneXToBrain(x) {
  return Math.max(-1, Math.min(1, (Number(x) - 200) / ROOM_HALF_TRAVEL));
}

/* where this pet likes to settle: its bed if one is laid out in the room,
   otherwise the spot it chose for itself */
export function restSpot(pet) {
  const bed = E.decorSpot(pet, 'bed');
  if (bed) return sceneXToBrain(bed.x);
  const h = E.hashString(`${pet.id}:rest`);
  return -0.55 + ((h % 1000) / 1000) * 0.95;
}

function spotX(pet, itemId) {
  const spot = E.decorSpot(pet, itemId);
  return spot ? sceneXToBrain(spot.x) : null;
}

/* ------------------------------------------------------------ environment */

export function behaviourEnv(pet) {
  const minute = E.petMinuteOfDay(pet);
  const t = E.petNow(pet);
  return {
    minute,
    part: E.dayPartOfMinute(minute),
    phase: E.timeOfDayPhase(minute),
    mood: E.overallMood(pet),
    asleep: E.isAsleep(pet),
    cozy: !!(pet.care.cozyUntil && t < pet.care.cozyUntil),
    disturbed: E.isDisturbed(pet),
    settled: E.isSettledForNight(pet),
  };
}

/* ------------------------------------------------------------ weights */

const PERSONALITY_PULL = {
  playful: { wander: 1.5, follow: 1.4, nudge: 1.1, doze: 0.75 },
  calm: { watch: 1.3, doze: 1.2, wander: 0.8, nudge: 0.85, settle: 1.2 },
  bold: { nudge: 2.0, follow: 1.4, watch: 0.85, sniff: 1.1 },
  shy: { watch: 1.8, doze: 1.15, nudge: 0.55, follow: 0.75 },
  curious: { sniff: 1.9, wander: 1.25, watch: 0.9 },
  cuddly: { follow: 1.5, nudge: 1.5, watch: 0.9, wander: 0.8, settle: 1.15 },
  proud: { watch: 1.3, groom: 1.45, nudge: 0.6, settle: 0.9 },
  goofy: { wander: 1.4, follow: 1.35, nudge: 1.2 },
  gentle: { watch: 1.2, groom: 1.15, nudge: 0.9, settle: 1.05 },
  mischievous: { wander: 1.4, sniff: 1.4, nudge: 0.8 },
  dignified: { watch: 1.3, groom: 1.35, nudge: 0.6, wander: 0.9, settle: 1.15 },
  chatty: { nudge: 1.5, follow: 1.25, watch: 0.9 },
  drowsy: { doze: 2.2, follow: 0.7, wander: 0.8, settle: 1.6 },
  eager: { follow: 1.55, nudge: 1.3, wander: 1.2, doze: 0.7 },
  picky: { groom: 1.4, sniff: 1.3, nudge: 0.7 },
  velcro: { follow: 1.7, nudge: 1.5, watch: 0.8, sniff: 0.7, settle: 1.2 },
  dramatic: { nudge: 1.6, watch: 1.2, doze: 1.15, groom: 1.1 },
};

/* Everything that colours the next mannerism, in one readable place.
   Returns a weight per behaviour; zero or near-zero means it almost cannot
   happen (a pet that is fast asleep does not wander). */
export function behaviourWeights(pet, env) {
  const e = env || behaviourEnv(pet);
  const n = pet.care.needs;
  const traits = new Set(pet.traits || []);
  const w = { wander: 1, watch: 1, groom: 1, sniff: 1, doze: 1, follow: 0.6, nudge: 0.8, settle: 0.45 };
  const mul = (k, v) => { if (w[k] != null) w[k] *= v; };

  /* mood: how the pet feels right now */
  if (e.mood === 'sleepy') {
    mul('doze', 3.4); mul('watch', 0.8); mul('follow', 0.5); mul('wander', 0.6); mul('sniff', 0.5); mul('nudge', 0.5);
  } else if (e.mood === 'hungry') {
    mul('nudge', 2.8); mul('sniff', 1.5); mul('watch', 0.7); mul('doze', 0.6); mul('groom', 0.5);
  } else if (e.mood === 'sad') {
    mul('nudge', 1.8); mul('watch', 1.2); mul('follow', 1.2); mul('wander', 0.6); mul('sniff', 0.7);
  } else if (e.mood === 'happy') {
    mul('wander', 1.4); mul('follow', 1.4); mul('doze', 0.8); mul('groom', 0.9);
  }

  /* the needs themselves nudge the odds gently */
  if (n.cleanliness < 45) mul('groom', 2.4);
  if (n.cleanliness < 22) mul('groom', 1.8);
  if (n.energy < 30) { mul('doze', 2.4); mul('follow', 0.7); mul('wander', 0.8); }
  if (n.energy > 75) mul('doze', 0.75);
  if (n.happiness > 74) { mul('wander', 1.2); mul('follow', 1.2); }
  if (n.bond > 60) { mul('follow', 1.35); mul('nudge', 1.35); }
  if (n.bond < 20) { mul('watch', 1.3); mul('follow', 0.65); mul('nudge', 0.7); mul('sniff', 1.2); }

  /* the time of day */
  if (e.phase === 'night') {
    mul('doze', 2.4); mul('watch', 1.35); mul('groom', 1.1);
    mul('wander', 0.45); mul('sniff', 0.6); mul('follow', 0.5); mul('nudge', 0.45);
    mul('settle', 0.5);
  } else if (e.phase === 'dawn') {
    mul('wander', 1.5); mul('sniff', 1.35); mul('watch', 1.1); mul('doze', 0.7);
    mul('settle', 0.7);
  } else if (e.phase === 'dusk') {
    mul('watch', 1.3); mul('nudge', 1.15); mul('groom', 1.15); mul('wander', 0.75);
    mul('settle', 3.4);
  } else {
    mul('wander', 1.1); mul('follow', 1.1);
    mul('settle', 0.6);
  }
  /* an evening that has had its wind-down stays settled */
  if (e.settled && e.phase === 'dusk') { mul('settle', 2.8); mul('nudge', 0.6); mul('wander', 0.6); }
  /* woken from the quiet night: awake, attentive, not sleepy */
  if (e.disturbed && e.phase === 'night') {
    mul('doze', 0.2); mul('settle', 0.3); mul('watch', 1.6); mul('nudge', 1.5); mul('wander', 1.2);
  }

  /* the stage: babies cling and sleep, the young investigate everything */
  if (pet.stage === 'newborn') {
    mul('follow', 1.7); mul('nudge', 1.7); mul('doze', 1.5); mul('sniff', 0.8);
    mul('wander', 0.55); mul('groom', 0.45); mul('watch', 0.75);
  } else if (pet.stage === 'young') {
    mul('wander', 1.25); mul('sniff', 1.2); mul('follow', 1.25); mul('nudge', 1.1);
    mul('doze', 0.8); mul('groom', 0.8);
  }

  /* the individual */
  const pull = PERSONALITY_PULL[pet.personality];
  if (pull) for (const [k, v] of Object.entries(pull)) mul(k, v);

  if (traits.has('snoozer')) { mul('doze', 1.4); mul('settle', 1.1); }
  if (traits.has('velcro')) { mul('follow', 1.4); mul('nudge', 1.3); mul('settle', 1.1); }
  if (traits.has('chatterbox')) mul('nudge', 1.2);
  if (traits.has('athletic')) mul('wander', 1.25);
  if (traits.has('tidy')) { mul('groom', 1.4); mul('settle', 1.1); }
  if (traits.has('scavenger')) mul('sniff', 1.4);
  if (traits.has('food-motivated') || traits.has('greedy')) mul('nudge', 1.25);
  if (traits.has('nightowl') && e.phase === 'night') { mul('wander', 1.2); mul('watch', 1.15); mul('doze', 0.7); }
  if (traits.has('earlybird') && e.phase === 'dawn') { mul('wander', 1.3); mul('sniff', 1.25); }
  if (traits.has('lightfooted')) mul('wander', 1.1);
  if (traits.has('mumbler')) mul('watch', 1.2);
  if (traits.has('dramatic')) mul('nudge', 1.2);
  if (traits.has('showy')) mul('groom', 1.15);

  /* a finger on the stage is the strongest lure there is */
  if (e.finger) { mul('follow', 2.8); mul('watch', 0.6); mul('doze', 0.5); mul('nudge', 0.7); mul('sniff', 0.5); }

  /* memory: what this pet has learned about its caregiver */
  {
    const closeness = E.memoryCloseness(pet);
    const mem = pet.memory || {};
    const visits = (mem.counts && mem.counts.visits) || 0;
    /* the closer you are, the more it wants to be near you */
    mul('follow', 1 + closeness * 0.004);
    mul('nudge', 1 + closeness * 0.003);
    /* it has learned when you usually turn up: it waits and watches the door */
    const usual = E.usualVisitPart(pet);
    if (usual && e.part === usual) {
      mul('watch', 1.45);
      mul('sniff', 0.75);
      if (visits >= 4) mul('nudge', 1.15);
    }
    /* it knows your favourite game and asks for it when it is happy */
    if (e.mood === 'happy' && E.favouriteOf(pet, 'game')) mul('wander', 1.15);
  }

  /* asleep: only dozing fits */
  if (e.asleep) {
    return { wander: 0.05, watch: 0.1, groom: 0.05, sniff: 0.05, doze: 6, follow: 0.05, nudge: 0.03, settle: 0.05 };
  }
  return w;
}

/* Pick the next mannerism from the weights. `avoid` nudges away from
   repeating the last one, so a pet does not do the same thing twice in a row. */
export function chooseBehaviour(pet, opts = {}) {
  const env = opts.env || behaviourEnv(pet);
  const weights = opts.weights || behaviourWeights(pet, env);
  const avoid = opts.avoid || null;
  const entries = [];
  let total = 0;
  for (const id of BEHAVIOUR_IDS) {
    if (id === avoid) continue;
    const v = Math.max(0, weights[id] || 0);
    if (v > 0) { entries.push([id, v]); total += v; }
  }
  if (!entries.length) return { id: 'watch', weights };
  let r = (opts.random ? opts.random() : Math.random()) * total;
  let chosen = entries[entries.length - 1][0];
  for (const [id, w] of entries) {
    r -= w;
    if (r <= 0) { chosen = id; break; }
  }
  return { id: chosen, weights };
}

/* How long a mannerism lasts, in ms. */
export function behaviourDuration(pet, id, random = Math.random) {
  const span = RANGE[id] || [8000, 13000];
  let ms = span[0] + random() * (span[1] - span[0]);
  if (pet.stage === 'newborn') ms *= 0.72;
  else if (pet.stage === 'young') ms *= 0.88;
  const pers = pet.personality;
  if (pers === 'calm' || pers === 'drowsy' || pers === 'dignified') ms *= 1.2;
  if (pers === 'playful' || pers === 'eager' || pers === 'mischievous') ms *= 0.86;
  if (id === 'doze' && pers === 'drowsy') ms *= 1.5;
  return Math.round(ms);
}

/* A pet-voiced line for what it is doing right now. */
export function behaviourLine(pet, id) {
  const env = behaviourEnv(pet);
  if (id === 'nudge' && env.mood === 'hungry') {
    return pick([
      'Nudge. Nudge. I am not saying it is dinner time. I am saying it with my whole body.',
      'Excuse me. My bowl and I would like a word.',
    ]);
  }
  if (id === 'follow' && env.phase === 'night') {
    return pick([
      'It is dark and you are moving. I am coming with the dark and you.',
      'I will follow your finger to bed, if that is where it is going.',
    ]);
  }
  if (id === 'doze' && env.phase === 'night') {
    return pick([
      'Eyes closing. This is the night doing it, not me.',
      'I am going to sleep near enough to hear you.',
    ]);
  }
  if (id === 'sniff' && env.phase === 'dawn') {
    return pick([
      'The window smells like morning. I am going to check.',
      'Something new came in with the light. Sniff.',
    ]);
  }
  if (id === 'watch' && env.mood === 'happy') {
    return pick([
      'I am sitting here watching you and I have decided to stay.',
      'You are doing something interesting. I am watching it.',
    ]);
  }
  if (id === 'watch') {
    const usual = E.usualVisitPart(pet);
    if (usual && env.part === usual && E.memoryTier(pet) !== 'stranger') {
      return pick([
        'I am watching the door. You usually come about now.',
        'This is the time you usually turn up. I am ready for it.',
        'I learned your hours. This is the one I wait for.',
      ]);
    }
  }
  if (id === 'nudge' && E.memoryTier(pet) === 'devoted') {
    return pick([
      'Nudge. I know you are busy. I am not sorry.',
      'A nudge from me, specifically. I am very good at this.',
    ]);
  }
  const bucket = BEHAVIOURS[id];
  return pick(bucket ? bucket.lines : ['...']);
}

/* ------------------------------------------------------------ runtime brain */

const BRAINS = new Map();

export function brainFor(pet) {
  let brain = BRAINS.get(pet.id);
  if (!brain) {
    brain = {
      state: null, since: 0, until: 0,
      x: 0, targetX: 0, facing: 'front', sniffSide: null,
      fingerTarget: null, fingerAt: 0,
    };
    BRAINS.set(pet.id, brain);
  }
  return brain;
}

export function forgetBrain(petId) {
  BRAINS.delete(petId);
}

function enterBehaviour(pet, brain, id, nowMs, opts = {}) {
  const random = opts.random || Math.random;
  const r = random();
  brain.state = id;
  brain.since = nowMs;
  brain.until = nowMs + behaviourDuration(pet, id, random);
  brain.sniffSide = null;

  if (id === 'wander') {
    const basket = spotX(pet, 'toy-basket');
    if (basket != null && r < 0.55) {
      brain.targetX = basket;
    } else {
      let tx = (r * 2 - 1) * 0.78;
      if (Math.abs(tx - brain.x) < 0.24) tx = brain.x > 0 ? -0.55 : 0.55;
      brain.targetX = Math.max(-0.8, Math.min(0.8, tx));
    }
  } else if (id === 'sniff') {
    const side = r < 0.5 ? -1 : 1;
    brain.sniffSide = side < 0 ? 'left' : 'right';
    brain.facing = brain.sniffSide;
    brain.targetX = Math.max(-0.86, Math.min(0.86, brain.x + side * 0.3));
  } else if (id === 'nudge') {
    const bowl = pet.care && pet.care.needs && pet.care.needs.hunger < 40 ? spotX(pet, 'bowl') : null;
    brain.targetX = bowl != null ? bowl : 0;
  } else if (id === 'watch') {
    const seat = spotX(pet, 'window-seat');
    brain.targetX = seat != null ? seat : brain.x;
  } else if (id === 'settle' || id === 'doze') {
    brain.targetX = Math.max(-1, Math.min(1, restSpot(pet)));
  } else {
    brain.targetX = brain.x;
  }
  return id;
}

/* send the pet to a placed spot for a while (to its bowl after a meal, to the
   toy basket after a game) so the room is lived in, not just drawn */
export function goToSpot(pet, itemId, ms = 9000) {
  const spot = E.decorSpot(pet, itemId);
  if (!spot) return false;
  const brain = brainFor(pet);
  const nowMs = Date.now();
  brain.state = 'wander';
  brain.since = nowMs;
  brain.until = nowMs + ms;
  brain.targetX = sceneXToBrain(spot.x);
  brain.sniffSide = null;
  return true;
}

/* Choose a first mannerism for a pet that has never had one in this session. */
export function ensureBehaviour(pet, nowMs = Date.now()) {
  const brain = brainFor(pet);
  const env = behaviourEnv(pet);
  if (!brain.state) {
    let id;
    if (env.asleep || env.cozy) id = 'doze';
    else if (env.settled && env.part === 'evening') id = 'settle';
    else id = chooseBehaviour(pet, { env }).id;
    enterBehaviour(pet, brain, id, nowMs);
  } else if (env.asleep && brain.state !== 'doze') {
    /* the initial paint should already be asleep at night or napping */
    enterBehaviour(pet, brain, 'doze', nowMs);
  } else if (env.settled && env.part === 'evening' && !env.asleep
    && brain.state !== 'settle' && brain.state !== 'doze') {
    enterBehaviour(pet, brain, 'settle', nowMs);
  }
  return brain;
}

/* Advance the brain. Returns { entered, state, x, facing }.
   `opts.fingerActive` / `opts.fingerX` come from a pointer on the stage,
   `opts.cozy` from lying down together. */
export function stepBrain(pet, brain, nowMs, dtMs = 16, opts = {}) {
  const env = behaviourEnv(pet);
  let entered = null;
  if (opts.fingerActive) env.finger = true;

  if (!brain.state) {
    let id;
    if (env.asleep || env.cozy) id = 'doze';
    else if (env.settled && env.part === 'evening') id = 'settle';
    else id = chooseBehaviour(pet, { env }).id;
    entered = enterBehaviour(pet, brain, id, nowMs, opts);
  } else if (env.asleep && brain.state !== 'doze') {
    entered = enterBehaviour(pet, brain, 'doze', nowMs, opts);
  } else if (opts.cozy && brain.state !== 'doze') {
    entered = enterBehaviour(pet, brain, 'doze', nowMs, opts);
  } else if (env.settled && env.part === 'evening' && !env.asleep
    && brain.state !== 'settle' && brain.state !== 'doze') {
    /* an evening after its wind-down stays settled in the spot */
    entered = enterBehaviour(pet, brain, 'settle', nowMs, opts);
  } else if (opts.fingerActive && (nowMs - (opts.fingerAt || 0)) < 700
    && brain.state !== 'follow' && brain.state !== 'doze' && brain.state !== 'settle' && !env.asleep) {
    /* a finger just moved: a bold, eager pet turns to follow it at once;
       a shy or tired one may keep watching instead */
    const w = behaviourWeights(pet, { ...env, finger: true });
    if ((w.follow || 0) >= (w[brain.state] || 0) * 0.85) {
      entered = enterBehaviour(pet, brain, 'follow', nowMs, opts);
    }
  }

  /* disturbed at night: the quiet sleep breaks after a moment */
  if (!entered && env.disturbed && brain.state === 'doze' && !opts.cozy && !env.asleep) {
    if (brain.until > nowMs + 700) brain.until = nowMs + 700;
  }

  if (!entered && nowMs >= brain.until) {
    if (env.asleep || opts.cozy) {
      brain.until = nowMs + 6000;
    } else {
      const choice = chooseBehaviour(pet, { env, avoid: brain.state });
      entered = enterBehaviour(pet, brain, choice.id, nowMs, opts);
    }
  }

  if (brain.state === 'doze' && (env.asleep || opts.cozy) && brain.until < nowMs + 4000) {
    brain.until = nowMs + 6000;
  }

  if (brain.state === 'follow' && opts.fingerActive && opts.fingerX != null) {
    brain.targetX = Math.max(-0.9, Math.min(0.9, opts.fingerX));
  }

  const speed = SPEED[brain.state] || 0;
  const stageMul = pet.stage === 'newborn' ? 0.78 : pet.stage === 'young' ? 0.94 : 1;
  const persMul = pet.personality === 'playful' || pet.personality === 'eager' ? 1.12 : 1;
  const stepMs = Math.max(0, Math.min(120, dtMs));
  const d = brain.targetX - brain.x;
  const maxMove = speed * stageMul * persMul * (stepMs / 1000);
  if (maxMove > 0 && Math.abs(d) > 0.004) {
    brain.x += Math.sign(d) * Math.min(Math.abs(d), maxMove);
    brain.x = Math.max(-1, Math.min(1, brain.x));
    if (brain.state !== 'sniff') brain.facing = d > 0 ? 'right' : 'left';
  } else if (brain.state !== 'sniff') {
    brain.facing = 'front';
  }
  if (brain.state === 'sniff' && brain.sniffSide) brain.facing = brain.sniffSide;

  return { entered, state: brain.state, x: brain.x, facing: brain.facing };
}

/* a small readable label for the behaviour, used for accessible announcements */
export function behaviourLabel(id) {
  return BEHAVIOURS[id] ? BEHAVIOURS[id].label.toLowerCase() : 'moving about';
}

/* exported only so the validator can confirm the table stays complete */
export function behaviourTableComplete() {
  return BEHAVIOUR_IDS.every((id) => {
    const b = BEHAVIOURS[id];
    return b && b.id === id && b.label && Array.isArray(b.lines) && b.lines.length > 0
      && b.lines.every((l) => typeof l === 'string' && l.length > 0);
  });
}

/* Stage names are read so a changing stage is always reflected in the brain */
export function stageLabel(pet) {
  return (STAGES[pet.stage] || STAGES.adult).label;
}
