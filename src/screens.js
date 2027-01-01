/* Habitat Pets — screens. One function per screen, returning HTML plus an
   optional mount hook. The router in app.js handles navigation. */

import { icon } from './icons.js';
import { petSVG, petHeadSVG, breedPortrait, mix } from './art.js';
import { sceneSVG, playdateSceneSVG, furnishingCardSVG, clockPhase, spotArt } from './scenes.js';
import { photoCardSVG, PHOTO_CARD } from './photo.js';
import {
  esc, el, toast, petNotice, openSheet, closeSheet, confirmSheet, meterHTML, chip,
  copyToClipboard, download, confetti, timeAgo, fmtClock, fmtDate, ordSuffix, pct,
  announce, trapFocus, feelingWord,
} from './ui.js';
import { sfx, haptic } from './audio.js';
import {
  KINDS, BREEDS, breedById, breedsOf, PERSONALITIES, TRAITS, NEED_META, NEED_KEYS,
  STAGES, STAGE_ORDER, BOND_TIERS, bondTier, CONTEST_CLASSES,
  PROMOTION_NEED, PROMOTION_PAR, RANKS, UNLOCKS, TOYS,
  ACCESSORIES, ADVENTURE_SPOTS, ADVENTURE_MOMENTS, WALK_ROUTES, SCENES, SEASONS, TRICKS, TRAINING_TELLS, SPEECH, GAMES, ROUTINE_MOMENTS, PLAYDATE_ACTS, PLAYDATE_LINES, FURNISHINGS, ROOM_SPOTS, pick,
} from './roster.js';
import * as E from './engine.js';
import * as B from './behaviour.js';
import * as S from './store.js';

/* ---------------------------------------------------------------- bits */

function phaseFor(pet) {
  return clockPhase(new Date(), E.petMinuteOfDay(pet));
}

function greetingWord(phase) {
  return phase === 'dawn' ? 'Good morning' : phase === 'day' ? 'Afternoon' : phase === 'dusk' ? 'Evening' : 'Late night';
}

export function petAvatar(pet, opts = {}) {
  return petHeadSVG(breedById(pet.breed), { stageId: pet.stage, accessory: pet.accessory === 'acc-flower' ? 'flower' : null, mood: opts.mood });
}

function tierChip(tier) {
  return tier === 'paid'
    ? chip('Rare', 'sky')
    : chip('Open to all', 'sage');
}

function stageChip(pet) {
  return chip(STAGES[pet.stage]?.label || pet.stage, pelleteStageKind(pet.stage));
}
function pelleteStageKind(stage) {
  return stage === 'newborn' ? 'sun' : stage === 'young' ? 'sage' : 'clay';
}

function demoBadge(pet) {
  if (!E.isDemoClock(pet)) return '';
  return `<span class="chip chip--demo">${icon('clock')} demo clock</span>`;
}

/* ---------------------------------------------------------------- HOME */

export function homeScreen(ctx) {
  const { pet, account } = ctx;
  if (!pet) {
    return {
      title: 'Habitat Pets',
      sub: account ? `Welcome, ${esc(account.name)}` : 'A cosy pet to raise',
      html: noPetScreenHTML(account, ctx),
      mount: (root) => mountNoPet(root, ctx),
    };
  }
  const phase = phaseFor(pet);
  const mood = E.overallMood(pet);
  const part = E.dayPart(pet);
  const settledNight = E.isSettledForNight(pet);
  const disturbedNight = E.isDisturbed(pet);
  const windDownOpen = E.eveningWindDownOpen(pet);
  const scene = SCENES[pet.home?.scene] || SCENES.home;
  const avail = new Set(E.unlockedScenes(pet).map((s) => s.id));
  const bond = E.bondSummary(pet);
  const scruff = E.scruffiness(pet);
  const dirt = E.dirtyLevel(pet);
  const stageP = E.stageProgress(pet);
  const greet = E.greetingFor(pet, phase);
  const brain = B.ensureBehaviour(pet);
  const behaviour = brain.state || 'watch';
  const cozy = E.isCozy(pet);
  const cozyLeft = cozy ? E.formatDuration(pet.care.cozyUntil - E.petNow(pet)) : '';
  const prefs = S.settings();
  const felt = prefs.careStyle === 'felt';
  const gentle = prefs.gentleMode !== false;
  const labels = prefs.seedLabel !== false;

  const html = `
  <div class="home">
    ${E.isDemoClock(pet) ? `<div class="banner banner--demo" style="margin-bottom:10px">${icon('info')}<div><b>Demo clock is on.</b> This pet's clock is ${E.formatDuration(Math.abs(pet.times.clockOffsetMs))} ${pet.times.clockOffsetMs > 0 ? 'ahead of' : 'behind'} the real one, so growth and needs run faster. Turn it off in Settings.</div></div>` : ''}
    ${cozy ? `<div class="card pad cozy-card" style="margin-bottom:12px">
      <div class="row row--between">
        <div class="row" style="gap:10px">
          <div class="cozy-card__ic">${icon('moon')}</div>
          <div>
            <div style="font-weight:700;font-size:14px">Lying down together</div>
            <div class="tiny faint" id="cozy-left">${esc(cozyLeft)} of quiet on the floor. Nothing is needed from you.</div>
          </div>
        </div>
        <button class="btn btn--ghost btn--sm" data-act="getup">Get up</button>
      </div>
    </div>` : ''}
    <div class="pet-hero">
      <div class="stage" id="stage" style="aspect-ratio:400/260">
        ${sceneSVG(pet.home?.scene || 'home', phase, E.seasonState(pet).id, E.decorList(pet))}
        <div class="pet-wrap mood-${mood}${cozy ? ' is-cozy' : ''}" id="pet-wrap" role="button" tabindex="0" aria-label="Pet ${esc(pet.name)}" data-behaviour="${esc(behaviour)}" data-facing="${esc(brain.facing || 'front')}"
             style="position:absolute;left:50%;bottom:2%;width:52%;z-index:2">
          <div class="pet-turn">
            ${petSVG(breedById(pet.breed), {
              stageId: pet.stage,
              mood,
              sleeping: E.isAsleep(pet),
              accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null,
              scruffy: scruff,
              dirt,
              label: pet.name,
            })}
          </div>
        </div>
        <div class="sr-only" id="pet-doing" aria-live="polite"></div>
        <div class="pet-hero__name">
          <span>${esc(pet.name)}</span>
          ${stageChip(pet)}
        </div>
        <div class="pet-hero__badges">
          <span class="chip">${esc(E.dayPartLabel(part))}</span>
          ${labels && E.isDemoClock(pet) ? chip('Demo', 'demo') : ''}
          ${labels && pet.flags?.seeded ? chip('Seed pet', 'sun') : ''}
        </div>
        <div class="pet-hero__bubble" id="pet-bubble" role="button" tabindex="0" aria-live="polite" aria-atomic="true" aria-label="Hear another thing ${esc(pet.name)} might say">${esc(greet.line)}</div>
      </div>
    </div>

    ${dayRhythmCard(pet, { part, windDownOpen, settledNight, disturbedNight, cozy })}

    <div class="card pad" style="margin-top:12px">
      <div class="row row--between" style="margin-bottom:8px">
        <div>
          <div style="font-size:14px;font-weight:700">${esc(bond.label)}${felt ? '' : ` &middot; bond ${Math.round(pet.care.needs.bond)}`}</div>
          <div class="tiny faint">${esc(bond.note)}</div>
        </div>
        <div class="row" style="gap:4px">
          ${icon('heart', '')}
        </div>
      </div>
      ${prefs.showMeters ? `<div class="meters-grid">${NEED_KEYS.map((k) => meterHTML({
        key: k, label: NEED_META[k].label, value: pet.care.needs[k], color: NEED_META[k].color, icon: NEED_META[k].icon,
        felt, quiet: gentle,
      })).join('')}</div>` : `<div class="tiny faint">Meters are hidden. Turn them back on in Settings.</div>`}
      ${stageP.next ? `<div class="divider"></div>
        <div class="row row--between tiny faint" style="margin-bottom:5px">
          <span>Growing toward ${STAGES[stageP.next].label.toLowerCase()}</span>${felt ? '' : `<span class="mono">${Math.round(stageP.pct)}%</span>`}
        </div>
        <div class="meter__track" style="height:6px"><div class="meter__fill" style="width:${stageP.pct}%;background:var(--sage)"></div></div>
        <div class="tiny faint" style="margin-top:5px">About ${E.formatDuration(stageP.remainingMs)} on the real clock (${E.ageText(pet)}).</div>` : ''}
    </div>

    <div class="carebar" id="carebar">
      ${careButton('feed', 'bowl', 'Feed', !gentle && pet.care.needs.hunger < 35)}
      ${careButton('water', 'drop', 'Water', !gentle && pet.care.needs.thirst < 35)}
      ${careButton('groom', 'brush', 'Brush', !gentle && pet.care.needs.cleanliness < 40)}
      ${careButton('play', 'ball', 'Play', !gentle && pet.care.needs.happiness < 35)}
      ${careButton('train', 'star', 'Train', false)}
      ${careButton('sleep', 'moon', 'Nap', !gentle && pet.care.needs.energy < 30)}
      ${careButton('contest', 'medal', 'Contest', false)}
      ${careButton('adventure', 'map', 'Adventure', false)}
    </div>

    <div class="row wrap" style="gap:6px;margin-top:10px">
      <button class="btn btn--ghost btn--sm grow" data-act="pet">${icon('hand')} Pet</button>
      <button class="btn btn--ghost btn--sm grow" data-act="walk">${icon('walk')} Walk</button>
      <button class="btn btn--ghost btn--sm grow" data-act="lie">${icon('bed')} Lie</button>
      <button class="btn btn--ghost btn--sm grow" data-act="photo">${icon('camera')} Photo</button>
      <button class="btn btn--ghost btn--sm" data-act="scenes" aria-label="Scenes">${icon('leaf')} Scenes</button>
      <button class="btn btn--ghost btn--sm" data-act="decorate" aria-label="Decorate the room">${icon('lamp')} Decorate</button>
    </div>

    ${routineCard(pet)}
    ${adventureSummary(pet)}
    ${todayCard(pet)}
  </div>`;

  return {
    title: pet.name,
    sub: `${KINDS[pet.kind].label} \u00b7 ${breedById(pet.breed).name} \u00b7 ${STAGES[pet.stage].label}`,
    petId: pet.id,
    html,
    mount: (root) => mountHome(root, ctx),
  };
}

function careButton(act, ic, label, urgent) {
  return `<button class="carebtn carebtn--${act} ${urgent ? 'is-urgent' : ''}" type="button" data-care="${act}" aria-label="${esc(label)}${urgent ? ', needs attention' : ''}">
    ${urgent ? '<span class="carebtn__dot" aria-hidden="true"></span>' : ''}
    ${icon(ic)}
    <span>${label}</span>
  </button>`;
}

/* the shape of the day: the wind-down at evening, a settled evening, and the
   quiet night where the pet sleeps unless disturbed */
function dayRhythmCard(pet, state) {
  const { part, windDownOpen, settledNight, disturbedNight, cozy } = state;
  if (cozy) return '';
  if (part === 'evening') {
    if (windDownOpen) {
      return `<div class="card pad winddown-card" style="margin-top:12px" id="winddown-card">
        <div class="row" style="gap:10px">
          <div class="winddown-card__ic">${icon('moon')}</div>
          <div class="grow">
            <div style="font-weight:700;font-size:14px">Evening wind-down</div>
            <div class="tiny faint">The light is going. Lamps low, one last look round the room, and ${esc(pet.name)} finds their spot.</div>
          </div>
          <button class="btn btn--primary btn--sm" data-act="winddown">Wind down</button>
        </div>
      </div>`;
    }
    if (settledNight) {
      return `<div class="card pad winddown-card is-settled" style="margin-top:12px">
        <div class="row" style="gap:10px">
          <div class="winddown-card__ic">${icon('moon')}</div>
          <div class="grow">
            <div style="font-weight:700;font-size:14px">Settled for the night</div>
            <div class="tiny faint">${esc(pet.name)} is in their spot and the room is low and quiet. The night will take it from here.</div>
          </div>
          ${chip('Settled', 'sage')}
        </div>
      </div>`;
    }
    return '';
  }
  if (part === 'night') {
    if (disturbedNight) {
      return `<div class="card pad night-card is-awake" style="margin-top:12px">
        <div class="row" style="gap:10px">
          <div class="night-card__ic">${icon('moon')}</div>
          <div class="grow">
            <div style="font-weight:700;font-size:14px">Awake for a moment</div>
            <div class="tiny faint">${esc(pet.name)} stirred when you came close. They will settle back into the quiet night shortly.</div>
          </div>
          ${chip('Awake', 'sun')}
        </div>
      </div>`;
    }
    return `<div class="card pad night-card" style="margin-top:12px">
      <div class="row" style="gap:10px">
        <div class="night-card__ic">${icon('moon')}</div>
        <div class="grow">
          <div style="font-weight:700;font-size:14px">Quiet night</div>
          <div class="tiny faint">${esc(pet.name)} is asleep in their spot. A hand will disturb them; nothing else needs doing.</div>
        </div>
        ${chip('Asleep', 'sky')}
      </div>
    </div>`;
  }
  return '';
}

function adventureSummary(pet) {
  if (!pet.adventure) return '';
  const moment = E.adventureMoment(pet);
  if (!moment) return '';
  const spot = ADVENTURE_SPOTS.find((s) => s.id === pet.adventure.spotId);
  return `<div class="card pad advnote-card" style="margin-top:12px" id="adv-banner">
    <div class="row row--between">
      <div class="row" style="gap:10px">
        <div style="width:36px;height:36px;border-radius:50%;background:var(--cream-deep);display:grid;place-items:center;color:var(--sky);flex:none">${icon('map')}</div>
        <div>
          <div style="font-weight:700;font-size:14px">A note from ${esc(spot ? spot.name : 'the path')}</div>
          <div class="tiny faint">${esc(pet.name)} is waiting for your word &mdash; moment ${moment.index + 1} of ${moment.total}.</div>
        </div>
      </div>
      ${chip(`${moment.index + 1}/${moment.total}`, 'sky')}
    </div>
    <button class="btn btn--sage btn--block" style="margin-top:10px" data-act="read-adv">Read it and decide</button>
  </div>`;
}

/* ---------------------------------------------------------------- DAILY ROUTINE */

/* Today's routine: an optional card with up to three gentle moments the
   player chooses, ticked off as they happen. Skipping one costs nothing and
   the card folds away when it is not wanted. */
function routineCard(pet) {
  const today = S.localDayKey();
  const r = S.routineFor(pet.id, today);
  const moments = r.moments.map((id) => ROUTINE_MOMENTS.find((m) => m.id === id)).filter(Boolean);
  const doneCount = moments.filter((m) => r.done.includes(m.id)).length;
  const allDone = moments.length > 0 && doneCount >= moments.length;
  if (r.folded) {
    return `<div class="card pad routine-card is-folded" id="routine-card" style="margin-top:12px">
      <div class="row row--between" style="gap:10px">
        <div class="row" style="gap:10px;min-width:0">
          <div class="routine-card__ic">${icon('check')}</div>
          <div style="min-width:0">
            <div class="routine-card__t">Today's routine</div>
            <div class="tiny faint">${moments.length ? `${doneCount} of ${moments.length} ticked off${allDone ? ' for today' : ''}. Folded away.` : 'Folded away. Nothing is asked of you.'}</div>
          </div>
        </div>
        <button class="btn btn--sm btn--ghost" type="button" data-routine="unfold" aria-expanded="false">Show</button>
      </div>
    </div>`;
  }
  if (!moments.length) {
    return `<div class="card pad routine-card" id="routine-card" style="margin-top:12px">
      <div class="row row--between" style="gap:10px">
        <div class="row" style="gap:10px;min-width:0">
          <div class="routine-card__ic">${icon('check')}</div>
          <div style="min-width:0">
            <div class="routine-card__t">Today's routine</div>
            <div class="tiny faint">Optional. Choose up to three gentle care moments; skipping one is always fine.</div>
          </div>
        </div>
        <button class="btn btn--sm btn--ghost" type="button" data-routine="edit">Set up</button>
      </div>
      <button class="btn btn--sm btn--ghost routine-fold" type="button" data-routine="fold" aria-expanded="true">Fold away</button>
    </div>`;
  }
  return `<div class="card pad routine-card" id="routine-card" style="margin-top:12px">
    <div class="row row--between" style="gap:10px;margin-bottom:10px">
      <div class="row" style="gap:10px;min-width:0">
        <div class="routine-card__ic">${icon('check')}</div>
        <div style="min-width:0">
          <div class="routine-card__t">Today's routine</div>
          <div class="tiny faint">${doneCount} of ${moments.length} ticked off. Nothing happens if you skip one.</div>
        </div>
      </div>
      <button class="btn btn--sm btn--ghost" type="button" data-routine="fold" aria-expanded="true">Fold away</button>
    </div>
    <div class="routine-steps">
      ${moments.map((m) => {
        const done = r.done.includes(m.id);
        return `<button class="routine-step ${done ? 'is-done' : ''}" type="button" role="checkbox" aria-checked="${done}" data-routine-step="${m.id}">
          <span class="routine-step__box" aria-hidden="true">${done ? icon('check') : ''}</span>
          <span class="routine-step__ic" aria-hidden="true">${icon(m.icon)}</span>
          <span class="grow">
            <span class="routine-step__t">${esc(m.label)}</span>
            <span class="routine-step__s">${done ? esc(m.line) : esc(m.blurb)}</span>
          </span>
          ${done ? chip('done', 'sage') : ''}
        </button>`;
      }).join('')}
    </div>
    ${allDone ? `<div class="routine-card__done">${icon('heart')}<span>${esc(pet.name)} is glad today had these in it. Nothing else is asked of you.</span></div>` : ''}
    <button class="btn btn--sm btn--ghost routine-fold" type="button" data-routine="edit">${icon('settings')} Edit routine</button>
  </div>`;
}

function bindRoutine(root, ctx) {
  const { pet } = ctx;
  root.querySelectorAll('[data-routine]').forEach((b) => b.addEventListener('click', () => {
    const act = b.dataset.routine;
    if (act === 'fold' || act === 'unfold') {
      const folded = act === 'fold';
      S.setRoutine(pet.id, { folded });
      sfx('tap');
      haptic('soft');
      ctx.rerenderSoft();
      const next = root.querySelector(`[data-routine="${folded ? 'unfold' : 'fold'}"]`);
      if (next) { try { next.focus({ preventScroll: true }); } catch (e) {} }
      return;
    }
    if (act === 'edit') openRoutineSheet(ctx);
  }));
  root.querySelectorAll('[data-routine-step]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.routineStep;
    const today = S.localDayKey();
    const r = S.routineFor(pet.id, today);
    if (!r.moments.includes(id)) return;
    const wasDone = r.done.includes(id);
    const nextDone = wasDone ? r.done.filter((x) => x !== id) : [...r.done, id];
    const fresh = !wasDone && !r.claimed.includes(id);
    const res = fresh ? E.routineMomentLift(pet, id) : null;
    if (res) {
      S.setRoutine(pet.id, { done: nextDone, claimed: [...r.claimed, id] });
      sfx('happy');
      haptic('light');
      petNotice(pet, res.line, { mood: 'care' });
      ctx.save();
    } else {
      S.setRoutine(pet.id, { done: nextDone });
      sfx('tap');
      haptic('soft');
    }
    ctx.rerenderSoft();
    const again = root.querySelector(`[data-routine-step="${id}"]`);
    if (again) { try { again.focus({ preventScroll: true }); } catch (e) {} }
  }));
}

function openRoutineSheet(ctx) {
  const { pet } = ctx;
  const today = S.localDayKey();
  const r = S.routineFor(pet.id, today);
  let picked = r.moments.slice();
  const noteText = () => (picked.length
    ? `${picked.length} of 3 chosen.`
    : 'Nothing chosen yet. You can pick up to three.');
  openSheet({
    title: 'Plan a gentle routine',
    sub: 'Choose up to three moments for the day. They are an offer, not a debt: skip any of them and nothing is lost.',
    body: `<div class="stack">
      ${ROUTINE_MOMENTS.map((m) => {
        const on = picked.includes(m.id);
        return `<button class="listrow routine-pick ${on ? 'is-sel' : ''}" type="button" data-routine-pick="${m.id}" aria-pressed="${on ? 'true' : 'false'}">
          <div class="listrow__ic">${icon(m.icon)}</div>
          <div class="grow"><div class="listrow__t">${esc(m.label)}</div><div class="listrow__s">${esc(m.blurb)}</div></div>
          <span class="routine-pick__mark" aria-hidden="true">${on ? icon('check') : ''}</span>
        </button>`;
      }).join('')}
    </div>
    <div class="tiny faint" id="routine-pick-note" role="status" aria-live="polite" style="margin-top:10px">${noteText()}</div>
    ${r.moments.length ? '<button class="btn btn--sm btn--ghost" type="button" id="routine-clear" style="margin-top:10px">Clear picks</button>' : ''}`,
    actions: [
      { label: 'Not now' },
      {
        label: 'Save routine',
        variant: 'sage',
        onClick: () => {
          S.setRoutine(pet.id, { moments: picked, folded: false });
          sfx('happy');
          haptic('soft');
          ctx.rerenderSoft();
          return true;
        },
      },
    ],
    onMount: (body) => {
      const note = body.querySelector('#routine-pick-note');
      const sync = () => {
        body.querySelectorAll('[data-routine-pick]').forEach((b) => {
          const on = picked.includes(b.dataset.routinePick);
          b.classList.toggle('is-sel', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          const mark = b.querySelector('.routine-pick__mark');
          if (mark) mark.innerHTML = on ? icon('check') : '';
        });
        if (note) note.textContent = noteText();
      };
      body.querySelectorAll('[data-routine-pick]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.routinePick;
        if (picked.includes(id)) picked = picked.filter((x) => x !== id);
        else if (picked.length >= 3) {
          if (note) note.textContent = 'Three moments is plenty for one day. Untick one to choose another.';
          sfx('tap');
          haptic('soft');
          return;
        } else picked = [...picked, id];
        sfx('tap');
        haptic('soft');
        sync();
      }));
      body.querySelector('#routine-clear')?.addEventListener('click', () => {
        picked = [];
        sfx('tap');
        haptic('soft');
        sync();
      });
    },
  });
}

function todayCard(pet) {
  const quests = E.seasonQuests(pet);
  const season = E.seasonState(pet);
  const done = quests.filter((q) => q.complete).length;
  const nextId = E.nextSeasonId(season.id);
  const nextSeason = SEASONS.find((s) => s.id === nextId);
  const daysLeft = E.seasonDaysLeft(pet);
  const chainDone = done >= quests.length;
  return `<div class="section-title">${esc(season.name)} <small>${done}/${quests.length} in the chain</small></div>
  <div class="card pad season-card">
    <div class="tiny faint" style="margin-bottom:8px">${esc(season.theme)}</div>
    ${quests.map((q, i) => `<div class="row row--between season-quest ${q.complete ? 'is-done' : q.unlocked ? '' : 'is-locked'}" style="padding:6px 0;border-bottom:1px solid var(--line)">
      <div class="grow">
        <div style="font-size:13.5px;font-weight:640">${q.complete ? '\u2713 ' : q.unlocked ? '' : '\u00b7 '}${esc(q.title)}</div>
        <div class="tiny faint">${q.unlocked ? esc(q.ask) : `After ${esc(quests[i - 1].title)}`}</div>
      </div>
      <span class="chip ${q.complete ? 'chip--sage' : ''}">${q.complete ? 'done' : q.unlocked ? `${q.current}/${q.need}` : 'waiting'}</span>
    </div>`).join('')}
    <div class="tiny faint" style="margin-top:8px;line-height:1.55">${esc(season.coming || season.theme)}${chainDone ? ' The chain is finished for this year.' : ''}</div>
    <div class="tiny faint" style="margin-top:4px">${daysLeft === 1 ? 'Tomorrow' : `${daysLeft} days`} until ${esc(nextSeason ? nextSeason.name : 'the next season')}.</div>
  </div>`;
}

/* ---------------------------------------------------------------- RETURNING */

/* coming back after days away: a short, kind account from the pet and one
   quick tap that settles them back in with ordinary care */
export function openWelcomeBack(ctx, report) {
  const { pet } = ctx;
  if (!pet || !report) return;
  const breed = breedById(pet.breed);
  openSheet({
    title: 'Welcome back',
    sub: `${pet.name} \u00b7 ${report.duration}`,
    body: `
      <div class="stage" style="aspect-ratio:400/260;margin-bottom:12px">
        ${sceneSVG(pet.home?.scene || 'home', phaseFor(pet), E.seasonState(pet).id, E.decorList(pet))}
        <div style="position:absolute;left:50%;bottom:3%;width:44%;transform:translateX(-50%)">
          ${petSVG(breed, { stageId: pet.stage, mood: 'content', label: pet.name, sleeping: E.isAsleep(pet) })}
        </div>
      </div>
      <div class="welcomeback-voice">${esc(report.greeting)}</div>
      <div class="tiny" style="line-height:1.6;margin-top:8px">${esc(report.doing)}</div>
      ${report.notes && report.notes.length ? `<div class="card pad" style="margin-top:12px;padding:10px 12px">
        ${report.notes.map((n) => `<div class="tiny" style="line-height:1.55">${esc(n.text || n)}</div>`).join('')}
      </div>` : ''}
      <div class="banner banner--note" style="margin-top:12px">${icon('heart')}<div>${esc(report.needsLine)} ${esc(report.quickLine)}</div></div>
    `,
    actions: [
      { label: 'Good to be back' },
      {
        label: 'Settle back in',
        variant: 'primary',
        onClick: () => {
          E.settleBackIn(pet);
          ctx.save();
          ctx.rerenderSoft();
          sfx('happy');
          haptic('success');
          petNotice(pet, pick(SPEECH.settleIn), { mood: 'care' });
          toast('A proper meal, fresh water, a wash and a cuddle. Everything is put right.', { kind: 'good' });
        },
      },
    ],
  });
}

/* ---------- home mount ---------- */

function mountHome(root, ctx) {
  const { pet } = ctx;
  const bubble = root.querySelector('#pet-bubble');
  const wrap = root.querySelector('#pet-wrap');

  // a visit is counted once per part of the day, so the pet learns your hours
  if (E.noteVisit(pet)) ctx.save();

  const bubbleLines = E.petSpeechLines(pet);
  let bubbleIdx = 0;
  if (bubble) {
    const nextLine = () => {
      const pool = E.petSpeechLines(pet);
      bubbleIdx = (bubbleIdx + 1) % pool.length;
      bubble.textContent = pool[bubbleIdx] || E.moodLine(pet);
    };
    bubble.addEventListener('click', nextLine);
    bubble.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      sfx('tap');
      nextLine();
    });
    // slowly rotate pet-voiced lines while the screen is open, including
    // the things this pet has learned about you
    const rotate = setInterval(() => {
      if (!document.body.contains(bubble)) { clearInterval(rotate); return; }
      const pool = E.petSpeechLines(pet);
      bubbleIdx = (bubbleIdx + 1) % pool.length;
      const line = pool[bubbleIdx] || E.moodLine(pet);
      if (!S.motionReduced()) {
        bubble.style.animation = 'none';
        void bubble.offsetWidth;
        bubble.style.animation = 'bubble-in 380ms cubic-bezier(0.34, 1.56, 0.64, 1)';
      }
      bubble.textContent = line;
    }, 16000);
  }

  // petting by pointer / touch, or by keyboard on the focused pet
  let petTapAt = 0;
  const petThePet = (x, y) => {
    const now = Date.now();
    if (now - petTapAt < 900) return;
    petTapAt = now;
    doPetting(root, ctx, { clientX: x, clientY: y });
  };
  if (wrap) {
    wrap.addEventListener('pointerdown', (e) => {
      petThePet(e.clientX, e.clientY);
    });
    wrap.addEventListener('keydown', (e) => {
      if (e.target !== wrap) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      const r = wrap.getBoundingClientRect();
      petThePet(r.left + r.width / 2, r.top + r.height * 0.5);
    });
  }

  root.querySelectorAll('[data-care]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.care;
      if (act === 'feed' || act === 'groom' || act === 'play' || act === 'train' || act === 'contest' || act === 'adventure') sfx('tap');
      handleCare(act, root, ctx);
    });
  });

  root.querySelector('[data-act="pet"]')?.addEventListener('click', (e) => {
    const r = wrap ? wrap.getBoundingClientRect() : { left: 0, top: 0, width: 200, height: 200 };
    doPetting(root, ctx, { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.5 });
  });
  root.querySelector('[data-act="scenes"]')?.addEventListener('click', () => openScenePicker(ctx));
  root.querySelector('[data-act="decorate"]')?.addEventListener('click', () => ctx.go('decorate'));
  root.querySelector('[data-act="read-adv"]')?.addEventListener('click', () => ctx.go('adventures'));
  root.querySelector('[data-act="walk"]')?.addEventListener('click', () => openWalk(ctx));
  root.querySelector('[data-act="lie"]')?.addEventListener('click', () => toggleLie(root, ctx));
  root.querySelector('[data-act="photo"]')?.addEventListener('click', () => takePhoto(ctx));
  root.querySelector('[data-act="getup"]')?.addEventListener('click', () => {
    E.careGetUp(pet);
    sfx('getup');
    haptic('soft');
    ctx.save();
    ctx.rerenderSoft();
    playCareBeat('getup', root);
  });
  root.querySelector('[data-act="winddown"]')?.addEventListener('click', () => {
    const res = E.careWindDown(pet);
    if (!res || res.early) {
      toast(esc((res && res.text) || 'The wind-down belongs to the evening.'), { kind: 'care' });
      return;
    }
    if (res.already) {
      ctx.rerenderSoft();
      return;
    }
    sfx('winddown');
    haptic('light');
    petNotice(pet, pick(res.favourite ? SPEECH.favRestUse : SPEECH.windDown), { mood: 'care' });
    ctx.save();
    ctx.rerenderSoft();
    playCareBeat('winddown', root);
  });
  const stageEl = root.querySelector('#stage');
  if (stageEl && wrap) mountBrain(root, ctx, stageEl, wrap);
  bindRoutine(root, ctx);
}

function toggleLie(root, ctx) {
  const { pet } = ctx;
  if (E.isCozy(pet)) {
    E.careGetUp(pet);
    sfx('getup');
    haptic('soft');
    ctx.save();
    ctx.rerenderSoft();
    playCareBeat('getup', root);
  } else {
    const res = E.careLie(pet);
    sfx('lie');
    haptic('light');
    petNotice(pet, pick(res && res.favourite ? SPEECH.favRestUse : SPEECH.cozy), { mood: 'care' });
    ctx.save();
    ctx.rerenderSoft();
    playCareBeat('lie', root);
  }
}

/* ------------------------------------------------------------ the idle brain in the room */

function mountBrain(root, ctx, stage, wrap) {
  const { pet } = ctx;
  const brain = B.brainFor(pet);
  const bubble = root.querySelector('#pet-bubble');
  const doing = root.querySelector('#pet-doing');
  if (doing) doing.textContent = `${pet.name} is ${B.behaviourLabel(brain.state)}.`;

  /* a finger dragged across the room is something the pet can choose to follow */
  const setFinger = (e) => {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    brain.fingerTarget = Math.max(-0.88, Math.min(0.88, nx));
    brain.fingerAt = Date.now();
  };
  stage.addEventListener('pointermove', setFinger);
  stage.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('#pet-wrap')) return;
    setFinger(e);
  });

  let last = performance.now();
  let lastZzz = 0;
  let lastCozy = 0;
  let lastRhythmCheck = 0;
  let lastPart = E.dayPart(pet);
  let lastPhase = phaseFor(pet);
  let lastDisturbed = E.isDisturbed(pet);
  const reduceMotion = S.motionReduced();

  const step = (t) => {
    if (!document.body.contains(wrap) || !document.body.contains(stage)) return;
    const dt = Math.min(120, t - last);
    last = t;
    const now = Date.now();
    const fingerActive = brain.fingerAt != null && (now - brain.fingerAt) < 2000;
    let res;
    try {
      res = B.stepBrain(pet, brain, now, dt, {
        fingerActive,
        fingerX: brain.fingerTarget,
        fingerAt: brain.fingerAt,
        cozy: E.isCozy(pet),
      });
    } catch (err) {
      console.error('brain step failed', err);
      return;
    }

    /* move the pet to its spot, never past the edges of the room */
    if (!reduceMotion) {
      const gap = Math.max(0, (stage.clientWidth - wrap.offsetWidth) / 2 - 4);
      wrap.style.setProperty('--pet-x', `${Math.round((brain.x || 0) * gap)}px`);
    }
    if (wrap.dataset.behaviour !== brain.state) wrap.dataset.behaviour = brain.state;
    const facing = brain.facing === 'left' ? 'left' : brain.facing === 'right' ? 'right' : 'front';
    if (wrap.dataset.facing !== facing) wrap.dataset.facing = facing;

    if (res.entered) {
      const line = B.behaviourLine(pet, res.entered);
      if (bubble && document.body.contains(bubble)) {
        bubble.textContent = line;
        if (!reduceMotion) {
          bubble.style.animation = 'none';
          void bubble.offsetWidth;
          bubble.style.animation = 'bubble-in 380ms cubic-bezier(0.34, 1.56, 0.64, 1)';
        }
      }
      if (doing) doing.textContent = `${pet.name} is ${B.behaviourLabel(res.entered)}.`;
    }

    /* a small zzz that drifts off the pet while it dozes */
    if (brain.state === 'doze' && t - lastZzz > 2400 && !reduceMotion) {
      lastZzz = t;
      const sr = stage.getBoundingClientRect();
      const wr = wrap.getBoundingClientRect();
      if (wr.width && sr.width) {
        const z = el(`<div class="fx-zzz" style="left:${Math.round(wr.left - sr.left + wr.width * 0.72)}px;top:${Math.round(wr.top - sr.top + wr.height * 0.16)}px">z</div>`);
        stage.appendChild(z);
        setTimeout(() => z.remove(), 1750);
      }
    }

    /* the lying-together countdown is honest about how long is left */
    if (now - lastCozy > 1000) {
      lastCozy = now;
      const left = root.querySelector('#cozy-left');
      if (left) {
        if (E.isCozy(pet)) {
          left.textContent = `${E.formatDuration(pet.care.cozyUntil - E.petNow(pet))} of quiet on the floor. Nothing is needed from you.`;
        } else {
          ctx.rerenderSoft();
          return;
        }
      }
    }

    /* the shape of the day moves with the real clock: when the part of the
       day or the scene lighting changes, the room is redrawn so the light,
       the cards and what the pet says follow it */
    if (now - lastRhythmCheck > 1000) {
      lastRhythmCheck = now;
      const curPart = E.dayPart(pet);
      const curPhase = phaseFor(pet);
      const curDisturbed = E.isDisturbed(pet);
      if (curPart !== lastPart || curPhase !== lastPhase || curDisturbed !== lastDisturbed) {
        ctx.rerenderSoft();
        return;
      }
    }

    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ------------------------------------------------------------ PHOTOGRAPHY */

let photoBusy = false;

function photoDateLabel(ms) {
  try {
    return new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  } catch (e) { return ''; }
}

function photoFileName(photo, pet) {
  const safe = String(pet.name || 'pet').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'pet';
  const day = new Date(photo.at || Date.now()).toISOString().slice(0, 10);
  const head = String(photo.image || '').slice(0, 24);
  const ext = head.indexOf('image/png') >= 0 ? 'png' : head.indexOf('image/jpeg') >= 0 ? 'jpg' : 'svg';
  return `${safe}-${day}.${ext}`;
}

/* draw the keepsake card into a picture. If the browser will not give us a
   canvas copy, the card's own SVG is still a perfectly good picture. */
function svgToPhotoDataUrl(svg) {
  return new Promise((resolve) => {
    const fallback = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    let settled = false;
    const finish = (val) => { if (settled) return; settled = true; resolve(val); };
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = PHOTO_CARD.pixelWidth;
          c.height = PHOTO_CARD.pixelHeight;
          const g = c.getContext('2d');
          if (!g) { finish(fallback); return; }
          g.fillStyle = '#fffaf1';
          g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, 0, 0, c.width, c.height);
          let out = '';
          try { out = c.toDataURL('image/jpeg', 0.84); } catch (e1) { out = ''; }
          if (!out || out.indexOf('data:image/') !== 0) {
            try { out = c.toDataURL('image/png'); } catch (e2) { out = ''; }
          }
          finish(out && out.indexOf('data:image/') === 0 ? out : fallback);
        } catch (e) { finish(fallback); }
      };
      img.onerror = () => finish(fallback);
      img.src = fallback;
      setTimeout(() => finish(fallback), 1800);
    } catch (e) { finish(fallback); }
  });
}

function cameraFlash() {
  if (S.motionReduced()) return;
  try {
    const f = el('<div class="camera-flash"></div>');
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 420);
  } catch (e) {}
}

async function takePhoto(ctx) {
  const { pet } = ctx;
  if (!pet || photoBusy) return;
  photoBusy = true;
  try {
    const breed = breedById(pet.breed);
    const brain = B.brainFor(pet);
    const sceneId = pet.home?.scene || 'home';
    const opts = {
      sceneId,
      sceneName: SCENES[sceneId]?.name || 'The room',
      phase: phaseFor(pet),
      mood: E.overallMood(pet),
      dayPart: E.dayPartLabel(E.dayPart(pet)).toLowerCase(),
      sleeping: E.isAsleep(pet),
      accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null,
      scruffy: E.scruffiness(pet),
      dirt: E.dirtyLevel(pet),
      petX: brain.x || 0,
      facing: brain.facing || 'front',
      dateLabel: photoDateLabel(Date.now()),
      season: E.seasonState(pet).id,
      decor: E.decorList(pet),
    };
    cameraFlash();
    sfx('shutter');
    haptic('light');
    const svg = photoCardSVG(breed, pet, opts);
    const image = await svgToPhotoDataUrl(svg);
    const photo = E.addPhoto(pet, {
      image,
      sceneId,
      sceneName: opts.sceneName,
      phase: opts.phase,
      dayPart: opts.dayPart,
      mood: opts.mood,
      dateLabel: opts.dateLabel,
      season: opts.season,
      width: PHOTO_CARD.pixelWidth,
      height: PHOTO_CARD.pixelHeight,
    });
    if (!photo) {
      toast('The camera did not catch that one. Try again.', { kind: 'care' });
      return;
    }
    ctx.save();
    sfx('right');
    openPhotoSheet(ctx, photo, true);
  } finally {
    photoBusy = false;
  }
}

function albumStrip(ctx, currentId) {
  const { pet } = ctx;
  const album = E.photoAlbum(pet);
  if (album.length < 2) return '';
  return `<div class="section-title" style="margin:16px 2px 8px">Album <small>${album.length} kept</small></div>
    <div class="photo-strip">
      ${album.map((ph) => `<button class="photo-thumb ${ph.id === currentId ? 'is-on' : ''}" data-photo="${esc(ph.id)}" aria-label="Photograph from ${esc(ph.dateLabel || fmtDate(ph.at))}">
        <img src="${esc(ph.image)}" alt="">
      </button>`).join('')}
    </div>`;
}

function openPhotoSheet(ctx, photo, fresh = false) {
  const { pet } = ctx;
  if (!photo) return;
  const sceneName = photo.sceneName || SCENES[photo.sceneId]?.name || 'the room';
  openSheet({
    title: fresh ? 'A kept moment' : 'Photograph',
    sub: `${esc(pet.name)} \u00b7 ${esc(photo.dateLabel || fmtDate(photo.at))} \u00b7 ${esc(sceneName)}`,
    body: `
      <div class="photo-card">
        <img class="photo-print" src="${esc(photo.image)}" alt="Keepsake photograph of ${esc(pet.name)} in ${esc(sceneName)}">
        <div class="photo-meta">
          <div class="photo-name">${esc(pet.name)}</div>
          <div class="tiny faint">${esc(photo.dateLabel || fmtDate(photo.at))}</div>
        </div>
      </div>
      <div class="row" style="gap:8px;margin-top:12px">
        <button class="btn btn--primary grow" id="photo-share">${icon('upload')} Share</button>
        <button class="btn btn--ghost grow" id="photo-save">${icon('download')} Save picture</button>
      </div>
      <div class="tiny faint center" style="margin-top:8px">Kept in the album on this device. Long-press the picture to save it to your photos.</div>
      ${albumStrip(ctx, photo.id)}`,
    onMount: (body) => {
      body.querySelector('#photo-share')?.addEventListener('click', () => { sharePhoto(ctx, photo); });
      body.querySelector('#photo-save')?.addEventListener('click', () => { savePhotoPicture(ctx, photo, false); });
      body.querySelectorAll('[data-photo]').forEach((b) => b.addEventListener('click', () => {
        const next = E.photoAlbum(pet).find((p) => p.id === b.dataset.photo);
        if (next) openPhotoSheet(ctx, next, false);
      }));
    },
  });
}

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const head = parts[0] || '';
  const mime = (head.match(/:(.*?);/) || [])[1] || 'image/png';
  if (/;base64/.test(head)) {
    const bin = atob(parts[1] || '');
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  return new Blob([decodeURIComponent(parts[1] || '')], { type: mime });
}

function downloadPhoto(ctx, photo) {
  const { pet } = ctx;
  try {
    const a = document.createElement('a');
    a.href = photo.image;
    a.download = photoFileName(photo, pet);
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) {}
}

async function sharePhoto(ctx, photo) {
  const { pet } = ctx;
  try {
    if (navigator.share && navigator.canShare && typeof File !== 'undefined') {
      const blob = dataUrlToBlob(photo.image);
      const file = new File([blob], photoFileName(photo, pet), { type: blob.type || 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${pet.name} \u2014 a kept moment`,
          text: `${pet.name}, ${photo.dateLabel || fmtDate(photo.at)}`,
        });
        return;
      }
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  savePhotoPicture(ctx, photo, true);
}

function savePhotoPicture(ctx, photo, afterShare) {
  downloadPhoto(ctx, photo);
  toast(afterShare
    ? 'Sharing pictures is not available here, so the picture was saved instead.'
    : 'Picture saved. Long-press it to keep it in your photos.',
  { kind: 'good', ms: 4200 });
}

/* Each care action has its own short beat on the pet and its own little
   glyph when motion is welcome. The class is added after any re-render so
   the animation always plays on the pet the player is actually looking at. */
const CARE_BEATS = {
  feed: { cls: 'is-act-feed', glyphs: [['\ud83e\uddb4', 'fx-crumb']] },
  water: { cls: 'is-act-water', glyphs: [['\ud83d\udca7', 'fx-drop']] },
  brush: { cls: 'is-act-brush', glyphs: [['\u2728', 'fx-spark']] },
  wash: { cls: 'is-act-wash', glyphs: [['', 'fx-bubble'], ['\u2728', 'fx-spark']] },
  play: { cls: 'is-act-play', glyphs: [['\u2b50', 'fx-spark']] },
  train: { cls: 'is-act-train', glyphs: [['\u2728', 'fx-spark']] },
  sleep: { cls: 'is-act-sleep', glyphs: [['z', 'fx-zzz']] },
  lie: { cls: 'is-act-lie', glyphs: [['\u263e', 'fx-spark']] },
  getup: { cls: 'is-act-getup', glyphs: [] },
  winddown: { cls: 'is-act-winddown', glyphs: [['z', 'fx-zzz']] },
  walk: { cls: 'is-act-walk', glyphs: [] },
};

export function playCareBeat(kind, root) {
  if (!root) return;
  const beat = CARE_BEATS[kind];
  if (!beat) return;
  const wrap = root.querySelector('#pet-wrap');
  if (wrap) {
    wrap.classList.remove(beat.cls, 'is-petted');
    void wrap.offsetWidth;
    wrap.classList.add(beat.cls);
    setTimeout(() => wrap.classList.remove(beat.cls), 1200);
  }
  if (S.motionReduced()) return;
  const stage = root.querySelector('#stage');
  if (!stage || !beat.glyphs.length) return;
  const sr = stage.getBoundingClientRect();
  const wr = wrap ? wrap.getBoundingClientRect() : null;
  const cx = wr && wr.width ? wr.left - sr.left + wr.width / 2 : sr.width / 2;
  const cy = wr && wr.height ? wr.top - sr.top + wr.height * 0.32 : sr.height * 0.4;
  beat.glyphs.forEach(([glyph, cls], i) => {
    const node = el(`<div class="${cls}" style="left:${Math.round(cx + (i ? 24 : -6))}px;top:${Math.round(cy - i * 14)}px">${glyph}</div>`);
    stage.appendChild(node);
    setTimeout(() => node.remove(), 1600);
  });
}

function fxAt(root, x, y, glyph, cls = 'fx-heart') {
  if (S.motionReduced()) return;
  const stage = root.querySelector('#stage');
  if (!stage) return;
  const r = stage.getBoundingClientRect();
  const node = el(`<div class="${cls}" style="left:${x - r.left}px;top:${y - r.top}px">${glyph}</div>`);
  stage.appendChild(node);
  setTimeout(() => node.remove(), 1600);
}

function doPetting(root, ctx, e) {
  const { pet } = ctx;
  const wrap = root.querySelector('#pet-wrap');
  if (wrap) {
    wrap.classList.add('is-petted');
    setTimeout(() => wrap.classList.remove('is-petted'), 520);
  }
  const wasQuietNight = E.isQuietNight(pet) && !E.isCozy(pet);
  const res = E.carePet(pet);
  ctx.save();
  sfx('pet');
  haptic('light');
  fxAt(root, e.clientX, e.clientY, '\u2764\ufe0f');
  if (Math.random() < 0.35) fxAt(root, e.clientX + (Math.random() * 30 - 15), e.clientY + 10, '\u2728', 'fx-spark');
  const bubble = root.querySelector('#pet-bubble');
  if (bubble) bubble.textContent = wasQuietNight ? pick(SPEECH.wokeNight) : pick(SPEECH.pet);
  if (wasQuietNight) {
    /* a hand on the floor in the quiet night wakes the pet for a while */
    petNotice(pet, pick(SPEECH.disturbed), { mood: 'care' });
    setTimeout(() => {
      if (document.body.contains(root)) ctx.rerenderSoft();
    }, 320);
  }
  refreshMeters(root, pet);
  // switching moods live
  const moodWrap = root.querySelector('#pet-wrap');
  if (moodWrap) {
    moodWrap.className = `pet-wrap mood-${E.overallMood(pet)}${moodWrap.classList.contains('is-cozy') ? ' is-cozy' : ''}${moodWrap.classList.contains('is-petted') ? ' is-petted' : ''}`;
  }
}

function refreshMeters(root, pet) {
  const s = S.settings();
  const felt = s.careStyle === 'felt';
  const gentle = s.gentleMode !== false;
  NEED_KEYS.forEach((k) => {
    const m = root.querySelector(`[data-meter="${k}"]`);
    if (!m) return;
    const fill = m.querySelector('.meter__fill');
    const val = m.querySelector('.meter__val');
    const raw = pet.care.needs[k];
    const v = Math.round(raw);
    const low = raw < 25;
    const word = feelingWord(k, v);
    const label = NEED_META[k]?.label || k;
    if (fill) fill.style.width = `${pct(raw)}%`;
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

function handleCare(act, root, ctx) {
  const { pet } = ctx;
  switch (act) {
    case 'feed': return openFeedSheet(ctx, root);
    case 'water': {
      E.careWater(pet);
      sfx('water');
      haptic('soft');
      petNotice(pet, pick(SPEECH.water), { mood: 'care' });
      ctx.save();
      ctx.rerenderSoft();
      playCareBeat('water', root);
      return;
    }
    case 'groom': return openGroomSheet(ctx, root);
    case 'play': return openPlaySheet(ctx, root);
    case 'train': return openTrainSheet(ctx, root);
    case 'sleep': {
      const res = E.careSleep(pet);
      sfx('sleep');
      haptic('soft');
      petNotice(pet, res && res.favourite ? pick(SPEECH.favRestUse) : 'Curled up. Quiet, please.');
      ctx.save(); ctx.rerenderSoft();
      playCareBeat('sleep', root);
      return;
    }
    case 'contest': return ctx.go('contests');
    case 'adventure': return ctx.go('adventures');
  }
}

function openFeedSheet(ctx, root) {
  const { pet } = ctx;
  const foods = [
    { id: 'kibble', name: 'Kibble', note: 'The everyday bowl.', ic: 'bowl' },
    { id: 'wet', name: 'Soft food', note: 'A proper occasion.', ic: 'apple' },
    { id: 'treat', name: 'A treat', note: 'Happiness, mostly.', ic: 'bone' },
    { id: 'fruit', name: 'Fruit', note: 'A little food and a little water.', ic: 'apple' },
  ];
  const felt = S.settings().careStyle === 'felt';
  const favFood = E.favouriteFor(pet, 'food');
  openSheet({
    title: `Feed ${pet.name}`,
    sub: `${felt ? `They seem ${feelingWord('hunger', pet.care.needs.hunger).toLowerCase()}.` : `Hunger is at ${Math.round(pet.care.needs.hunger)}.`} ${pet.personality === 'picky' ? 'This one has opinions.' : ''}`,
    body: `<div class="stack">${foods.map((f) => `
      <button class="listrow" data-food="${f.id}">
        <div class="listrow__ic">${icon(f.ic)}</div>
        <div class="grow"><div class="listrow__t">${f.name}${favFood === f.id ? ` <span class="fav-mark" role="img" aria-label="favourite">${icon('heart', 'fav-heart')}</span>` : ''}</div><div class="listrow__s">${f.note}</div></div>
        ${icon('chev', 'listrow__chev')}
      </button>`).join('')}</div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-food]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = E.careFeed(pet, b.dataset.food);
          B.goToSpot(pet, 'bowl');
          sfx('feed');
          haptic('light');
          petNotice(pet, pick(res && res.favourite ? SPEECH.favFoodUse : SPEECH.feed));
          ctx.save();
          closeSheet();
          ctx.rerenderSoft();
          playCareBeat('feed', root);
        });
      });
    },
  });
}

function openGroomSheet(ctx, root) {
  const { pet } = ctx;
  const felt = S.settings().careStyle === 'felt';
  openSheet({
    title: `Groom ${pet.name}`,
    sub: felt ? `They seem ${feelingWord('cleanliness', pet.care.needs.cleanliness).toLowerCase()}.` : `Cleanliness is at ${Math.round(pet.care.needs.cleanliness)}.`,
    body: `<div class="stack">
      <button class="listrow" data-g="brush">
        <div class="listrow__ic">${icon('brush')}</div>
        <div class="grow"><div class="listrow__t">Brush the coat</div><div class="listrow__s">${felt ? 'Steady and calming' : 'Steady, calming, +26 clean'}</div></div>
      </button>
      <button class="listrow" data-g="wash">
        <div class="listrow__ic">${icon('drop')}</div>
        <div class="grow"><div class="listrow__t">A proper wash</div><div class="listrow__s">Big lift, uses a little energy</div></div>
      </button>
    </div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-g]').forEach((b) => {
        b.addEventListener('click', () => {
          const kind = b.dataset.g === 'wash' ? 'wash' : 'brush';
          E.careGroom(pet, kind);
          sfx(kind);
          haptic(kind === 'wash' ? 'medium' : 'light');
          petNotice(pet, pick(SPEECH.groom));
          ctx.save(); closeSheet(); ctx.rerenderSoft();
          playCareBeat(kind, root);
        });
      });
    },
  });
}

function openPlaySheet(ctx, root) {
  const { pet } = ctx;
  const toys = E.availableToys(pet);
  const games = Object.values(GAMES);
  const favToy = E.favouriteFor(pet, 'toy');
  openSheet({
    title: `Play with ${pet.name}`,
    sub: pet.care.needs.energy < 20 ? 'They are very tired. Play will be short.' : 'Pick something to do together.',
    body: `<div class="stack">
      ${games.map((g) => `<button class="listrow" data-game="${g.id}">
        <div class="listrow__ic">${icon(g.id === 'fetch' ? 'ball' : g.id === 'hide' ? 'search' : 'flag')}</div>
        <div class="grow"><div class="listrow__t">${g.name}</div><div class="listrow__s">${g.blurb}</div></div>
        ${icon('chev', 'listrow__chev')}
      </button>`).join('')}
      ${toys.length ? `<div class="divider"></div><div class="tiny faint" style="margin-bottom:6px">Toys add a little extra</div>
      ${toys.map((t) => `<button class="listrow" data-toy="${t.id}">
        <div class="listrow__ic">${icon(t.id === 'toy-ball' ? 'ball' : t.id === 'toy-rope' ? 'rope' : 'puzzle')}</div>
        <div class="grow"><div class="listrow__t">${esc(t.name)}${favToy === t.id ? ` <span class="fav-mark" role="img" aria-label="favourite">${icon('heart', 'fav-heart')}</span>` : ''}</div><div class="listrow__s">${esc(t.note)}</div></div>
      </button>`).join('')}` : ''}
    </div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-game]').forEach((b) => {
        b.addEventListener('click', () => {
          closeSheet();
          ctx.startGame(b.dataset.game, null);
        });
      });
      body.querySelectorAll('[data-toy]').forEach((b) => {
        b.addEventListener('click', () => {
          const game = b.dataset.toy === 'toy-puzzle' ? 'hide' : 'fetch';
          closeSheet();
          ctx.startGame(game, b.dataset.toy);
        });
      });
    },
  });
}

/* ---------------------------------------------------------------- TRAIN */

export function openTrainSheet(ctx, root) {
  const { pet } = ctx;
  const render = () => TRICKS.map((t) => {
    const lvl = E.trickLevel(pet, t.id);
    const prog = E.trickProgress(pet, t.id);
    const bar = prog.maxed ? '' : `<div class="trickprog"><div class="trickprog__track"><div class="trickprog__fill" style="width:${Math.round(prog.pct)}%"></div></div><span>${prog.progress}/${prog.need} practice</span></div>`;
    return `<div class="trickrow">
      <div class="grow">
        <div style="font-size:14px;font-weight:650">${esc(t.name)}</div>
        <div class="tiny faint">${esc(t.blurb)}</div>
        ${bar}
      </div>
      <div class="trickrow__pips">${[1, 2, 3].map((i) => `<i class="${lvl >= i ? 'on' : ''}"></i>`).join('')}</div>
      <button class="btn btn--sm ${lvl >= t.levelMax ? '' : 'btn--sage'}" data-trick="${t.id}">
        ${lvl >= t.levelMax ? 'Practise' : 'Course'}
      </button>
    </div>`;
  }).join('');

  const felt = S.settings().careStyle === 'felt';
  openSheet({
    title: 'Obedience course',
    sub: `${pet.name} ${felt ? `seems ${feelingWord('energy', pet.care.needs.energy).toLowerCase()}` : `is at energy ${Math.round(pet.care.needs.energy)}`}. Place them, read their tells, cue on the still moment and time the reward.`,
    body: `<div id="trick-list">${render()}</div>
      <div class="divider"></div>
      <button class="btn btn--ghost btn--block" id="name-check">${icon('user')} Practise their name</button>`,
    onMount: (body) => {
      body.querySelectorAll('[data-trick]').forEach((b) => {
        b.addEventListener('click', () => {
          sfx('train');
          haptic('light');
          closeSheet();
          startTrainingCourse(ctx, b.dataset.trick);
        });
      });
      body.querySelector('#name-check')?.addEventListener('click', () => openNameGame(ctx));
    },
  });
}

/* the hands-on obedience course: place the pet, read its tells, give the cue
   at the right moment and time the reward. Practice — not a dice roll — is
   what teaches the trick. */

let courseCleanup = null;
let courseTrap = null;

function closeCourse() {
  if (courseCleanup) {
    try { courseCleanup(); } catch (e) {}
    courseCleanup = null;
  }
  if (courseTrap) {
    try { courseTrap(); } catch (e) {}
    courseTrap = null;
  }
}

function courseTellLine(bucket) {
  const list = TRAINING_TELLS[bucket];
  return Array.isArray(list) && list.length ? pick(list) : '';
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function startTrainingCourse(ctx, trickId) {
  const { pet } = ctx;
  const trick = TRICKS.find((t) => t.id === trickId);
  if (!trick) return;
  closeCourse();

  const breed = breedById(pet.breed);
  const REP_TOTAL = E.COURSE_REPS;
  const MAT = { x: 0.5, y: 0.74, rx: 0.24, ry: 0.1 };

  const host = el(`<div class="course-host" id="course-host" role="dialog" aria-modal="true" aria-label="Obedience course: ${esc(trick.name)}">
    <div class="course-top">
      <button class="btn btn--icon btn--ghost btn--sm" id="course-x" aria-label="Leave the course">${icon('x')}</button>
      <div class="grow">
        <div class="course-title">${esc(trick.name)} &middot; obedience course</div>
        <div class="course-sub" id="course-sub"></div>
      </div>
    </div>
    <div class="course-stage" id="course-stage" data-tell="none">
      ${sceneSVG(pet.home?.scene || 'home', phaseFor(pet), E.seasonState(pet).id, E.decorList(pet))}
      <div class="course-mat" id="course-mat"></div>
      <div class="course-pet" id="course-pet"></div>
      <div class="course-tell" id="course-tell" aria-live="polite"></div>
    </div>
    <div class="course-panel">
      <div class="course-steps" id="course-steps"></div>
      <div class="course-guide" id="course-guide" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="course-bar" id="course-bar" hidden>
        <div class="course-bar__track">
          <div class="course-bar__sweet" id="course-sweet"></div>
          <div class="course-bar__knob" id="course-knob"></div>
        </div>
      </div>
      <div class="course-actions" id="course-actions"></div>
      <div class="course-reps" id="course-reps"></div>
    </div>
  </div>`);
  document.body.appendChild(host);
  document.body.style.overflow = 'hidden';

  const stageEl = host.querySelector('#course-stage');
  const petEl = host.querySelector('#course-pet');
  const tellEl = host.querySelector('#course-tell');
  const subEl = host.querySelector('#course-sub');
  const stepsEl = host.querySelector('#course-steps');
  const guideEl = host.querySelector('#course-guide');
  const barEl = host.querySelector('#course-bar');
  const sweetEl = host.querySelector('#course-sweet');
  const knobEl = host.querySelector('#course-knob');
  const actionsEl = host.querySelector('#course-actions');
  const repsEl = host.querySelector('#course-reps');

  const state = {
    phase: 'place',        // place | watch | response | repResult | done
    placement: 0,
    tell: 'settling',
    tellUntil: 0,
    cueTiming: null,
    responseStart: 0,
    responseDur: 1400,
    sweet: [0.5, 0.85],
    core: [0.6, 0.75],
    responseZone: '',
    reps: [],
    repScores: [],
    cond: E.courseConditions(pet, trickId),
  };

  let raf = 0;
  let drag = null;
  let petPos = { x: 0.16, y: 0.8 };

  const showPet = (mood) => {
    petEl.innerHTML = petSVG(breed, {
      stageId: pet.stage,
      mood: mood || 'content',
      accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null,
      label: pet.name,
    });
  };

  const placePetAt = (x, y) => {
    petPos = { x: Math.max(0.08, Math.min(0.92, x)), y: Math.max(0.5, Math.min(0.92, y)) };
    petEl.style.left = `${petPos.x * 100}%`;
    petEl.style.top = `${petPos.y * 100}%`;
  };

  const matDistance = (x, y) => Math.hypot((x - MAT.x) / MAT.rx, (y - MAT.y) / MAT.ry);

  const updateHeader = () => {
    const prog = E.trickProgress(pet, trickId);
    const lvl = E.trickLevel(pet, trickId);
    subEl.textContent = `${pet.name} \u00b7 level ${lvl}${prog.maxed ? ' \u00b7 known perfectly' : ` \u00b7 practice ${prog.progress}/${prog.need}`}`;
  };

  const focusCourseAction = () => {
    const b = actionsEl.querySelector('button');
    if (!b) return;
    try { b.focus({ preventScroll: true }); } catch (e) { try { b.focus(); } catch (e2) {} }
  };

  const updateSteps = () => {
    const order = [['place', 'Place'], ['cue', 'Cue'], ['reward', 'Reward']];
    const cur = state.phase === 'place' ? 0 : state.phase === 'watch' ? 1 : state.phase === 'response' ? 2 : 3;
    stepsEl.innerHTML = order.map(([, label], i) => `<span class="cstep ${i === cur ? 'is-on' : ''} ${i < cur ? 'is-done' : ''}">${i + 1} ${label}</span>`).join('<span class="cstep__sep">&rarr;</span>');
  };

  const updateReps = () => {
    repsEl.innerHTML = Array.from({ length: REP_TOTAL }, (_, i) => {
      const r = state.repScores[i];
      return `<i class="crep ${r ? `is-${r.grade}` : ''}" title="Rep ${i + 1}${r ? `: ${r.grade}` : ''}"></i>`;
    }).join('');
  };

  const setTell = (tell) => {
    const now = performance.now();
    let ms;
    if (tell === 'settling') ms = 1050 + Math.random() * 600;
    else if (tell === 'ready') ms = (1150 + Math.random() * 420) * state.cond.readySlack;
    else ms = 950 + Math.random() * 520;
    state.tell = tell;
    state.tellUntil = now + Math.max(700, ms);
    petEl.dataset.tell = tell;
    showPet(tell === 'restless' ? 'hungry' : 'content');
    tellEl.textContent = courseTellLine(tell);
  };

  const startPlace = () => {
    state.phase = 'place';
    state.placement = 0;
    state.cueTiming = null;
    petEl.dataset.tell = 'none';
    showPet('content');
    placePetAt(0.16, 0.8);
    tellEl.textContent = '';
    barEl.hidden = true;
    guideEl.innerHTML = `Drag ${esc(pet.name)} onto the mat, or use the button below. <span class="tiny faint">Placement is part of the rep.</span>`;
    actionsEl.innerHTML = `<button class="btn btn--ghost btn--block" type="button" data-course-act="place">Place ${esc(pet.name)} on the mat</button>`;
    updateSteps();
    updateReps();
    updateHeader();
    focusCourseAction();
  };

  const startWatch = () => {
    state.phase = 'watch';
    guideEl.innerHTML = `Watch ${esc(pet.name)}. Give the cue when the tells say they are still and waiting for you.`;
    actionsEl.innerHTML = `<button class="btn btn--primary btn--block" type="button" data-course-act="cue">Give the cue \u2014 &ldquo;${esc(trick.cue)}&rdquo;</button>`;
    updateSteps();
    barEl.hidden = true;
    setTell('settling');
    focusCourseAction();
  };

  const tryPlace = () => {
    if (state.phase !== 'place') return;
    const d = matDistance(petPos.x, petPos.y);
    if (d > 1) {
      guideEl.innerHTML = `Almost \u2014 ${esc(pet.name)} is not on the mat yet. Drag them onto the oval.`;
      sfx('wrong');
      haptic('error');
      return;
    }
    state.placement = clamp01(1 - d * 0.62);
    sfx('tap');
    haptic('light');
    startWatch();
  };

  const scaleBand = (band, factor) => {
    const mid = (band[0] + band[1]) / 2;
    const half = ((band[1] - band[0]) / 2) * factor;
    return [Math.max(0.05, mid - half), Math.min(0.97, mid + half)];
  };

  const beginResponse = () => {
    const now = performance.now();
    state.phase = 'response';
    state.responseStart = now;
    state.responseZone = 'windup';
    const goodCue = state.cueTiming === 'ready';
    state.responseDur = goodCue ? 1450 : 1900;
    const slack = state.cond.holdSlack;
    state.sweet = scaleBand(goodCue ? [0.42, 0.86] : [0.55, 0.8], slack);
    state.core = scaleBand(goodCue ? [0.56, 0.76] : [0.63, 0.73], slack * 0.85);
    sweetEl.style.left = `${state.sweet[0] * 100}%`;
    sweetEl.style.width = `${Math.max(2, (state.sweet[1] - state.sweet[0]) * 100)}%`;
    knobEl.style.left = '0%';
    barEl.hidden = false;
    petEl.dataset.tell = 'windup';
    showPet('content');
    tellEl.textContent = courseTellLine('winding');
    guideEl.innerHTML = `Watch the hold. Tap <b>Reward</b> while ${esc(pet.name)} is holding the trick \u2014 not before, not after.`;
    actionsEl.innerHTML = `<button class="btn btn--primary btn--block" type="button" data-course-act="reward">Reward ${esc(pet.name)}</button>`;
    updateSteps();
    focusCourseAction();
  };

  const completeRep = (rewardTiming) => {
    if (state.phase !== 'response') return;
    const raw = { placement: state.placement, cueTiming: state.cueTiming, rewardTiming };
    const rep = E.trainingRepScore(raw);
    state.reps.push(raw);
    state.repScores.push(rep);
    state.phase = 'repResult';
    barEl.hidden = true;
    petEl.dataset.tell = 'done';
    showPet(rep.grade === 'perfect' || rep.grade === 'good' ? 'happy' : 'sad');
    tellEl.textContent = pick(rep.grade === 'poor' || rep.grade === 'mixed' ? SPEECH.trickFail : SPEECH.trickSuccess);
    if (rep.grade === 'perfect') { sfx('levelup'); haptic('success'); }
    else if (rep.grade === 'good') { sfx('right'); haptic('light'); }
    else if (rep.grade === 'mixed') { sfx('tap'); haptic('soft'); }
    else { sfx('wrong'); haptic('error'); }

    const cueKey = { ready: 'cueRight', early: 'cueEarly', late: 'cueLate' }[state.cueTiming];
    const rewardKey = {
      perfect: 'rewardPerfect', good: 'rewardGood', early: 'rewardEarly',
      late: 'rewardLate', missed: 'rewardMissed',
    }[rewardTiming];
    const gradeWord = { perfect: 'Perfect rep', good: 'Good rep', mixed: 'Half there', poor: 'Not this time' }[rep.grade];
    guideEl.innerHTML = `<div class="course-result is-${rep.grade}">
      <div class="row row--between"><b>${gradeWord}</b><span class="mono">${rep.total}/100</span></div>
      <div class="course-breakdown">
        <span>Place ${rep.placementPoints}/10</span>
        <span>Cue ${rep.cuePoints}/40</span>
        <span>Reward ${rep.rewardPoints}/50</span>
      </div>
      <div class="tiny faint" style="margin-top:4px">${esc(courseTellLine(cueKey))} ${esc(courseTellLine(rewardKey))}</div>
    </div>`;
    const last = state.reps.length >= REP_TOTAL;
    actionsEl.innerHTML = `<button class="btn btn--primary btn--block" type="button" data-course-act="${last ? 'finish' : 'next'}">${last ? 'Finish the course' : 'Next rep'}</button>`;
    updateSteps();
    updateReps();
    focusCourseAction();
  };

  const giveCue = () => {
    if (state.phase !== 'watch') return;
    const timing = state.tell === 'ready' ? 'ready' : state.tell === 'restless' ? 'late' : 'early';
    state.cueTiming = timing;
    sfx(timing === 'ready' ? 'right' : 'tap');
    haptic('light');
    beginResponse();
  };

  const giveReward = () => {
    if (state.phase !== 'response') return;
    const now = performance.now();
    const p = clamp01((now - state.responseStart) / state.responseDur);
    let timing;
    if (p < state.sweet[0]) timing = 'early';
    else if (p > state.sweet[1]) timing = 'late';
    else if (p >= state.core[0] && p <= state.core[1]) timing = 'perfect';
    else timing = 'good';
    completeRep(timing);
  };

  const updateResponse = (now) => {
    const p = clamp01((now - state.responseStart) / state.responseDur);
    knobEl.style.left = `${p * 100}%`;
    const zone = p < state.sweet[0] ? 'windup' : p <= state.sweet[1] ? 'hold' : 'slip';
    if (zone !== state.responseZone) {
      state.responseZone = zone;
      if (zone === 'windup') {
        petEl.dataset.tell = 'windup';
        showPet('content');
        tellEl.textContent = courseTellLine('winding');
      } else if (zone === 'hold') {
        petEl.dataset.tell = 'hold';
        showPet('happy');
        tellEl.textContent = courseTellLine('hold');
        sfx('tap');
        haptic('light');
      } else {
        petEl.dataset.tell = 'slip';
        showPet('hungry');
        tellEl.textContent = courseTellLine('slip');
      }
    }
    if (p >= 1) completeRep('missed');
  };

  const openSummary = (summary) => {
    const reps = summary.reps;
    const gradeChip = (r) => `<span class="chip ${r.grade === 'perfect' ? 'chip--sage' : r.grade === 'good' ? 'chip--sky' : r.grade === 'mixed' ? 'chip--sun' : 'chip--clay'}">${r.total}</span>`;
    const pctDone = summary.maxed ? 100 : Math.round((summary.progress / summary.need) * 100);
    const petLine = summary.leveled.length || summary.scored >= 160
      ? pick(SPEECH.trickSuccess)
      : 'Every rep teaches something. The practice stays with them.';
    openSheet({
      title: summary.leveled.length ? `${esc(trick.name)} moved up a level` : `Practice kept \u00b7 ${esc(trick.name)}`,
      sub: summary.leveled.length
        ? `${esc(pet.name)} is now at level ${summary.levelAfter}.`
        : `${esc(pet.name)} is learning ${esc(trick.name)}, one honest rep at a time.`,
      body: `
        <div class="row" style="gap:6px;justify-content:center;margin-bottom:10px">
          ${reps.map(gradeChip).join('')}
        </div>
        <div class="tiny" style="line-height:1.6;text-align:center">${esc(petLine)}</div>
        <div class="section-title" style="margin:14px 2px 6px">Practice</div>
        <div class="row row--between tiny faint" style="margin-bottom:5px">
          <span>${esc(trick.name)} &middot; level ${summary.levelAfter}</span>
          <span class="mono">${summary.maxed ? 'known perfectly' : `${summary.progress}/${summary.need}`}</span>
        </div>
        <div class="meter__track" style="height:8px"><div class="meter__fill" style="width:${pctDone}%;background:var(--sage)"></div></div>
        <div class="tiny faint" style="margin-top:12px;line-height:1.6">${summary.maxed ? `${esc(pet.name)} knows ${esc(trick.name)} perfectly now.` : `+${summary.gained} practice this session${summary.leveled.length ? ' \u00b7 level up' : ''}.`}</div>`,
      actions: [{ label: 'Back to the course list', variant: 'primary', onClick: () => { setTimeout(() => openTrainSheet(ctx), 40); } }],
    });
  };

  const finishCourse = () => {
    if (state.phase === 'done' || state.reps.length < 1) return;
    state.phase = 'done';
    const summary = E.finishTrainingSession(pet, trickId, state.reps);
    ctx.save();
    closeCourse();
    ctx.rerenderSoft();
    if (!summary || !summary.ok) { toast('The session could not be saved.', { kind: 'care' }); return; }
    if (summary.leveled.length) { sfx('levelup'); confetti(18); haptic('success'); } else { sfx('happy'); haptic('soft'); }
    openSummary(summary);
  };

  const nextRep = () => {
    if (state.phase !== 'repResult') return;
    if (state.reps.length >= REP_TOTAL) { finishCourse(); return; }
    startPlace();
  };

  actionsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-course-act]');
    if (!b) return;
    const act = b.dataset.courseAct;
    if (act === 'place') {
      if (state.phase !== 'place') return;
      placePetAt(MAT.x, MAT.y);
      tryPlace();
    } else if (act === 'cue') giveCue();
    else if (act === 'reward') giveReward();
    else if (act === 'next') nextRep();
    else if (act === 'finish') finishCourse();
  });

  const stagePointerDown = (e) => {
    if (state.phase !== 'place') return;
    if (!e.target.closest || !e.target.closest('#course-pet')) return;
    const sr = stageEl.getBoundingClientRect();
    if (!sr.width) return;
    const px = (e.clientX - sr.left) / sr.width;
    const py = (e.clientY - sr.top) / sr.height;
    drag = { dx: petPos.x - px, dy: petPos.y - py };
    petEl.classList.add('is-dragging');
    try { stageEl.setPointerCapture(e.pointerId); } catch (err) {}
    if (e.preventDefault) e.preventDefault();
  };
  const stagePointerMove = (e) => {
    if (!drag) return;
    const sr = stageEl.getBoundingClientRect();
    if (!sr.width) return;
    placePetAt((e.clientX - sr.left) / sr.width + drag.dx, (e.clientY - sr.top) / sr.height + drag.dy);
  };
  const stagePointerUp = (e) => {
    if (!drag) return;
    drag = null;
    petEl.classList.remove('is-dragging');
    try { stageEl.releasePointerCapture(e.pointerId); } catch (err) {}
    tryPlace();
  };
  stageEl.addEventListener('pointerdown', stagePointerDown);
  stageEl.addEventListener('pointermove', stagePointerMove);
  stageEl.addEventListener('pointerup', stagePointerUp);
  stageEl.addEventListener('pointercancel', stagePointerUp);

  host.querySelector('#course-x').addEventListener('click', () => {
    const reps = state.reps.slice();
    if (state.phase !== 'done' && reps.length > 0) {
      const summary = E.finishTrainingSession(pet, trickId, reps);
      ctx.save();
      closeCourse();
      ctx.rerenderSoft();
      if (summary && summary.ok) {
        toast(`Kept the practice from ${reps.length} rep${reps.length === 1 ? '' : 's'}.`, { kind: 'care' });
        if (summary.leveled.length) { sfx('levelup'); haptic('success'); confetti(12); }
      }
      openTrainSheet(ctx);
    } else {
      closeCourse();
      ctx.rerenderSoft();
      openTrainSheet(ctx);
    }
  });

  const step = (t) => {
    if (!document.body.contains(host)) return;
    if (state.phase === 'watch' && t >= state.tellUntil) {
      const order = ['settling', 'ready', 'restless'];
      const idx = order.indexOf(state.tell);
      setTell(order[(idx + 1) % order.length]);
    } else if (state.phase === 'response') {
      updateResponse(t);
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);

  courseCleanup = () => {
    cancelAnimationFrame(raf);
    if (document.body.contains(host)) host.remove();
    document.body.style.overflow = '';
  };

  showPet('content');
  placePetAt(0.16, 0.8);
  startPlace();
  courseTrap = trapFocus(host, {
    onEscape: () => host.querySelector('#course-x')?.click(),
    initial: actionsEl.querySelector('button') || host.querySelector('#course-x'),
  });
}

/* teach the pet its own name — a recognition round */
export function openNameGame(ctx) {
  const { pet, account } = ctx;
  const others = [account?.name, 'Biscuit', 'Poppy', 'Juniper', 'Mackerel', 'Tansy', 'Otis']
    .filter((n) => n && n.toLowerCase() !== pet.name.toLowerCase());
  const setName = [pet.name];
  while (setName.length < 4 && others.length) {
    setName.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  }
  setName.sort(() => Math.random() - 0.5);
  let tries = 0;
  openSheet({
    title: 'What is their name?',
    sub: 'Say it. Watch the ears. They are learning your voice as much as the word.',
    body: `<div class="teach-target" id="teach-word">${esc(pet.name)}</div>
      <div class="tiny faint center" style="margin-bottom:10px">Tap the word when you say it aloud</div>
      <div class="teach-options" id="teach-opts">
        ${setName.map((n) => `<button class="teach-opt" data-name="${esc(n)}">${esc(n)}</button>`).join('')}
      </div>
      <div class="tiny faint center" style="margin-top:12px" id="teach-fb" role="status" aria-live="polite" aria-atomic="true">Say it warmly. Twice is better than once.</div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-name]').forEach((b) => {
        b.addEventListener('click', () => {
          tries++;
          const right = b.dataset.name.toLowerCase() === pet.name.toLowerCase();
          b.classList.add(right ? 'is-right' : 'is-wrong');
          b.disabled = true;
          const fb = body.querySelector('#teach-fb');
          if (right) {
            sfx('right');
            haptic('light');
            E.markNameKnown(pet, 0.5);
            E.carePet(pet);
            ctx.save();
            if (fb) fb.textContent = pick(SPEECH.nameLearned);
            if ((pet.care.nameKnown || 0) >= 1) {
              confetti(10);
              sfx('levelup');
              haptic('success');
              body.querySelector('#teach-opts').innerHTML = `<div class="center" style="grid-column:1/-1;padding:12px">
                <div style="font-size:26px">\u2764\ufe0f</div>
                <div style="font-weight:700;margin-top:4px">${esc(pet.name)} knows their name.</div>
                <div class="tiny faint">Bond up. Head-turns every time now.</div></div>`;
            }
          } else {
            sfx('wrong');
            haptic('error');
            if (fb) fb.textContent = 'A tilt of the head. Not quite. Try again.';
          }
        });
      });
    },
  });
}

/* ---------------------------------------------------------------- ADOPTION */

export function storeScreen(ctx) {
  const { account } = ctx;
  const candidates = ctx.storeCandidates;
  const state = ctx.storeFilter || { kind: 'all', tier: 'all' };
  const filtered = candidates.filter((c) => (state.kind === 'all' || c.kind === state.kind) && (state.tier === 'all' || c.tier === state.tier));

  const html = `
  <div class="banner banner--note" style="margin-bottom:12px">${icon('info')}
    <div><b>Nothing here costs anything.</b> Every pet on this floor can be adopted. The rarer breeds are marked as such on the record only &mdash; there is no store, no price, no payment anywhere in Habitat Pets.</div>
  </div>

  <div class="row wrap" style="gap:6px;margin-bottom:12px" id="store-filters">
    <div class="seg" role="group" aria-label="Filter by kind">
      ${['all', 'dog', 'cat', 'monkey'].map((k) => `<button class="seg__btn ${state.kind === k ? 'is-on' : ''}" type="button" data-kind="${k}" aria-pressed="${state.kind === k}">${k === 'all' ? 'Everyone' : KINDS[k].plural}</button>`).join('')}
    </div>
    <div class="seg" role="group" aria-label="Filter by rarity">
      ${['all', 'free', 'paid'].map((t) => `<button class="seg__btn ${state.tier === t ? 'is-on' : ''}" type="button" data-tier="${t}" aria-pressed="${state.tier === t}">${t === 'all' ? 'All' : t === 'free' ? 'Open' : 'Rare'}</button>`).join('')}
    </div>
  </div>

  <div class="petgrid" id="store-grid">
    ${filtered.map((c) => candidateCard(c)).join('') || '<div class="empty"><p>Nothing matches that. Try another filter.</p></div>'}
  </div>`;

  return {
    title: 'Meet a pet',
    sub: 'Individuals, not listings. Look closely \u2014 they differ.',
    html,
    mount: (root) => {
      root.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => {
        const kind = b.dataset.kind;
        ctx.storeFilter = { ...(ctx.storeFilter || {}), kind };
        sfx('page'); ctx.rerender();
        document.querySelector(`#main [data-kind="${kind}"]`)?.focus();
      }));
      root.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => {
        const tier = b.dataset.tier;
        ctx.storeFilter = { ...(ctx.storeFilter || {}), tier };
        sfx('page'); ctx.rerender();
        document.querySelector(`#main [data-tier="${tier}"]`)?.focus();
      }));
      root.querySelectorAll('[data-cand]').forEach((b) => b.addEventListener('click', () => {
        const cand = candidates.find((c) => c.candidateId === b.dataset.cand);
        if (cand) openAdoptSheet(cand, ctx);
      }));
    },
  };
}

function candidateCard(c) {
  const breed = breedById(c.breedId);
  const p = PERSONALITIES[c.personality];
  return `<button class="petcard" data-cand="${esc(c.candidateId)}">
    <div class="petcard__av" style="background:${mix(breed.coat.base, '#f7ecd8', 0.86)}">${petHeadSVG(breed, { stageId: 'young' })}</div>
    <div class="grow">
      <div class="petcard__name">${esc(breed.name)}</div>
      <div class="petcard__meta">${esc(KINDS[c.kind].label)} \u00b7 ${esc(p.label)}${c.traits[0] ? ` \u00b7 ${esc(TRAITS[c.traits[0]].label)}` : ''}</div>
      <div class="row" style="gap:5px;margin-top:5px">${c.tier === 'paid' ? chip('Rare', 'sky') : chip('Open to all', 'sage')}</div>
    </div>
    ${icon('chev', 'listrow__chev')}
  </button>`;
}

function openAdoptSheet(cand, ctx) {
  const breed = breedById(cand.breedId);
  const p = PERSONALITIES[cand.personality];
  const stage = 'newborn';
  /* meeting an individual is worth pressing into the herbarium, even if they
     do not come home today */
  if (ctx.account && !S.hasEncounter(cand.breedId, { candidateId: cand.candidateId, how: 'met' }, ctx.account)) {
    const enc = E.makeEncounter({ breedId: cand.breedId, how: 'met', candidate: cand, others: ctx.pets });
    if (enc) S.recordEncounter(cand.breedId, enc, ctx.account);
  }
  openSheet({
    title: `Meet a ${breed.name}`,
    sub: `${esc(breed.blurb)}`,
    body: `
      <div class="stage" style="aspect-ratio:1/1;margin-bottom:14px">
        ${sceneSVG('garden', clockPhase(new Date()))}
        <div class="meet-pet">
          ${petSVG(breed, { stageId: stage, mood: 'happy', label: breed.name })}
        </div>
      </div>
      <dl class="kv" style="margin-bottom:14px">
        <dt>Kind</dt><dd>${esc(KINDS[cand.kind].label)}</dd>
        <dt>Breed</dt><dd>${esc(breed.name)}</dd>
        <dt>Personality</dt><dd>${esc(p.label)}</dd>
        <dt>Traits</dt><dd>${cand.traits.map((t) => esc(TRAITS[t]?.label || t)).join(', ') || '\u2014'}</dd>
        <dt>Tier</dt><dd>${cand.tier === 'paid' ? 'Rare breed' : 'Open to all'}</dd>
      </dl>
      <div class="banner banner--note" style="margin-bottom:12px">${icon('info')}<div>${esc(p.line)}</div></div>
      <div class="field">
        <label for="adopt-name">Give them a name</label>
        <input class="input input--title" id="adopt-name" maxlength="18" placeholder="Name" autocomplete="off" autocapitalize="words" value="">
      </div>
      <div class="tiny faint center" style="margin-top:8px">This pet has no parents on record. They start their line with you.</div>`,
    actions: [{ label: 'Not this one', onClick: () => false }],
    onMount: (body) => {
      const input = body.querySelector('#adopt-name');
      setTimeout(() => input?.focus(), 260);
      // replace the single action with a real adopt button
      const actions = document.querySelector('.modal__actions');
      if (actions) {
        actions.innerHTML = '';
        const b = el('<button class="btn btn--primary" type="button">Bring them home</button>');
        actions.appendChild(b);
        b.addEventListener('click', () => {
          const name = (input.value || '').trim();
          if (!name) { input.focus(); input.style.borderColor = 'var(--clay)'; return; }
          doAdopt(cand, name, ctx);
        });
      }
    },
  });
}

function doAdopt(cand, name, ctx) {
  const pet = E.candidateToPet(cand, { name, owner: { id: ctx.account.id, name: ctx.account.name } });
  const others = (ctx.pets || []).slice();
  ctx.addPet(pet);
  S.markMet(cand.breedId, ctx.account);
  const adoptedEncounter = E.makeEncounter({ breedId: pet.breed, how: 'adopted', pet, name, others });
  if (adoptedEncounter) S.recordEncounter(pet.breed, adoptedEncounter, ctx.account);
  closeSheet();
  sfx('ribbon');
  haptic('success');
  confetti(22);
  E.pushJournal(pet, 'home', `Came home for the first time and had a look round the room.`);
  ctx.selectPet(pet.id);
  ctx.go('home');

  /* bringing them home is the moment it becomes real: show the room they
     have just arrived in, and the three things that matter from here */
  const breed = breedById(cand.breedId);
  const quirkLine = pet.quirk ? `${name} ${pet.quirk}.` : `${name} has their own way of doing things.`;
  openSheet({
    title: `Welcome home, ${name}`,
    sub: quirkLine,
    body: `
      <div class="stage" style="aspect-ratio:400/260;margin-bottom:14px">
        ${sceneSVG(pet.home?.scene || 'home', phaseFor(pet), E.seasonState(pet).id)}
        <div style="position:absolute;left:50%;bottom:3%;width:44%;transform:translateX(-50%)">
          ${petSVG(breed, { stageId: pet.stage, mood: 'happy', label: name })}
        </div>
      </div>
      <div class="stack" style="gap:8px">
        <div class="listrow" style="pointer-events:none">
          <div class="listrow__ic">${icon('clock')}</div>
          <div class="grow"><div class="listrow__t">Needs drift on the real clock</div><div class="listrow__s">Feed, water and rest when the meters fall. Nothing ever dies, and nothing is ever lost.</div></div>
        </div>
        <div class="listrow" style="pointer-events:none">
          <div class="listrow__ic">${icon('heart')}</div>
          <div class="grow"><div class="listrow__t">They remember you</div><div class="listrow__s">Pet them, lie down together, walk them, play and train. They will learn you specifically.</div></div>
        </div>
        <div class="listrow" style="pointer-events:none">
          <div class="listrow__ic">${icon('sparkle')}</div>
          <div class="grow"><div class="listrow__t">They grow on real time</div><div class="listrow__s">Newborn, young, adult. They choose their own mannerisms while you watch.</div></div>
        </div>
      </div>`,
    actions: [{ label: 'Settle in', variant: 'primary' }],
  });
  ctx.rerenderSoft();
}

/* ---------------------------------------------------------------- CONTESTS */

export function contestsScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to enter a contest');
  const season = E.seasonState(pet);
  const classes = E.contestClassesForSeason(season.id).map((c) => {
    const rp = E.rankProgress(pet, c.id);
    const state = pet.contest[c.id] || { wins: 0 };
    return `<button class="classcard" data-class="${c.id}">
      <div class="classcard__ic" style="background:${mix(c.tint, '#ffffff', 0.78)};color:${c.tint}">${icon(c.icon)}</div>
      <div class="grow">
        <div class="row row--between">
          <div class="classcard__rank">${esc(rp.rank)}</div>
          <div class="tiny faint">${state.wins} win${state.wins === 1 ? '' : 's'}</div>
        </div>
        <div class="tiny faint">${esc(c.name)} \u00b7 ${esc(c.blurb)}</div>
        ${c.season ? `<div style="margin-top:5px">${chip('This season only', 'sun')}</div>` : ''}
        <div class="progressdots">${RANKS.map((_, i) => `<i class="${i <= rp.rankIndex ? 'on' : ''}"></i>`).join('')}</div>
        <div class="tiny faint" style="margin-top:5px">${rp.atMax ? 'Highest level reached' : `${rp.have} of ${rp.need} qualifying finishes to move up`}</div>
      </div>
      ${icon('chev', 'listrow__chev')}
    </button>`;
  }).join('');

  const ribbons = (pet.ribbons || []).slice(0, 14);

  return {
    title: 'Contests',
    sub: `${pet.name} \u00b7 ${E.rankProgress(pet, 'obedience').rank} in Obedience`,
    html: `
      <div class="tiny faint" style="margin-bottom:10px">Judges look at preparation, not luck. Feed, rest and brush first \u2014 a tired or scruffy pet places honestly lower. Promotion takes ${E.rankProgress(pet, 'obedience').need} qualifying finishes at your level, not one lucky afternoon.</div>
      <div class="stack">${classes}</div>
      ${ribbons.length ? `<div class="section-title">Ribbons <small>${pet.ribbons.length} total</small></div>
      <div class="stack">${ribbons.map(ribbonRow).join('')}</div>` : `<div class="section-title">Ribbons</div><div class="empty"><div class="empty__ic">${icon('medal')}</div><p>No ribbons yet. Place in the top three to earn one.</p></div>`}
    `,
    mount: (root) => {
      root.querySelectorAll('[data-class]').forEach((b) => b.addEventListener('click', () => openContestRun(b.dataset.class, ctx)));
    },
  };
}

function ribbonRow(r) {
  const cls = E.contestClassById(r.class) || CONTEST_CLASSES[0];
  const colors = ['#c9a227', '#9aa3a9', '#b1743f'];
  const col = colors[Math.min(2, r.place - 1)] || '#9aa3a9';
  return `<div class="ribbon">
    <svg class="ribbon__medal" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M11 2h7.4l-2.6 15.4H8.8Z" fill="${cls.tint}"/>
      <path d="M21.6 2H29l2.2 15.4h-7Z" fill="${mix(cls.tint, '#3a3228', 0.28)}"/>
      <path d="M12.6 2h4.6l-2.4 13.6h-4.4Z" fill="#fffaf1" opacity="0.28"/>
      <path d="M23.2 2h3.2l1.6 13.6h-3Z" fill="#fffaf1" opacity="0.18"/>
      <circle cx="20" cy="26.4" r="12" fill="${mix(col, '#3a3228', 0.42)}"/>
      <circle cx="20" cy="25.4" r="11.2" fill="${col}"/>
      <circle cx="20" cy="25.4" r="8.9" fill="${mix(col, '#fffaf1', 0.55)}"/>
      <circle cx="20" cy="25.4" r="7.2" fill="${col}"/>
      <path d="M11.6 23.4a8.9 8.9 0 0 1 6-6.4" stroke="#ffffff" stroke-width="1.4" opacity="0.5" fill="none" stroke-linecap="round"/>
      <g fill="#fffaf1" opacity="0.75">
        <circle cx="20" cy="16.6" r="0.9"/><circle cx="28.2" cy="25.4" r="0.9"/>
        <circle cx="20" cy="34.2" r="0.9"/><circle cx="11.8" cy="25.4" r="0.9"/>
      </g>
      <text x="20" y="29.4" text-anchor="middle" font-size="11" font-weight="700" fill="#fffaf1" font-family="Georgia, serif">${r.place}</text>
    </svg>
    <div>
      <div class="ribbon__t">${esc(r.className)} \u2014 ${ordSuffix(r.place)}</div>
      <div class="ribbon__s">${esc(r.rank)} class \u00b7 score ${r.score} \u00b7 ${fmtDate(r.at)}</div>
    </div>
  </div>`;
}

function openContestRun(classId, ctx) {
  const { pet } = ctx;
  const cls = E.contestClassById(classId);
  if (!cls) return;
  const score = E.petContestScore(pet, classId);
  const n = pet.care.needs;
  const readiness = Math.round((n.energy * 0.3 + n.cleanliness * 0.2 + n.happiness * 0.3 + n.hunger * 0.1 + n.thirst * 0.1));
  const rp = E.rankProgress(pet, classId);
  const criteria = E.contestCriteriaFor(classId) || [];
  openSheet({
    title: `${cls.name}`,
    sub: `Entering ${esc(pet.name)} at ${rp.rank} level.`,
    body: `
      <div class="row row--between" style="margin-bottom:12px">
        <div>
          <div class="tiny faint">Estimated form</div>
          <div style="font-family:var(--font-display);font-size:26px">${score}<span class="tiny faint"> / 100</span></div>
        </div>
        <div style="text-align:right">
          <div class="tiny faint">Readiness</div>
          <div style="font-weight:700;font-size:18px">${readiness}%</div>
        </div>
      </div>
      <div class="tiny faint" style="margin-bottom:6px">The judge will score four things</div>
      <div class="stack" style="gap:6px;margin-bottom:12px">
        ${criteria.map((c) => `<div class="row row--between" style="font-size:13px">
          <span>${esc(c.label)} <span class="faint">\u00b7 ${esc(c.how)}</span></span>
          <span class="mono faint">${c.max}</span>
        </div>`).join('')}
      </div>
      ${readiness < 55 ? `<div class="banner banner--note" style="margin-bottom:12px">${icon('warn')}<div>Low readiness. A hungry, tired or dirty pet does not perform. This is not a penalty for its own sake \u2014 it is the same pet, just not at their best today.</div></div>` : ''}
      <div class="tiny faint">Promotion needs ${rp.need} qualifying finishes at this level \u2014 top three with ${rp.par}+ points. You have ${rp.have}.</div>`,
    actions: [
      { label: 'Not yet' },
      { label: 'Enter the ring', variant: 'sage', onClick: () => { runContestNow(classId, ctx); return false; } },
    ],
  });
}

/* The routine plays out criterion by criterion, the judge saying something
   specific about each, then the result explains exactly why it placed. */
function runContestNow(classId, ctx) {
  const { pet } = ctx;
  const result = E.runContest(pet, classId);
  ctx.save();
  const rows = result.routine.rows;
  let timer = null;
  let revealed = 0;

  openSheet({
    title: result.className,
    sub: `${esc(pet.name)} \u00b7 ${esc(result.rankBefore)} class \u00b7 the judge is watching`,
    body: `
      <div class="judge-card" id="judge-rows" aria-live="polite" aria-atomic="false">
        ${rows.map((r, i) => `<div class="judge-row is-pending" data-row="${i}">
          <div class="judge-row__head">
            <span class="judge-row__label">${esc(r.label)}</span>
            <span class="judge-row__pts" data-pts="${i}">\u2014</span>
          </div>
          <div class="judge-row__bar"><i data-bar="${i}" style="width:0%"></i></div>
          <div class="judge-row__line" data-line="${i}"></div>
        </div>`).join('')}
      </div>
      <div class="judge-total" id="judge-total"><span>Running total</span><b>0 / ${result.routine.max}</b></div>
      <div id="contest-result"></div>`,
    actions: [{ label: 'Skip to the result' }],
    onMount: (body, sheet) => {
      const actions = sheet.querySelector('.modal__actions');
      if (actions) {
        actions.innerHTML = '';
        const skip = el('<button class="btn btn--ghost btn--block" type="button">Skip to the result</button>');
        skip.addEventListener('click', () => {
          if (timer) clearTimeout(timer);
          for (let i = 0; i < rows.length; i++) revealJudgeRow(body, rows, i);
          revealed = rows.length;
          setRunningTotal(body, rows, revealed, result.routine.max);
          showContestResult(body, sheet, result, pet, classId, ctx);
        });
        actions.appendChild(skip);
      }
      const step = (i) => {
        if (!document.body.contains(body)) return;
        if (i >= rows.length) { showContestResult(body, sheet, result, pet, classId, ctx); return; }
        revealJudgeRow(body, rows, i);
        revealed = i + 1;
        setRunningTotal(body, rows, revealed, result.routine.max);
        timer = setTimeout(() => step(i + 1), 900);
      };
      step(0);
    },
  });
  ctx.rerenderSoft();
}

function revealJudgeRow(body, rows, i) {
  const r = rows[i];
  const row = body.querySelector(`[data-row="${i}"]`);
  if (!row) return;
  row.classList.remove('is-pending');
  row.classList.add('is-revealed', `is-${r.band}`);
  const pts = row.querySelector(`[data-pts="${i}"]`);
  if (pts) pts.textContent = `${r.points}/${r.max}`;
  const bar = row.querySelector(`[data-bar="${i}"]`);
  if (bar) bar.style.width = `${(r.points / r.max) * 100}%`;
  const line = row.querySelector(`[data-line="${i}"]`);
  if (line) line.textContent = r.line;
  sfx(r.band === 'great' || r.band === 'good' ? 'right' : 'tap');
}

function setRunningTotal(body, rows, count, max) {
  const total = rows.slice(0, count).reduce((a, r) => a + r.points, 0);
  const t = body.querySelector('#judge-total b');
  if (t) t.textContent = `${total} / ${max}`;
}

function showContestResult(body, sheet, result, pet, classId, ctx) {
  const winner = result.place === 1;
  if (winner) { sfx('ribbon'); haptic('success'); confetti(26); } else if (result.place <= 3) { sfx('levelup'); haptic('medium'); } else { sfx('care'); haptic('soft'); }
  if (result.promoted) setTimeout(() => { sfx('levelup'); haptic('success'); confetti(18); }, 500);

  const placeWord = ordSuffix(result.place);
  const best = result.best;
  const worst = result.worst;
  const why = winner
    ? `Won on ${esc(best.label.toLowerCase())} (${best.points}/${best.max})${(worst.band === 'mixed' || worst.band === 'poor') ? `, even with ${esc(worst.label.toLowerCase())} at only ${worst.points}/${worst.max}.` : ', with nothing the judge could fault.'}`
    : `${placeWord} with ${result.score} points \u2014 ${result.gap} short of ${ordSuffix(result.place - 1)}. ${esc(best.label)} was the strongest part (${best.points}/${best.max}); ${esc(worst.label.toLowerCase())} cost the most (${worst.points}/${worst.max}).`;
  const rpAfter = E.rankProgress(pet, classId);

  const html = `
    <div class="contest-verdict">
      <div class="contest-verdict__place">${placeWord} place</div>
      <div class="tiny faint">${result.score} of 100 \u00b7 +${result.xpGain} experience</div>
    </div>
    ${result.promoted ? `<div class="banner banner--note" style="margin-bottom:10px">${icon('sparkle')}<div><b>Promoted to ${esc(result.rankAfter)}.</b> The field will be harder from here.</div></div>` : ''}
    <div class="banner banner--note" style="margin-bottom:12px">${icon('info')}<div>${esc(result.verdict)}</div></div>
    <div class="card pad" style="margin-bottom:12px">
      <div style="font-weight:700;font-size:13.5px;margin-bottom:6px">Why it went that way</div>
      <div class="tiny" style="line-height:1.6">${why}</div>
      <div class="divider"></div>
      <div class="row row--between tiny" style="margin-bottom:4px"><span class="faint">Strongest</span><span>${esc(best.label)} (${best.points}/${best.max})</span></div>
      <div class="row row--between tiny"><span class="faint">Cost the most</span><span>${esc(worst.label)} (${worst.points}/${worst.max})</span></div>
    </div>
    <div class="card pad" style="margin-bottom:12px">
      <div class="row row--between" style="margin-bottom:6px">
        <div style="font-weight:700;font-size:13.5px">Promotion</div>
        <div class="tiny faint">${rpAfter.atMax ? 'Highest level' : `${rpAfter.have} of ${rpAfter.need} qualifying finishes`}</div>
      </div>
      <div class="meter__track" style="height:6px"><div class="meter__fill" style="width:${rpAfter.pct}%;background:var(--sage)"></div></div>
      <div class="tiny faint" style="margin-top:6px">${result.promoted ? `Moved up to ${esc(rpAfter.rank)}.` : (result.qualified ? 'This finish counts toward promotion.' : `Does not count: it needs a top-three place and ${result.par}+ points.`)}</div>
    </div>
    <div class="tiny faint" style="margin-bottom:6px">Field</div>
    <div class="stack" style="gap:4px">${result.field.map((s, i) => `
      <div class="row row--between" style="font-size:13px;${i === result.place - 1 ? 'font-weight:700' : ''}">
        <span>${ordSuffix(i + 1)}${i === result.place - 1 ? ` \u2014 ${esc(pet.name)}` : ''}</span>
        <span class="mono faint">${s}</span>
      </div>`).join('')}</div>
    <div class="tiny faint" style="margin-top:12px">${esc(winner ? pick(SPEECH.contestWin) : pick(SPEECH.contestLose))}</div>`;

  const host = body.querySelector('#contest-result');
  if (host) host.innerHTML = html;

  const actions = sheet.querySelector('.modal__actions');
  if (actions) {
    actions.innerHTML = '';
    const done = el('<button class="btn btn--primary btn--block" type="button">Done</button>');
    done.addEventListener('click', () => { closeSheet(); ctx.rerenderSoft(); });
    actions.appendChild(done);
    try { done.focus({ preventScroll: true }); } catch (e) {}
  }
  ctx.rerenderSoft();
}

/* ---------------------------------------------------------------- ADVENTURES */

export function adventuresScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to send on an adventure');
  const phase = phaseFor(pet);
  const moment = pet.adventure ? E.adventureMoment(pet) : null;
  const busy = !!pet.adventure;
  const spotNow = pet.adventure ? ADVENTURE_SPOTS.find((s) => s.id === pet.adventure.spotId) : null;
  const season = E.seasonState(pet);

  let momentBlock = '';
  if (pet.adventure && moment) {
    const picks = Array.isArray(pet.adventure.picks) ? pet.adventure.picks : [];
    const earlier = picks.map((p) => {
      const def = (ADVENTURE_MOMENTS[pet.adventure.spotId] || []).find((m) => m.id === p.momentId);
      const ch = def ? def.choices.find((c) => c.id === p.choiceId) : null;
      return ch ? ch.label : null;
    }).filter(Boolean);
    momentBlock = `<div class="card pad advmoment-card" style="margin-bottom:14px" id="adv-moment">
      <div class="advcard__art" style="border-radius:var(--r-md);overflow:hidden;height:110px;margin-bottom:12px">${spotArt(pet.adventure.spotId, phase)}</div>
      <div class="row row--between" style="margin-bottom:8px">
        <span class="chip">${esc(spotNow ? spotNow.name : 'Out there')}</span>
        <span class="chip chip--sky">Moment ${moment.index + 1} of ${moment.total}</span>
      </div>
      <div class="advmoment__note">${esc(moment.text)}</div>
      <div class="tiny faint" style="margin:8px 0 10px">${esc(pet.name)} is waiting for your word.</div>
      ${moment.choices.length ? `<div class="stack">
        ${moment.choices.map((c) => `<button class="listrow" data-choice="${esc(c.id)}">
          <div class="listrow__ic">${icon('paw')}</div>
          <div class="grow"><div class="listrow__t">${esc(c.label)}</div></div>
          ${icon('chev', 'listrow__chev')}
        </button>`).join('')}
      </div>` : ''}
      ${earlier.length ? `<div class="tiny faint" style="margin-top:10px;line-height:1.55">So far you told them: ${earlier.map((l) => esc(l)).join(' \u2192 ')}.</div>` : ''}
    </div>`;
  }

  const html = `
  ${momentBlock}
  <div class="tiny faint" style="margin-bottom:10px">Trips are a handful of little moments, not a timer. Send them out, then answer what comes back: your choices shape what they bring home and the story you read after.</div>
  <div class="stack">
    ${ADVENTURE_SPOTS.map((s) => `
      <div class="advcard">
        <div class="advcard__art">${spotArt(s.id, phase)}</div>
        <div class="advcard__top">
          <div class="row row--between">
            <div class="advcard__title">${esc(s.name)}</div>
            <span class="chip">${E.ADVENTURE_MOMENT_COUNT} moments</span>
          </div>
          <div class="advcard__desc">${esc(s.blurb)}</div>
          ${E.seasonalAdventureFind(s.id, season.id) ? `<div class="tiny faint" style="margin-top:6px">This season: ${esc(E.seasonalAdventureFind(s.id, season.id))}</div>` : ''}
          <button class="btn btn--block ${busy ? '' : 'btn--primary'}" style="margin-top:10px" data-spot="${s.id}" ${busy ? 'disabled' : ''}>
            ${busy ? 'Already out' : 'Send them out'}
          </button>
        </div>
      </div>`).join('')}
  </div>
  ${(pet.adventureLog || []).length ? `<div class="section-title">Where they have been</div>
    <div class="stack">${pet.adventureLog.slice(0, 6).map((a) => `<div class="card pad">
      <div class="row row--between"><div style="font-weight:650;font-size:14px">${esc(a.spot)}</div><div class="tiny faint">${timeAgo(a.at)}</div></div>
      <div class="tiny" style="margin-top:5px;line-height:1.55">${esc(a.story)}</div>
      ${(a.path || []).length ? `<div class="tiny faint" style="margin-top:6px;line-height:1.5">Your calls: ${a.path.map((p) => esc(p.choice)).join(' \u2192 ')}</div>` : ''}
      <div class="row wrap" style="gap:5px;margin-top:8px">${(a.finds || []).length ? a.finds.map((f) => chip(f, 'sun')).join('') : chip('a good mood', 'sage')}</div>
    </div>`).join('')}</div>` : ''}
  `;

  return {
    title: 'Adventures',
    sub: 'Little moments, your calls, a story you helped write',
    html,
    mount: (root) => {
      root.querySelectorAll('[data-spot]').forEach((b) => b.addEventListener('click', () => {
        const res = E.sendAdventure(pet, b.dataset.spot);
        if (!res) return;
        ctx.save();
        sfx('page');
        haptic('light');
        petNotice(pet, res.petLine, { mood: 'adventure' });
        toast(`${esc(pet.name)} is out. A first note has already come back.`, { kind: 'adventure' });
        ctx.rerender();
      }));
      root.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => chooseAdventure(b.dataset.choice, ctx)));
    },
  };
}

function chooseAdventure(choiceId, ctx) {
  const { pet } = ctx;
  const res = E.respondToAdventure(pet, choiceId);
  if (!res) return;
  ctx.save();
  if (!res.done) {
    sfx('page');
    haptic('light');
    toast(`<b>${esc(pet.name)}</b> \u2014 ${esc(res.reply)}`, { kind: 'adventure', ms: 4200 });
    ctx.rerender();
    return;
  }
  sfx('ribbon');
  haptic('success');
  ctx.rerender();
  openAdventureReport(ctx, res.report);
}

function openAdventureReport(ctx, report) {
  const { pet } = ctx;
  if (!report) return;
  const finds = report.finds || [];
  const path = report.path || [];
  openSheet({
    title: `Back from ${report.spot.name}`,
    sub: `${pet.name} \u00b7 you helped write this one`,
    body: `
      <div class="advcard__art" style="border-radius:var(--r-md);overflow:hidden;height:110px;margin-bottom:12px">${spotArt(report.spot.id, phaseFor(pet))}</div>
      <div class="tiny" style="line-height:1.62">${esc(report.story)}</div>
      <div class="section-title" style="margin:16px 2px 8px">Your part in it</div>
      <div class="advpath">
        ${path.map((p) => `<div class="advpath__step">
          <div class="tiny faint">${esc(p.moment)}</div>
          <div class="advpath__choice">You chose: ${esc(p.choice)}</div>
          <div class="tiny" style="line-height:1.5">${esc(p.reply)}</div>
        </div>`).join('')}
      </div>
      <div class="section-title" style="margin:16px 2px 8px">Brought back</div>
      <div class="row wrap" style="gap:6px">${finds.length ? finds.map((f) => chip(f, 'sun')).join('') : chip('nothing but a good mood', 'sage')}</div>
      <div class="tiny faint" style="margin-top:16px">${esc(report.petLine || '')}</div>`,
  });
}

/* ---------------------------------------------------------------- WALK */

function walkSceneSVG(phase) {
  const night = phase === 'night';
  const dusk = phase === 'dusk';
  const dawn = phase === 'dawn';
  const skyTop = night ? '#2c3c55' : dusk ? '#e8b7a0' : dawn ? '#f6d9c0' : '#cfe3ec';
  const skyBot = night ? '#4a5a72' : dusk ? '#f3d8b8' : dawn ? '#f9ead6' : '#e9eddb';
  const wall = night ? '#3b4058' : dusk ? '#b58b7a' : dawn ? '#c9b8a4' : '#e6d8be';
  const roof = night ? '#2a2f44' : dusk ? '#8a5f52' : '#a3764a';
  const grass = night ? '#3d5a44' : '#9fbe7c';
  const winCol = night ? '#f5d98a' : dusk ? '#ffe0a8' : '#cfe3ec';
  let stars = '';
  if (night) {
    for (let i = 0; i < 18; i++) {
      stars += `<circle cx="${(i * 67 + 23) % 400}" cy="${(i * 29 + 11) % 96}" r="1.4" fill="#fdf8e8" opacity="0.7"/>`;
    }
  }
  const sun = night
    ? `<circle cx="336" cy="42" r="16" fill="#f2ecd8" opacity="0.92"/><circle cx="329" cy="37" r="15" fill="${skyTop}"/>`
    : `<circle cx="336" cy="${dusk ? 150 : 52}" r="18" fill="${dusk ? '#e08f5c' : '#f7d98a'}" opacity="0.85"/>`;
  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="walkSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/>
      </linearGradient>
      <linearGradient id="walkRoad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${night ? '#565868' : '#d6ccb4'}"/><stop offset="100%" stop-color="${night ? '#3c3d4a' : '#b9ae94'}"/>
      </linearGradient>
      <radialGradient id="walkSun" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${night ? '#cfe0f2' : dusk ? '#ffcf9c' : '#fff0c6'}" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="${night ? '#cfe0f2' : '#fff0c6'}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="400" height="240" fill="url(#walkSky)"/>
    ${stars}
    <circle cx="336" cy="${night ? 42 : dusk ? 150 : 52}" r="62" fill="url(#walkSun)"/>
    ${sun}
    <!-- the street: four houses, warm windows, a bit of trim -->
    <g>
      <!-- house one -->
      <rect x="0" y="112" width="70" height="70" fill="${wall}"/>
      <g stroke="${night ? '#33384a' : 'rgba(90,70,44,0.18)'}" stroke-width="1">
        <path d="M0 126h70M0 144h70M0 162h70"/>
      </g>
      <path d="M-6 112 35 84 76 112Z" fill="${roof}"/>
      <path d="M-6 112 35 84 76 112" stroke="${night ? '#202536' : '#7d5732'}" stroke-width="2" fill="none"/>
      <path d="M4 104 35 84 66 104Z" fill="#ffffff" opacity="0.08"/>
      <rect x="52" y="86" width="10" height="18" fill="${roof}"/>
      <path d="M56 86 q -4 -8 2 -11 q 6 -3 1 -8" stroke="${night ? '#8f96a8' : '#e8e2d4'}" stroke-width="2.4" fill="none" opacity="0.7"/>
      <rect x="16" y="128" width="18" height="20" rx="2" fill="${winCol}" opacity="0.9"/>
      <path d="M25 128v20M16 138h18" stroke="${night ? '#3b4058' : '#a3764a'}" stroke-width="1.6"/>
      <rect x="18" y="130" width="6" height="7" fill="#ffffff" opacity="0.32"/>
      <rect x="44" y="140" width="16" height="32" rx="2" fill="${night ? '#2c3044' : '#8b6242'}"/>
      <circle cx="56" cy="158" r="1.6" fill="${night ? '#ffe6a8' : '#f0d9a8'}"/>
      <!-- house two -->
      <rect x="74" y="126" width="84" height="56" fill="${wall}"/>
      <g stroke="${night ? '#33384a' : 'rgba(90,70,44,0.18)'}" stroke-width="1">
        <path d="M74 140h84M74 156h84M74 172h84"/>
      </g>
      <path d="M68 126 116 96 164 126Z" fill="${roof}"/>
      <path d="M68 126 116 96 164 126" stroke="${night ? '#202536' : '#7d5732'}" stroke-width="2" fill="none"/>
      <rect x="92" y="140" width="16" height="16" rx="2" fill="${winCol}" opacity="0.9"/>
      <path d="M100 140v16M92 148h16" stroke="${night ? '#3b4058' : '#a3764a'}" stroke-width="1.4"/>
      <rect x="120" y="140" width="16" height="16" rx="2" fill="${winCol}" opacity="0.9"/>
      <path d="M128 140v16M120 148h16" stroke="${night ? '#3b4058' : '#a3764a'}" stroke-width="1.4"/>
      <rect x="134" y="158" width="18" height="24" rx="2" fill="${night ? '#2c3044' : '#8b6242'}"/>
      <!-- house three -->
      <rect x="176" y="118" width="78" height="64" fill="${wall}"/>
      <g stroke="${night ? '#33384a' : 'rgba(90,70,44,0.18)'}" stroke-width="1">
        <path d="M176 134h78M176 150h78M176 166h78"/>
      </g>
      <path d="M170 118 215 88 260 118Z" fill="${roof}"/>
      <path d="M170 118 215 88 260 118" stroke="${night ? '#202536' : '#7d5732'}" stroke-width="2" fill="none"/>
      <path d="M182 111 215 88 248 111Z" fill="#ffffff" opacity="0.07"/>
      <rect x="196" y="134" width="18" height="20" rx="2" fill="${winCol}" opacity="0.9"/>
      <path d="M205 134v20M196 144h18" stroke="${night ? '#3b4058' : '#a3764a'}" stroke-width="1.6"/>
      <rect x="198" y="136" width="5" height="6" fill="#ffffff" opacity="0.3"/>
      <rect x="238" y="150" width="12" height="32" rx="2" fill="${night ? '#2c3044' : '#8b6242'}"/>
      <!-- house four -->
      <rect x="268" y="130" width="90" height="52" fill="${wall}"/>
      <g stroke="${night ? '#33384a' : 'rgba(90,70,44,0.18)'}" stroke-width="1">
        <path d="M268 144h90M268 160h90M268 176h90"/>
      </g>
      <path d="M262 130 313 100 364 130Z" fill="${roof}"/>
      <path d="M262 130 313 100 364 130" stroke="${night ? '#202536' : '#7d5732'}" stroke-width="2" fill="none"/>
      <rect x="290" y="144" width="16" height="16" rx="2" fill="${winCol}" opacity="0.9"/>
      <path d="M298 144v16M290 152h16" stroke="${night ? '#3b4058' : '#a3764a'}" stroke-width="1.4"/>
      <rect x="322" y="144" width="16" height="16" rx="2" fill="${winCol}" opacity="0.9"/>
      <path d="M330 144v16M322 152h16" stroke="${night ? '#3b4058' : '#a3764a'}" stroke-width="1.4"/>
      <rect x="300" y="164" width="16" height="18" rx="2" fill="${night ? '#2c3044' : '#8b6242'}"/>
      <!-- bunting strung between the roofs -->
      <path d="M40 96 q 40 12 78 0 q 42 12 82 0 q 44 10 86 0" stroke="${night ? '#8f96a8' : '#c9bda6'}" stroke-width="1.4" fill="none" opacity="0.7"/>
      <g>
        <path d="M74 103 l 6 10 l 6 -10 Z" fill="${night ? '#6a6f86' : '#d98a92'}" opacity="0.9"/>
        <path d="M126 104 l 6 10 l 6 -10 Z" fill="${night ? '#6a6f86' : '#e8b04b'}" opacity="0.9"/>
        <path d="M196 101 l 6 10 l 6 -10 Z" fill="${night ? '#6a6f86' : '#8b7bb8'}" opacity="0.9"/>
        <path d="M262 103 l 6 10 l 6 -10 Z" fill="${night ? '#6a6f86' : '#7fa9c4'}" opacity="0.9"/>
      </g>
      <!-- trees -->
      <path d="M54 122v-22" stroke="${night ? '#4a3b2e' : '#8a6a4a'}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="54" cy="92" r="18" fill="${grass}"/>
      <circle cx="44" cy="98" r="11" fill="${grass}" opacity="0.85"/>
      <circle cx="47" cy="86" r="7" fill="${night ? '#4a6a52' : '#b6d294'}" opacity="0.5"/>
      <path d="M376 138v-24" stroke="${night ? '#4a3b2e' : '#8a6a4a'}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="376" cy="106" r="20" fill="${grass}"/>
      <circle cx="366" cy="112" r="12" fill="${grass}" opacity="0.85"/>
      <circle cx="372" cy="98" r="8" fill="${night ? '#4a6a52' : '#b6d294'}" opacity="0.45"/>
      <!-- hedges at the base of the houses -->
      <g fill="${grass}">
        <circle cx="12" cy="181" r="7"/><circle cx="22" cy="182" r="6"/><circle cx="32" cy="181" r="7"/>
        <circle cx="86" cy="181" r="6"/><circle cx="96" cy="182" r="7"/><circle cx="106" cy="181" r="6"/>
        <circle cx="186" cy="181" r="6"/><circle cx="196" cy="182" r="7"/>
        <circle cx="278" cy="181" r="6"/><circle cx="288" cy="182" r="7"/>
      </g>
    </g>
    <!-- verge, curb and pavement -->
    <rect y="168" width="400" height="16" fill="${grass}"/>
    <rect y="182" width="400" height="4" fill="${night ? '#5a5c6c' : '#ded4bc'}"/>
    <rect y="186" width="400" height="54" fill="url(#walkRoad)"/>
    <path d="M0 186h400" stroke="${night ? '#2f3040' : '#b3a98f'}" stroke-width="2"/>
    <g stroke="${night ? '#414254' : '#a99e84'}" stroke-width="1" opacity="0.6">
      <path d="M0 200h400M0 216h400"/>
      <path d="M46 186v54M140 186v54M232 186v54M326 186v54"/>
    </g>
    <path d="M0 238h400" stroke="${night ? '#2b2c38' : '#a3987e'}" stroke-width="3" opacity="0.6"/>
    <!-- the path the two of you trace together -->
    <path d="M24 222 H376" stroke="${night ? '#f2ecd8' : '#fffaf1'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 12" opacity="0.85"/>
    <!-- lamp post -->
    <g>
      <path d="M380 186v-54" stroke="${night ? '#5a5d72' : '#6f6a5c'}" stroke-width="5" stroke-linecap="round"/>
      <path d="M368 132h24l-4 -10h-16Z" fill="${night ? '#ffe6a8' : '#9aa3a9'}" opacity="0.9"/>
      <ellipse cx="380" cy="186" rx="10" ry="3" fill="${night ? '#2b2c38' : '#a3987e'}"/>
      ${night ? `<circle cx="380" cy="136" r="30" fill="url(#walkSun)" opacity="0.5"/>` : ''}
    </g>
  </svg>`;
}

export function openWalk(ctx) {
  const { pet } = ctx;
  if (!pet) return;
  openSheet({
    title: `Walk with ${pet.name}`,
    sub: pet.care.needs.energy < 25 ? 'They are tired. A short one is still a walk.' : 'Pick a way round. You walk it together, right now.',
    body: `<div class="stack">${WALK_ROUTES.map((r) => `<button class="listrow" data-route="${r.id}">
      <div class="listrow__ic">${icon('walk')}</div>
      <div class="grow"><div class="listrow__t">${esc(r.name)}</div><div class="listrow__s">${esc(r.blurb)} \u00b7 about ${r.minutes} min</div></div>
      ${icon('chev', 'listrow__chev')}
    </button>`).join('')}</div>
    <div class="tiny faint" style="margin-top:12px;line-height:1.6">A walk is hands-on: slide a finger along the path (or use the left and right arrow keys) and ${esc(pet.name)} walks with it. There is no timer and no penalty if you stop early.</div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-route]').forEach((b) => b.addEventListener('click', () => {
        const route = WALK_ROUTES.find((r) => r.id === b.dataset.route);
        if (!route) return;
        sfx('walk');
        haptic('light');
        closeSheet();
        startWalk(ctx, route);
      }));
    },
  });
}

let walkCleanup = null;

function closeWalk() {
  if (walkCleanup) {
    try { walkCleanup(); } catch (e) {}
    walkCleanup = null;
  }
}

function startWalk(ctx, route) {
  const { pet } = ctx;
  if (!pet) return;
  closeWalk();
  const phase = phaseFor(pet);
  const breed = breedById(pet.breed);
  const host = el(`<div class="walk-host" id="walk-host" role="dialog" aria-modal="true" aria-label="Walking with ${esc(pet.name)}" tabindex="-1">
    <div class="walk-top">
      <button class="btn btn--icon btn--ghost btn--sm" id="walk-x" type="button" aria-label="Leave the walk">${icon('x')}</button>
      <div class="grow">
        <div class="walk-title">Walking with ${esc(pet.name)}</div>
        <div class="walk-sub">${esc(route.name)} \u00b7 ${esc(route.blurb)}</div>
      </div>
    </div>
    <div class="walk-stage" id="walk-stage" tabindex="0" role="group" aria-label="Walk path. Drag along the path, or use the left and right arrow keys to walk with ${esc(pet.name)}.">
      ${walkSceneSVG(phase)}
      <div class="walk-pet" id="walk-pet" aria-hidden="true">${petSVG(breed, {
        stageId: pet.stage, mood: 'happy',
        accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null,
        label: pet.name,
      })}</div>
      <div class="walk-say" id="walk-say" role="status" aria-live="polite" aria-atomic="true"></div>
      <div class="walk-touch" id="walk-touch" hidden aria-hidden="true"></div>
    </div>
    <div class="walk-panel">
      <div class="row row--between tiny faint" style="margin-bottom:6px"><span id="walk-pct">0%</span><span>${esc(route.name)}</span></div>
      <div class="meter__track" role="progressbar" aria-label="Walk progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style="height:8px"><div class="meter__fill" id="walk-fill" style="width:0%;background:var(--sage)"></div></div>
      <div class="walk-tip" id="walk-tip">Slide a finger along the path (or use the left and right arrow keys) and ${esc(pet.name)} will walk with it.</div>
      <div class="walk-finds" id="walk-finds"></div>
      <button class="btn btn--primary btn--block" id="walk-home" type="button" hidden>Head home</button>
    </div>
  </div>`);
  document.body.appendChild(host);
  document.body.style.overflow = 'hidden';

  const st = host.querySelector('#walk-stage');
  const petEl = host.querySelector('#walk-pet');
  const pctEl = host.querySelector('#walk-pct');
  const fillEl = host.querySelector('#walk-fill');
  const trackEl = fillEl.parentElement;
  const tipEl = host.querySelector('#walk-tip');
  const findsEl = host.querySelector('#walk-finds');
  const sayEl = host.querySelector('#walk-say');
  const homeBtn = host.querySelector('#walk-home');
  const touchEl = host.querySelector('#walk-touch');
  let untrap = null;

  const state = { x: 0.1, targetX: 0.1, progress: 0, done: false, finds: [], stopIdx: 0, dragging: false };
  const STOPS = [28, 58, 86];
  const LAPS = 2.5;

  const showSay = (text) => {
    sayEl.textContent = text;
    if (S.motionReduced()) return;
    sayEl.style.animation = 'none';
    void sayEl.offsetWidth;
    sayEl.style.animation = 'bubble-in 340ms cubic-bezier(0.34, 1.56, 0.64, 1)';
  };

  const pointerToX = (clientX) => {
    const r = st.getBoundingClientRect();
    if (!r.width) return state.targetX;
    const nx = (clientX - r.left) / r.width;
    return Math.max(0.08, Math.min(0.92, nx));
  };

  const addFind = (find) => {
    state.finds.push(find);
    findsEl.appendChild(el(`<span class="chip chip--sun">${esc(find)}</span>`));
    sfx('tap');
    haptic('light');
    toast(`<b>${esc(pet.name)}</b> found ${esc(find)}.`, { kind: 'adventure', ms: 3600 });
  };

  const finish = () => {
    state.done = true;
    state.dragging = false;
    touchEl.hidden = true;
    tipEl.textContent = 'That is the whole way round. Head home when you are ready.';
    homeBtn.hidden = false;
    sfx('levelup');
    haptic('success');
    showSay('We went all the way round. I am extremely pleased with myself.');
  };

  const onDown = (e) => {
    if (state.done) return;
    state.dragging = true;
    const nx = pointerToX(e.clientX);
    state.targetX = nx;
    touchEl.hidden = false;
    touchEl.style.left = `${nx * 100}%`;
    try { st.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const onMove = (e) => {
    if (state.done || !state.dragging) return;
    const nx = pointerToX(e.clientX);
    state.targetX = nx;
    touchEl.style.left = `${nx * 100}%`;
  };
  const onUp = (e) => {
    state.dragging = false;
    touchEl.hidden = true;
    try { st.releasePointerCapture(e.pointerId); } catch (err) {}
  };
  st.addEventListener('pointerdown', onDown);
  st.addEventListener('pointermove', onMove);
  st.addEventListener('pointerup', onUp);
  st.addEventListener('pointercancel', onUp);
  st.addEventListener('keydown', (e) => {
    if (state.done) return;
    let dir = 0;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 1;
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = -1;
    else return;
    e.preventDefault();
    state.targetX = Math.max(0.08, Math.min(0.92, state.targetX + dir * 0.12));
    touchEl.hidden = false;
    touchEl.style.left = `${state.targetX * 100}%`;
  });
  st.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') touchEl.hidden = true;
  });

  let last = performance.now();
  let raf = 0;
  const step = (t) => {
    if (!document.body.contains(host)) return;
    const dt = Math.min(100, t - last);
    last = t;
    if (!state.done) {
      const dx = state.targetX - state.x;
      const maxStep = 0.95 * (dt / 1000);
      const prev = state.x;
      state.x += Math.max(-maxStep, Math.min(maxStep, dx));
      const forward = Math.max(0, state.x - prev);
      if (forward > 0) {
        state.progress = Math.min(100, state.progress + (forward / (LAPS * 0.84)) * 100);
      }
      petEl.style.left = `${Math.round(state.x * 100)}%`;
      pctEl.textContent = `${Math.round(state.progress)}%`;
      fillEl.style.width = `${state.progress}%`;
      if (trackEl) trackEl.setAttribute('aria-valuenow', String(Math.round(state.progress)));

      /* the pet pauses at each interesting thing on the way, one at a time */
      if (state.stopIdx < STOPS.length && state.progress >= STOPS[state.stopIdx]) {
        const find = route.finds[state.stopIdx % route.finds.length];
        const stopLine = route.stops[state.stopIdx % route.stops.length];
        state.stopIdx++;
        addFind(find);
        showSay(`${stopLine[0].toUpperCase()}${stopLine.slice(1)}. Found ${find}.`);
      }
      if (state.progress >= 100 && state.stopIdx >= STOPS.length) finish();
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);

  const leave = (rerender) => {
    cancelAnimationFrame(raf);
    closeWalk();
    try { host.remove(); } catch (e) {}
    document.body.style.overflow = '';
    if (rerender) {
      sfx('page');
      ctx.rerenderSoft();
      try { document.getElementById('main')?.focus({ preventScroll: true }); } catch (e) {}
    }
  };

  walkCleanup = () => {
    if (untrap) { try { untrap(); } catch (e) {} untrap = null; }
    cancelAnimationFrame(raf);
    if (document.body.contains(host)) host.remove();
    document.body.style.overflow = '';
  };
  untrap = trapFocus(host, {
    onEscape: () => leave(true),
    initial: st,
  });

  host.querySelector('#walk-x').addEventListener('click', () => leave(true));

  homeBtn.addEventListener('click', () => {
    const res = E.careWalk(pet, { routeId: route.id, finds: state.finds });
    ctx.save();
    leave(false);
    sfx('happy');
    haptic('light');
    openSheet({
      title: 'Home again',
      sub: `${esc(pet.name)} is back from ${esc(route.name)}.`,
      body: `
        <div class="row" style="gap:8px;justify-content:center;margin-bottom:6px">
          <span class="chip chip--sage">+16 happy</span>
          <span class="chip chip--rose">+3 bond</span>
          <span class="chip">tired and muddy</span>
        </div>
        ${state.finds.length ? `<div class="section-title" style="margin:12px 2px 6px">Brought back</div>
        <div class="row wrap" style="gap:6px">${state.finds.map((f) => chip(f, 'sun')).join('')}</div>` : ''}
        <div class="tiny faint" style="margin-top:12px;line-height:1.6">${esc(res.text)} They will want a drink and a rest. Nothing about a walk is ever a penalty.</div>`,
    });
    ctx.rerenderSoft();
  });
}

/* ---------------------------------------------------------------- BOOK (the herbarium) */

export function bookScreen(ctx) {
  const { account, pets } = ctx;
  const book = E.bookState(pets, S.metMap(account), S.encountersMap(account));
  const seen = book.filter((b) => b.seen).length;
  const pressed = book.reduce((a, b) => a + b.encounters.length, 0);
  const byKind = { dog: [], cat: [], monkey: [] };
  book.forEach((b) => byKind[b.breed.kind].push(b));

  return {
    title: 'The herbarium',
    sub: `${seen} of ${BREEDS.length} breeds met \u00b7 ${pressed} meeting${pressed === 1 ? '' : 's'} pressed`,
    html: `
      <div class="card pad" style="margin-bottom:14px">
        <div class="row row--between" style="margin-bottom:8px">
          <div style="font-weight:700;font-size:14px">A diary of meetings, not a checklist</div>
          <div class="tiny faint mono">${seen}/${BREEDS.length}</div>
        </div>
        <div class="meter__track" style="height:8px"><div class="meter__fill" style="width:${(seen / BREEDS.length) * 100}%;background:linear-gradient(90deg,var(--sage),var(--sun))"></div></div>
        <div class="tiny faint" style="margin-top:10px;line-height:1.6">Every breed is a page. Every meeting is pressed into it: where you were, how it happened, who that individual was, what they were like, and what the household made of them.</div>
      </div>
      ${Object.entries(byKind).map(([kind, list]) => `
        <div class="section-title">${esc(KINDS[kind].plural)} <small>${list.filter((b) => b.seen).length}/${list.length}</small></div>
        <div class="bookgrid">
          ${list.map((b) => {
            const first = b.encounters[0];
            const coat = first && first.coat ? { ...b.breed.coat, ...first.coat } : b.breed.coat;
            const specimen = first && first.coat ? { ...b.breed, coat } : b.breed;
            const sub = b.seen
              ? (b.encounters.length ? `${b.encounters.length} meeting${b.encounters.length === 1 ? '' : 's'}` : 'met before the diary')
              : '';
            return `<button class="bookslot ${b.seen ? '' : 'is-unmet'}" data-breed="${b.breed.id}">
              ${b.adopted ? '<span class="bookslot__mark">yours</span>' : b.seen ? '<span class="bookslot__mark bookslot__mark--met">met</span>' : ''}
              <div class="bookslot__av" style="background:${b.seen ? mix(coat.base, '#f7ecd8', 0.86) : 'transparent'}">${petHeadSVG(specimen, { stageId: 'adult' })}</div>
              <div class="bookslot__n">${b.seen ? esc(b.breed.name) : '???'}</div>
              ${sub ? `<div class="bookslot__s">${esc(sub)}</div>` : ''}
            </button>`;
          }).join('')}
        </div>`).join('')}
    `,
    mount: (root) => {
      root.querySelectorAll('[data-breed]').forEach((b) => b.addEventListener('click', () => {
        const breed = breedById(b.dataset.breed);
        const entry = book.find((x) => x.breed.id === breed.id);
        openHerbariumPage(breed, entry);
      }));
    },
  };
}

/* one pressed meeting: who, where, how, what they were like and the note */
function encounterCard(breed, enc) {
  const p = enc.personality ? PERSONALITIES[enc.personality] : null;
  const coat = enc.coat ? { ...breed.coat, ...enc.coat } : breed.coat;
  const specimen = enc.coat ? { ...breed, coat } : breed;
  const traits = (enc.traits || []).map((t) => TRAITS[t]?.label || t).filter(Boolean);
  const like = [];
  if (p) like.push(`${p.label} \u2014 ${p.line}`);
  if (traits.length) like.push(`Traits: ${traits.join(', ')}.`);
  if (enc.quirk) like.push(`The one who ${enc.quirk}.`);
  const note = enc.note;
  const noteBy = note && note.text
    ? (note.by ? `${note.by} wrote` : (note.role === 'met' ? 'A note from the one you met' : 'Their first note'))
    : '';
  return `<div class="encounter ${enc.adopted ? 'is-yours' : ''}">
    <div class="encounter__head">
      <div class="encounter__av" style="background:${mix(coat.base, '#f7ecd8', 0.86)}">${petHeadSVG(specimen, { stageId: enc.stage || 'adult' })}</div>
      <div class="grow">
        <div class="encounter__who">${enc.name ? esc(enc.name) : `${esc(breed.name)}${p ? `, ${esc(p.label.toLowerCase())}` : ''}`}</div>
        <div class="tiny faint">${esc(fmtDate(enc.at))}${enc.petId ? ' \u00b7 living with you' : ''}</div>
      </div>
      ${enc.how === 'playdate' ? chip('playdate', 'sage') : chip(enc.adopted ? 'came home' : 'met', enc.adopted ? 'sage' : 'sky')}
    </div>
    <div class="encounter__row"><span class="tiny faint">Where</span><span class="tiny">${esc(enc.where || 'Somewhere along the way')}</span></div>
    <div class="encounter__row"><span class="tiny faint">How</span><span class="tiny">${esc(enc.howLabel || 'Met')}</span></div>
    ${like.length ? `<div class="encounter__row"><span class="tiny faint">What they were like</span><span class="tiny">${esc(like.join(' '))}</span></div>` : ''}
    ${enc.coat ? `<div class="herbarium-swatches herbarium-swatches--sm">${['base', 'belly', 'shade', 'ear'].map((k) => `<span class="herbarium-swatch" style="background:${esc(coat[k] || breed.coat[k])}"></span>`).join('')}</div>` : ''}
    ${note && note.text ? `<div class="herbarium-note">
      <div class="herbarium-note__by">${esc(noteBy)}</div>
      <div class="herbarium-note__t">\u201c${esc(note.text)}\u201d</div>
    </div>` : ''}
  </div>`;
}

function openHerbariumPage(breed, entry) {
  if (!entry || !entry.seen) {
    openSheet({
      title: 'An empty page',
      sub: 'Visit the pet store to meet this one.',
      body: `<div class="herbarium-empty">${icon('leaf')}<p>A pressed leaf and a blank label. Nobody of this breed has crossed your path yet.</p></div>`,
    });
    return;
  }
  const encounters = entry.encounters || [];
  const first = encounters[0] || null;
  const coat = first && first.coat ? { ...breed.coat, ...first.coat } : breed.coat;
  const specimen = first && first.coat ? { ...breed, coat } : breed;
  const meta = [];
  if (entry.adopted > 0) meta.push(`${entry.adopted} living with you`);
  if (encounters.length) meta.push(`${encounters.length} meeting${encounters.length === 1 ? '' : 's'} pressed`);
  else if (entry.met > 0) meta.push(`met ${entry.met} time${entry.met === 1 ? '' : 's'} before the diary began`);
  const entries = encounters.map((enc) => encounterCard(breed, enc)).join('');
  openSheet({
    title: breed.name,
    sub: `${esc(KINDS[breed.kind].label)} \u00b7 ${meta.join(' \u00b7 ') || 'a page in the herbarium'}`,
    body: `
      <div class="herbarium-specimen">
        <div class="herbarium-specimen__art" style="background:${mix(coat.base, '#f7ecd8', 0.86)}">${petSVG(specimen, { stageId: 'adult', mood: 'happy', label: breed.name })}</div>
        <div class="herbarium-label">
          <div class="herbarium-label__n">${esc(breed.name)}</div>
          <div class="tiny faint">${esc(KINDS[breed.kind].label)} \u00b7 ${breed.tier === 'paid' ? 'Rare breed' : 'Open to all'}${entry.firstAt ? ` \u00b7 first pressed ${fmtDate(entry.firstAt)}` : ''}</div>
        </div>
      </div>
      <div class="tiny herbarium-blurb">${esc(breed.blurb)}</div>
      <div class="herbarium-swatches">
        ${['base', 'belly', 'shade', 'ear'].map((k) => `<span class="herbarium-swatch" style="background:${esc(coat[k] || breed.coat[k])}"></span>`).join('')}
        <span class="tiny faint">${first ? 'the colours of the first one you met' : 'the colours of the breed'}</span>
      </div>
      <div class="section-title" style="margin:16px 2px 8px">Meetings <small>${encounters.length}</small></div>
      ${entries || `<div class="tiny faint" style="line-height:1.6">This page was started before the herbarium kept every meeting. You have met this breed ${entry.met} time${entry.met === 1 ? '' : 's'}.</div>`}
    `,
  });
}

/* ---------------------------------------------------------------- PLAYDATES */

/* A playdate is a short outing with someone pressed into the herbarium. The
   visit is one choice; the garden takes the shape of it, the day goes into
   the pet's history, and a line is pressed into the breed's page. */
const pdVisit = { petId: null, breedId: null };

function playdateNeighbours(pet, account, pets) {
  const book = E.bookState(pets || [], S.metMap(account), S.encountersMap(account));
  const list = [];
  for (const b of book) {
    if (!b.seen) continue;
    const encs = b.encounters || [];
    const notOwn = encs.filter((e) => !(e.petId && e.petId === pet.id));
    const enc = notOwn.length ? notOwn[notOwn.length - 1] : null;
    if (encs.length) {
      if (!enc) continue;
    } else if (!(b.met > 0)) {
      continue;
    }
    list.push({
      breedId: b.breed.id,
      breed: b.breed,
      breedName: b.breed.name,
      name: enc && enc.name ? enc.name : null,
      personality: enc ? enc.personality : null,
      traits: enc && Array.isArray(enc.traits) ? enc.traits : [],
      quirk: enc ? enc.quirk : null,
      coat: enc && enc.coat ? enc.coat : null,
      stage: enc && enc.stage && enc.stage !== 'newborn' ? enc.stage : 'adult',
      lastAt: enc ? (enc.at || 0) : (b.lastAt || 0),
    });
  }
  list.sort((a, c) => (c.lastAt || 0) - (a.lastAt || 0) || a.breedName.localeCompare(c.breedName));
  return list;
}

function playdateBubble(who, name, text) {
  return `<div class="pd-bubble pd-bubble--${who}">
    <div class="pd-bubble__n">${esc(name)}</div>
    <div class="pd-bubble__t">${esc(text)}</div>
  </div>`;
}

export function playdatesScreen(ctx) {
  const { pet, account, pets } = ctx;
  if (!pet) return needPet(ctx, 'to go on a playdate');
  const neighbours = playdateNeighbours(pet, account, pets);
  if (!neighbours.length) {
    return {
      title: 'Playdates',
      sub: 'A short outing with a neighbour',
      html: `<div class="empty">
        <div class="empty__ic">${icon('paw')}</div>
        <h3>Nobody next door yet</h3>
        <p>Playdates are with pets you have met and pressed into your herbarium. Meet a few at the pet store and they will start turning up at the gate.</p>
        <button class="btn btn--primary" id="pd-meet" type="button">${icon('paw')} Meet a neighbour</button>
      </div>`,
      mount: (root) => root.querySelector('#pd-meet')?.addEventListener('click', () => ctx.go('adopt')),
    };
  }

  if (pdVisit.petId !== pet.id) { pdVisit.petId = pet.id; pdVisit.breedId = null; }
  const friend = neighbours.find((n) => n.breedId === pdVisit.breedId) || neighbours[0];
  pdVisit.breedId = friend.breedId;
  const specimen = friend.coat ? { ...friend.breed, coat: { ...friend.breed.coat, ...friend.coat } } : friend.breed;
  const season = E.seasonState(pet).id;
  const friendLabel = friend.name || friend.breedName;
  const greet = pick(PLAYDATE_LINES.greet);
  const yourGreet = pick(PLAYDATE_LINES.yourGreet);

  return {
    title: 'Playdates',
    sub: 'A short outing with a neighbour',
    html: `
      <div class="stage pd-stage" id="pd-stage" style="aspect-ratio:400/300">
        <div class="pd-backdrop" id="pd-backdrop">${playdateSceneSVG(null, season)}</div>
        <div class="pd-cast">
          <div class="pd-card pd-card--you">
            <div class="pd-card__av">${petAvatar(pet, { mood: 'happy' })}</div>
            <div class="pd-card__n">${esc(pet.name)}</div>
            <div class="pd-card__s">your pet</div>
          </div>
          <div class="pd-card pd-card--friend">
            <div class="pd-card__av">${petHeadSVG(specimen, { stageId: friend.stage || 'adult', mood: 'happy' })}</div>
            <div class="pd-card__n">${esc(friendLabel)}</div>
            <div class="pd-card__s">${esc(friend.name ? `${friend.breedName} next door` : 'a neighbour from next door')}</div>
          </div>
        </div>
      </div>

      ${neighbours.length > 1 ? `<div class="pd-pick" id="pd-pick" role="group" aria-label="Who to visit">
        <span class="pd-pick__label">Visiting</span>
        ${neighbours.map((n) => `<button class="pd-chip ${n.breedId === friend.breedId ? 'is-on' : ''}" type="button" data-pd-friend="${esc(n.breedId)}" aria-pressed="${n.breedId === friend.breedId}">${esc(n.name || n.breedName)}</button>`).join('')}
      </div>` : ''}

      <div class="pd-chat" id="pd-chat" aria-live="polite">
        ${playdateBubble('friend', friendLabel, greet)}
        ${playdateBubble('you', pet.name, yourGreet)}
      </div>

      <div class="section-title" id="pd-what">What shall we do? <small>choose one</small></div>
      <div class="pd-acts" id="pd-acts">
        ${PLAYDATE_ACTS.map((a) => `<button class="pd-act pd-act--${a.accent}" type="button" data-pd-act="${a.id}">
          <div class="pd-act__ic">${icon(a.icon)}</div>
          <div class="grow">
            <div class="pd-act__t">${esc(a.label)}</div>
            <div class="pd-act__s">${esc(a.blurb)}</div>
          </div>
          ${icon('chev', 'listrow__chev')}
        </button>`).join('')}
      </div>

      <div class="tiny faint" style="margin:12px 2px 0;line-height:1.55">A playdate is always optional and never costs anything. Whichever you pick shapes the afternoon and goes into ${esc(pet.name)}'s history.</div>

      <button class="btn btn--ghost btn--block" id="pd-done" type="button" style="margin-top:12px">Done</button>
    `,
    mount: (root) => {
      root.querySelector('#pd-done')?.addEventListener('click', () => ctx.go('home'));
      root.querySelectorAll('[data-pd-friend]').forEach((b) => b.addEventListener('click', () => {
        pdVisit.breedId = b.dataset.pdFriend;
        ctx.rerender();
        document.querySelector(`[data-pd-friend="${b.dataset.pdFriend}"]`)?.focus();
      }));
      const actsWrap = root.querySelector('#pd-acts');
      root.querySelectorAll('[data-pd-act]').forEach((b) => b.addEventListener('click', () => {
        const res = E.carePlaydate(pet, friend, b.dataset.pdAct);
        if (!res) return;
        S.recordEncounter(friend.breedId, res.encounter, ctx.account);
        S.savePet(pet, ctx.account);
        const backdrop = root.querySelector('#pd-backdrop');
        if (backdrop) backdrop.innerHTML = playdateSceneSVG(res.act.id, season);
        const chat = root.querySelector('#pd-chat');
        if (chat) {
          chat.insertAdjacentHTML('beforeend', playdateBubble('you', pet.name, res.yourLine));
          chat.insertAdjacentHTML('beforeend', playdateBubble('friend', friendLabel, res.reply));
          chat.insertAdjacentHTML('beforeend', `<div class="pd-bubble pd-bubble--narrator">${esc(res.close)}</div>`);
        }
        const what = root.querySelector('#pd-what');
        if (what) what.hidden = true;
        const picker = root.querySelector('#pd-pick');
        if (picker) picker.hidden = true;
        if (actsWrap) {
          actsWrap.innerHTML = `<div class="pd-result">
            <div class="row wrap" style="gap:6px;margin-bottom:8px">
              <span class="chip chip--sage">${icon('heart')} +${res.gain.happiness} happiness</span>
              <span class="chip chip--sky">+${res.gain.bond} bond</span>
            </div>
            <div class="tiny faint">Written into ${esc(pet.name)}'s history, and pressed into the ${esc(friend.breedName)} page of the herbarium.</div>
          </div>`;
        }
        const doneBtn = root.querySelector('#pd-done');
        if (doneBtn) {
          doneBtn.classList.remove('btn--ghost');
          doneBtn.classList.add('btn--primary');
          try { doneBtn.focus({ preventScroll: true }); } catch (e) {}
        }
        announce(`Playdate: ${res.act.label.toLowerCase()}. ${res.close}`);
        sfx('play');
        haptic('success');
      }));
    },
  };
}

/* ---------------------------------------------------------------- ACCOUNT */

export function accountScreen(ctx) {
  const { account, pets } = ctx;
  const access = S.accountAccess(account);
  const labels = S.settings().seedLabel !== false;
  return {
    title: 'Account',
    sub: account ? `@${esc(account.handle)}` : 'Not signed in',
    html: `
      <div class="card pad">
        <div class="row" style="gap:12px">
          <div style="width:52px;height:52px;border-radius:50%;background:var(--cream-deep);display:grid;place-items:center;color:var(--clay)">${icon('user')}</div>
          <div class="grow">
            <div style="font-weight:700;font-size:16px">${esc(account?.name || 'Guest')}</div>
            <div class="tiny faint">@${esc(account?.handle || 'guest')} \u00b7 ${esc(access.label)}</div>
          </div>
          ${access.demo ? chip('Demo account', 'demo') : chip('Local account', 'sage')}
        </div>
        ${access.demo ? `<div class="banner banner--demo" style="margin-top:12px">${icon('info')}<div><b>Demo account.</b> ${esc(access.summary)}</div></div>` : `<div class="tiny faint" style="margin-top:10px">${esc(access.summary)}</div>`}
      </div>

      <div class="section-title">What this account can do</div>
      <div class="card pad">
        ${access.rows.map((r) => `<div class="settingrow" style="align-items:flex-start">
          <div class="grow"><div class="settingrow__t">${esc(r.label)}</div><div class="settingrow__s">${esc(r.detail)}</div></div>
        </div>`).join('')}
      </div>

      <div class="section-title">Your pets <small>${pets.length}</small></div>
      ${pets.length ? `<div class="stack">${pets.map((p) => `<div class="listrow">
        <div class="petcard__av" style="width:44px;height:44px">${petAvatar(p)}</div>
        <div class="grow"><div class="listrow__t">${esc(p.name)}</div><div class="listrow__s">${esc(breedById(p.breed).name)} \u00b7 ${esc(STAGES[p.stage].label)}${labels && p.flags?.seeded ? ' \u00b7 seed pet' : ''}</div></div>
        <button class="btn btn--sm btn--ghost" data-view="${p.id}">Open</button>
      </div>`).join('')}</div>` : `<div class="empty">${icon('paw')}<p>No pets yet.</p></div>`}

      <div class="section-title">Data</div>
      <div class="card pad" style="padding-top:4px">
        ${settingRow('Export everything', 'A JSON backup of this device\u2019s pets and accounts.', `<button class="btn btn--sm btn--ghost" id="exp-all">${icon('download')} Export</button>`)}
        ${settingRow('Import a backup', 'Restore pets from a file or pasted JSON.', `<button class="btn btn--sm btn--ghost" id="imp-all">${icon('upload')} Import</button>`)}
        ${settingRow('Sign out', 'Your pets stay saved on this device.', `<button class="btn btn--sm btn--ghost" id="sign-out">Sign out</button>`)}
      </div>

      ${S.anyAccounts().length ? `<div class="section-title">Other accounts on this device</div>
      <div class="stack">${S.anyAccounts().map((a) => `<button class="listrow" data-switch="${a.id}">
        <div class="listrow__ic">${icon('users')}</div>
        <div class="grow"><div class="listrow__t">${esc(a.name)}</div><div class="listrow__s">@${esc(a.handle)} \u00b7 ${(a.pets || []).length} pet${(a.pets || []).length === 1 ? '' : 's'}</div></div>
      </button>`).join('')}</div>` : ''}

      <div class="section-title">Switch</div>
      <button class="btn btn--ghost btn--block" id="switch-account">${icon('users')} Sign in to another account</button>
    `,
    mount: (root) => {
      root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { ctx.selectPet(b.dataset.view); ctx.go('home'); }));
      root.querySelectorAll('[data-switch]').forEach((b) => b.addEventListener('click', () => {
        const acc = S.getState().accounts.find((a) => a.id === b.dataset.switch);
        if (!acc) return;
        S.getState().session = acc.id;
        S.save(true);
        ctx.reloadSession();
      }));
      root.querySelector('#sign-out')?.addEventListener('click', async () => {
        const ok = await confirmSheet({ title: 'Sign out?', body: 'Your pets stay saved on this device.', confirmLabel: 'Sign out' });
        if (!ok) return;
        S.signOut(); ctx.reloadSession();
      });
      root.querySelector('#switch-account')?.addEventListener('click', () => ctx.go('signin'));
      root.querySelector('#exp-all')?.addEventListener('click', () => {
        const text = S.exportAll();
        download('habitat-pets-backup.json', text);
        toast('Backup downloaded.', { kind: 'good' });
      });
      root.querySelector('#imp-all')?.addEventListener('click', () => openImportSheet(ctx, 'backup'));
    },
  };
}

export function settingRow(title, sub, control) {
  return `<div class="settingrow">
    <div class="grow"><div class="settingrow__t">${esc(title)}</div><div class="settingrow__s">${esc(sub)}</div></div>
    ${control}
  </div>`;
}

/* ---------------------------------------------------------------- SETTINGS */

function reminderStatusText(s) {
  const time = S.normalizeReminderTime(s.reminderTime);
  if (s.notifications === false) return 'In-app reminders are off.';
  if (!time) return 'No daily reminder set. Choose a time for a quiet nudge inside the app.';
  return `Set for ${time}. In-app only: it shows next time the app is open after ${time} and cannot wake your phone.`;
}

export function settingsScreen(ctx) {
  const s = S.settings();
  const pet = ctx.pet;
  const seam = S.crossingSeam();
  const timeValue = S.normalizeReminderTime(s.reminderTime);
  const careFelt = s.careStyle === 'felt';
  return {
    title: 'Settings',
    sub: 'Care, sound, time and accessibility',
    html: `
      <div class="section-title">Care</div>
      <div class="card pad">
        <div class="settingrow" style="flex-direction:column;align-items:stretch;gap:10px">
          <div>
            <div class="settingrow__t">Care style</div>
            <div class="settingrow__s">Precise shows exact numbers and meters. Soft shows how they seem, with words instead of figures.</div>
          </div>
          <div class="seg" role="group" aria-label="Care style">
            <button class="seg__btn ${careFelt ? '' : 'is-on'}" type="button" data-care-style="numbers" aria-pressed="${careFelt ? 'false' : 'true'}">Precise numbers</button>
            <button class="seg__btn ${careFelt ? 'is-on' : ''}" type="button" data-care-style="felt" aria-pressed="${careFelt ? 'true' : 'false'}">Soft words</button>
          </div>
        </div>
        ${toggleRow('showMeters', 'Show care meters', 'The bars and figures under the room. Turn off for a softer, less managerial game.', s.showMeters)}
        ${toggleRow('gentleMode', 'Gentle mode', 'Keeps urgent dots and low-meter nudges quiet, and softens reminders.', s.gentleMode)}
      </div>

      <div class="section-title">Sound</div>
      <div class="card pad">
        ${toggleRow('sound', 'Sound', 'Little clicks and chimes. Nothing loud.', s.sound)}
      </div>

      <div class="section-title">Time</div>
      <div class="card pad">
        ${toggleRow('notifications', 'In-app reminders', 'Reminders show inside the app only. Nothing is pushed to your phone and nothing wakes it.', s.notifications)}
        <div class="settingrow" style="flex-direction:column;align-items:stretch;gap:8px">
          <div>
            <label class="settingrow__t" for="reminder-time" style="display:block">Daily reminder time</label>
            <div class="settingrow__s" style="margin-top:4px">In-app only. There are no push notifications here, so this cannot wake your phone; it appears next time the app is open after this time and only once a day.</div>
          </div>
          <div class="row" style="gap:8px;align-items:center">
            <input class="input" type="time" id="reminder-time" value="${esc(timeValue)}" style="max-width:150px" aria-describedby="reminder-status">
            <button class="btn btn--sm btn--ghost" type="button" id="reminder-clear" ${timeValue ? '' : 'hidden'}>Clear</button>
          </div>
          <div class="tiny faint" id="reminder-status" role="status" aria-live="polite" style="line-height:1.5">${esc(reminderStatusText(s))}</div>
        </div>
      </div>
      ${pet ? `<div class="card pad" style="margin-top:10px">
        <div style="font-weight:650;font-size:14px">Demo clock <span class="tiny faint">for testing</span></div>
        <div class="tiny faint" style="margin:6px 0 10px;line-height:1.55">Care and growth run on the real clock. This shifts this pet's clock forward so growth and decay can be tested without waiting. It is labelled everywhere it is active and written into the record, so an export never lies about it.</div>
        <div class="row row--between" style="margin-bottom:10px">
          <div>
            <div style="font-weight:650;font-size:14px">${E.isDemoClock(pet) ? 'Clock is shifted' : 'Clock is real time'}</div>
            <div class="tiny faint">${E.isDemoClock(pet) ? `${E.formatDuration(Math.abs(pet.times.clockOffsetMs))} ${pet.times.clockOffsetMs > 0 ? 'ahead' : 'behind'}` : 'Following this device'}</div>
          </div>
          ${E.isDemoClock(pet) ? chip('Demo', 'demo') : chip('Real time', 'sage')}
        </div>
        <div class="row wrap" style="gap:6px">
          <button class="btn btn--sm btn--ghost" type="button" data-clock="1">+1 hour</button>
          <button class="btn btn--sm btn--ghost" type="button" data-clock="6">+6 hours</button>
          <button class="btn btn--sm btn--ghost" type="button" data-clock="24">+1 day</button>
          <button class="btn btn--sm btn--ghost" type="button" data-clock="96">+4 days</button>
          <button class="btn btn--sm btn--ghost" type="button" data-clock="0" ${E.isDemoClock(pet) ? '' : 'disabled'}>Reset</button>
        </div>
      </div>` : ''}

      <div class="section-title">Accessibility</div>
      <div class="card pad">
        ${toggleRow('reducedMotion', 'Reduce motion', 'Stops particles, confetti and idle motion. The device reduced-motion setting is always respected too.', s.reducedMotion)}
        ${toggleRow('seedLabel', 'Label seed and demo content', 'Honest badges on anything not raised by you. Turn off to hide the seed and demo chips.', s.seedLabel)}
      </div>

      <div class="section-title">The Habitat link</div>
      <div class="card pad">
        <div class="settingrow">
          <div class="grow">
            <div class="settingrow__t">One pet, one record</div>
            <div class="settingrow__s">Pets cross between Habitat's pet store and here as the same pet. Care state travels with them, and every crossing is logged on the record.</div>
          </div>
          ${chip(seam.label, seam.mode === 'original' ? 'sage' : 'sun')}
        </div>
        <div class="settingrow">
          <div class="grow">
            <div class="settingrow__t">The crossing seam</div>
            <div class="settingrow__s">${esc(seam.detail)} ${esc(seam.controlledBy)} The switch, the preview of what crosses and a diff against the stored pet all live on the Habitat link screen.</div>
          </div>
          <button class="btn btn--sm btn--ghost" id="open-link" type="button">${icon('swap')} Open</button>
        </div>
      </div>

      <div class="section-title">This device</div>
      <div class="card pad" style="padding-top:4px">
        ${settingRow('Reset all data', 'Wipes every account and pet on this device.', `<button class="btn btn--sm btn--ghost" id="reset-all" type="button" style="color:var(--clay-deep)">Reset</button>`)}
      </div>
      <div class="tiny faint center" style="margin:18px 0 6px">Habitat Pets \u00b7 local-first \u00b7 no payments, no store, nothing for sale</div>
    `,
    mount: (root) => {
      root.querySelector('#open-link')?.addEventListener('click', () => ctx.go('link'));
      const syncReminder = (focusInput = false) => {
        const cur = S.settings();
        const norm = S.normalizeReminderTime(cur.reminderTime);
        const status = root.querySelector('#reminder-status');
        const clear = root.querySelector('#reminder-clear');
        const input = root.querySelector('#reminder-time');
        if (status) status.textContent = reminderStatusText(cur);
        if (clear) clear.hidden = !norm;
        if (input) {
          input.value = norm;
          if (focusInput) { try { input.focus(); } catch (e) {} }
        }
      };
      root.querySelectorAll('[data-care-style]').forEach((b) => b.addEventListener('click', () => {
        const style = b.dataset.careStyle === 'felt' ? 'felt' : 'numbers';
        S.setSetting('careStyle', style);
        root.querySelectorAll('[data-care-style]').forEach((x) => {
          const on = (x.dataset.careStyle === 'felt' ? 'felt' : 'numbers') === style;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', String(on));
        });
        sfx('tap');
        haptic('soft');
      }));
      root.querySelector('#reminder-time')?.addEventListener('change', (e) => {
        S.setSetting('reminderTime', S.normalizeReminderTime(e.target.value));
        haptic('soft');
        syncReminder(false);
      });
      root.querySelector('#reminder-clear')?.addEventListener('click', () => {
        S.setSetting('reminderTime', '');
        haptic('soft');
        syncReminder(true);
      });
      root.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
        const key = b.dataset.toggle;
        const v = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(v));
        S.setSetting(key, v);
        if (key === 'sound') { sfx('tap'); ctx.applySound(); }
        haptic('soft');
        if (key === 'notifications') syncReminder(false);
        if (key === 'reducedMotion') { ctx.applyMotion(); ctx.rerenderSoft(); root.querySelector(`[data-toggle="${key}"]`)?.focus(); }
        if (key === 'showMeters') { ctx.rerenderSoft(); root.querySelector(`[data-toggle="${key}"]`)?.focus(); }
      }));
      root.querySelectorAll('[data-clock]').forEach((b) => b.addEventListener('click', () => {
        const hrs = Number(b.dataset.clock);
        if (hrs === 0) E.setDemoClock(pet, 0);
        else E.advanceDemoClock(pet, hrs * 3600000);
        E.tick(pet);
        S.savePet(pet, ctx.account);
        sfx('tap');
        haptic('soft');
        // advance again so decay is visible
        S.save(true);
        ctx.rerender();
      }));
      root.querySelector('#reset-all')?.addEventListener('click', async () => {
        const ok = await confirmSheet({ title: 'Reset everything?', sub: 'Every account and pet on this device will be deleted.', confirmLabel: 'Delete everything', danger: true });
        if (!ok) return;
        S.resetAll();
        ctx.reloadSession();
        toast('Everything reset. Give someone a home.', { kind: 'care' });
      });
    },
  };
}

function toggleRow(key, title, sub, value) {
  return `<div class="settingrow">
    <div class="grow"><div class="settingrow__t">${esc(title)}</div><div class="settingrow__s">${esc(sub)}</div></div>
    <button class="switch" type="button" role="switch" aria-checked="${!!value}" data-toggle="${key}" aria-label="${esc(title)}"></button>
  </div>`;
}

/* ---------------------------------------------------------------- IMPORT / EXPORT */

export function openImportSheet(ctx, mode = 'pet') {
  openSheet({
    title: mode === 'backup' ? 'Import a backup' : 'Bring a pet in',
    sub: mode === 'backup' ? 'Paste a backup or choose a file.' : 'Paste a pet record as JSON, or choose a file. The documented shape is the same one Habitat\u2019s pet store uses.',
    body: `
      <div class="field">
        <label for="imp-text">Record JSON</label>
        <textarea class="input" id="imp-text" rows="7" style="padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:12px;min-height:150px" placeholder='{ "format": "habitat.pet", ... }'></textarea>
      </div>
      <label class="btn btn--ghost btn--block" style="margin-top:10px;cursor:pointer">
        ${icon('upload')} Choose a file
        <input type="file" accept="application/json,.json" id="imp-file" style="display:none">
      </label>
      <div class="tiny faint" id="imp-err" style="margin-top:10px;color:var(--clay-deep)"></div>`,
    actions: [
      { label: 'Cancel' },
      { label: 'Bring in', variant: 'primary', onClick: () => { doImport(ctx, mode); return false; } },
    ],
    onMount: (body) => {
      const file = body.querySelector('#imp-file');
      const ta = body.querySelector('#imp-text');
      file?.addEventListener('change', () => {
        const f = file.files && file.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { ta.value = String(rd.result || ''); };
        rd.readAsText(f);
      });
      setTimeout(() => ta?.focus(), 250);
    },
  });
}

function doImport(ctx, mode) {
  const ta = document.querySelector('#imp-text');
  const errEl = document.querySelector('#imp-err');
  const text = ta ? ta.value.trim() : '';
  if (!text) { if (errEl) errEl.textContent = 'Nothing to import yet.'; return; }
  if (mode === 'backup') {
    const res = S.importBackup(text);
    if (!res.ok) { if (errEl) errEl.textContent = res.error; return; }
    closeSheet();
    toast('Backup imported.', { kind: 'good' });
    ctx.reloadSession();
    return;
  }
  // a pet record, or a backup-ish wrapper containing one
  let payload = text;
  try {
    const obj = JSON.parse(text);
    if (obj.pet && typeof obj.pet === 'object') payload = obj.pet;
  } catch (e) {
    if (errEl) errEl.textContent = 'That is not valid JSON.';
    return;
  }
  const res = E.importPet(payload);
  if (!res.ok) {
    if (errEl) errEl.textContent = res.errors.join(' ');
    return;
  }
  // if a pet with this id already exists, treat as a crossing back in
  const existing = ctx.pets.find((p) => p.id === res.pet.id);
  if (existing) {
    S.completeCrossingIn(existing);
    S.savePet(existing, ctx.account);
    closeSheet();
    toast(`${esc(existing.name)} crossed back in.`, { kind: 'good' });
    ctx.selectPet(existing.id);
  } else {
    const others = (ctx.pets || []).slice();
    S.completeCrossingIn(res.pet);
    ctx.addPet(res.pet);
    S.markMet(res.pet.breed, ctx.account);
    const crossEncounter = E.makeEncounter({ breedId: res.pet.breed, how: 'crossed', pet: res.pet, name: res.pet.name, others });
    if (crossEncounter) S.recordEncounter(res.pet.breed, crossEncounter, ctx.account);
    closeSheet();
    sfx('ribbon');
    toast(`${esc(res.pet.name)} arrived from Habitat.`, { kind: 'good' });
    ctx.selectPet(res.pet.id);
  }
  ctx.go('home');
}

export function openExportSheet(ctx) {
  const { pet } = ctx;
  if (!pet) return;
  const json = E.exportString(pet);
  openSheet({
    title: `Export ${pet.name}`,
    sub: 'One pet, one self-contained record. Care state is inside it, so it arrives as the same pet.',
    body: `
      <textarea class="input" id="exp-text" rows="8" readonly style="padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11px;min-height:170px">${esc(json)}</textarea>
      <div class="row" style="gap:8px;margin-top:10px">
        <button class="btn btn--ghost grow" id="exp-copy">${icon('book')} Copy</button>
        <button class="btn btn--ghost grow" id="exp-dl">${icon('download')} Download</button>
      </div>
      <div class="section-title" style="margin:18px 2px 8px">Crossings on this record</div>
      <div class="journal">
        ${(pet.crossings || []).slice(0, 8).map((c) => `<div class="jentry">
          <div class="jentry__rail"><div class="jentry__dot" style="background:${c.direction === 'in' ? 'var(--sage)' : 'var(--sky)'}"></div></div>
          <div><div class="jentry__t">${c.direction === 'in' ? 'Arrived from' : 'Crossed to'} ${esc(c.to || c.from)}</div>
          <div class="jentry__w">${fmtDate(c.at)} \u00b7 ${esc(c.note || '')}</div></div>
        </div>`).join('')}
      </div>`,
    onMount: (body) => {
      body.querySelector('#exp-copy')?.addEventListener('click', async () => {
        const ta = body.querySelector('#exp-text');
        ta.select();
        const ok = await copyToClipboard(ta.value);
        toast(ok ? 'Copied.' : 'Select and copy manually.', { kind: ok ? 'good' : 'care' });
      });
      body.querySelector('#exp-dl')?.addEventListener('click', () => {
        download(`${pet.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-habitat-pet.json`, json);
        toast('Downloaded.', { kind: 'good' });
      });
    },
  });
}

/* ---------------------------------------------------------------- CROSSING */

function diffValueText(v) {
  if (v === null || v === undefined) return 'not set';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

export function crossingScreen(ctx) {
  const { pet, account } = ctx;
  const seam = S.crossingSeam();
  const canFlip = S.canFlipCrossing(account);
  const access = S.accountAccess(account);
  const preview = pet ? S.crossingPreview(pet) : null;
  const mode = seam.mode;
  return {
    title: 'The Habitat link',
    sub: pet ? `${esc(pet.name)} and the pet store next door` : 'Pets pass between here and the store',
    html: `
      <div class="card pad" style="margin-bottom:14px">
        <div class="row" style="gap:10px;justify-content:center;margin:6px 0 14px">
          <div class="center" style="flex:1">
            <div style="width:56px;height:56px;margin:0 auto;border-radius:16px;background:rgba(201,107,74,0.12);display:grid;place-items:center;color:var(--clay)">${icon('home')}</div>
            <div style="font-size:12px;font-weight:700;margin-top:6px">Habitat Pets</div>
          </div>
          <div style="color:var(--ink-faint);opacity:0.6">${icon('swap')}</div>
          <div class="center" style="flex:1">
            <div style="width:56px;height:56px;margin:0 auto;border-radius:16px;background:rgba(127,169,196,0.16);display:grid;place-items:center;color:#3f6b85">${icon('book')}</div>
            <div style="font-size:12px;font-weight:700;margin-top:6px">Habitat pet store</div>
          </div>
        </div>
        <div class="tiny" style="line-height:1.6">A pet adopted in Habitat arrives here as the same pet: same name, same record, same care state, same ribbons. They can go back and return again. Every crossing is written on the pet's record so the history travels too.</div>
        <div class="row" style="gap:8px;margin-top:12px">
          <span class="chip ${mode === 'original' ? 'chip--sage' : 'chip--sun'}">${mode === 'original' ? 'The pet itself crosses' : 'A copy crosses'}</span>
          <span class="chip chip--demo">${access.demo ? 'demo owner' : 'local account'}</span>
        </div>
      </div>

      <div class="section-title">The crossing seam <small>one setting, one switch</small></div>
      <div class="card pad">
        <div class="settingrow" style="align-items:flex-start">
          <div class="grow">
            <div class="settingrow__t">${esc(seam.label)}</div>
            <div class="settingrow__s">${esc(seam.detail)}</div>
          </div>
          ${canFlip
            ? `<button class="switch" role="switch" aria-checked="${S.CROSSING.petCrossesItself}" data-toggle="crossing" aria-label="Pet itself crosses"></button>`
            : `<span class="chip ${mode === 'original' ? 'chip--sage' : 'chip--sun'}">${mode === 'original' ? 'The pet itself crosses' : 'A copy crosses'}</span>`}
        </div>
        <div class="tiny faint" style="margin-top:10px;line-height:1.55">${canFlip
          ? 'You are signed in as the demo owner account, so this seam is yours to flip. It is saved with the rest of the app on this device and applies to every crossing.'
          : `Only the demo owner account can flip the seam. You are signed in as ${esc(account?.name || 'a guest')}${account?.handle ? ` (@${esc(account.handle)})` : ''}; you can see the setting here and send pets across under it.`}</div>
      </div>

      ${pet && preview ? `
      <div class="card pad" style="margin-top:14px">
        <div class="row" style="gap:12px">
          <div class="petcard__av" style="width:56px;height:56px;background:${mix(breedById(pet.breed).coat.base, '#ffffff', 0.72)}">${petAvatar(pet)}</div>
          <div class="grow">
            <div style="font-weight:700">${esc(pet.name)}</div>
            <div class="tiny faint">${esc(breedById(pet.breed).name)} \u00b7 lives in ${esc(pet.home?.habitat === 'habitat-store' ? 'the pet store' : 'Habitat Pets')}</div>
          </div>
        </div>
        <div class="tiny faint" style="margin-top:10px">${(pet.crossings || []).length} crossing${(pet.crossings || []).length === 1 ? '' : 's'} logged on this record.</div>
      </div>

      <div class="section-title">What crosses <small>${esc(preview.modeLabel)}</small></div>
      <div class="card pad">
        <div class="tiny faint" style="margin-bottom:10px;line-height:1.55">The exact record the store receives: every field below goes, with any difference from the stored pet shown in the diff underneath.</div>
        <dl class="kv">
          ${preview.crosses.map((c) => `<dt>${esc(c.label)}</dt><dd>${esc(c.summary)}</dd>`).join('')}
        </dl>
        <details style="margin-top:12px">
          <summary class="tiny" style="cursor:pointer;font-weight:650;color:var(--clay-deep)">Show the exact JSON that crosses</summary>
          <textarea class="input" rows="7" readonly style="margin-top:8px;padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11px;min-height:150px">${esc(JSON.stringify(preview.record, null, 1))}</textarea>
        </details>
      </div>

      <div class="section-title">Diff against the stored pet <small>${preview.changes.length} field${preview.changes.length === 1 ? '' : 's'} changed</small></div>
      <div class="card pad">
        <div class="stack" style="gap:8px">
          ${preview.changes.map((ch) => `<div class="crossdiff">
            <div class="crossdiff__path">${esc(ch.path)}</div>
            <div class="tiny" style="line-height:1.5"><span class="faint">stored:</span> ${esc(diffValueText(ch.before))}</div>
            <div class="tiny" style="line-height:1.5"><span class="faint">crossing:</span> ${esc(diffValueText(ch.after))}</div>
          </div>`).join('')}
        </div>
        <div class="tiny faint" style="margin-top:10px;line-height:1.55">Everything else crosses exactly as stored: ${preview.unchangedKeys.map((k) => esc(S.crossingFieldLabel(k).toLowerCase())).join(', ')}.</div>
      </div>

      <div class="section-title">What stays here</div>
      <div class="card pad">
        <div class="stack" style="gap:10px">
          ${preview.stays.map((s) => `<div>
            <div style="font-weight:650;font-size:13.5px">${esc(s.label)}</div>
            <div class="tiny faint" style="line-height:1.5">${esc(s.detail)}</div>
          </div>`).join('')}
        </div>
      </div>

      <div class="section-title">Pass to the store</div>
      <div class="tiny faint" style="margin-bottom:10px;line-height:1.55">${mode === 'original' ? 'Under the current seam the pet itself crosses. The record stored here is marked as away at the store.' : 'Under the current seam a copy crosses and this stored pet stays here.'}</div>
      <button class="btn btn--primary btn--block" id="cross-out">${icon('swap')} ${mode === 'original' ? 'Send them across' : 'Send a copy across'}</button>
      <button class="btn btn--ghost btn--block" style="margin-top:8px" id="cross-import">${icon('upload')} Bring one in</button>

      ${(pet.crossings || []).length ? `<div class="section-title">Crossing log</div>
      <div class="journal">
        ${(pet.crossings || []).slice(0, 12).map((c) => `<div class="jentry">
          <div class="jentry__rail"><div class="jentry__dot" style="background:${c.direction === 'in' ? 'var(--sage)' : 'var(--sky)'}"></div></div>
          <div><div class="jentry__t">${c.direction === 'in' ? 'In from' : 'Out to'} ${esc(c.to || c.from || 'Habitat')}</div>
            <div class="jentry__w">${fmtDate(c.at)} \u00b7 ${esc(c.note || '')}</div></div>
        </div>`).join('')}
      </div>` : ''}
      ` : `<div class="empty">${icon('paw')}<h3>No pet to pass</h3><p>Adopt one first, then they can travel.</p></div>`}

      <div class="section-title">The record shape</div>
      <div class="card pad">
        <div class="tiny faint" style="line-height:1.6;margin-bottom:8px">Documented and versioned (version 1): the written specification lives in docs/record-shape.md. Anyone can build against it.</div>
        <pre style="font-family:ui-monospace,Menlo,monospace;font-size:10.5px;line-height:1.5;overflow-x:auto;margin:0;color:var(--ink-soft)">${esc(RECORD_SHAPE)}</pre>
      </div>
    `,
    mount: (root) => {
      root.querySelector('[data-toggle="crossing"]')?.addEventListener('click', () => {
        const res = S.setCrossingMode(!S.CROSSING.petCrossesItself, ctx.account);
        if (!res.ok) { toast(res.error, { kind: 'care' }); return; }
        sfx('tap');
        toast(res.mode === 'original' ? 'The pet itself crosses.' : 'A copy crosses; the original stays here.', { kind: 'care' });
        ctx.rerenderSoft();
      });
      root.querySelector('#cross-out')?.addEventListener('click', () => {
        if (!pet) return;
        const { mode: m, record } = S.prepareCrossing(pet);
        S.completeCrossingOut(pet);
        ctx.save();
        openSheet({
          title: 'Ready to cross',
          sub: `${m === 'original' ? 'The pet itself' : 'A copy'} went across. Logged on the record.`,
          body: `<textarea class="input" rows="7" readonly style="padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11px;min-height:150px">${esc(JSON.stringify(record, null, 2))}</textarea>
            <div class="tiny faint" style="margin-top:10px">${m === 'original' ? 'Your stored record is now marked as away at the store.' : 'Your stored pet stayed here.'} Hand this to the store, or copy it. The same record coming back lands as the same pet.</div>`,
          onMount: (body) => {
            body.querySelector('textarea')?.addEventListener('click', async (e) => {
              e.target.select();
              await copyToClipboard(e.target.value);
              toast('Copied for the store.', { kind: 'good' });
            });
          },
        });
        ctx.rerender();
      });
      root.querySelector('#cross-import')?.addEventListener('click', () => openImportSheet(ctx, 'pet'));
    },
  };
}

const RECORD_SHAPE = `{
  "format": "habitat.pet", "version": 1, "exportedAt": 0,
  "id": "pet_...", "name": "Pip",
  "kind": "dog" | "cat" | "monkey",
  "breed": "border-collie-id",
  "tier": "free" | "paid",
  "traits": ["athletic", "..."],
  "personality": "curious",
  "coat": { "base": "#..", "shade": "#..", "belly": "#..", "ear": "#..", "nose": "#..", "eye": "#.." },
  "quirk": "...", "stage": "newborn" | "young" | "adult", "seed": 0,
  "home":     { "habitat": "habitat-pets", "scene": "home", "residence": "..." },
  "resident": { "id": "owner_sam", "name": "Sam", "kind": "owner" },
  "care": {
    "needs": { "hunger", "thirst", "cleanliness", "energy", "happiness", "bond" },
    "lastTick", "lastSeen", "lastCare", "totalCareActions", "timesFed", "timesWatered",
    "timesGroomed", "timesPlayed", "timesPetted", "timesTrained", "careStreakDays",
    "lastCareDay", "neglectPeak", "daysTogether", "nameKnown", "lastActionAt"
  },
  "lineage": { "parents": [], "grandparents": [], "origin": "adopted", "siblings": [] },
  "crossings": [ { "at": 0, "direction": "in", "from": "...", "to": "...", "note": "..." } ],
  "ribbons":  [ { "id", "at", "class", "className", "place", "rank", "score" } ],
  "tricks": { "sit": 2 },
  "training": { "sit": { "progress": 0, "sessions": 0, "best": 0 } },
  "unlocks": ["toy-ball"], "accessory": null,
  "decor": [ { "item": "bed" | "bowl" | "toy-basket" | "plant" | "window-seat", "spot": "left" | "window" | "rug" | "right" | "table" | "sill" } ],
  "contest": { "obedience": { "rank": 0, "xp": 0, "entries": 0, "best": 0, "wins": 0, "qualifying": 0 } },
  "adventure": null | { "id", "spotId", "startedAt", "minutes", "createdAt", "moments", "step", "picks" },
  "adventuresDone": 0,
  "walkLog": [ { "at", "route", "routeId", "finds", "minutes" } ],
  "photos": [ { "id", "at", "image": "data:image/...", "sceneId", "sceneName", "phase", "dayPart", "mood", "stage", "dateLabel", "width", "height" } ],
  "memory": { "names", "visits", "lastVisitAt", "lastVisitPart", "lastVisitDay", "counts", "places", "foods", "games", "tricks", "toys", "rests", "firsts", "recent" },
  "rhythm": { "windDownDay", "windDownAt", "nightDay", "nightWakes" },
  "journal": [ { "at", "kind", "text" } ],
  "counters": { "feeds": 0, "waters": 0, "contests": 0, "...": 0 },
  "seasons": { "active": "autumn", "completed": [], "progress": {}, "baseline": {} },
  "times": { "createdAt", "homeAt", "clockOffsetMs", "stageEnteredAt": { "newborn", "young", "adult" }, "lastGrowthCheck" },
  "samples": { "peakBond": 0, "neglectRun": 0 },
  "flags": { "demo": false, "seeded": false },
  "adventureLog": [ { "at", "spot", "spotId", "finds", "story", "season", "path": [ { "moment", "choice", "reply", "story", "find" } ] } ],
  "crossing": { "from": "habitat-pets", "to": "habitat-store", "at": 0, "mode": "original" | "copy" }
}`;

/* ---------------------------------------------------------------- PET PROFILE */

export function petProfileScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to look at');
  const breed = breedById(pet.breed);
  const bond = E.bondSummary(pet);
  const tricks = Object.entries(pet.tricks || {});
  const memSummary = E.memorySummary(pet);
  const favSummary = E.favouriteSummary(pet);
  const album = E.photoAlbum(pet);
  const prefs = S.settings();
  const felt = prefs.careStyle === 'felt';
  const labels = prefs.seedLabel !== false;
  return {
    title: pet.name,
    sub: `${KINDS[pet.kind].label} \u00b7 ${breed.name} \u00b7 ${STAGES[pet.stage].label}`,
    html: `
      <div class="stage" style="aspect-ratio:1/1;background:${mix(breed.coat.base, '#f7ecd8', 0.86)};margin-bottom:14px">
        <div style="position:absolute;inset:0;display:grid;place-items:center"><div style="width:86%">${petSVG(breed, { stageId: pet.stage, mood: 'happy', accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null })}</div></div>
        ${labels && pet.flags?.seeded ? `<div style="position:absolute;top:12px;right:12px">${chip('Seed pet', 'sun')}</div>` : ''}
      </div>

      <div class="card pad">
        <div class="row row--between" style="margin-bottom:10px">
          <div>
            <div style="font-family:var(--font-display);font-size:19px">${esc(bond.label)}</div>
            <div class="tiny faint">${esc(bond.note)}</div>
          </div>
          <div class="tiny faint ${felt ? '' : 'mono'}">${felt ? esc(feelingWord('bond', bond.value)) : Math.round(bond.value)}</div>
        </div>
        <div class="meter__track" style="height:8px"><div class="meter__fill" style="width:${bond.value}%;background:linear-gradient(90deg,#d9758a,#e8a0a8)"></div></div>
      </div>

      <div class="section-title">Growing up</div>
      <div class="card pad">
        <div class="tiny faint" style="margin-bottom:8px">Life stages run on the real clock. They stay the same pet as they grow, and nothing rushes them.</div>
        <div class="growth">
          ${STAGE_ORDER.map((sid) => {
            const at = (pet.times?.stageEnteredAt || {})[sid] || null;
            const isNow = pet.stage === sid;
            const orderNow = STAGE_ORDER.indexOf(pet.stage);
            const orderThis = STAGE_ORDER.indexOf(sid);
            const reached = !!at || isNow;
            const ahead = orderThis > orderNow;
            return `<div class="growth-row ${isNow ? 'is-now' : ''} ${reached ? 'is-reached' : ''} ${ahead ? 'is-ahead' : ''}">
              <div class="growth-row__av">${reached ? petHeadSVG(breed, { stageId: sid, mood: isNow ? 'happy' : 'content' }) : ''}</div>
              <div class="grow">
                <div style="font-weight:650;font-size:13.5px">${esc(STAGES[sid].label)}</div>
                <div class="tiny faint">${esc(STAGES[sid].blurb)}</div>
              </div>
              <div class="tiny faint mono">${isNow ? 'now' : at ? fmtDate(at) : ahead ? 'ahead' : '\u2014'}</div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="section-title">Who they are</div>
      <div class="card pad">
        <dl class="kv">
          <dt>Breed</dt><dd>${esc(breed.name)}</dd>
          <dt>Personality</dt><dd>${esc(PERSONALITIES[pet.personality]?.label || pet.personality)}</dd>
          <dt>Traits</dt><dd>${(pet.traits || []).map((t) => esc(TRAITS[t]?.label || t)).join(', ') || '\u2014'}</dd>
          <dt>Tier</dt><dd>${pet.tier === 'paid' ? 'Rare' : 'Open to all'}</dd>
          <dt>Lives in</dt><dd>${esc(pet.home?.habitat === 'habitat-store' ? 'The Habitat pet store' : 'Habitat Pets')}</dd>
          <dt>Home</dt><dd>${esc(SCENES[pet.home?.scene]?.name || 'Living Room')}</dd>
          <dt>Resident</dt><dd>${esc(pet.resident?.name || 'You')}</dd>
          <dt>Age</dt><dd>${esc(E.ageText(pet))}</dd>
        </dl>
        <div class="banner banner--note" style="margin-top:12px">${icon('info')}<div>${esc(PERSONALITIES[pet.personality]?.line || '')} They ${esc(pet.quirk || 'have their own way of doing things')}.</div></div>
      </div>

      <div class="section-title">Favourite things <small>${favSummary.knownCount ? `${favSummary.knownCount} of 3 found` : 'still finding out'}</small></div>
      <div class="card pad">
        ${favSummary.rows.map((r) => `<div class="tiny" style="line-height:1.6;margin-bottom:3px">${r.known
          ? `<span class="fav-mark" role="img" aria-label="favourite">${icon('heart', 'fav-heart')}</span> <b>${esc(r.title)}:</b> ${esc(r.name)}`
          : `<span class="faint">${esc(r.title)}: ${r.hint ? `seems to like ${esc(r.hint)} so far` : 'still finding out'}</span>`}</div>`).join('')}
        <div class="tiny faint" style="margin-top:8px;line-height:1.55">Nothing here is chosen up front: ${esc(pet.name)} learns a favourite from what you actually feed, play with and settle down with.</div>
      </div>

      <div class="section-title">What they remember about you <small>${esc(memSummary.tier === 'stranger' ? 'still learning' : memSummary.tier)}</small></div>
      <div class="card pad">
        <dl class="kv">
          ${memSummary.rows.map((r) => `<dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd>`).join('')}
        </dl>
        ${memSummary.lines.length ? `<div class="divider"></div>
        <div class="tiny faint" style="margin-bottom:6px">Things ${esc(pet.name)} might say</div>
        ${memSummary.lines.slice(0, 4).map((l) => `<div class="tiny" style="line-height:1.55;margin-bottom:5px">&ldquo;${esc(l)}&rdquo;</div>`).join('')}` : `<div class="tiny faint" style="margin-top:10px;line-height:1.6">${esc(pet.name)} does not know you well enough yet to remember much. Come back, feed them, play, and they will start to keep track.</div>`}
      </div>

      <div class="section-title">Lineage</div>
      <div class="card pad">
        ${(pet.lineage?.parents || []).length || (pet.lineage?.grandparents || []).length ? `
          <dl class="kv">
            <dt>Parents</dt><dd>${(pet.lineage.parents || []).map((p) => esc(p.name || p)).join(', ') || '\u2014'}</dd>
            <dt>Grandparents</dt><dd>${(pet.lineage.grandparents || []).map((p) => esc(p.name || p)).join(', ') || '\u2014'}</dd>
          </dl>` : `<div class="tiny" style="line-height:1.6">No parents on record. Store-adopted pets start their own line \u2014 the fields are here and present from day one, empty and honest, ready for a generation that comes later.</div>`}
      </div>

      <div class="section-title">Tricks <small>${tricks.length}/${TRICKS.length}</small></div>
      <div class="card pad">
        ${tricks.length ? tricks.map(([id, lvl]) => {
          const t = TRICKS.find((x) => x.id === id);
          return `<div class="trickrow"><div class="grow"><div style="font-size:14px;font-weight:650">${esc(t?.name || id)}</div></div>
          <div class="trickrow__pips">${[1, 2, 3].map((i) => `<i class="${lvl >= i ? 'on' : ''}"></i>`).join('')}</div></div>`;
        }).join('') : '<div class="tiny faint">Nothing learned yet. Training is in the Train button on the home screen.</div>'}
      </div>

      <div class="section-title">Accessories</div>
      <div class="card pad">
        ${E.availableAccessories(pet).length ? `<div class="row wrap" style="gap:6px">
          <button class="chip ${!pet.accessory ? 'chip--sage' : ''}" data-acc="">None</button>
          ${E.availableAccessories(pet).map((a) => `<button class="chip ${pet.accessory === a.id ? 'chip--sage' : ''}" data-acc="${a.id}">${esc(a.name)}</button>`).join('')}
        </div>` : '<div class="tiny faint">Unlock accessories by playing. They will appear here.</div>'}
      </div>

      <div class="section-title">Album <small>${album.length} photograph${album.length === 1 ? '' : 's'}</small></div>
      <div class="card pad">
        ${album.length ? `<div class="photo-grid">
          ${album.map((ph) => `<button class="photo-thumb" data-album-photo="${esc(ph.id)}" aria-label="Photograph from ${esc(fmtDate(ph.at))}">
            <img src="${esc(ph.image)}" alt="">
          </button>`).join('')}
        </div>
        <div class="tiny faint" style="margin-top:8px">${album.length >= E.PHOTO_ALBUM_MAX ? `The album keeps the ${E.PHOTO_ALBUM_MAX} most recent photographs.` : 'Tap a photograph to see it, share it or save it as a picture.'}</div>` : '<div class="tiny faint">No photographs yet. The camera button is on the home screen, in the row under the room.</div>'}
      </div>

      <div class="section-title">The record</div>
      <div class="row" style="gap:8px">
        <button class="btn btn--ghost grow" id="prof-export">${icon('download')} Export</button>
        <button class="btn btn--ghost grow" id="prof-cross">${icon('swap')} Cross</button>
      </div>
      <button class="btn btn--ghost btn--block" style="margin-top:8px;color:var(--clay-deep)" id="prof-remove">${icon('logout')} Let go of ${esc(pet.name)}</button>
    `,
    mount: (root) => {
      root.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => {
        pet.accessory = b.dataset.acc || null;
        ctx.save();
        sfx('tap');
        ctx.rerender();
      }));
      root.querySelector('#prof-export')?.addEventListener('click', () => openExportSheet(ctx));
      root.querySelector('#prof-cross')?.addEventListener('click', () => ctx.go('link'));
      root.querySelectorAll('[data-album-photo]').forEach((b) => b.addEventListener('click', () => {
        const ph = album.find((p) => p.id === b.dataset.albumPhoto);
        if (ph) openPhotoSheet(ctx, ph, false);
      }));
      root.querySelector('#prof-remove')?.addEventListener('click', async () => {
        const ok = await confirmSheet({
          title: `Let go of ${pet.name}?`,
          sub: 'This removes the pet from your account on this device. Nothing is deleted anywhere else, and nothing bad happens to them.',
          confirmLabel: 'Let go',
          danger: true,
        });
        if (!ok) return;
        S.removePet(pet.id, ctx.account);
        S.save(true);
        ctx.reloadSession();
        toast('They went to a good home. You can adopt again any time.', { kind: 'care' });
      });
    },
  };
}

/* ---------------------------------------------------------------- AUTH */

export function signInScreen(ctx) {
  const accounts = S.getState().accounts;
  const others = accounts.filter((a) => a.role !== 'owner');
  return {
    title: 'Habitat Pets',
    sub: 'A cosy pet to raise',
    html: `
      <div class="center" style="padding:22px 0 14px">
        <div style="font-family:var(--font-display);font-size:30px;letter-spacing:-0.02em">Habitat Pets</div>
        <div style="width:110px;height:110px;margin:12px auto 8px;border-radius:50%;overflow:hidden;background:var(--cream-deep)">
          ${petHeadSVG(breedById('labrador'), { mood: 'happy' })}
        </div>
        <div class="tiny faint" style="margin-top:6px;max-width:300px;margin-left:auto;margin-right:auto;line-height:1.55">Hi! I'm a Labrador. See how my tail wags when I'm excited? My needs drift with the real clock — if you step away I'll get hungry and a little scruffy, but I'll never be lost. A meal or a brush and I'm right as rain.</div>
      </div>

      <div class="card pad">
        <button class="btn btn--primary btn--block" id="as-owner">${icon('user')} Continue as ${esc(S.DEMO_ACCOUNT.name)} <span class="chip chip--demo" style="margin-left:6px">demo owner</span></button>
        <div class="tiny faint center" style="margin-top:8px;line-height:1.55">${esc(S.accountAccess(S.DEMO_ACCOUNT).summary)} It can try every pet and item (so can any account), add seed pets, and switch the crossing seam. Nothing costs anything; there is no real sign-in.</div>
      </div>

      ${others.length ? `<div class="section-title">Or sign in</div>
      <div class="stack">${others.map((a) => `<button class="listrow" data-in="${esc(a.handle)}">
        <div class="listrow__ic">${icon('user')}</div>
        <div class="grow"><div class="listrow__t">${esc(a.name)}</div><div class="listrow__s">@${esc(a.handle)} \u00b7 ${(a.pets || []).length} pet${(a.pets || []).length === 1 ? '' : 's'}</div></div>
        ${icon('chev', 'listrow__chev')}
      </button>`).join('')}</div>` : ''}

      <div class="section-title">New here</div>
      <div class="card pad">
        <div class="field" style="margin-bottom:10px">
          <label for="su-name">Your name</label>
          <input class="input" id="su-name" maxlength="24" placeholder="What should pets call you?" autocomplete="name">
        </div>
        <div class="field">
          <label for="su-handle">A handle</label>
          <input class="input" id="su-handle" maxlength="18" placeholder="e.g. sam" autocapitalize="none" autocomplete="username">
        </div>
        <div class="tiny faint" style="margin:10px 0 12px">Accounts are local to this device. Nothing is sent anywhere.</div>
        <div id="su-err" class="tiny" style="color:var(--clay-deep);margin-bottom:8px"></div>
        <button class="btn btn--sage btn--block" id="do-signup">Create account</button>
      </div>
    `,
    mount: (root) => {
      root.querySelector('#as-owner')?.addEventListener('click', () => {
        S.signInAsOwner();
        ctx.reloadSession();
      });
      root.querySelectorAll('[data-in]').forEach((b) => b.addEventListener('click', () => {
        const res = S.signIn({ handle: b.dataset.in });
        if (res.ok) ctx.reloadSession();
        else toast(res.error, { kind: 'care' });
      }));
      root.querySelector('#do-signup')?.addEventListener('click', () => {
        const name = root.querySelector('#su-name').value.trim();
        const handle = root.querySelector('#su-handle').value.trim();
        const res = S.signUp({ name, handle });
        const err = root.querySelector('#su-err');
        if (!res.ok) { if (err) err.textContent = res.error; return; }
        ctx.reloadSession();
        toast(`Welcome, ${res.account.name}. Let's find you someone.`, { kind: 'good' });
        ctx.go('adopt');
      });
    },
  };
}

/* ---------------------------------------------------------------- EMPTY */

function needPet(ctx, verb) {
  return {
    title: 'No pet yet',
    sub: `You need a pet ${verb}`,
    html: `<div class="empty">
      <div class="empty__ic">${icon('paw')}</div>
      <h3>Nobody home yet</h3>
      <p>Meet a few pets and pick the one that picks you back.</p>
      <button class="btn btn--primary" id="go-adopt">Meet a pet</button>
    </div>`,
    mount: (root) => root.querySelector('#go-adopt')?.addEventListener('click', () => ctx.go('adopt')),
  };
}

function noPetScreenHTML(account, ctx) {
  const seeds = account?.role === 'owner';
  return `
  <div class="pet-hero">
    <div class="stage" style="aspect-ratio:400/260">
      ${sceneSVG('home', clockPhase(new Date()))}
      <div class="welcome-veil">
        <div class="welcome-card">
          <div class="empty__ic">${icon('paw')}</div>
          <h3>Nobody home yet</h3>
          <p>Meet a few pets, look closely at the differences between them, and pick the one that picks you back.</p>
          <button class="btn btn--primary" id="go-adopt">${icon('paw')} Meet a pet</button>
        </div>
      </div>
    </div>
  </div>
  <div class="card pad" style="margin-top:16px">
    <div style="font-weight:700;font-size:14px;margin-bottom:6px">How this works</div>
    <div class="tiny" style="line-height:1.65">Needs drift on the real clock, so a pet you leave alone will get hungry and a bit scruffy. They never die and are never lost &mdash; a good meal, a wash and some company always brings them back. Growth happens in real days. There is a demo clock in Settings if you want to see it now.</div>
  </div>
  ${seeds ? `<div class="section-title">Or start with a demo pet</div>
  <div class="tiny faint" style="margin-bottom:8px">These come pre-made on the demo owner account, clearly labelled as seed pets.</div>
  <div class="stack">
    <button class="listrow" id="seed-pet">
      <div class="listrow__ic">${icon('sparkle')}</div>
      <div class="grow"><div class="listrow__t">Add a seed pet</div><div class="listrow__s">A young Border Collie with a few days of history</div></div>
      ${icon('chev', 'listrow__chev')}
    </button>
  </div>` : ''}`;
}

function mountNoPet(root, ctx) {
  root.querySelector('#go-adopt')?.addEventListener('click', () => ctx.go('adopt'));
  root.querySelector('#seed-pet')?.addEventListener('click', () => {
    const pet = E.seedDemoPet({
      name: 'Bramble',
      breedId: 'bordercollie',
      owner: { id: ctx.account.id, name: ctx.account.name },
      stage: 'young',
      bond: 44,
    });
    const others = (ctx.pets || []).slice();
    ctx.addPet(pet);
    const seedEncounter = E.makeEncounter({ breedId: pet.breed, how: 'seeded', pet, name: pet.name, others });
    if (seedEncounter) S.recordEncounter(pet.breed, seedEncounter, ctx.account);
    ctx.selectPet(pet.id);
    toast('Bramble is here. Seed pet, clearly labelled.', { kind: 'good' });
    ctx.go('home');
  });
}

/* ---------------------------------------------------------------- ROOM DECORATOR */

/* A full-screen decorator: the room takes the top of the screen, the unlocked
   furnishings sit on the shelf strip along the bottom, and placements save
   into the pet's record so the room, the pet's habits and photographs all use
   the layout. */
export function decorateScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to decorate for');
  const phase = phaseFor(pet);
  const season = E.seasonState(pet).id;
  const breed = breedById(pet.breed);
  const saved = E.decorList(pet);
  const shelf = E.unlockedFurnishings(pet);
  const favRest = E.favouriteFor(pet, 'rest');
  const favRestLabel = favRest ? E.favouriteLabel('rest', favRest) : '';

  return {
    title: 'Decorate the room',
    sub: `${pet.name}'s room`,
    html: `
      <div class="decor-screen" id="decor-screen" role="dialog" aria-modal="true" aria-label="Decorate ${esc(pet.name)}'s room">
        <header class="decor-top">
          <div class="grow" style="min-width:0">
            <div class="decor-top__title">Decorate the room</div>
            <div class="decor-top__sub">${esc(pet.name)}'s room &middot; tap a piece, then a glowing spot</div>
          </div>
          <div class="row" style="gap:6px;flex:none">
            <button class="btn btn--sm btn--sage" id="decor-save" type="button">${icon('check')} Save</button>
            <button class="btn btn--sm btn--ghost" id="decor-back" type="button">${icon('back')} Back</button>
          </div>
        </header>
        <div class="decor-stage-wrap" id="decor-stage-wrap">
          <div class="decor-canvas" id="decor-canvas">
            <div class="decor-scene" id="decor-scene">${sceneSVG('home', phase, season, saved)}</div>
            <div class="decor-pet" id="decor-pet" aria-hidden="true">${petSVG(breed, { stageId: pet.stage, mood: 'content', accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null, label: pet.name })}</div>
            <div class="decor-spots" id="decor-spots">
              ${ROOM_SPOTS.map((s) => `<button class="decor-spot ${favRest === s.id ? 'is-fav' : ''}" type="button" data-spot="${s.id}" data-kind="${s.kind}" tabindex="-1" aria-label="${esc(s.label)} spot${favRest === s.id ? ', favourite resting spot' : ''}"><span class="decor-spot__dot" aria-hidden="true"></span>${favRest === s.id ? `<span class="decor-spot__heart" aria-hidden="true">${icon('heart')}</span>` : ''}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="decor-shelf">
          <div class="decor-shelf__head">
            <span class="decor-shelf__title">Furnishings</span>
            <span class="tiny faint">for ${esc(pet.name)}'s room${favRest ? ` \u00b7 favourite resting spot: ${esc(favRestLabel)}` : ''}</span>
          </div>
          <div class="decor-shelf__strip" id="decor-shelf" role="group" aria-label="Furnishings">
            ${shelf.map((f) => `<button class="decor-card" type="button" data-item="${f.id}" aria-pressed="false">
              <span class="decor-card__art" aria-hidden="true">${furnishingCardSVG(f.id)}</span>
              <span class="decor-card__n">${esc(f.name)}</span>
              <span class="decor-card__tag" hidden>in room</span>
            </button>`).join('')}
          </div>
          <div class="tiny faint decor-shelf__note" id="decor-note" role="status" aria-live="polite">Tap a piece to select it. Tap a placed piece to pick it up and move it.</div>
        </div>
      </div>
    `,
    mount: (root) => {
      const screenEl = root.querySelector('#decor-screen');
      if (!screenEl) return;
      const stageWrap = root.querySelector('#decor-stage-wrap');
      const canvas = root.querySelector('#decor-canvas');
      const sceneEl = root.querySelector('#decor-scene');
      const petEl = root.querySelector('#decor-pet');
      const noteEl = root.querySelector('#decor-note');
      const draft = {};
      saved.forEach((p) => { draft[p.item] = p.spot; });
      let selected = null;

      const spotById = (id) => ROOM_SPOTS.find((s) => s.id === id) || null;
      const itemById = (id) => FURNISHINGS.find((f) => f.id === id) || null;
      const layoutArray = () => Object.keys(draft).filter((k) => draft[k]).map((item) => ({ item, spot: draft[item] }));

      const fitCanvas = () => {
        if (!document.body.contains(canvas)) return;
        const box = stageWrap ? stageWrap.getBoundingClientRect() : null;
        if (!box || !box.width || !box.height) return;
        const scale = Math.max(box.width / 400, box.height / 260);
        const w = 400 * scale;
        const h = 260 * scale;
        canvas.style.width = `${Math.round(w)}px`;
        canvas.style.height = `${Math.round(h)}px`;
        canvas.style.left = `${Math.round((box.width - w) / 2)}px`;
        canvas.style.top = `${Math.round((box.height - h) / 2)}px`;
      };

      const placeSpots = () => {
        root.querySelectorAll('.decor-spot').forEach((b) => {
          const s = spotById(b.dataset.spot);
          if (!s) return;
          b.style.left = `${(s.x / 400) * 100}%`;
          b.style.top = `${(s.y / 260) * 100}%`;
        });
      };

      const sync = () => {
        sceneEl.innerHTML = sceneSVG('home', phase, season, layoutArray());
        const selItem = selected ? itemById(selected) : null;
        root.querySelectorAll('.decor-spot').forEach((b) => {
          const s = spotById(b.dataset.spot);
          const occupant = Object.keys(draft).find((k) => draft[k] === b.dataset.spot) || null;
          const can = !!(selItem && s && selItem.kinds.includes(s.kind));
          b.classList.toggle('is-can', can);
          b.classList.toggle('is-occupied', !!occupant);
          b.tabIndex = (can || occupant) ? 0 : -1;
          const label = occupant
            ? `${s.label}: ${(itemById(occupant) || {}).name || occupant}`
            : `${s.label} spot`;
          b.setAttribute('aria-label', label + (favRest === s.id ? ', favourite resting spot' : ''));
        });
        root.querySelectorAll('.decor-card').forEach((c) => {
          const on = c.dataset.item === selected;
          c.classList.toggle('is-sel', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
          const placed = !!draft[c.dataset.item];
          c.classList.toggle('is-placed', placed);
          const tag = c.querySelector('.decor-card__tag');
          if (tag) tag.hidden = !placed;
        });
        if (petEl) {
          const bedSpot = draft.bed ? spotById(draft.bed) : null;
          const px = bedSpot ? Math.max(112, Math.min(288, bedSpot.x)) : 200;
          petEl.style.left = `${(px / 400) * 100}%`;
          petEl.classList.toggle('is-settled', !!bedSpot);
        }
        if (noteEl) {
          if (!selected) {
            noteEl.textContent = 'Tap a piece to select it. Tap a placed piece to pick it up and move it.';
          } else {
            const item = itemById(selected);
            const tableOk = !!(item && item.kinds.includes('table'));
            noteEl.textContent = `${item ? item.name : 'Piece'} selected. Tap a glowing ${tableOk ? 'floor or table' : 'floor'} spot to place it.`;
          }
        }
      };

      root.querySelectorAll('.decor-card').forEach((c) => c.addEventListener('click', () => {
        const id = c.dataset.item;
        selected = selected === id ? null : id;
        sfx('tap');
        haptic('soft');
        sync();
      }));

      root.querySelectorAll('.decor-spot').forEach((b) => b.addEventListener('click', () => {
        const spot = spotById(b.dataset.spot);
        if (!spot) return;
        if (selected) {
          const item = itemById(selected);
          if (!item || !item.kinds.includes(spot.kind)) return;
          Object.keys(draft).forEach((k) => {
            if (draft[k] === spot.id && k !== selected) delete draft[k];
          });
          draft[selected] = spot.id;
          const name = item.name;
          selected = null;
          sfx('tap');
          haptic('light');
          sync();
          if (noteEl) noteEl.textContent = `${name} placed on the ${spot.label.toLowerCase()}. Tap another piece or Save.`;
          return;
        }
        const occupant = Object.keys(draft).find((k) => draft[k] === spot.id);
        if (!occupant) return;
        delete draft[occupant];
        selected = occupant;
        sfx('tap');
        haptic('soft');
        sync();
        if (noteEl) noteEl.textContent = `${(itemById(occupant) || {}).name || 'Piece'} picked up. Tap a glowing spot to place it.`;
      }));

      root.querySelector('#decor-save')?.addEventListener('click', () => {
        E.setDecor(pet, layoutArray());
        ctx.save();
        sfx('happy');
        haptic('success');
        toast(`Room saved for ${esc(pet.name)}.`, { kind: 'good' });
        ctx.go('home');
      });
      root.querySelector('#decor-back')?.addEventListener('click', () => {
        sfx('page');
        ctx.go('home');
      });

      placeSpots();
      sync();
      fitCanvas();
      requestAnimationFrame(fitCanvas);
      const onResize = () => fitCanvas();
      window.addEventListener('resize', onResize);

      let untrap = null;
      try {
        untrap = trapFocus(screenEl, {
          onEscape: () => root.querySelector('#decor-back')?.click(),
          initial: root.querySelector('.decor-card'),
        });
      } catch (e) {}
      const watch = setInterval(() => {
        if (!document.body.contains(canvas)) {
          window.removeEventListener('resize', onResize);
          if (untrap) { try { untrap(); } catch (e) {} untrap = null; }
          clearInterval(watch);
        }
      }, 900);
    },
  };
}

/* ---------------------------------------------------------------- SCENE PICKER */

export function openScenePicker(ctx) {
  const { pet } = ctx;
  if (!pet) return;
  const avail = E.unlockedScenes(pet);
  const locked = Object.values(SCENES).filter((s) => s.unlock && !(pet.unlocks || []).includes(s.unlock));
  openSheet({
    title: 'Scenes',
    sub: 'Where they spend their days.',
    body: `<div class="stack">
      ${avail.map((s) => `<button class="listrow" data-scene="${s.id}" style="${pet.home?.scene === s.id ? 'border-color:var(--clay)' : ''}">
        <div class="listrow__ic" style="padding:0;overflow:hidden;width:52px;height:36px;border-radius:8px">${sceneSVG(s.id, phaseFor(pet), E.seasonState(pet).id, s.id === 'home' ? E.decorList(pet) : null)}</div>
        <div class="grow"><div class="listrow__t">${esc(s.name)}</div><div class="listrow__s">${esc(s.blurb)}</div></div>
        ${pet.home?.scene === s.id ? chip('Here', 'sage') : icon('chev', 'listrow__chev')}
      </button>`).join('')}
      ${locked.map((s) => `<div class="listrow" style="opacity:0.6">
        <div class="listrow__ic">${icon('leaf')}</div>
        <div class="grow"><div class="listrow__t">${esc(s.name)}</div><div class="listrow__s">Locked \u2014 unlock by playing</div></div>
      </div>`).join('')}
    </div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-scene]').forEach((b) => b.addEventListener('click', () => {
        pet.home = { ...(pet.home || {}), scene: b.dataset.scene };
        E.noteScene(pet, b.dataset.scene);
        if (b.dataset.scene === 'garden') pet.counters.gardenVisits = (pet.counters.gardenVisits || 0) + 1;
        ctx.save(); closeSheet(); sfx('page'); ctx.rerender();
        try { document.getElementById('main')?.focus({ preventScroll: true }); } catch (e) {}
      }));
    },
  });
}

/* ---------------------------------------------------------------- UNLOCKS */

export function unlocksScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to unlock things for');
  const list = E.unlockStatus(pet);
  const groups = { toy: 'Toys', scene: 'Scenes', accessory: 'Accessories', perk: 'Perks' };
  return {
    title: 'Unlocked by play',
    sub: 'Earned, never bought',
    html: `
      <div class="tiny faint" style="margin-bottom:12px">Everything here is earned by caring for a pet. Nothing is purchasable, and there is no shop.</div>
      ${Object.entries(groups).map(([kind, label]) => {
        const items = list.filter((u) => u.kind === kind);
        if (!items.length) return '';
        return `<div class="section-title">${label}</div>
        <div class="stack">${items.map((u) => `<div class="listrow" style="${u.earned ? '' : 'opacity:0.72'}">
          <div class="listrow__ic" style="background:${u.earned ? mix(u.tint, '#ffffff', 0.78) : 'var(--cream-deep)'};color:${u.earned ? u.tint : 'var(--ink-faint)'}">${icon(u.icon)}</div>
          <div class="grow">
            <div class="listrow__t">${esc(u.name)} ${u.earned ? chip('earned', 'sage') : ''}</div>
            <div class="listrow__s">${esc(u.note)}</div>
            ${u.earned ? '' : `<div class="meter__track" style="height:4px;margin-top:6px"><div class="meter__fill" style="width:${u.progress}%;background:${u.tint}"></div></div>
            <div class="tiny faint" style="margin-top:3px">${esc(u.label)}</div>`}
          </div>
        </div>`).join('')}</div>`;
      }).join('')}
    `,
  };
}

/* ---------------------------------------------------------------- JOURNAL */

export function journalScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to remember');
  return {
    title: 'Their history',
    sub: `${pet.journal?.length || 0} moments`,
    html: `<div class="card pad">
      <div class="journal">
        ${(pet.journal || []).map((j) => `<div class="jentry">
          <div class="jentry__rail"><div class="jentry__dot"></div></div>
          <div class="grow"><div class="jentry__t">${esc(j.text)}</div><div class="jentry__w">${timeAgo(j.at)}</div></div>
        </div>`).join('') || '<div class="tiny faint">Nothing yet.</div>'}
      </div>
    </div>`,
  };
}
