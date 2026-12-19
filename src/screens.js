/* Habitat Pets — screens. One function per screen, returning HTML plus an
   optional mount hook. The router in app.js handles navigation. */

import { icon } from './icons.js';
import { petSVG, petHeadSVG, breedPortrait, mix } from './art.js';
import { sceneSVG, clockPhase, spotArt } from './scenes.js';
import {
  esc, el, toast, petNotice, openSheet, closeSheet, confirmSheet, meterHTML, chip,
  copyToClipboard, download, confetti, timeAgo, fmtClock, fmtDate, ordSuffix, pct,
} from './ui.js';
import { sfx, haptic } from './audio.js';
import {
  KINDS, BREEDS, breedById, breedsOf, PERSONALITIES, TRAITS, NEED_META, NEED_KEYS,
  STAGES, STAGE_ORDER, BOND_TIERS, bondTier, CONTEST_CLASSES, RANKS, UNLOCKS, TOYS,
  ACCESSORIES, ADVENTURE_SPOTS, SCENES, SEASONS, TRICKS, SPEECH, GAMES, pick,
} from './roster.js';
import * as E from './engine.js';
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
  const scene = SCENES[pet.home?.scene] || SCENES.home;
  const avail = new Set(E.unlockedScenes(pet).map((s) => s.id));
  const bond = E.bondSummary(pet);
  const stageP = E.stageProgress(pet);
  const scruff = E.scruffiness(pet);
  const dirt = E.dirtyLevel(pet);
  const greet = E.greetingFor(pet, phase);

  const html = `
  <div class="home">
    ${E.isDemoClock(pet) ? `<div class="banner banner--demo" style="margin-bottom:10px">${icon('info')}<div><b>Demo clock is on.</b> This pet's clock is ${E.formatDuration(Math.abs(pet.times.clockOffsetMs))} ${pet.times.clockOffsetMs > 0 ? 'ahead of' : 'behind'} the real one, so growth and needs run faster. Turn it off in Settings.</div></div>` : ''}
    <div class="pet-hero">
      <div class="stage" id="stage" style="aspect-ratio:400/260">
        ${sceneSVG(pet.home?.scene || 'home', phase)}
        <div class="pet-wrap mood-${mood}" id="pet-wrap"
             style="position:absolute;left:50%;bottom:2%;width:52%;transform:translateX(-50%);z-index:2">
          ${petSVG(breedById(pet.breed), {
            stageId: pet.stage,
            mood,
            sleeping: pet.care.asleepUntil && E.petNow(pet) < pet.care.asleepUntil,
            accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null,
            scruffy: scruff,
            dirt,
            label: pet.name,
          })}
        </div>
        <div class="pet-hero__name">
          <span>${esc(pet.name)}</span>
          ${stageChip(pet)}
        </div>
        <div class="pet-hero__badges">
          ${E.isDemoClock(pet) ? chip('Demo', 'demo') : ''}
          ${pet.flags?.seeded ? chip('Seed pet', 'sun') : ''}
        </div>
        <div class="pet-hero__bubble" id="pet-bubble">${esc(greet.line)}</div>
      </div>
    </div>

    <div class="card pad" style="margin-top:12px">
      <div class="row row--between" style="margin-bottom:8px">
        <div>
          <div style="font-size:14px;font-weight:700">${esc(bond.label)} &middot; bond ${Math.round(pet.care.needs.bond)}</div>
          <div class="tiny faint">${esc(bond.note)}</div>
        </div>
        <div class="row" style="gap:4px">
          ${icon('heart', '')}
        </div>
      </div>
      ${S.settings().showMeters ? `<div class="meters-grid">${NEED_KEYS.map((k) => meterHTML({
        key: k, label: NEED_META[k].label, value: pet.care.needs[k], color: NEED_META[k].color, icon: NEED_META[k].icon,
      })).join('')}</div>` : `<div class="tiny faint">Meters are hidden. Turn them back on in Settings.</div>`}
      ${stageP.next ? `<div class="divider"></div>
        <div class="row row--between tiny faint" style="margin-bottom:5px">
          <span>Growing toward ${STAGES[stageP.next].label.toLowerCase()}</span><span class="mono">${Math.round(stageP.pct)}%</span>
        </div>
        <div class="meter__track" style="height:6px"><div class="meter__fill" style="width:${stageP.pct}%;background:var(--sage)"></div></div>
        <div class="tiny faint" style="margin-top:5px">About ${E.formatDuration(stageP.remainingMs)} on the real clock (${E.ageText(pet)}).</div>` : ''}
    </div>

    <div class="carebar" id="carebar">
      ${careButton('feed', 'bowl', 'Feed', pet.care.needs.hunger < 35)}
      ${careButton('water', 'drop', 'Water', pet.care.needs.thirst < 35)}
      ${careButton('groom', 'brush', 'Brush', pet.care.needs.cleanliness < 40)}
      ${careButton('play', 'ball', 'Play', pet.care.needs.happiness < 35)}
      ${careButton('train', 'star', 'Train', false)}
      ${careButton('sleep', 'moon', 'Nap', pet.care.needs.energy < 30)}
      ${careButton('contest', 'medal', 'Contest', false)}
      ${careButton('adventure', 'map', 'Adventure', false)}
    </div>

    <div class="row" style="gap:8px;margin-top:10px">
      <button class="btn btn--ghost btn--sm grow" data-act="pet">${icon('hand')} Pet ${esc(pet.name)}</button>
      <button class="btn btn--ghost btn--sm" data-act="scenes">${icon('leaf')} Scenes</button>
    </div>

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
  return `<button class="carebtn carebtn--${act} ${urgent ? 'is-urgent' : ''}" data-care="${act}">
    ${urgent ? '<span class="carebtn__dot"></span>' : ''}
    ${icon(ic)}
    <span>${label}</span>
  </button>`;
}

function adventureSummary(pet) {
  if (!pet.adventure) return '';
  const ready = E.adventureReady(pet);
  const pctDone = E.adventureProgress(pet);
  const spot = ADVENTURE_SPOTS.find((s) => s.id === pet.adventure.spotId);
  if (ready) {
    return `<div class="card pad" style="margin-top:12px;border-color:rgba(125,154,107,0.5);background:rgba(125,154,107,0.08)" id="adv-banner">
      <div class="row row--between">
        <div class="row" style="gap:10px">
          <div style="width:36px;height:36px;border-radius:50%;background:var(--sage);color:#fff;display:grid;place-items:center">${icon('map')}</div>
          <div>
            <div style="font-weight:700;font-size:14px">${esc(pet.name)} is back from ${esc(spot ? spot.name : 'the walk')}</div>
            <div class="tiny faint">Bring them in to hear the story.</div>
          </div>
        </div>
      </div>
      <button class="btn btn--sage btn--block" style="margin-top:10px" data-act="collect">Welcome home</button>
    </div>`;
  }
  return `<div class="card pad" style="margin-top:12px" id="adv-banner">
    <div class="row row--between">
      <div class="row" style="gap:10px">
        <div style="width:36px;height:36px;border-radius:50%;background:var(--cream-deep);display:grid;place-items:center;color:var(--sky)">${icon('map')}</div>
        <div>
          <div style="font-weight:700;font-size:14px">Out at ${esc(spot ? spot.name : 'the meadow')}</div>
          <div class="tiny faint">Back ${timeAgo(pet.adventure.dueAt)}</div>
        </div>
      </div>
    </div>
    <div class="advtimeline"><div class="advtimeline__track"><div class="advtimeline__fill" style="width:${pctDone}%"></div></div></div>
  </div>`;
}

function todayCard(pet) {
  const quests = E.seasonQuests(pet);
  const season = E.seasonState(pet);
  const done = quests.filter((q) => q.complete).length;
  return `<div class="section-title">${esc(season.name)} <small>${done}/${quests.length} done</small></div>
  <div class="card pad">
    <div class="tiny faint" style="margin-bottom:8px">${esc(season.theme)}</div>
    ${quests.map((q) => `<div class="row row--between" style="padding:6px 0;border-bottom:1px solid var(--line)">
      <div class="grow">
        <div style="font-size:13.5px;font-weight:640">${q.complete ? '\u2713 ' : ''}${esc(q.title)}</div>
        <div class="tiny faint">${esc(q.ask)}</div>
      </div>
      <span class="chip ${q.complete ? 'chip--sage' : ''}">${q.current}/${q.need}</span>
    </div>`).join('')}
  </div>`;
}

/* ---------- home mount ---------- */

function mountHome(root, ctx) {
  const { pet } = ctx;
  const bubble = root.querySelector('#pet-bubble');
  const wrap = root.querySelector('#pet-wrap');

  const bubbleLines = [E.moodLine(pet, phaseFor(pet) === 'dawn' ? 'morning' : phaseFor(pet) === 'night' ? 'night' : 'day')];
  let bubbleIdx = 0;
  if (bubble) {
    bubble.addEventListener('click', () => {
      bubbleIdx = (bubbleIdx + 1) % bubbleLines.length;
      bubble.textContent = bubbleLines[bubbleIdx];
    });
    // slowly rotate pet-voiced lines while the screen is open
    const rotate = setInterval(() => {
      if (!document.body.contains(bubble)) { clearInterval(rotate); return; }
      const line = E.moodLine(pet, phaseFor(pet) === 'dawn' ? 'morning' : phaseFor(pet) === 'night' ? 'night' : 'day');
      bubble.style.animation = 'none';
      void bubble.offsetWidth;
      bubble.style.animation = 'bubble-in 380ms cubic-bezier(0.34, 1.56, 0.64, 1)';
      bubble.textContent = line;
    }, 16000);
  }

  // petting by pointer / touch
  let petTapAt = 0;
  if (wrap) {
    wrap.addEventListener('pointerdown', (e) => {
      const now = Date.now();
      if (now - petTapAt < 900) return;
      petTapAt = now;
      doPetting(root, ctx, e);
    });
  }

  root.querySelectorAll('[data-care]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx('tap');
      handleCare(btn.dataset.care, root, ctx);
    });
  });

  root.querySelector('[data-act="pet"]')?.addEventListener('click', (e) => {
    const r = wrap ? wrap.getBoundingClientRect() : { left: 0, top: 0, width: 200, height: 200 };
    doPetting(root, ctx, { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.5 });
  });
  root.querySelector('[data-act="scenes"]')?.addEventListener('click', () => openScenePicker(ctx));
  root.querySelector('[data-act="collect"]')?.addEventListener('click', () => collectAdventure(root, ctx));
}

function fxAt(root, x, y, glyph, cls = 'fx-heart') {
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
  const res = E.carePet(pet);
  ctx.save();
  sfx('pet');
  haptic('light');
  fxAt(root, e.clientX, e.clientY, '\u2764\ufe0f');
  if (Math.random() < 0.35) fxAt(root, e.clientX + (Math.random() * 30 - 15), e.clientY + 10, '\u2728', 'fx-spark');
  const bubble = root.querySelector('#pet-bubble');
  if (bubble) bubble.textContent = pick(SPEECH.pet);
  refreshMeters(root, pet);
  // switching moods live
  const moodWrap = root.querySelector('#pet-wrap');
  if (moodWrap) {
    moodWrap.className = `pet-wrap mood-${E.overallMood(pet)}` + (wrap?.classList.contains('is-petted') ? ' is-petted' : '');
  }
}

function refreshMeters(root, pet) {
  NEED_KEYS.forEach((k) => {
    const m = root.querySelector(`[data-meter="${k}"]`);
    if (!m) return;
    const fill = m.querySelector('.meter__fill');
    const val = m.querySelector('.meter__val');
    if (fill) fill.style.width = `${pct(pet.care.needs[k])}%`;
    if (val) val.textContent = Math.round(pet.care.needs[k]);
    m.classList.toggle('is-low', pet.care.needs[k] < 25);
  });
}

function handleCare(act, root, ctx) {
  const { pet } = ctx;
  switch (act) {
    case 'feed': return openFeedSheet(ctx, root);
    case 'water': {
      const res = E.careWater(pet);
      sfx('water');
      petNotice(pet, pick(SPEECH.water), { mood: 'care' });
      ctx.save();
      ctx.rerenderSoft();
      return;
    }
    case 'groom': return openGroomSheet(ctx, root);
    case 'play': return openPlaySheet(ctx, root);
    case 'train': return openTrainSheet(ctx, root);
    case 'sleep': {
      E.careSleep(pet);
      sfx('sleep');
      petNotice(pet, 'Curled up. Quiet, please.');
      ctx.save(); ctx.rerenderSoft();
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
  openSheet({
    title: `Feed ${pet.name}`,
    sub: `Hunger is at ${Math.round(pet.care.needs.hunger)}. ${pet.personality === 'picky' ? 'This one has opinions.' : ''}`,
    body: `<div class="stack">${foods.map((f) => `
      <button class="listrow" data-food="${f.id}">
        <div class="listrow__ic">${icon(f.ic)}</div>
        <div class="grow"><div class="listrow__t">${f.name}</div><div class="listrow__s">${f.note}</div></div>
        ${icon('chev', 'listrow__chev')}
      </button>`).join('')}</div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-food]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = E.careFeed(pet, b.dataset.food);
          sfx('feed');
          haptic('light');
          petNotice(pet, pick(SPEECH.feed));
          ctx.save();
          closeSheet();
          ctx.rerenderSoft();
        });
      });
    },
  });
}

function openGroomSheet(ctx, root) {
  const { pet } = ctx;
  openSheet({
    title: `Groom ${pet.name}`,
    sub: `Cleanliness is at ${Math.round(pet.care.needs.cleanliness)}.`,
    body: `<div class="stack">
      <button class="listrow" data-g="brush">
        <div class="listrow__ic">${icon('brush')}</div>
        <div class="grow"><div class="listrow__t">Brush the coat</div><div class="listrow__s">Steady, calming, +26 clean</div></div>
      </button>
      <button class="listrow" data-g="wash">
        <div class="listrow__ic">${icon('drop')}</div>
        <div class="grow"><div class="listrow__t">A proper wash</div><div class="listrow__s">Big lift, uses a little energy</div></div>
      </button>
    </div>`,
    onMount: (body) => {
      body.querySelectorAll('[data-g]').forEach((b) => {
        b.addEventListener('click', () => {
          E.careGroom(pet, b.dataset.g);
          sfx('brush');
          petNotice(pet, pick(SPEECH.groom));
          ctx.save(); closeSheet(); ctx.rerenderSoft();
        });
      });
    },
  });
}

function openPlaySheet(ctx, root) {
  const { pet } = ctx;
  const toys = E.availableToys(pet);
  const games = Object.values(GAMES);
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
        <div class="grow"><div class="listrow__t">${t.name}</div><div class="listrow__s">${t.note}</div></div>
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
    return `<div class="trickrow">
      <div class="grow">
        <div style="font-size:14px;font-weight:650">${esc(t.name)}</div>
        <div class="tiny faint">${esc(t.blurb)}</div>
      </div>
      <div class="trickrow__pips">${[1, 2, 3].map((i) => `<i class="${lvl >= i ? 'on' : ''}"></i>`).join('')}</div>
      <button class="btn btn--sm ${lvl >= t.levelMax ? '' : 'btn--sage'}" data-trick="${t.id}" ${lvl >= t.levelMax ? 'disabled' : ''}>
        ${lvl >= t.levelMax ? 'Known' : 'Teach'}
      </button>
    </div>`;
  }).join('');

  openSheet({
    title: 'Training',
    sub: `${pet.name} is at energy ${Math.round(pet.care.needs.energy)}. Tired pets learn slowly and honestly.`,
    body: `<div id="trick-list">${render()}</div>
      <div class="divider"></div>
      <button class="btn btn--ghost btn--block" id="name-check">${icon('user')} Practise their name</button>`,
    onMount: (body) => {
      const bind = () => {
        body.querySelectorAll('[data-trick]').forEach((b) => {
          if (b.disabled) return;
          b.addEventListener('click', () => runTrainAttempt(b.dataset.trick, ctx));
        });
      };
      bind();
      body.querySelector('#name-check')?.addEventListener('click', () => openNameGame(ctx));
    },
  });
}

function runTrainAttempt(trickId, ctx) {
  const { pet } = ctx;
  const res = E.trainPet(pet, trickId);
  ctx.save();
  if (res.maxed) { toast(`${pet.name} already has ${res.trick?.name} down perfectly.`); return; }
  if (res.ok) {
    sfx('right');
    haptic('light');
    petNotice(pet, pick(SPEECH.trickSuccess), { mood: 'good' });
    if (res.level === 3) { sfx('levelup'); confetti(14); }
  } else {
    sfx('wrong');
    petNotice(pet, pick(SPEECH.trickFail), { mood: 'care' });
  }
  // rebuild the sheet body in place
  const body = document.querySelector('.modal__body');
  if (body && body.querySelector('#trick-list')) {
    const lvlMap = TRICKS.map((t) => {
      const lvl = E.trickLevel(pet, t.id);
      return `<div class="trickrow">
        <div class="grow">
          <div style="font-size:14px;font-weight:650">${esc(t.name)}</div>
          <div class="tiny faint">${esc(t.blurb)}</div>
        </div>
        <div class="trickrow__pips">${[1, 2, 3].map((i) => `<i class="${lvl >= i ? 'on' : ''}"></i>`).join('')}</div>
        <button class="btn btn--sm ${lvl >= t.levelMax ? '' : 'btn--sage'}" data-trick="${t.id}" ${lvl >= t.levelMax ? 'disabled' : ''}>
          ${lvl >= t.levelMax ? 'Known' : 'Teach'}
        </button>
      </div>`;
    }).join('');
    body.querySelector('#trick-list').innerHTML = lvlMap;
    body.querySelectorAll('[data-trick]').forEach((b) => {
      if (b.disabled) return;
      b.addEventListener('click', () => runTrainAttempt(b.dataset.trick, ctx));
    });
  }
  ctx.rerenderSoft();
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
      <div class="tiny faint center" style="margin-top:12px" id="teach-fb">Say it warmly. Twice is better than once.</div>`,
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
            E.markNameKnown(pet, 0.5);
            E.carePet(pet);
            ctx.save();
            if (fb) fb.textContent = pick(SPEECH.nameLearned);
            if ((pet.care.nameKnown || 0) >= 1) {
              confetti(10);
              sfx('levelup');
              body.querySelector('#teach-opts').innerHTML = `<div class="center" style="grid-column:1/-1;padding:12px">
                <div style="font-size:26px">\u2764\ufe0f</div>
                <div style="font-weight:700;margin-top:4px">${esc(pet.name)} knows their name.</div>
                <div class="tiny faint">Bond up. Head-turns every time now.</div></div>`;
            }
          } else {
            sfx('wrong');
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
    <div class="seg">
      ${['all', 'dog', 'cat', 'monkey'].map((k) => `<button class="seg__btn ${state.kind === k ? 'is-on' : ''}" data-kind="${k}">${k === 'all' ? 'Everyone' : KINDS[k].plural}</button>`).join('')}
    </div>
    <div class="seg">
      ${['all', 'free', 'paid'].map((t) => `<button class="seg__btn ${state.tier === t ? 'is-on' : ''}" data-tier="${t}">${t === 'all' ? 'All' : t === 'free' ? 'Open' : 'Rare'}</button>`).join('')}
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
        ctx.storeFilter = { ...(ctx.storeFilter || {}), kind: b.dataset.kind };
        sfx('page'); ctx.rerender();
      }));
      root.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => {
        ctx.storeFilter = { ...(ctx.storeFilter || {}), tier: b.dataset.tier };
        sfx('page'); ctx.rerender();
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
    <div class="petcard__av" style="background:${mix(breed.coat.base, '#ffffff', 0.72)}">${petHeadSVG(breed, { stageId: 'young' })}</div>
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
  openSheet({
    title: `Meet a ${breed.name}`,
    sub: `${esc(breed.blurb)}`,
    body: `
      <div class="stage" style="aspect-ratio:1/1;background:${mix(breed.coat.base, '#ffffff', 0.78)};margin-bottom:14px">
        <div style="position:absolute;inset:0;display:grid;place-items:center">
          <div style="width:74%">${petSVG(breed, { stageId: stage, mood: 'happy', label: breed.name })}</div>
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
        const b = el('<button class="btn btn--primary" type="button">Adopt</button>');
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
  ctx.addPet(pet);
  S.markMet(cand.breedId, ctx.account);
  closeSheet();
  sfx('ribbon');
  confetti(22);
  toast(`<b>${esc(name)}</b> is yours. ${esc(cand.quirk)}`, { kind: 'good', ms: 5200 });
  ctx.selectPet(pet.id);
  ctx.go('home');
}

/* ---------------------------------------------------------------- CONTESTS */

export function contestsScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to enter a contest');
  const classes = CONTEST_CLASSES.map((c) => {
    const rp = E.rankProgress(pet, c.id);
    const state = pet.contest[c.id];
    return `<button class="classcard" data-class="${c.id}">
      <div class="classcard__ic" style="background:${mix(c.tint, '#ffffff', 0.78)};color:${c.tint}">${icon(c.icon)}</div>
      <div class="grow">
        <div class="row row--between">
          <div class="classcard__rank">${esc(rp.rank)}</div>
          <div class="tiny faint">${state.wins} win${state.wins === 1 ? '' : 's'}</div>
        </div>
        <div class="tiny faint">${esc(c.name)} \u00b7 ${esc(c.blurb)}</div>
        <div class="progressdots">${RANKS.map((_, i) => `<i class="${i <= rp.rankIndex ? 'on' : ''}"></i>`).join('')}</div>
      </div>
      ${icon('chev', 'listrow__chev')}
    </button>`;
  }).join('');

  const ribbons = (pet.ribbons || []).slice(0, 14);

  return {
    title: 'Contests',
    sub: `${pet.name} \u00b7 ${E.rankProgress(pet, 'obedience').rank} in Obedience`,
    html: `
      <div class="tiny faint" style="margin-bottom:10px">Judges look at preparation, not luck. Feed, rest and brush first \u2014 a tired or scruffy pet places honestly lower.</div>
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
  const cls = CONTEST_CLASSES.find((c) => c.id === r.class) || CONTEST_CLASSES[0];
  const colors = ['#c9a227', '#9aa3a9', '#b1743f'];
  const col = colors[Math.min(2, r.place - 1)] || '#9aa3a9';
  return `<div class="ribbon">
    <svg class="ribbon__medal" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M12 3h16l-5 13H17Z" fill="${cls.tint}" opacity="0.8"/>
      <circle cx="20" cy="26" r="11" fill="${col}"/>
      <circle cx="20" cy="26" r="8.4" fill="${mix(col, '#ffffff', 0.32)}"/>
      <text x="20" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#4a3a1a">${r.place}</text>
    </svg>
    <div>
      <div class="ribbon__t">${esc(r.className)} \u2014 ${ordSuffix(r.place)}</div>
      <div class="ribbon__s">${esc(r.rank)} class \u00b7 score ${r.score} \u00b7 ${fmtDate(r.at)}</div>
    </div>
  </div>`;
}

function openContestRun(classId, ctx) {
  const { pet } = ctx;
  const cls = CONTEST_CLASSES.find((c) => c.id === classId);
  const score = E.petContestScore(pet, classId);
  const n = pet.care.needs;
  const readiness = Math.round((n.energy * 0.3 + n.cleanliness * 0.2 + n.happiness * 0.3 + n.hunger * 0.1 + n.thirst * 0.1));
  const rp = E.rankProgress(pet, classId);
  openSheet({
    title: `${cls.name}`,
    sub: `Entering ${esc(pet.name)} at ${rp.rank} level.`,
    body: `
      <div class="row row--between" style="margin-bottom:12px">
        <div>
          <div class="tiny faint">Estimated form</div>
          <div style="font-family:var(--font-display);font-size:26px">${score}</div>
        </div>
        <div style="text-align:right">
          <div class="tiny faint">Readiness</div>
          <div style="font-weight:700;font-size:18px">${readiness}%</div>
        </div>
      </div>
      ${readiness < 55 ? `<div class="banner banner--note" style="margin-bottom:12px">${icon('warn')}<div>Low readiness. A hungry, tired or dirty pet does not perform. This is not a penalty for its own sake \u2014 it is the same pet, just not at their best today.</div></div>` : ''}
      <div class="tiny faint">Tricks: ${Object.keys(pet.tricks || {}).length}. Bond: ${Math.round(n.bond)}.</div>`,
    actions: [
      { label: 'Not yet' },
      { label: 'Enter', variant: 'sage', onClick: () => { runContestNow(classId, ctx); return false; } },
    ],
  });
}

function runContestNow(classId, ctx) {
  const { pet } = ctx;
  const result = E.runContest(pet, classId);
  ctx.save();
  const winner = result.place === 1;
  if (winner) { sfx('ribbon'); confetti(26); } else if (result.place <= 3) sfx('levelup'); else sfx('care');
  if (result.promoted) setTimeout(() => { sfx('levelup'); confetti(18); }, 500);

  const placeWord = ordSuffix(result.place);
  openSheet({
    title: winner ? 'First place' : `${placeWord} place`,
    sub: `${esc(result.className)} \u00b7 ${esc(result.rankAfter)}`,
    body: `
      <div class="center" style="padding:6px 0 14px">
        <div style="font-size:44px;line-height:1">${winner ? '\ud83c\udfc6' : result.place <= 3 ? '\ud83c\udf97\ufe0f' : '\ud83d\udc3e'}</div>
        <div style="font-family:var(--font-display);font-size:22px;margin-top:6px">${placeWord} of 6</div>
        <div class="tiny faint">Score ${result.score} \u00b7 +${result.xpGain} experience</div>
      </div>
      ${result.promoted ? `<div class="banner banner--note" style="margin-bottom:12px">${icon('sparkle')}<div><b>Promoted to ${esc(result.rankAfter)}.</b> The field will be harder from here.</div></div>` : ''}
      <div class="tiny faint" style="margin-bottom:6px">Field</div>
      <div class="stack" style="gap:4px">${result.field.map((s, i) => `
        <div class="row row--between" style="font-size:13px;${s === result.score ? 'font-weight:700' : ''}">
          <span>${ordSuffix(i + 1)}${s === result.score ? ` \u2014 ${esc(pet.name)}` : ''}</span>
          <span class="mono faint">${s}</span>
        </div>`).join('')}</div>
      <div class="tiny faint" style="margin-top:12px">${esc(winner ? pick(SPEECH.contestWin) : pick(SPEECH.contestLose))}</div>`,
  });
  ctx.rerenderSoft();
}

/* ---------------------------------------------------------------- ADVENTURES */

export function adventuresScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to send on an adventure');
  const phase = phaseFor(pet);
  const busy = !!pet.adventure;
  const ready = E.adventureReady(pet);
  const html = `
  ${pet.adventure ? `<div class="card pad" style="margin-bottom:14px">
    <div class="row row--between" style="margin-bottom:8px">
      <div>
        <div style="font-weight:700">${ready ? `${esc(pet.name)} is back` : `${esc(pet.name)} is out`}</div>
        <div class="tiny faint">${ready ? 'Bring them in.' : `Back ${timeAgo(pet.adventure.dueAt)}`}</div>
      </div>
      <span class="chip ${ready ? 'chip--sage' : ''}">${ready ? 'Ready' : 'Walking'}</span>
    </div>
    <div class="advtimeline"><div class="advtimeline__track"><div class="advtimeline__fill" style="width:${E.adventureProgress(pet)}%"></div></div></div>
    ${ready ? `<button class="btn btn--sage btn--block" style="margin-top:12px" data-act="collect">Welcome home</button>` : ''}
  </div>` : ''}

  <div class="tiny faint" style="margin-bottom:10px">Trips take real time. They come back tired, muddy and pleased with themselves, carrying something.</div>
  <div class="stack">
    ${ADVENTURE_SPOTS.map((s) => `
      <div class="advcard">
        <div class="advcard__art">${spotArt(s.id, phase)}</div>
        <div class="advcard__top">
          <div class="row row--between">
            <div class="advcard__title">${esc(s.name)}</div>
            <span class="chip">${s.minutes >= 60 ? `${Math.round(s.minutes / 60)} hr` : `${s.minutes} min`}</span>
          </div>
          <div class="advcard__desc">${esc(s.blurb)}</div>
          <button class="btn btn--block ${busy ? '' : 'btn--primary'}" style="margin-top:10px" data-spot="${s.id}" ${busy ? 'disabled' : ''}>
            ${busy ? 'Already out' : 'Send them'}
          </button>
        </div>
      </div>`).join('')}
  </div>
  ${(pet.adventureLog || []).length ? `<div class="section-title">Where they have been</div>
    <div class="stack">${pet.adventureLog.slice(0, 6).map((a) => `<div class="card pad">
      <div class="row row--between"><div style="font-weight:650;font-size:14px">${esc(a.spot)}</div><div class="tiny faint">${timeAgo(a.at)}</div></div>
      <div class="tiny" style="margin-top:5px;line-height:1.5">${esc(a.story)}</div>
      <div class="row wrap" style="gap:5px;margin-top:8px">${a.finds.map((f) => chip(f, 'sun')).join('')}</div>
    </div>`).join('')}</div>` : ''}
  `;

  return {
    title: 'Adventures',
    sub: 'Short trips, real time, something to report',
    html,
    mount: (root) => {
      root.querySelectorAll('[data-spot]').forEach((b) => b.addEventListener('click', () => {
        const res = E.sendAdventure(pet, b.dataset.spot);
        if (!res) return;
        ctx.save();
        sfx('page');
        petNotice(pet, res.petLine, { mood: 'adventure' });
        toast(`${esc(pet.name)} will be back ${timeAgo(res.dueAt)}.`, { kind: 'adventure' });
        ctx.rerender();
      }));
      root.querySelector('[data-act="collect"]')?.addEventListener('click', () => collectAdventure(root, ctx));
    },
  };
}

function collectAdventure(root, ctx) {
  const { pet } = ctx;
  const res = E.collectAdventure(pet);
  if (!res) return;
  ctx.save();
  sfx('ribbon');
  const story = res.story;
  openSheet({
    title: 'Back from the walk',
    sub: `${esc(res.spot.name)} \u00b7 ${esc(pet.name)}`,
    body: `
      <div class="advcard__art" style="border-radius:var(--r-md);overflow:hidden;height:110px;margin-bottom:12px">${spotArt(res.spot.id, phaseFor(pet))}</div>
      <div class="tiny" style="line-height:1.62">${esc(story)}</div>
      <div class="section-title" style="margin:16px 2px 8px">Brought back</div>
      <div class="row wrap" style="gap:6px">${res.finds.map((f) => chip(f, 'sun')).join('')}</div>
      <div class="tiny faint" style="margin-top:16px">${esc(res.petLine)}</div>`,
  });
  ctx.rerenderSoft();
}

/* ---------------------------------------------------------------- BOOK */

export function bookScreen(ctx) {
  const { account, pets } = ctx;
  const book = E.bookState(pets, S.metMap(account));
  const seen = book.filter((b) => b.seen).length;
  const byKind = { dog: [], cat: [], monkey: [] };
  book.forEach((b) => byKind[b.breed.kind].push(b));

  return {
    title: 'The collection book',
    sub: `${seen} of ${BREEDS.length} breeds met`,
    html: `
      <div class="card pad" style="margin-bottom:14px">
        <div class="row row--between" style="margin-bottom:8px">
          <div style="font-weight:700;font-size:14px">Breeds met or adopted</div>
          <div class="tiny faint mono">${seen}/${BREEDS.length}</div>
        </div>
        <div class="meter__track" style="height:8px"><div class="meter__fill" style="width:${(seen / BREEDS.length) * 100}%;background:linear-gradient(90deg,var(--sage),var(--sun))"></div></div>
      </div>
      ${Object.entries(byKind).map(([kind, list]) => `
        <div class="section-title">${esc(KINDS[kind].plural)} <small>${list.filter((b) => b.seen).length}/${list.length}</small></div>
        <div class="bookgrid">
          ${list.map((b) => `<button class="bookslot ${b.seen ? '' : 'is-unmet'}" data-breed="${b.breed.id}">
            ${b.adopted ? '<span class="bookslot__mark">yours</span>' : b.seen ? '<span class="bookslot__mark bookslot__mark--met">met</span>' : ''}
            <div class="bookslot__av" style="background:${b.seen ? mix(b.breed.coat.base, '#ffffff', 0.74) : 'var(--cream-deep)'}">${petHeadSVG(b.breed, { stageId: 'adult' })}</div>
            <div class="bookslot__n">${b.seen ? esc(b.breed.name) : '???'}</div>
          </button>`).join('')}
        </div>`).join('')}
    `,
    mount: (root) => {
      root.querySelectorAll('[data-breed]').forEach((b) => b.addEventListener('click', () => {
        const breed = breedById(b.dataset.breed);
        const entry = book.find((x) => x.breed.id === breed.id);
        openSheet({
          title: entry.seen ? breed.name : 'Not met yet',
          sub: entry.seen ? KINDS[breed.kind].label : 'Visit the pet store to meet this one.',
          body: entry.seen ? `
            <div class="stage" style="aspect-ratio:1/1;background:${mix(breed.coat.base, '#ffffff', 0.8)};margin-bottom:12px">
              <div style="position:absolute;inset:0;display:grid;place-items:center"><div style="width:70%">${petSVG(breed, { stageId: 'adult', mood: 'happy' })}</div></div>
            </div>
            <div class="tiny" style="line-height:1.55">${esc(breed.blurb)}</div>
            <dl class="kv" style="margin-top:12px">
              <dt>Tier</dt><dd>${breed.tier === 'paid' ? 'Rare' : 'Open to all'}</dd>
              <dt>Adopted</dt><dd>${entry.adopted}</dd>
              <dt>Personalities</dt><dd>${breed.personalities.map((p) => esc(PERSONALITIES[p].label)).join(', ')}</dd>
            </dl>` : `<div class="empty">${icon('search')}<p>You have not met this breed yet.</p></div>`,
        });
      }));
    },
  };
}

/* ---------------------------------------------------------------- ACCOUNT */

export function accountScreen(ctx) {
  const { account, pets } = ctx;
  const isOwner = account?.role === 'owner';
  return {
    title: 'Account',
    sub: account ? `@${esc(account.handle)}` : 'Not signed in',
    html: `
      <div class="card pad">
        <div class="row" style="gap:12px">
          <div style="width:52px;height:52px;border-radius:50%;background:var(--cream-deep);display:grid;place-items:center;color:var(--clay)">${icon('user')}</div>
          <div class="grow">
            <div style="font-weight:700;font-size:16px">${esc(account?.name || 'Guest')}</div>
            <div class="tiny faint">@${esc(account?.handle || 'guest')} \u00b7 ${isOwner ? 'Owner account' : 'Local account'}</div>
          </div>
          ${isOwner ? chip('Everything', 'sun') : chip('Free', 'sage')}
        </div>
        ${isOwner ? `<div class="banner banner--note" style="margin-top:12px">${icon('info')}<div>This is the owner account. It has access to everything and pays for nothing. Nothing in Habitat Pets costs anything, for anyone.</div></div>` : ''}
        ${account?.localOnly ? `<div class="tiny faint" style="margin-top:10px">Saved on this device only. The data shape is ready for a backend; there isn't one yet.</div>` : ''}
      </div>

      <div class="section-title">Your pets <small>${pets.length}</small></div>
      ${pets.length ? `<div class="stack">${pets.map((p) => `<div class="listrow">
        <div class="petcard__av" style="width:44px;height:44px">${petAvatar(p)}</div>
        <div class="grow"><div class="listrow__t">${esc(p.name)}</div><div class="listrow__s">${esc(breedById(p.breed).name)} \u00b7 ${esc(STAGES[p.stage].label)}${p.flags?.seeded ? ' \u00b7 seed pet' : ''}</div></div>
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

export function settingsScreen(ctx) {
  const s = S.settings();
  const pet = ctx.pet;
  return {
    title: 'Settings',
    sub: 'Sound, time, honesty',
    html: `
      <div class="card pad">
        ${toggleRow('sound', 'Sound', 'Little clicks and chimes. Nothing loud.', s.sound)}
        ${toggleRow('showMeters', 'Show care meters', 'Turn off for a softer, less managerial game.', s.showMeters)}
        ${toggleRow('gentleMode', 'Gentle mode', 'Keeps notifications kind and never nags.', s.gentleMode)}
        ${toggleRow('seedLabel', 'Label seed and demo content', 'Honest badges on anything not raised by you.', s.seedLabel)}
      </div>

      ${pet ? `<div class="section-title">Demo clock <small>for testing</small></div>
      <div class="card pad">
        <div class="tiny faint" style="margin-bottom:10px;line-height:1.55">Care and growth run on the real clock. This shifts one pet's clock forward so growth and decay can be tested without waiting. It is labelled everywhere it is active and written into the record, so an export never lies about it.</div>
        <div class="row row--between" style="margin-bottom:10px">
          <div>
            <div style="font-weight:650;font-size:14px">${E.isDemoClock(pet) ? 'Clock is shifted' : 'Clock is real time'}</div>
            <div class="tiny faint">${E.isDemoClock(pet) ? `${E.formatDuration(Math.abs(pet.times.clockOffsetMs))} ${pet.times.clockOffsetMs > 0 ? 'ahead' : 'behind'}` : 'Following this device'}</div>
          </div>
          ${E.isDemoClock(pet) ? chip('Demo', 'demo') : chip('Real time', 'sage')}
        </div>
        <div class="row wrap" style="gap:6px">
          <button class="btn btn--sm btn--ghost" data-clock="1">+1 hour</button>
          <button class="btn btn--sm btn--ghost" data-clock="6">+6 hours</button>
          <button class="btn btn--sm btn--ghost" data-clock="24">+1 day</button>
          <button class="btn btn--sm btn--ghost" data-clock="96">+4 days</button>
          <button class="btn btn--sm btn--ghost" data-clock="0" ${E.isDemoClock(pet) ? '' : 'disabled'}>Reset</button>
        </div>
      </div>` : ''}

      <div class="section-title">The Habitat link</div>
      <div class="card pad">
        <div class="settingrow" style="border-bottom:none">
          <div class="grow">
            <div class="settingrow__t">One pet, one record</div>
            <div class="settingrow__s">Pets cross between Habitat's pet store and here as the same pet. Care state travels with them, and every crossing is logged on the record.</div>
          </div>
        </div>
        <div class="settingrow">
          <div class="grow">
            <div class="settingrow__t">The pet itself crosses</div>
            <div class="settingrow__s">When off, a copy crosses and the original stays here. This is the one seam that controls it${ctx.account?.role === 'owner' ? ' \u2014 and you are the owner, so it is yours to flip' : ''}.</div>
          </div>
          <button class="switch" role="switch" aria-checked="${S.CROSSING.petCrossesItself}" data-toggle="crossing" aria-label="Pet itself crosses"></button>
        </div>
      </div>

      <div class="section-title">This device</div>
      <div class="card pad" style="padding-top:4px">
        ${settingRow('Reset all data', 'Wipes every account and pet on this device.', `<button class="btn btn--sm btn--ghost" id="reset-all" style="color:var(--clay-deep)">Reset</button>`)}
      </div>
      <div class="tiny faint center" style="margin:18px 0 6px">Habitat Pets \u00b7 local-first \u00b7 no payments, no store, nothing for sale</div>
    `,
    mount: (root) => {
      root.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
        const key = b.dataset.toggle;
        if (key === 'crossing') {
          S.CROSSING.petCrossesItself = !S.CROSSING.petCrossesItself;
          b.setAttribute('aria-checked', String(S.CROSSING.petCrossesItself));
          toast(S.CROSSING.petCrossesItself ? 'The pet itself crosses.' : 'A copy crosses; the original stays here.', { kind: 'care' });
          return;
        }
        const v = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(v));
        S.setSetting(key, v);
        if (key === 'sound') { sfx('tap'); if (v) ctx.applySound(); else ctx.applySound(); }
        if (key === 'showMeters') ctx.rerenderSoft();
      }));
      root.querySelectorAll('[data-clock]').forEach((b) => b.addEventListener('click', () => {
        const hrs = Number(b.dataset.clock);
        if (hrs === 0) E.setDemoClock(pet, 0);
        else E.advanceDemoClock(pet, hrs * 3600000);
        E.tick(pet);
        S.savePet(pet, ctx.account);
        sfx('tap');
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
    <button class="switch" role="switch" aria-checked="${!!value}" data-toggle="${key}" aria-label="${esc(title)}"></button>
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
    S.completeCrossingIn(res.pet);
    ctx.addPet(res.pet);
    S.markMet(res.pet.breed, ctx.account);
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

export function crossingScreen(ctx) {
  const { pet, account } = ctx;
  const mode = S.CROSSING.petCrossesItself ? 'original' : 'copy';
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
          ${account?.role === 'owner' ? `<span class="chip chip--sun">owner setting</span>` : ''}
        </div>
      </div>

      ${pet ? `
      <div class="card pad">
        <div class="row" style="gap:12px">
          <div class="petcard__av" style="width:56px;height:56px;background:${mix(breedById(pet.breed).coat.base, '#ffffff', 0.72)}">${petAvatar(pet)}</div>
          <div class="grow">
            <div style="font-weight:700">${esc(pet.name)}</div>
            <div class="tiny faint">${esc(breedById(pet.breed).name)} \u00b7 lives in ${esc(pet.home?.habitat === 'habitat-store' ? 'the pet store' : 'Habitat Pets')}</div>
          </div>
        </div>
        <div class="tiny faint" style="margin-top:10px">${(pet.crossings || []).length} crossing${(pet.crossings || []).length === 1 ? '' : 's'} logged on this record.</div>
      </div>

      <div class="section-title">Pass to the store</div>
      <div class="tiny faint" style="margin-bottom:10px;line-height:1.55">Produces the exact record the store ingests. ${mode === 'original' ? 'Under the current setting the pet itself crosses.' : 'Under the current setting a copy crosses and this one stays here.'}</div>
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
        <div class="tiny faint" style="line-height:1.6;margin-bottom:8px">Documented and versioned. Anyone can build against it.</div>
        <pre style="font-family:ui-monospace,Menlo,monospace;font-size:10.5px;line-height:1.5;overflow-x:auto;margin:0;color:var(--ink-soft)">${esc(RECORD_SHAPE)}</pre>
      </div>
    `,
    mount: (root) => {
      root.querySelector('#cross-out')?.addEventListener('click', () => {
        if (!pet) return;
        const { mode: m, record } = S.prepareCrossing(pet);
        S.completeCrossingOut(pet);
        ctx.save();
        openSheet({
          title: 'Ready to cross',
          sub: `${m === 'original' ? 'The pet itself' : 'A copy'} went across. Logged on the record.`,
          body: `<textarea class="input" rows="7" readonly style="padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11px;min-height:150px">${esc(JSON.stringify(record, null, 2))}</textarea>
            <div class="tiny faint" style="margin-top:10px">Hand this to the store, or copy it. The same record coming back lands as the same pet.</div>`,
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
  "format": "habitat.pet", "version": 1,
  "id": "pet_...",
  "name": "Pip",
  "kind": "dog" | "cat" | "monkey",
  "breed": "border-collie-id",
  "tier": "free" | "paid",
  "traits": ["athletic", "..."],
  "personality": "curious",
  "coat": { "base": "#..", "belly": "#..", ... },
  "stage": "newborn" | "young" | "adult",
  "home":     { "habitat": "habitat-pets", "scene": "home", "residence": "..." },
  "resident": { "id": "owner_sam", "name": "Sam" },
  "care": {
    "needs": { "hunger", "thirst", "cleanliness",
               "energy", "happiness", "bond" },
    "lastTick": 0, "lastSeen": 0, "totalCareActions": 0
  },
  "lineage": { "parents": [], "grandparents": [], "origin": "adopted" },
  "crossings": [ { "at": 0, "direction": "in", "from": "...", "to": "..." } ],
  "ribbons":  [ { "class": "obedience", "place": 1, "rank": "Novice" } ],
  "tricks": { "sit": 2 },
  "unlocks": ["toy-ball"],
  "contest": { "obedience": { "rank": 0, "xp": 0 } },
  "adventure": null | { "spotId", "dueAt" },
  "seasons": { "active": "autumn", "completed": [] },
  "times": { "createdAt": 0, "clockOffsetMs": 0 },
  "flags": { "demo": false, "seeded": false }
}`;

/* ---------------------------------------------------------------- PET PROFILE */

export function petProfileScreen(ctx) {
  const { pet } = ctx;
  if (!pet) return needPet(ctx, 'to look at');
  const breed = breedById(pet.breed);
  const bond = E.bondSummary(pet);
  const tricks = Object.entries(pet.tricks || {});
  return {
    title: pet.name,
    sub: `${KINDS[pet.kind].label} \u00b7 ${breed.name} \u00b7 ${STAGES[pet.stage].label}`,
    html: `
      <div class="stage" style="aspect-ratio:1/1;background:${mix(breed.coat.base, '#ffffff', 0.76)};margin-bottom:14px">
        <div style="position:absolute;inset:0;display:grid;place-items:center"><div style="width:74%">${petSVG(breed, { stageId: pet.stage, mood: 'happy', accessory: pet.accessory ? ACCESSORIES[pet.accessory]?.style : null })}</div></div>
        ${pet.flags?.seeded ? `<div style="position:absolute;top:12px;right:12px">${chip('Seed pet', 'sun')}</div>` : ''}
      </div>

      <div class="card pad">
        <div class="row row--between" style="margin-bottom:10px">
          <div>
            <div style="font-family:var(--font-display);font-size:19px">${esc(bond.label)}</div>
            <div class="tiny faint">${esc(bond.note)}</div>
          </div>
          <div class="tiny faint mono">${Math.round(bond.value)}</div>
        </div>
        <div class="meter__track" style="height:8px"><div class="meter__fill" style="width:${bond.value}%;background:linear-gradient(90deg,#d9758a,#e8a0a8)"></div></div>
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
        <div class="tiny faint" style="margin-top:6px;max-width:300px;margin-left:auto;margin-right:auto;line-height:1.55">Adopt one pet. Learn their face, their moods, their particular way of asking for things.</div>
      </div>

      <div class="card pad">
        <button class="btn btn--primary btn--block" id="as-owner">${icon('user')} Continue as Sam <span class="chip chip--sun" style="margin-left:6px">owner</span></button>
        <div class="tiny faint center" style="margin-top:8px">The owner account has access to everything and pays for nothing. Nothing here costs anything.</div>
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
  <div class="empty" style="padding-top:44px">
    <div class="empty__ic">${icon('paw')}</div>
    <h3>Nobody home yet</h3>
    <p>Meet a few pets, look closely at the differences between them, and pick the one that picks you back.</p>
    <button class="btn btn--primary" id="go-adopt">${icon('paw')} Meet a pet</button>
  </div>
  <div class="card pad" style="margin-top:16px">
    <div style="font-weight:700;font-size:14px;margin-bottom:6px">How this works</div>
    <div class="tiny" style="line-height:1.65">Needs drift on the real clock, so a pet you leave alone will get hungry and a bit scruffy. They never die and are never lost &mdash; a good meal, a wash and some company always brings them back. Growth happens in real days. There is a demo clock in Settings if you want to see it now.</div>
  </div>
  ${seeds ? `<div class="section-title">Or start with a demo pet</div>
  <div class="tiny faint" style="margin-bottom:8px">These come pre-made on the owner account, clearly labelled as seed pets.</div>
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
    ctx.addPet(pet);
    ctx.selectPet(pet.id);
    toast('Bramble is here. Seed pet, clearly labelled.', { kind: 'good' });
    ctx.go('home');
  });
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
        <div class="listrow__ic" style="padding:0;overflow:hidden;width:52px;height:36px;border-radius:8px">${sceneSVG(s.id, phaseFor(pet))}</div>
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
        if (b.dataset.scene === 'garden') pet.counters.gardenVisits = (pet.counters.gardenVisits || 0) + 1;
        ctx.save(); closeSheet(); sfx('page'); ctx.rerender();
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
