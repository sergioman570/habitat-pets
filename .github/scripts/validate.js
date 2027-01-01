/* Static validator for Habitat Pets data tables.
   Catches the class of bug that broke the first build: a trait, personality,
   breed or icon referenced in data but missing from its table.
   Run with: node /scratchpad/validate.js */

const fs = require('fs');
const path = require('path');
const os = require('os');

const SRC = path.resolve(process.argv[2] || './src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

let failures = 0;
const fail = (msg) => { console.log('FAIL  ' + msg); failures++; };
const ok = (msg) => console.log('ok    ' + msg);

/* Build a tiny .mjs shim next to the module so a CommonJS validator can
   import the ES modules the app actually ships. */
async function main() {
  const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hpcheck-'));
  const shim = path.join(shimDir, 'roster_shim.mjs');
  fs.writeFileSync(shim, `export * from '${SRC}/roster.js';\n`);
  const roster = await import('file://' + shim);

  const {
    BREEDS, TRAITS, PERSONALITIES, KINDS, SCENES, TOYS, ACCESSORIES,
    UNLOCKS, ADVENTURE_SPOTS, ADVENTURE_MOMENTS, TRICKS, TRAINING_TELLS, HERBARIUM, GAMES, SPEECH, SEASONS, SEASON_FINDS, SEASONAL_CLASSES, WALK_ROUTES,
  } = roster;

  /* 1. every breed trait exists */
  const traitKeys = new Set(Object.keys(TRAITS));
  for (const b of BREEDS) {
    for (const t of b.traits || []) {
      if (!traitKeys.has(t)) fail(`breed ${b.id}: unknown trait "${t}"`);
    }
  }
  ok('breed traits all resolve');

  /* 2. every breed personality exists */
  const persKeys = new Set(Object.keys(PERSONALITIES));
  for (const b of BREEDS) {
    for (const p of b.personalities || []) {
      if (!persKeys.has(p)) fail(`breed ${b.id}: unknown personality "${p}"`);
    }
  }
  ok('breed personalities all resolve');

  /* 3. every personality has label + line + mods */
  for (const [k, p] of Object.entries(PERSONALITIES)) {
    if (!p.label) fail(`personality ${k}: missing label`);
    if (!p.line) fail(`personality ${k}: missing line`);
    if (!p.mods || typeof p.mods !== 'object') fail(`personality ${k}: missing mods`);
  }
  ok('personalities are complete');

  /* 4. every trait has label + note */
  for (const [k, t] of Object.entries(TRAITS)) {
    if (!t.label) fail(`trait ${k}: missing label`);
    if (!t.note) fail(`trait ${k}: missing note`);
  }
  ok('traits are complete');

  /* 5. breed required fields */
  const needed = ['id', 'kind', 'name', 'tier', 'blurb', 'coat', 'marks', 'build', 'personalities', 'traits'];
  const ids = new Set();
  for (const b of BREEDS) {
    for (const f of needed) if (b[f] === undefined) fail(`breed ${b.id}: missing field ${f}`);
    if (ids.has(b.id)) fail(`duplicate breed id ${b.id}`);
    ids.add(b.id);
    if (!KINDS[b.kind]) fail(`breed ${b.id}: unknown kind ${b.kind}`);
    if (!['free', 'paid'].includes(b.tier)) fail(`breed ${b.id}: bad tier ${b.tier}`);
    for (const c of ['base', 'shade', 'belly', 'ear', 'nose', 'eye']) {
      if (!b.coat || !/^#[0-9a-f]{6}$/i.test(b.coat[c] || '')) fail(`breed ${b.id}: coat.${c} is not a hex colour`);
    }
    for (const f of ['ear', 'muzzle', 'tail', 'face', 'size']) {
      if (b.build[f] === undefined) fail(`breed ${b.id}: build.${f} missing`);
    }
    if (!['wag', 'curl', 'fluff', 'ring', 'whip', 'feather'].includes(b.build.tail)) {
      fail(`breed ${b.id}: build.tail "${b.build.tail}" has no renderer`);
    }
    if (!['dog', 'cat', 'monkey'].includes(b.build.face)) fail(`breed ${b.id}: build.face ${b.build.face}`);
    if (!['floppy', 'pointy', 'round', 'tufted', 'fold'].includes(b.build.ear)) {
      fail(`breed ${b.id}: build.ear "${b.build.ear}" has no renderer`);
    }
  }
  ok('breeds are internally complete');

  /* 6. breed counts per kind */
  const byKind = {};
  for (const b of BREEDS) byKind[b.kind] = (byKind[b.kind] || 0) + 1;
  for (const k of Object.keys(KINDS)) {
    if ((byKind[k] || 0) < 4) fail(`kind ${k} has only ${byKind[k] || 0} breeds (need 4+)`);
  }
  ok(`breed counts: ${JSON.stringify(byKind)}`);

  /* 7. unlocks reference real ids */
  const unlockIds = new Set(UNLOCKS.map((u) => u.id));
  for (const s of Object.values(SCENES)) {
    if (s.unlock && !unlockIds.has(s.unlock)) fail(`scene ${s.id}: unlock ${s.unlock} does not exist`);
  }
  for (const [id, t] of Object.entries(TOYS)) {
    if (!unlockIds.has(id)) fail(`toy ${id} is not an unlock`);
  }
  for (const [id, a] of Object.entries(ACCESSORIES)) {
    if (!unlockIds.has(id)) fail(`accessory ${id} is not an unlock`);
  }
  ok('scenes, toys and accessories all map to real unlocks');

  /* 8. unlock icons exist in the icon set */
  const iconSrc = read('icons.js');
  const iconNames = new Set([...iconSrc.matchAll(/^\s{2}([a-zA-Z0-9]+):\s*'/gm)].map((m) => m[1]));
  for (const u of UNLOCKS) {
    if (!iconNames.has(u.icon)) fail(`unlock ${u.id}: icon "${u.icon}" not in icons.js`);
  }
  for (const c of ['medal', 'flag', 'star']) {
    if (!iconNames.has(c)) fail(`contest icon ${c} not in icons.js`);
  }
  // icons referenced from screens.js
  const screensSrc = read('screens.js');
  const appSrc = read('app.js');
  const uiSrc = read('ui.js');
  const engineSrc = read('engine.js');
  const usedIcons = new Set();
  for (const src of [screensSrc, appSrc, uiSrc]) {
    for (const m of src.matchAll(/icon\('([a-zA-Z0-9]+)'/g)) usedIcons.add(m[1]);
    // template-literal icon names like icon(${...}) are skipped on purpose
  }
  for (const name of usedIcons) {
    if (!iconNames.has(name)) fail(`icon "${name}" used in UI but not defined in icons.js`);
  }
  ok(`icons used in UI (${usedIcons.size}) all defined`);

  /* 9. need metadata icons resolve */
  const { NEED_META, NEED_KEYS } = roster;
  for (const k of NEED_KEYS) {
    if (!NEED_META[k].icon) fail(`need ${k}: no icon`);
    else if (!iconNames.has(NEED_META[k].icon)) fail(`need ${k}: icon "${NEED_META[k].icon}" missing`);
    if (!/^#[0-9a-f]{6}$/i.test(NEED_META[k].color)) fail(`need ${k}: bad colour`);
    if (!NEED_META[k].decayMs) fail(`need ${k}: no decay`);
  }
  ok('need metadata resolves');

  /* 10. adventure spots have art + finds, and each has moments to choose from */
  const scenesSrc = read('scenes.js');
  for (const spot of ADVENTURE_SPOTS) {
    if (!Array.isArray(spot.finds) || !spot.finds.length) fail(`spot ${spot.id}: no finds`);
    if (!scenesSrc.includes(`'${spot.id}'`) && !scenesSrc.includes(`"${spot.id}"`)) {
      fail(`spot ${spot.id}: no spotArt branch in scenes.js`);
    }
    if (!spot.minutes) fail(`spot ${spot.id}: no duration`);
    const moments = ADVENTURE_MOMENTS && ADVENTURE_MOMENTS[spot.id];
    if (!Array.isArray(moments) || moments.length < 3) {
      fail(`spot ${spot.id}: needs at least three moments to choose from`);
      continue;
    }
    const momentIds = new Set();
    let findChoices = 0;
    for (const m of moments) {
      if (!m.id || momentIds.has(m.id)) fail(`spot ${spot.id}: missing or duplicate moment id "${m.id}"`);
      momentIds.add(m.id);
      if (!m.text || m.text.length < 20) fail(`spot ${spot.id}/${m.id}: no moment text`);
      if (!Array.isArray(m.choices) || m.choices.length < 2) { fail(`spot ${spot.id}/${m.id}: needs at least two choices`); continue; }
      const choiceIds = new Set();
      for (const c of m.choices) {
        if (!c.id || choiceIds.has(c.id)) fail(`spot ${spot.id}/${m.id}: missing or duplicate choice id "${c.id}"`);
        choiceIds.add(c.id);
        if (!c.label || c.label.length < 4) fail(`spot ${spot.id}/${m.id}: choice ${c.id} has no label`);
        if (!c.reply || c.reply.length < 8) fail(`spot ${spot.id}/${m.id}: choice ${c.id} has no reply`);
        if (!c.story || c.story.length < 8) fail(`spot ${spot.id}/${m.id}: choice ${c.id} has no story line`);
        if (c.find) findChoices++;
      }
      if (choiceIds.size < 2) fail(`spot ${spot.id}/${m.id}: choices do not differ`);
    }
    if (findChoices < 2) fail(`spot ${spot.id}: choices should be able to bring different things home`);
  }
  ok('adventure spots resolve, each with moments and choices');

  /* 10b. walk routes are complete (walked together in the room, not a timer) */
  if (!Array.isArray(WALK_ROUTES) || WALK_ROUTES.length < 3) fail('walk routes missing');
  for (const r of WALK_ROUTES || []) {
    if (!r.id || !r.name || !r.blurb) fail(`walk route ${r.id || '?'}: missing id/name/blurb`);
    if (!r.minutes) fail(`walk route ${r.id}: no duration`);
    if (!Array.isArray(r.stops) || !r.stops.length) fail(`walk route ${r.id}: no stops`);
    if (!Array.isArray(r.finds) || !r.finds.length) fail(`walk route ${r.id}: no finds`);
    if (r.stops && r.finds && r.stops.length > r.finds.length) fail(`walk route ${r.id}: more stops than things to find`);
  }
  ok('walk routes resolve');

  /* 11. speech buckets all non-empty and each entry a string */
  for (const [k, v] of Object.entries(SPEECH)) {
    if (!Array.isArray(v) || !v.length) fail(`speech ${k}: empty or not an array`);
    else for (const s of v) if (typeof s !== 'string') fail(`speech ${k}: non-string entry`);
  }
  ok('speech buckets complete');

  /* 11b. the herbarium has notes for every kind of meeting */
  for (const [k, v] of Object.entries(HERBARIUM || {})) {
    if (!Array.isArray(v) || !v.length) fail(`herbarium notes ${k}: empty or not an array`);
    else for (const s of v) if (typeof s !== 'string' || s.length < 8) fail(`herbarium notes ${k}: weak entry`);
  }
  ok('herbarium note pools complete');

  /* 12. seasons: quest chains, tracks, seasonal finds and seasonal classes */
  const engineCounters = ['feeds', 'waters', 'brushes', 'washes', 'plays', 'pets', 'trains',
    'fetchWins', 'findWins', 'weaveWins', 'contestWins', 'contests', 'adventures',
    'tricksLearned', 'trickLevel2', 'gardenVisits', 'eveningContests', 'showPlaces',
    'midnightVisits', 'crossings', 'cozyMinutes', 'daysCared'];
  const seasonIds = ['spring', 'summer', 'autumn', 'winter'];
  const seasonQuestIds = new Set();
  for (const season of SEASONS) {
    if (!season.id || !season.name || !season.theme) fail(`season ${season.id || '?'}: missing name or theme`);
    if (!season.coming || typeof season.coming !== 'string' || season.coming.length < 10) fail(`season ${season.id}: missing coming blurb`);
    if (!Array.isArray(season.quests) || season.quests.length < 4) fail(`season ${season.id}: needs a chain of at least 4 quests`);
    for (const q of season.quests || []) {
      if (!engineCounters.includes(q.track) && q.track !== 'cozyHour') {
        fail(`season ${season.id} quest ${q.id}: track "${q.track}" is never incremented`);
      }
      if (!q.id || seasonQuestIds.has(q.id)) fail(`season ${season.id}: duplicate or missing quest id ${q.id}`);
      seasonQuestIds.add(q.id);
      for (const f of ['title', 'ask', 'reward']) if (!q[f] || typeof q[f] !== 'string') fail(`season quest ${q.id}: missing ${f}`);
      if (!(q.need > 0)) fail(`season quest ${q.id}: need must be positive`);
    }
  }
  for (const sid of seasonIds) if (!SEASONS.find((s) => s.id === sid)) fail(`season ${sid} missing from SEASONS`);
  for (const season of SEASONS) {
    const finds = SEASON_FINDS[season.id];
    if (!finds) { fail(`season ${season.id}: no seasonal finds`); continue; }
    for (const spot of ADVENTURE_SPOTS) {
      if (typeof finds[spot.id] !== 'string' || finds[spot.id].length < 4) fail(`season ${season.id}: no find for spot ${spot.id}`);
    }
  }
  const criterionIds = new Set(['recall', 'sitstay', 'heelwork', 'focus', 'startline', 'weave', 'hurdle', 'retrieve', 'coat', 'carriage', 'poise', 'temperament']);
  const seasonalSeasons = new Set();
  for (const c of SEASONAL_CLASSES) {
    if (!seasonIds.includes(c.season)) fail(`seasonal class ${c.id}: unknown season ${c.season}`);
    if (seasonalSeasons.has(c.season)) fail(`season ${c.season}: more than one seasonal class`);
    seasonalSeasons.add(c.season);
    if (!c.name || !c.blurb || !c.tint || !c.icon) fail(`seasonal class ${c.id}: missing fields`);
    if (!Array.isArray(c.criteria) || c.criteria.length !== 4) fail(`seasonal class ${c.id}: needs 4 criteria`);
    else {
      const total = c.criteria.reduce((a, cr) => a + (cr.max || 0), 0);
      if (total !== 100) fail(`seasonal class ${c.id}: criteria max should total 100, got ${total}`);
      for (const cr of c.criteria) {
        if (!criterionIds.has(cr.id)) fail(`seasonal class ${c.id}: criterion ${cr.id} has no scorer`);
        if (cr.max !== 25) fail(`seasonal class ${c.id} ${cr.id}: max should be 25`);
        if (!cr.label || !cr.how) fail(`seasonal class ${c.id} ${cr.id}: missing label/how`);
        for (const band of ['great', 'good', 'mixed', 'poor']) {
          if (typeof cr[band] !== 'string' || cr[band].length < 8) fail(`seasonal class ${c.id} ${cr.id}: missing ${band} judge line`);
        }
      }
    }
  }
  for (const sid of seasonIds) if (!seasonalSeasons.has(sid)) fail(`season ${sid}: no seasonal contest class`);
  ok('season quests, seasonal finds and seasonal classes are complete');

  /* 13. tricks referenced by default pet state exist */
  const trickIds = new Set(TRICKS.map((t) => t.id));
  for (const t of ['sit', 'recall']) if (!trickIds.has(t)) fail(`default trick ${t} missing`);
  for (const t of TRICKS) {
    if (!t.cue || typeof t.cue !== 'string') fail(`trick ${t.id}: no cue word for the course`);
  }
  for (const [k, list] of Object.entries(TRAINING_TELLS || {})) {
    if (!Array.isArray(list) || !list.length) fail(`training tells ${k}: empty`);
    else for (const line of list) if (typeof line !== 'string' || line.length < 4) fail(`training tells ${k}: bad line`);
  }
  ok('tricks resolve and every one has a cue');

  /* 14. games registered in GAMES are all mounted */
  const miniSrc = read('minigames.js');
  for (const g of Object.keys(GAMES)) {
    if (!miniSrc.includes(`${g}: mount`)) fail(`game ${g} has no mounter`);
  }
  ok('games all mounted');

  /* 15. no unescaped apostrophes inside single-quoted strings (the boot bug).
     A real state machine, because the source is full of multi-line template
     literals that legitimately contain apostrophes. We count single quotes
     only while in CODE state, where they must pair up. */
  function scanQuotes(src, file) {
    let i = 0;
    let line = 1;
    const n = src.length;
    let sqOpenAt = 0;
    /* A stack, so nested template literals are understood: their text may
       hold apostrophes, while their ${} expressions are code again. */
    const stack = []; // frames: { kind: 'tpl' } or { kind: 'expr', depth }
    let lastSig = '';
    const REGEX_PREV = '(,=:[!&|?{};+-*%<>~^';

    const inCode = () => stack.length === 0 || stack[stack.length - 1].kind === 'expr';
    const skip = (k) => {
      for (let j = 0; j < k && i < n; j++) {
        if (src[i] === '\n') line++;
        i++;
      }
    };

    while (i < n) {
      const c = src[i];
      const nx = src[i + 1];

      if (inCode()) {
        if (c === '/' && nx === '/') {
          skip(2);
          while (i < n && src[i] !== '\n') i++;
          continue;
        }
        if (c === '/' && nx === '*') {
          skip(2);
          while (i < n && !(src[i] === '*' && src[i + 1] === '/')) skip(1);
          if (i < n) skip(2);
          continue;
        }
        if (c === "'") {
          sqOpenAt = line;
          skip(1);
          let closed = false;
          while (i < n) {
            const ch = src[i];
            if (ch === '\\') { skip(2); continue; }
            if (ch === "'") { skip(1); closed = true; break; }
            if (ch === '\n') break; // an unescaped newline is the boot bug
            skip(1);
          }
          if (!closed) {
            fail(`${file}:${line} unterminated single-quoted string starting on line ${sqOpenAt}`);
            return;
          }
          lastSig = "'";
          continue;
        }
        if (c === '"') {
          skip(1);
          while (i < n) {
            const ch = src[i];
            if (ch === '\\') { skip(2); continue; }
            if (ch === '"') { skip(1); break; }
            if (ch === '\n') break;
            skip(1);
          }
          lastSig = '"';
          continue;
        }
        if (c === '`') {
          skip(1);
          stack.push({ kind: 'tpl' });
          lastSig = '`';
          continue;
        }
        if (c === '/' && (lastSig === '' || REGEX_PREV.includes(lastSig))) {
          // a regex literal: quotes inside it are not string delimiters
          skip(1);
          let inClass = false;
          while (i < n) {
            const ch = src[i];
            if (ch === '\\') { skip(2); continue; }
            if (ch === '\n') break;
            if (ch === '[') inClass = true;
            else if (ch === ']') inClass = false;
            else if (ch === '/' && !inClass) { skip(1); break; }
            skip(1);
          }
          while (i < n && /[a-z]/i.test(src[i])) skip(1);
          lastSig = '/';
          continue;
        }
        if (c === '{') {
          const top = stack[stack.length - 1];
          if (top && top.kind === 'expr') top.depth++;
          skip(1);
          lastSig = '{';
          continue;
        }
        if (c === '}') {
          const top = stack[stack.length - 1];
          if (top && top.kind === 'expr') {
            if (top.depth === 0) {
              stack.pop(); // back into the template text this ${} sits in
              skip(1);
              lastSig = '`';
              continue;
            }
            top.depth--;
          }
          skip(1);
          lastSig = '}';
          continue;
        }
        if (!/\s/.test(c)) lastSig = c;
        skip(1);
        continue;
      }

      /* template literal text */
      if (c === '\\') { skip(2); continue; }
      if (c === '$' && nx === '{') {
        skip(2);
        stack.push({ kind: 'expr', depth: 0 });
        continue;
      }
      if (c === '`') {
        skip(1);
        stack.pop();
        lastSig = '`';
        continue;
      }
      skip(1);
    }
    if (!inCode()) fail(`${file}: unterminated template literal on line ${line}`);
  }

  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.js'));
  for (const f of files) scanQuotes(read(f), f);
  ok('string literals are all terminated');

  /* 16. engine module loads and core functions exist */
  const shim2 = path.join(shimDir, 'engine_shim.mjs');
  fs.writeFileSync(shim2, `export * from '${SRC}/engine.js';\n`);
  const engine = await import('file://' + shim2);
  const required = ['candidateToPet', 'tick', 'careFeed', 'careWater', 'careGroom', 'carePlay',
    'carePet', 'trainPet', 'runContest', 'sendAdventure', 'collectAdventure', 'exportPet',
    'importPet', 'seedDemoPet', 'claimUnlocks', 'seasonQuests', 'bookState', 'storeRoster',
    'careLie', 'careGetUp', 'careWalk', 'isCozy',
    'dayPartOfMinute', 'dayPart', 'dayPartLabel', 'isDisturbed', 'isQuietNight',
    'isAsleep', 'isSettledForNight', 'eveningWindDownOpen', 'careWindDown',
    'trickNeed', 'trainingRecord', 'trickProgress', 'courseConditions',
    'trainingCueScore', 'trainingRewardScore', 'trainingRepScore', 'finishTrainingSession',
    'herbariumNote', 'makeEncounter', 'bookState', 'photoAlbum', 'addPhoto', 'removePhoto',
    'nextSeasonId', 'seasonDaysLeft', 'seasonState', 'seasonalAdventureFind', 'claimSeasonQuests',
    'contestClassById', 'contestCriteriaFor', 'seasonalClassFor', 'contestClassesForSeason',
    'returnAccount', 'settleBackIn', 'absenceLabel'];
  for (const fn of required) if (typeof engine[fn] !== 'function') fail(`engine.${fn} missing`);
  ok('engine exports complete');

  /* 17. a full pet lifecycle runs without throwing */
  try {
    const rosterList = engine.storeRoster('2026-01-01');
    if (!rosterList.length) fail('store roster is empty');
    for (const c of rosterList.slice(0, 12)) {
      const pet = engine.candidateToPet(c, { name: 'Test', owner: { id: 'o', name: 'O' } });
      engine.tick(pet);
      engine.careFeed(pet, 'kibble');
      engine.careWater(pet);
      engine.careGroom(pet, 'brush');
      engine.careGroom(pet, 'wash');
      engine.carePlay(pet, { game: 'fetch', score: 80, won: true });
      engine.carePet(pet);
      engine.careSleep(pet);
      engine.trainPet(pet, 'sit');
      engine.runContest(pet, 'obedience');
      engine.sendAdventure(pet, 'meadow');
      for (let advStep = 0; advStep < 6 && engine.adventureWaiting(pet); advStep++) {
        const advMoment = engine.adventureMoment(pet);
        engine.respondToAdventure(pet, advMoment.choices[0].id);
      }
      if (pet.adventure) fail(`adventure did not finish for ${c.breedId}`);
      engine.careLie(pet);
      engine.careGetUp(pet);
      const beforeWalks = pet.counters.walks || 0;
      engine.careWalk(pet, { routeId: 'block', finds: ['a good stick'] });
      if ((pet.counters.walks || 0) !== beforeWalks + 1) fail(`walk did not count for ${c.breedId}`);
      if (!Array.isArray(pet.walkLog) || !pet.walkLog.length) fail(`walk log missing for ${c.breedId}`);
      engine.claimUnlocks(pet);
      engine.seasonQuests(pet);
      const json = engine.exportString(pet);
      const back = engine.importPet(json);
      if (!back.ok) fail(`import failed for ${c.breedId}: ${back.errors.join(', ')}`);
      // simulate a long absence
      pet.care.lastTick = Date.now() - 1000 * 60 * 60 * 240;
      engine.tick(pet);
      const n = pet.care.needs;
      for (const k of Object.keys(n)) {
        if (typeof n[k] !== 'number' || Number.isNaN(n[k])) fail(`need ${k} became NaN after long tick (${c.breedId})`);
      }
      if (pet.stage === undefined) fail(`stage lost after tick (${c.breedId})`);
    }
  } catch (e) {
    fail('lifecycle threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('full lifecycle runs for 12 pets');

  /* 18. every breed renders SVG art without throwing */
  const shim3 = path.join(shimDir, 'art_shim.mjs');
  fs.writeFileSync(shim3, `export * from '${SRC}/art.js';\n`);
  const art = await import('file://' + shim3);
  for (const b of BREEDS) {
    for (const stageId of ['newborn', 'young', 'adult']) {
      for (const mood of ['happy', 'sad', 'sleepy', 'hungry', 'content']) {
        let svg;
        try {
          svg = art.petSVG(b, { stageId, mood, scruffy: 0.5, dirt: 0.4 });
        } catch (e) {
          fail(`art threw for ${b.id}/${stageId}/${mood}: ${e.message}`);
          continue;
        }
        if (!svg.startsWith('<svg')) fail(`art for ${b.id} did not return svg`);
        if (svg.includes('NaN')) fail(`art for ${b.id}/${stageId}/${mood} produced NaN in SVG`);
        if (svg.includes('undefined')) fail(`art for ${b.id}/${stageId}/${mood} produced "undefined" in SVG`);
      }
    }
    try {
      const head = art.petHeadSVG(b, { stageId: 'adult' });
      if (head.includes('NaN') || head.includes('undefined')) fail(`head art for ${b.id} produced NaN/undefined`);
    } catch (e) {
      fail(`head art threw for ${b.id}: ${e.message}`);
    }
  }
  ok(`art renders for all ${BREEDS.length} breeds across stages and moods`);

  /* 19. scenes render */
  const shim4 = path.join(shimDir, 'scenes_shim.mjs');
  fs.writeFileSync(shim4, `export * from '${SRC}/scenes.js';\n`);
  const scenes = await import('file://' + shim4);
  for (const id of Object.keys(SCENES)) {
    for (const phase of ['dawn', 'day', 'dusk', 'night']) {
      let dflt;
      try { dflt = scenes.sceneSVG(id, phase); } catch (e) { fail(`scene ${id}/${phase} threw: ${e.message}`); }
      if (dflt && (dflt.includes('NaN') || dflt.includes('undefined'))) fail(`scene ${id}/${phase} produced NaN/undefined`);
      const variants = new Set();
      for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        let svg;
        try { svg = scenes.sceneSVG(id, phase, season); } catch (e) { fail(`scene ${id}/${phase}/${season} threw: ${e.message}`); continue; }
        if (svg.includes('NaN') || svg.includes('undefined')) fail(`scene ${id}/${phase}/${season} produced NaN/undefined`);
        if (!svg.includes('<svg')) fail(`scene ${id}/${phase}/${season} not svg`);
        variants.add(svg);
      }
      if (variants.size < 4) fail(`scene ${id}/${phase}: the four seasons are not visibly distinct (${variants.size} variants)`);
    }
  }
  for (const spot of ADVENTURE_SPOTS) {
    for (const phase of ['day', 'night']) {
      const svg = scenes.spotArt(spot.id, phase);
      if (svg.includes('undefined')) fail(`spotArt ${spot.id}/${phase} produced undefined`);
    }
  }
  ok('scenes and spot art render for every phase');

  /* 20. the idle brain: mannerisms by mood, stage, personality and time of day */
  const shim5 = path.join(shimDir, 'behaviour_shim.mjs');
  fs.writeFileSync(shim5, `export * from '${SRC}/behaviour.js';\n`);
  const behaviour = await import('file://' + shim5);
  try {
    if (!behaviour.behaviourTableComplete()) fail('behaviour table is incomplete');
    for (const id of behaviour.BEHAVIOUR_IDS) {
      if (!behaviour.BEHAVIOURS[id]) fail(`behaviour ${id} is missing from the table`);
      else if (!Array.isArray(behaviour.BEHAVIOURS[id].lines) || !behaviour.BEHAVIOURS[id].lines.length) fail(`behaviour ${id}: no lines`);
      const label = behaviour.behaviourLabel(id);
      if (!label || label === 'moving about') fail(`behaviour ${id}: no readable label`);
    }
    const expected = ['wander', 'watch', 'groom', 'sniff', 'doze', 'follow', 'nudge', 'settle'];
    for (const id of expected) {
      if (!behaviour.BEHAVIOUR_IDS.includes(id)) fail(`behaviour ${id} is not in the brain`);
    }

    const roster0 = engine.storeRoster('2026-01-01');
    const mk = (patch = {}) => {
      const pet = engine.candidateToPet(roster0[0], { name: 'Check', owner: { id: 'o', name: 'O' } });
      pet.traits = patch.traits || [];
      pet.personality = patch.personality || 'bold';
      pet.stage = patch.stage || 'adult';
      pet.care.needs = { hunger: 80, thirst: 80, cleanliness: 80, energy: 80, happiness: 80, bond: 50 };
      if (patch.needs) Object.assign(pet.care.needs, patch.needs);
      pet.times.clockOffsetMs = 0;
      if (patch.minuteOfDay != null) {
        const d = new Date();
        const nowMin = d.getHours() * 60 + d.getMinutes();
        let delta = patch.minuteOfDay - nowMin;
        if (delta > 720) delta -= 1440;
        if (delta < -720) delta += 1440;
        pet.times.clockOffsetMs = delta * 60000;
      }
      return pet;
    };
    const topOf = (w) => behaviour.BEHAVIOUR_IDS.reduce((a, id) => (w[id] > w[a] ? id : a), behaviour.BEHAVIOUR_IDS[0]);

    const hungryBold = mk({ personality: 'bold', needs: { hunger: 12 }, minuteOfDay: 600 });
    const tiredShy = mk({ personality: 'shy', stage: 'newborn', needs: { energy: 12, happiness: 40 }, minuteOfDay: 180 });
    const wA = behaviour.behaviourWeights(hungryBold);
    const wB = behaviour.behaviourWeights(tiredShy);
    for (const id of behaviour.BEHAVIOUR_IDS) {
      if (!Number.isFinite(wA[id]) || !Number.isFinite(wB[id])) fail(`weight ${id} is not a finite number`);
      if (!(wA[id] > 0)) fail(`weight ${id} is not positive for a hungry bold pet`);
    }
    if (topOf(wA) !== 'nudge') fail(`a hungry bold adult should most want a nudge, got ${topOf(wA)}`);
    if (topOf(wB) !== 'doze') fail(`a tired shy newborn at night should most want to doze, got ${topOf(wB)}`);

    /* time of day: the same pet dozes more at night than mid-morning */
    const dayPet = mk({ personality: 'calm', minuteOfDay: 600 });
    const nightPet = mk({ personality: 'calm', minuteOfDay: 180 });
    const wDay = behaviour.behaviourWeights(dayPet);
    const wNight = behaviour.behaviourWeights(nightPet);
    if (!(wNight.doze > wDay.doze)) fail('night does not push a calm pet toward dozing');
    if (!(wDay.wander > wNight.wander)) fail('day does not make wandering more likely than night');

    /* stage: a newborn follows more than an adult, an adult wanders more */
    const nb = mk({ personality: 'curious', stage: 'newborn', minuteOfDay: 600 });
    const ad = mk({ personality: 'curious', stage: 'adult', minuteOfDay: 600 });
    const wNb = behaviour.behaviourWeights(nb);
    const wAd = behaviour.behaviourWeights(ad);
    if (!(wNb.follow / wNb.wander > wAd.follow / wAd.wander)) fail('newborn does not follow more than an adult');

    /* a finger on the floor is the strongest lure there is */
    const lure = behaviour.behaviourWeights(hungryBold, { ...behaviour.behaviourEnv(hungryBold), finger: true });
    if (!(lure.follow > wA.follow)) fail('a finger does not raise the wish to follow');

    /* choosing never repeats the avoided behaviour and can pick more than one */
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
      const c = behaviour.chooseBehaviour(hungryBold, { avoid: 'nudge' });
      if (!behaviour.BEHAVIOUR_IDS.includes(c.id)) fail('chooseBehaviour returned an unknown id');
      if (c.id === 'nudge') fail('chooseBehaviour repeated the avoided behaviour');
      seen.add(c.id);
    }
    if (seen.size < 2) fail('chooseBehaviour only ever picks a single mannerism');

    for (const id of behaviour.BEHAVIOUR_IDS) {
      const ms = behaviour.behaviourDuration(dayPet, id, () => 0.5);
      if (!Number.isFinite(ms) || ms < 2000 || ms > 90000) fail(`duration for ${id} is out of range (${ms})`);
    }

    /* the brain keeps itself inside the room across many choices */
    const pet = mk({ personality: 'curious', needs: { hunger: 20 }, minuteOfDay: 540 });
    const brain = behaviour.brainFor(pet);
    let last = Date.now();
    for (let i = 0; i < 900; i++) {
      last += 50;
      const res = behaviour.stepBrain(pet, brain, last, 50, {});
      if (!res || !behaviour.BEHAVIOUR_IDS.includes(res.state)) fail('stepBrain returned an unknown behaviour');
      if (brain.x < -1 || brain.x > 1) fail('brain.x left the room');
      if (!['left', 'right', 'front'].includes(res.facing)) fail('brain.facing is unknown');
    }

    /* wandering really walks the pet to its spot, and it faces that way */
    const wpet = mk({ personality: 'gentle', needs: { hunger: 70 }, minuteOfDay: 600 });
    const wbrain = behaviour.brainFor(wpet);
    wbrain.state = 'wander';
    wbrain.until = Date.now() + 60000;
    wbrain.x = -0.2;
    wbrain.targetX = 0.5;
    let wlast = Date.now();
    let facedRight = false;
    for (let i = 0; i < 80; i++) {
      wlast += 50;
      const r = behaviour.stepBrain(wpet, wbrain, wlast, 50, {});
      if (r.facing === 'right') facedRight = true;
    }
    if (!(Math.abs(wbrain.x - 0.5) < 0.05)) fail(`wandering did not reach the spot (x=${wbrain.x.toFixed(2)})`);
    if (!facedRight) fail('the pet did not face the way it was walking');

    /* following a finger moves the target with the finger */
    const fpet = mk({ personality: 'eager', needs: { hunger: 70 }, minuteOfDay: 600 });
    const fbrain = behaviour.brainFor(fpet);
    fbrain.state = 'follow';
    fbrain.until = Date.now() + 60000;
    fbrain.x = 0;
    for (let i = 0; i < 40; i++) {
      behaviour.stepBrain(fpet, fbrain, Date.now() + i * 16, 16, { fingerActive: true, fingerX: 0.6, fingerAt: Date.now() });
    }
    if (!(fbrain.x > 0.2)) fail('the brain did not follow a finger to the right');
    if (fbrain.targetX !== 0.6) fail('the finger target was not taken');

    /* a sleeping pet dozes and nothing else */
    const sleepy = mk({ personality: 'bold', minuteOfDay: 600 });
    sleepy.care.asleepUntil = engine.petNow(sleepy) + 600000;
    const sb = behaviour.brainFor(sleepy);
    const sres = behaviour.stepBrain(sleepy, sb, Date.now() + 100000, 16, {});
    if (sres.state !== 'doze') fail(`an asleep pet should doze, got ${sres.state}`);
    if (!behaviour.behaviourLine(sleepy, 'doze') || behaviour.behaviourLine(sleepy, 'doze').length < 8) fail('behaviourLine gave no useful line for doze');

    /* lying together forces the quiet mannerism */
    const cpet = mk({ personality: 'playful', minuteOfDay: 600 });
    cpet.care.cozyUntil = engine.petNow(cpet) + 600000;
    const cb = behaviour.brainFor(cpet);
    const cres = behaviour.stepBrain(cpet, cb, Date.now() + 1000, 16, { cozy: true });
    if (cres.state !== 'doze') fail(`lying together should settle into doze, got ${cres.state}`);
  } catch (e) {
    fail('behaviour brain threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('idle brain chooses mannerisms by mood, stage, personality and time');

  /* 21. the shape of a day: morning, afternoon, evening wind-down, quiet night */
  try {
    if (engine.dayPartOfMinute(360) !== 'morning') fail('06:00 should be morning');
    if (engine.dayPartOfMinute(600) !== 'morning') fail('10:00 should be morning');
    if (engine.dayPartOfMinute(780) !== 'afternoon') fail('13:00 should be afternoon');
    if (engine.dayPartOfMinute(1080) !== 'evening') fail('18:00 should be evening');
    if (engine.dayPartOfMinute(1200) !== 'evening') fail('20:00 should be evening');
    if (engine.dayPartOfMinute(1260) !== 'night') fail('21:00 should be night');
    if (engine.dayPartOfMinute(60) !== 'night') fail('01:00 should be night');
    for (const part of ['morning', 'afternoon', 'evening', 'night']) {
      if (!engine.dayPartLabel(part) || engine.dayPartLabel(part) === 'Today') fail(`no label for day part ${part}`);
    }

    /* the home scene lighting follows the real clock */
    if (scenes.sceneSVG('home', 'night') === scenes.sceneSVG('home', 'day')) fail('home lighting does not change between day and night');
    if (scenes.sceneSVG('home', 'dawn') === scenes.sceneSVG('home', 'dusk')) fail('home lighting does not change between dawn and dusk');

    const setMinute = (pet, minuteOfDay) => {
      const d = new Date();
      const nowMin = d.getHours() * 60 + d.getMinutes();
      let delta = minuteOfDay - nowMin;
      if (delta > 720) delta -= 1440;
      if (delta < -720) delta += 1440;
      pet.times.clockOffsetMs = delta * 60000;
    };
    const dayRoster = engine.storeRoster('2026-01-01');
    const make = () => {
      const pet = engine.candidateToPet(dayRoster[1], { name: 'Day', owner: { id: 'o', name: 'O' } });
      pet.personality = 'gentle';
      pet.stage = 'adult';
      pet.traits = [];
      pet.care.needs = { hunger: 60, thirst: 60, cleanliness: 60, energy: 60, happiness: 60, bond: 30 };
      return pet;
    };

    /* greetings change with the part of the day */
    const a = make();
    setMinute(a, 540); // 09:00
    if (engine.dayPart(a) !== 'morning') fail('the pet clock did not land in the morning');
    if (!SPEECH.greetMorning.includes(engine.moodLine(a))) fail('09:00 line is not a morning greeting');
    setMinute(a, 780); // 13:00
    if (!SPEECH.greetAfternoon.includes(engine.moodLine(a))) fail('13:00 line is not an afternoon greeting');
    setMinute(a, 1080); // 18:00
    if (!SPEECH.greetEvening.includes(engine.moodLine(a))) fail('18:00 line is not an evening greeting');

    /* the evening wind-down settles the pet, once per evening */
    if (!engine.eveningWindDownOpen(a)) fail('the wind-down should be open in the evening');
    const wd = engine.careWindDown(a);
    if (!wd || wd.early) fail('the wind-down was refused in the evening');
    if (!engine.isSettledForNight(a)) fail('the wind-down did not settle the pet');
    if (!(a.counters.windDowns >= 1)) fail('the wind-down was not counted');
    engine.careWindDown(a);
    if (a.counters.windDowns !== 1) fail('the wind-down was counted twice in one evening');
    if (engine.eveningWindDownOpen(a)) fail('the wind-down should close once it is done');
    const abrain = behaviour.brainFor(a);
    const astep = behaviour.stepBrain(a, abrain, Date.now(), 16, {});
    if (astep.state !== 'settle') fail(`a settled evening should settle, got ${astep.state}`);

    /* the quiet night: asleep unless disturbed, then back to sleep */
    const b = make();
    setMinute(b, 1320); // 22:00
    if (engine.dayPart(b) !== 'night') fail('22:00 should be night');
    if (!engine.isQuietNight(b)) fail('the quiet night should hold at 22:00');
    if (!engine.isAsleep(b)) fail('a pet should sleep in the quiet night');
    if (engine.overallMood(b) !== 'sleepy') fail('the quiet night should read as sleepy');
    if (!SPEECH.quietNight.includes(engine.moodLine(b))) fail('the night line is not a quiet night line');
    if (engine.isSettledForNight(b)) fail('a pet is not settled until the wind-down is done');

    const bbrain = behaviour.brainFor(b);
    let bclock = Date.now();
    const b1 = behaviour.stepBrain(b, bbrain, bclock, 16, {});
    if (b1.state !== 'doze') fail(`the quiet night should doze, got ${b1.state}`);

    engine.carePet(b); // a hand on the floor disturbs the quiet night
    if (!engine.isDisturbed(b)) fail('petting did not disturb the quiet night');
    if (engine.isQuietNight(b)) fail('a disturbed pet is not in the quiet night');
    if (engine.isAsleep(b)) fail('a disturbed pet should be awake');
    if (!SPEECH.disturbed.includes(engine.moodLine(b))) fail('the disturbed line is not a disturbed line');
    bclock += 100;
    behaviour.stepBrain(b, bbrain, bclock, 16, {});
    bclock += 900;
    const b2 = behaviour.stepBrain(b, bbrain, bclock, 16, {});
    if (b2.state === 'doze') fail('a disturbed pet should wake up');

    b.rhythm.disturbedUntil = 0;
    bclock += 100;
    const b3 = behaviour.stepBrain(b, bbrain, bclock, 16, {});
    if (b3.state !== 'doze') fail(`after the disturbance the pet should sleep again, got ${b3.state}`);
    if (!engine.isQuietNight(b)) fail('the quiet night did not return after the disturbance');

    /* morning comes and the quiet night ends, and the greeting is a morning one */
    setMinute(b, 540);
    if (engine.dayPart(b) !== 'morning') fail('the morning did not arrive');
    if (engine.isQuietNight(b)) fail('the quiet night should end in the morning');
    if (engine.isAsleep(b)) fail('the pet should be awake in the morning');
    if (!SPEECH.greetMorning.includes(engine.moodLine(b))) fail('the morning line is not a morning greeting');
  } catch (e) {
    fail('the day shape threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('the day has shape: morning, afternoon, evening wind-down and quiet night');

  /* 21. memory of you: the pet learns habits, names, places and favourites,
     and greets a long-known caregiver differently from a stranger */
  try {
    const rosterList2 = engine.storeRoster('2026-03-03');
    const fresh = engine.candidateToPet(rosterList2[0], { name: 'Pip', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(fresh);
    if (engine.memoryTier(fresh) !== 'stranger') fail(`a brand new pet should be a stranger, got ${engine.memoryTier(fresh)}`);
    if (engine.memoryLines(fresh).length !== 0) fail('a stranger pet should claim no memories');

    // visit at a set hour several days running: the pet should learn the hour
    const base = Date.now();
    for (let d = 0; d < 5; d++) {
      const at = base - (d + 1) * 24 * 3600 * 1000;
      const day = new Date(at); day.setHours(9, 0, 0, 0);
      engine.noteVisit(fresh, day.getTime());
    }
    if (engine.usualVisitPart(fresh) !== 'morning') fail(`usual visit part should be morning, got ${engine.usualVisitPart(fresh)}`);

    // feed the same food three times, play fetch twice, learn a trick
    engine.careFeed(fresh, 'kibble'); engine.careFeed(fresh, 'kibble'); engine.careFeed(fresh, 'kibble');
    engine.carePlay(fresh, { game: 'fetch', score: 80, won: true });
    engine.carePlay(fresh, { game: 'fetch', score: 70, won: true });
    const beforeTrainings = engine.memoryOf(fresh).counts.trainings;
    engine.trainPet(fresh, 'sit');
    if (engine.memoryOf(fresh).counts.trainings !== beforeTrainings + 1) {
      fail('training a trick should be counted in memory');
    }
    engine.memoryOf(fresh).tricks.sit = 2; // deterministic for the line checks below
    engine.careWalk(fresh, { routeId: 'block', finds: ['a leaf'] });
    fresh.adventure = { id: 'a1', spotId: 'meadow', startedAt: 0, dueAt: 0, minutes: 1 };
    engine.collectAdventure(fresh);
    if (fresh.adventure) fail('collectAdventure should finish an old-shaped adventure');

    if (engine.favouriteOf(fresh, 'food') !== 'kibble') fail(`favourite food should be kibble, got ${engine.favouriteOf(fresh, 'food')}`);
    if (engine.favouriteOf(fresh, 'game') !== 'fetch') fail(`favourite game should be fetch, got ${engine.favouriteOf(fresh, 'game')}`);
    if (!engine.favouriteOf(fresh, 'route')) fail('a walk together should be remembered');
    if (!engine.favouriteOf(fresh, 'spot')) fail('an adventure spot should be remembered');

    // bond up so the pet is no longer a stranger
    fresh.care.needs.bond = 70;
    fresh.samples.peakBond = 70;
    engine.memoryOf(fresh);
    const tier = engine.memoryTier(fresh);
    if (tier === 'stranger') fail('a well-bonded pet should not be a stranger');
    const lines = engine.memoryLines(fresh);
    if (lines.length === 0) fail('a bonded pet should have memory lines to say');
    if (!lines.some((l) => l.includes('Sam') || l.includes('kibble') || l.includes('fetch') || l.includes('morning'))) {
      fail(`memory lines should mention something real about the caregiver, got: ${lines.join(' | ')}`);
    }
    if (/\{\w+\}/.test(lines.join(' '))) fail('a memory line still has an unfilled placeholder');
    const speech = engine.petSpeechLines(fresh);
    if (speech.length < 2) fail('petSpeechLines should offer several lines');

    // a long-known pet and a brand-new one must not greet identically
    const veteran = engine.seedDemoPet({ name: 'Bramble', breedId: 'bordercollie', owner: { id: 'o1', name: 'Sam' }, bond: 80 });
    engine.memoryOf(veteran);
    veteran.care.needs.bond = 85;
    const vetTier = engine.memoryTier(veteran);
    if (vetTier !== 'devoted' && vetTier !== 'familiar') fail(`seed pet should be familiar or devoted, got ${vetTier}`);
    const vetGreet = engine.greetingLine(veteran);
    const newGreet = engine.greetingLine(fresh);
    if (!vetGreet || !newGreet) fail('greetings should be non-empty');
    const strangerGreetings = new Set(roster.SPEECH.greetStranger);
    const vetInStranger = strangerGreetings.has(vetGreet);
    if (vetInStranger) fail('a long-bond pet should not use a stranger greeting');

    // the summary the profile shows
    const sum = engine.memorySummary(veteran);
    if (!sum.rows.length) fail('memory summary should have rows');
    if (!sum.rows.some((r) => r.key === 'name' && r.value === 'Sam')) fail('memory summary should carry the caregiver name');

    // memory survives export/import
    const json = engine.exportString(veteran);
    const back = engine.importPet(json);
    if (!back.ok) fail('export/import of a memory-bearing pet failed');
    else {
      const m2 = engine.memoryOf(back.pet);
      if (!m2.names || m2.names.caregiver !== 'Sam') fail('memory names lost on import');
      if ((m2.counts.visits || 0) < 12) fail('memory visit counts lost on import');
      if (engine.favouriteOf(back.pet, 'game') !== 'fetch') fail('favourite game lost on import');
    }
  } catch (e) {
    fail('memory checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('memory of you: habits, names, places, favourites and greetings');

  /* 22. memory feeds behaviour: the pet waits for you at your usual time */
  try {
    const bshim = path.join(shimDir, 'behaviour_shim.mjs');
    fs.writeFileSync(bshim, `export * from '${SRC}/behaviour.js';\n`);
    const behaviour = await import('file://' + bshim);
    const p = engine.seedDemoPet({ name: 'Nix', breedId: 'beagle', owner: { id: 'o1', name: 'Sam' }, bond: 60 });
    engine.memoryOf(p);
    p.care.needs.bond = 60;
    const env = behaviour.behaviourEnv(p);
    const usual = engine.usualVisitPart(p);
    const w = behaviour.behaviourWeights(p, env);
    if (!w || typeof w.watch !== 'number') fail('behaviour weights missing');
    // with the usual part being morning, watching should be weighted up at that part
    const savedVisits = { ...p.memory.visits };
    p.memory.visits = { morning: 9, afternoon: 0, evening: 0, night: 0 };
    // pin the environment so the check does not depend on the wall clock
    const morningEnv = { ...env, part: 'morning', asleep: false, phase: 'day', mood: 'content' };
    const otherEnv = { ...env, part: 'afternoon', asleep: false, phase: 'day', mood: 'content' };
    const wMorning = behaviour.behaviourWeights(p, morningEnv);
    const wAfternoon = behaviour.behaviourWeights(p, otherEnv);
    if (!(wMorning.watch > wAfternoon.watch)) {
      fail(`watch weight should be higher at the usual visit part (morning ${wMorning.watch.toFixed(2)} vs afternoon ${wAfternoon.watch.toFixed(2)})`);
    }
    p.memory.visits = savedVisits;
  } catch (e) {
    fail('behaviour memory checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('memory feeds behaviour: the pet waits at your usual time');

  /* 23. contests are judged routines: four scored criteria with a judge line
     each, a result that explains the placing, and promotion by consistency */
  try {
    const roster3 = engine.storeRoster('2026-04-04');
    const p = engine.candidateToPet(roster3[0], { name: 'Judge', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(p);
    p.care.needs = { hunger: 80, thirst: 80, cleanliness: 80, energy: 80, happiness: 80, bond: 70 };
    p.samples.peakBond = 70;
    p.tricks = { sit: 2, recall: 2, paw: 1 };
    p.stage = 'adult';

    const routine = engine.contestRoutine(p, 'obedience');
    if (!routine.rows || routine.rows.length !== 4) fail(`obedience routine should have 4 criteria, got ${routine.rows && routine.rows.length}`);
    if (routine.max !== 100) fail(`routine max should be 100, got ${routine.max}`);
    const sum = routine.rows.reduce((a, r) => a + r.points, 0);
    if (sum !== routine.total) fail('routine total should equal the sum of its criteria');
    for (const r of routine.rows) {
      if (!r.label) fail('a criterion has no label');
      if (!r.line || typeof r.line !== 'string' || r.line.length < 8) fail(`criterion ${r.id} has no judge line`);
      if (r.points < 0 || r.points > r.max) fail(`criterion ${r.id} points out of range`);
      if (!['great', 'good', 'mixed', 'poor'].includes(r.band)) fail(`criterion ${r.id} bad band ${r.band}`);
    }
    if (routine.total !== engine.petContestScore(p, 'obedience')) fail('petContestScore should equal the routine total');

    // the judge reacts to state: a filthy pet scores worse on coat in show
    const clean = JSON.parse(JSON.stringify(p));
    clean.care.needs.cleanliness = 95;
    const muddy = JSON.parse(JSON.stringify(p));
    muddy.care.needs.cleanliness = 15;
    const coatClean = engine.contestRoutine(clean, 'show').rows.find((r) => r.id === 'coat');
    const coatMuddy = engine.contestRoutine(muddy, 'show').rows.find((r) => r.id === 'coat');
    if (!(coatClean.points > coatMuddy.points)) fail('a clean coat should score higher than a muddy one');
    if (coatClean.line === coatMuddy.line) fail('the judge should say something different about clean vs muddy');

    // a contest result explains the placing
    const res = engine.runContest(p, 'obedience');
    if (!res || !res.routine || !res.best || !res.worst) fail('runContest should return the routine and the strongest/weakest criterion');
    if (res.place === 1 && res.gap !== 0) fail('a winner should have a gap of 0');
    if (res.place > 1 && typeof res.gap !== 'number') fail('a non-winner should report the gap to the place above');
    if (!res.verdict || res.verdict.length < 8) fail('a contest result should carry a judge verdict');
    if (res.field.length !== 6) fail('the field should be six (five rivals and the pet)');
    if (!(res.place >= 1 && res.place <= 6)) fail(`place out of range: ${res.place}`);
    if (res.field[res.place - 1] !== res.score) fail('the pet should sit at its reported place in the field');
    for (let i = 1; i < res.field.length; i++) {
      if (res.field[i] > res.field[i - 1]) fail('the field should be sorted best first');
    }

    // promotion by consistency: one good finish is not enough
    const p2 = engine.candidateToPet(roster3[0], { name: 'Steady', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(p2);
    p2.care.needs = { hunger: 90, thirst: 90, cleanliness: 95, energy: 95, happiness: 95, bond: 95 };
    p2.samples.peakBond = 95;
    p2.tricks = { sit: 3, recall: 3, paw: 3, spin: 3 };
    p2.stage = 'adult';
    p2.contest.obedience = { rank: 0, xp: 0, entries: 0, best: 0, wins: 0, qualifying: 0 };
    let promotedOnFirst = false;
    let results = 0;
    for (let i = 0; i < 12; i++) {
      p2.care.needs = { hunger: 90, thirst: 90, cleanliness: 95, energy: 95, happiness: 95, bond: 95 };
      const r = engine.runContest(p2, 'obedience');
      results++;
      if (r.promoted) {
        if (results === 1) promotedOnFirst = true;
        break;
      }
    }
    if (promotedOnFirst) fail('promotion should not happen on a single result');
    const rp = engine.rankProgress(p2, 'obedience');
    if (p2.contest.obedience.rank === 0) fail('a consistently strong pet should eventually be promoted');
    if (rp.need !== 4) fail(`Novice should need 4 qualifying finishes, got ${rp.need}`);
    if (rp.par !== 58) fail(`Novice par should be 58, got ${rp.par}`);
  } catch (e) {
    fail('contest judging checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('contests: judged criteria, judge lines, explained placings, consistency promotion');

  /* 24. the training course: place, cue and reward are scored from what the
     player does; practice is kept and enough of it teaches the trick */
  try {
    if (engine.COURSE_REPS !== 3) fail('the course should be three reps');

    const perfect = engine.trainingRepScore({ placement: 1, cueTiming: 'ready', rewardTiming: 'perfect' });
    if (perfect.total !== 100) fail(`a perfect rep should score 100, got ${perfect.total}`);
    if (perfect.grade !== 'perfect') fail('a 100 rep should be graded perfect');

    const early = engine.trainingRepScore({ placement: 1, cueTiming: 'early', rewardTiming: 'early' });
    const late = engine.trainingRepScore({ placement: 1, cueTiming: 'late', rewardTiming: 'late' });
    const missed = engine.trainingRepScore({ placement: 1, cueTiming: 'ready', rewardTiming: 'missed' });
    if (!(perfect.total > early.total)) fail('a well-read cue and reward should beat a mistimed one');
    if (!(perfect.total > missed.total)) fail('a perfect rep should beat a missed reward');
    if (!(missed.total > 0)) fail('a missed reward should still leave placement and cue points');
    if (!(early.total > late.total)) fail('a cue given too early should score better than one given too late');

    /* placing the pet is part of the rep */
    const sloppy = engine.trainingRepScore({ placement: 0.2, cueTiming: 'ready', rewardTiming: 'perfect' });
    if (!(perfect.total > sloppy.total)) fail('a sloppy placement should cost something');

    /* conditions follow the pet: a tired pet gives less room to read */
    const rosterT = engine.storeRoster('2026-06-06');
    const mkPet = () => {
      const pet = engine.candidateToPet(rosterT[0], { name: 'Student', owner: { id: 'o1', name: 'Sam' } });
      engine.tick(pet);
      pet.care.needs = { hunger: 70, thirst: 70, cleanliness: 70, energy: 85, happiness: 75, bond: 30 };
      return pet;
    };
    const rested = mkPet();
    const tired = mkPet();
    tired.care.needs.energy = 15;
    const cRested = engine.courseConditions(rested, 'sit');
    const cTired = engine.courseConditions(tired, 'sit');
    if (!(cRested.readySlack > cTired.readySlack)) fail('a rested pet should give a longer ready moment than a tired one');
    if (!(cRested.holdSlack > cTired.holdSlack)) fail('a rested pet should give a wider hold window');
    if (!(cRested.progressMul > 0)) fail('course conditions should have a positive practice multiplier');

    /* three clean reps teach a brand new trick, and the record says so */
    const student = mkPet();
    const before = engine.trickProgress(student, 'sit');
    if (before.level !== 0 || before.progress !== 0) fail('a new pet should not know sit yet');
    const reps = [
      { placement: 1, cueTiming: 'ready', rewardTiming: 'perfect' },
      { placement: 1, cueTiming: 'ready', rewardTiming: 'good' },
      { placement: 0.9, cueTiming: 'ready', rewardTiming: 'perfect' },
    ];
    const sessionsBefore = engine.memoryOf(student).counts.trainings;
    const trainBefore = student.counters.trains;
    const summary = engine.finishTrainingSession(student, 'sit', reps);
    if (!summary || !summary.ok) fail('finishTrainingSession failed');
    if (!summary.reps || summary.reps.length !== 3) fail('the session should score all three reps');
    if (!(summary.gained > 0)) fail('a good session should earn practice');
    if (summary.levelAfter !== 1 || engine.trickLevel(student, 'sit') !== 1) fail('three clean reps should teach sit to level 1');
    if (student.counters.tricksLearned !== 1) fail('teaching a new trick should count it');
    if (student.counters.trains !== trainBefore + 1) fail('a session should count as training');
    if (engine.memoryOf(student).counts.trainings !== sessionsBefore + 1) fail('a session should be remembered');
    if (!summary.leveled.includes(1)) fail('the summary should report the level up');
    if (!student.journal.some((j) => j.kind === 'train' && j.text.includes('learned'))) fail('learning a trick should be in the journal');
    if (!(summary.need > 0) || summary.maxed) fail('a level 1 trick should still have room to grow');

    /* a poor session still teaches a little and the practice is kept */
    const poor = mkPet();
    const pSummary = engine.finishTrainingSession(poor, 'paw', [
      { placement: 0.3, cueTiming: 'early', rewardTiming: 'early' },
      { placement: 0.4, cueTiming: 'late', rewardTiming: 'missed' },
      { placement: 0.5, cueTiming: 'early', rewardTiming: 'late' },
    ]);
    if (!(pSummary.gained > 0)) fail('even a poor session should leave some practice');
    if (pSummary.levelAfter !== 0) fail('a poor session should not teach the trick outright');
    const pProg = engine.trickProgress(poor, 'paw');
    if (!(pProg.progress > 0)) fail('practice from a poor session should be kept');

    /* one lucky rep is not enough to teach a trick outright */
    const one = mkPet();
    const oneSummary = engine.finishTrainingSession(one, 'spin', [{ placement: 1, cueTiming: 'ready', rewardTiming: 'perfect' }]);
    if (oneSummary.levelAfter !== 0) fail('one rep should not teach a trick outright');

    /* practice and level survive an export/import round trip */
    const json = engine.exportString(student);
    const back = engine.importPet(json);
    if (!back.ok) fail('student record failed to import');
    else {
      if (engine.trickLevel(back.pet, 'sit') !== 1) fail('trick level lost on export/import');
      if (!back.pet.training || !back.pet.training.sit) fail('training practice lost on export/import');
      if (back.pet.training.sit.sessions !== student.training.sit.sessions) fail('session count lost on export/import');
    }

    /* maxed tricks have nowhere further to go */
    const master = mkPet();
    master.tricks = { sit: 3 };
    const mSummary = engine.finishTrainingSession(master, 'sit', [{ placement: 1, cueTiming: 'ready', rewardTiming: 'perfect' }]);
    if (!mSummary.maxed) fail('a level 3 trick should read as maxed');
    if (engine.trickLevel(master, 'sit') !== 3) fail('a maxed trick should stay at level 3');
  } catch (e) {
    fail('training course checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('training course: place, cue and reward are scored, practice teaches the trick');

  /* 25. adventures are choose-your-path outings: moments come back, choices
     shape the finds and the story, and no timer gates the trip */
  try {
    if (engine.ADVENTURE_MOMENT_COUNT < 2) fail('adventures should have several moments');
    const advRoster = engine.storeRoster('2026-07-07');
    const mkAdventurer = () => {
      const pet = engine.candidateToPet(advRoster[0], { name: 'Rover', owner: { id: 'o1', name: 'Sam' } });
      engine.tick(pet);
      pet.care.needs = { hunger: 80, thirst: 80, cleanliness: 70, energy: 80, happiness: 70, bond: 30 };
      return pet;
    };

    const pet = mkAdventurer();
    const beforeLikes = engine.memoryOf(pet).counts.adventures;
    const send = engine.sendAdventure(pet, 'meadow', { random: () => 0.4 });
    if (!send) fail('sendAdventure returned nothing');
    if (!pet.adventure || !Array.isArray(pet.adventure.moments)) fail('an adventure should draw moments');
    const m0 = engine.adventureMoment(pet);
    if (!m0 || !m0.text || !Array.isArray(m0.choices) || m0.choices.length < 2) fail('the first moment should have text and choices');
    if (engine.adventureWaiting(pet) !== true) fail('the pet should be waiting on an answer right away');
    if (engine.adventureProgress(pet) !== 0) fail('progress should start at zero');

    const clone = mkAdventurer();
    engine.sendAdventure(clone, 'meadow', { random: () => 0.4 });
    if (JSON.stringify(clone.adventure.moments) !== JSON.stringify(pet.adventure.moments)) fail('moment drawing should follow the given random source');

    const chosenDefs = [];
    let guard = 0;
    let last = null;
    while (engine.adventureWaiting(pet) && guard < 8) {
      guard++;
      const moment = engine.adventureMoment(pet);
      const def = ADVENTURE_MOMENTS.meadow.find((m) => m.id === moment.id);
      if (!def) { fail('a drawn moment is not in the spot moments'); break; }
      const pickChoice = def.choices.find((c) => c.find) || def.choices[0];
      chosenDefs.push({ moment, choice: pickChoice });
      last = engine.respondToAdventure(pet, pickChoice.id);
      if (!last) { fail('respondToAdventure returned nothing'); break; }
    }
    if (!last || !last.done) fail('answering every moment should finish the outing');
    const report = last && last.report;
    if (!report) fail('the last answer should produce a report');
    else {
      if (!report.story || report.story.length < 40) fail('the report should have a story');
      const expectedFinds = chosenDefs.map((c) => c.choice.find).filter(Boolean);
      for (const f of expectedFinds) {
        if (!report.finds.includes(f)) fail(`the report should carry ${f} home`);
      }
      const seasonalFind = engine.seasonalAdventureFind('meadow', report.season);
      for (const f of report.finds) {
        if (!expectedFinds.includes(f) && f !== seasonalFind) fail(`the report brought home ${f} which no choice gave`);
      }
      for (const c of chosenDefs) {
        if (!report.story.includes(c.choice.story)) fail('the story should include what your choice made happen');
      }
      if (!report.story.includes('Came home')) fail('the story should have an ending');
      if (!pet.adventureLog || !pet.adventureLog.length) fail('a finished adventure should be logged');
      else {
        const entry = pet.adventureLog[0];
        if (!entry.story || entry.story !== report.story) fail('the log should keep the story');
        if (!Array.isArray(entry.path) || entry.path.length !== report.path.length) fail('the log should keep the path and the calls made');
        else if (!entry.path.every((p) => p.choice)) fail('each path step should record the call');
      }
    }
    if (pet.adventure) fail('the adventure should be cleared once the pet is home');
    if (engine.adventureWaiting(pet)) fail('no moment should be waiting after the trip');
    if (pet.counters.adventures !== 1) fail('a finished adventure should be counted');
    if (engine.memoryOf(pet).counts.adventures < beforeLikes + 1) fail('a finished adventure should be remembered');
    if (engine.adventureProgress(pet) !== 0) fail('progress should be zero again when no adventure is running');

    /* a different path brings home different things and writes a different story */
    const findPet = mkAdventurer();
    engine.sendAdventure(findPet, 'meadow', { random: () => 0.4 });
    while (engine.adventureWaiting(findPet)) {
      const moment = engine.adventureMoment(findPet);
      const def = ADVENTURE_MOMENTS.meadow.find((m) => m.id === moment.id);
      const noFind = def.choices.find((c) => !c.find) || def.choices[0];
      engine.respondToAdventure(findPet, noFind.id);
    }
    const findLog = findPet.adventureLog[0];
    if (report && findLog.finds.length === report.finds.length && findLog.story === report.story) fail('different choices should shape the loot and the story');
    if (!findLog.story || findLog.story.length < 40) fail('a trip with no find should still tell a story');

    /* a choice with a cost to cleanliness applies it right away */
    const effectPet = mkAdventurer();
    effectPet.care.needs.cleanliness = 60;
    engine.sendAdventure(effectPet, 'meadow', { random: () => 0.4 });
    const effectMoment = engine.adventureMoment(effectPet);
    const effectDef = ADVENTURE_MOMENTS.meadow.find((m) => m.id === effectMoment.id);
    const dirty = effectDef.choices.find((c) => c.effect && c.effect.cleanliness < 0) || effectDef.choices[0];
    const beforeClean = effectPet.care.needs.cleanliness;
    engine.respondToAdventure(effectPet, dirty.id);
    if (dirty.effect && dirty.effect.cleanliness < 0 && !(effectPet.care.needs.cleanliness < beforeClean)) fail('a muddy choice should make the pet muddier right away');

    if (engine.respondToAdventure(mkAdventurer(), 'nope') !== null) fail('responding with no adventure should return null');

    /* the record and its reports survive export/import */
    const json = engine.exportString(pet);
    const back = engine.importPet(json);
    if (!back.ok) fail('adventure record failed to import');
    else if (!back.pet.adventureLog || !back.pet.adventureLog[0].story) fail('adventure log lost on export/import');
  } catch (e) {
    fail('adventure choose-your-path checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('adventures: moments come back, choices shape finds and story');

  /* 26. the herbarium: each breed page records where and how you met it, who
     you met, what that individual was like, and notes the pets made about them */
  try {
    if (!engine.ENCOUNTER_KINDS || !engine.ENCOUNTER_KINDS.met) fail('encounter kinds missing');

    const herbRoster = engine.storeRoster('2026-08-08');
    const cand = herbRoster.find((c) => c.kind === 'dog') || herbRoster[0];
    const breed = BREEDS.find((b) => b.id === cand.breedId);

    /* a meeting in the store, with no pet at home yet: the note is theirs */
    const soloMet = engine.makeEncounter({ breedId: cand.breedId, how: 'met', candidate: cand, at: 1000, random: () => 0.2 });
    if (!soloMet) fail('makeEncounter returned nothing for a store meeting');
    else {
      if (soloMet.breedId !== cand.breedId) fail('encounter lost its breed');
      if (!soloMet.howLabel || !soloMet.where) fail('encounter should record how and where');
      if (soloMet.adopted) fail('a store meeting is not yet adopted');
      if (soloMet.personality !== cand.personality) fail('encounter should keep the individual personality');
      if (soloMet.quirk !== cand.quirk) fail('encounter should keep the quirk');
      if (!soloMet.coat || soloMet.coat.base !== cand.coat.base) fail('encounter should keep the coat colours');
      if (!Array.isArray(soloMet.traits) || soloMet.traits.length !== cand.traits.length) fail('encounter should keep the traits');
      if (!soloMet.note || !soloMet.note.text) fail('a store meeting should have a note');
      if (soloMet.note.by !== null) fail('a note with no household pet should be the met one, not attributed');
      if (soloMet.note.text.includes('{breed}')) fail('a herbarium note left a placeholder unfilled');
    }

    /* a household that already has a pet: the note is the resident pet's */
    const resident = engine.candidateToPet(herbRoster[3] || herbRoster[0], { name: 'Bramble', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(resident);
    const withResident = engine.makeEncounter({ breedId: cand.breedId, how: 'met', candidate: cand, others: [resident], random: () => 0.2 });
    if (!withResident || !withResident.note || withResident.note.by !== 'Bramble') fail('a household note should be attributed to the pet that made it');
    if (!withResident.note.text || withResident.note.text.length < 8) fail('a household note should say something');
    if (withResident.note.text.includes('{breed}')) fail('a household note left a placeholder unfilled');

    /* adopting: the one who came home is named, marked as adopted, and noted */
    const adopted = engine.candidateToPet(cand, { name: 'Pip', owner: { id: 'o1', name: 'Sam' } });
    const adoptedEncounter = engine.makeEncounter({ breedId: adopted.breed, how: 'adopted', pet: adopted, name: adopted.name, others: [resident], random: () => 0.3 });
    if (!adoptedEncounter || !adoptedEncounter.adopted) fail('an adoption encounter should be marked adopted');
    if (adoptedEncounter.name !== 'Pip' || adoptedEncounter.petId !== adopted.id) fail('an adoption encounter should record who came home');
    if (!adoptedEncounter.note || adoptedEncounter.note.by !== 'Bramble') fail('the resident pet should get a note about the newcomer');
    if (adoptedEncounter.personality !== adopted.personality || adoptedEncounter.quirk !== adopted.quirk) fail('an adoption encounter should remember what the new pet was like');
    if (adoptedEncounter.howLabel === soloMet.howLabel) fail('adopted and met should read differently');

    /* arriving alone: the first note belongs to the page */
    const alone = engine.makeEncounter({ breedId: adopted.breed, how: 'imported', pet: adopted, name: adopted.name, others: [], random: () => 0.1 });
    if (!alone || !alone.note || alone.note.by !== null) fail('a note with no household should belong to the page');
    if (!['arrival', 'met'].includes(alone.note.role)) fail(`unexpected note role ${alone.note && alone.note.role}`);

    /* every kind of arrival has words for how and where it happened */
    for (const how of ['met', 'adopted', 'crossed', 'imported', 'seeded']) {
      const e = engine.makeEncounter({ breedId: breed.id, how, pet: adopted, others: [], random: () => 0.2 });
      if (!e || !e.howLabel || !e.where) fail(`encounter kind ${how} has no how/where`);
    }
    if (engine.makeEncounter({ breedId: 'not-a-breed', how: 'met' }) !== null) fail('an unknown breed should not make an encounter');

    /* the book turns the account's meetings into pages, in diary order */
    const accountLike = {
      encounters: {
        [breed.id]: [
          engine.makeEncounter({ breedId: breed.id, how: 'met', candidate: cand, at: 2000, random: () => 0.2 }),
          engine.makeEncounter({ breedId: breed.id, how: 'adopted', pet: adopted, name: adopted.name, others: [], at: 3000, random: () => 0.2 }),
        ],
      },
    };
    const book = engine.bookState([adopted], {}, accountLike.encounters);
    const page = book.find((b) => b.breed.id === breed.id);
    if (!page) fail('the book should have a page for every breed');
    else {
      if (page.encounters.length !== 2) fail(`the page should hold both meetings, got ${page.encounters.length}`);
      if (!(page.encounters[0].at <= page.encounters[1].at)) fail('the diary should be in date order');
      if (!page.seen) fail('a page with meetings should be seen');
      if (page.adopted < 1) fail('the page should know one of them lives with you');
      if (page.firstAt !== 2000) fail('the page should remember when you first met');
      if (page.lastAt !== 3000) fail('the page should remember the last meeting');
    }
    const blankBook = engine.bookState([], {}, {});
    if (blankBook.length !== BREEDS.length) fail('the book should always have all breed pages');
    if (blankBook.some((p) => p.seen)) fail('a fresh book should have no seen pages');
    const legacy = engine.bookState([], { [breed.id]: 2 }, {});
    if (!legacy.find((b) => b.breed.id === breed.id).seen) fail('old met counts should still mark a page seen');

    /* the account keeps the encounters, and remembers a meeting it already recorded */
    const shimStore = path.join(shimDir, 'store_shim.mjs');
    fs.writeFileSync(shimStore, `export * from '${SRC}/store.js';\n`);
    const store = await import('file://' + shimStore);
    const fakeAccount = { id: 'test_acc', name: 'Tester', handle: 'tester', pets: [], met: {}, encounters: {} };
    const rec = store.recordEncounter(breed.id, soloMet, fakeAccount);
    if (!rec || rec.breedId !== breed.id) fail('recordEncounter should store the meeting');
    if (!store.hasEncounter(breed.id, { candidateId: cand.candidateId, how: 'met' }, fakeAccount)) fail('hasEncounter should find a recorded meeting');
    if (store.hasEncounter(breed.id, { candidateId: 'other', how: 'met' }, fakeAccount)) fail('hasEncounter should not match a different meeting');
    if (!Array.isArray(store.encountersMap(fakeAccount)[breed.id]) || store.encountersMap(fakeAccount)[breed.id].length !== 1) fail('encountersMap should return the stored list');
    const accExport = store.exportAccount(fakeAccount);
    if (!accExport || !accExport.account || !accExport.account.encounters) fail('an account export should carry the encounters');
  } catch (e) {
    fail('herbarium checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('herbarium: every meeting pressed in with where, how, who, what they were like and a note');

  /* 27. the camera: a keepsake card of the real scene and pose, kept in the
     album on the pet's record and ready to be shared as a picture */
  try {
    const shimPhoto = path.join(shimDir, 'photo_shim.mjs');
    fs.writeFileSync(shimPhoto, `export * from '${SRC}/photo.js';\n`);
    const photo = await import('file://' + shimPhoto);
    if (!photo.photoCardSVG || typeof photo.photoCardSVG !== 'function') fail('photoCardSVG missing');
    if (!photo.PHOTO_CARD || !photo.PHOTO_CARD.pixelWidth) fail('PHOTO_CARD missing');

    const cameraRoster = engine.storeRoster('2026-09-09');
    const camPet = engine.candidateToPet(cameraRoster[0], { name: 'Pip & Co', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(camPet);
    const camBreed = BREEDS.find((b) => b.id === camPet.breed);

    const card = photo.photoCardSVG(camBreed, camPet, {
      sceneId: 'home', sceneName: 'Living Room', phase: 'night', dayPart: 'evening',
      mood: 'happy', petX: 0.4, facing: 'left', dateLabel: 'Sep 9, 2026',
    });
    if (!card || card.indexOf('<svg') !== 0) fail('the photo card is not an svg');
    if (card.indexOf('viewBox="0 0 400 500"') < 0) fail('the photo card should be a keepsake-shaped card');
    if (card.indexOf('Pip &amp; Co') < 0) fail('the photo card should carry the pet name, escaped for xml');
    if (card.indexOf('Sep 9, 2026') < 0) fail('the photo card should carry the day');
    if (card.indexOf('Living Room') < 0) fail('the photo card should name the scene');
    if (card.indexOf('evening') < 0) fail('the photo card should carry the part of the day');
    if (card.indexOf('scale(-1 1)') < 0) fail('a pet facing left should be drawn facing left');
    if (card.indexOf('NaN') >= 0 || card.indexOf('undefined') >= 0) fail('the photo card contains NaN or undefined');
    if (card.indexOf('photoWindow') < 0) fail('the photo card should clip the scene to its window');

    /* the scene and the pose are the real ones: night differs from day, a
       sleeping pet differs from an awake one, a left-facing pet mirrors */
    const dayCard = photo.photoCardSVG(camBreed, camPet, { sceneId: 'home', phase: 'day', dayPart: 'morning', dateLabel: 'Sep 9' });
    const nightCard = photo.photoCardSVG(camBreed, camPet, { sceneId: 'home', phase: 'night', dayPart: 'night', dateLabel: 'Sep 9' });
    if (dayCard === nightCard) fail('the photo card should reflect the real lighting of the room');
    const awakeCard = photo.photoCardSVG(camBreed, camPet, { sceneId: 'garden', phase: 'day', sleeping: false, dateLabel: 'Sep 9' });
    const asleepCard = photo.photoCardSVG(camBreed, camPet, { sceneId: 'garden', phase: 'day', sleeping: true, dateLabel: 'Sep 9' });
    if (awakeCard === asleepCard) fail('a sleeping pose should look different in the photograph');
    const rightCard = photo.photoCardSVG(camBreed, camPet, { sceneId: 'home', phase: 'day', facing: 'right', dateLabel: 'Sep 9' });
    const leftCard = photo.photoCardSVG(camBreed, camPet, { sceneId: 'home', phase: 'day', facing: 'left', dateLabel: 'Sep 9' });
    if (rightCard === leftCard) fail('facing left and facing right should not look the same');

    /* every breed can be photographed without breaking the card */
    for (const b of BREEDS) {
      const p = engine.candidateToPet({ breedId: b.id, kind: b.kind, tier: b.tier, traits: b.traits.slice(0, 1), personality: b.personalities[0], coat: b.coat, seed: 7, quirk: 'sits oddly' }, { name: 'Test', owner: { id: 'o1', name: 'Sam' } });
      const c = photo.photoCardSVG(b, p, { sceneId: 'home', phase: 'day', dayPart: 'day', dateLabel: 'today' });
      if (!c || c.indexOf('<svg') !== 0) fail(`photo card failed for ${b.id}`);
      if (c.indexOf('NaN') >= 0 || c.indexOf('undefined') >= 0) fail(`photo card for ${b.id} contains NaN/undefined`);
    }

    /* the album lives on the pet's record, newest first, and is capped */
    if (typeof engine.PHOTO_ALBUM_MAX !== 'number' || engine.PHOTO_ALBUM_MAX < 1) fail('PHOTO_ALBUM_MAX missing');
    if (!Array.isArray(camPet.photos) || camPet.photos.length !== 0) fail('a new pet should start with an empty album');
    if (engine.addPhoto(camPet, { image: 'not-an-image' }) !== null) fail('a non-image should not go in the album');
    const shot = engine.addPhoto(camPet, { image: 'data:image/jpeg;base64,AAAA', sceneId: 'home', sceneName: 'Living Room', phase: 'night', dayPart: 'evening', mood: 'happy', dateLabel: 'Sep 9, 2026' });
    if (!shot || !shot.id || !shot.at) fail('addPhoto should return the kept photograph');
    if (engine.photoAlbum(camPet).length !== 1) fail('the photograph should be in the album');
    if (engine.photoAlbum(camPet)[0].image.indexOf('data:image/') !== 0) fail('the album should keep the picture data');
    const second = engine.addPhoto(camPet, { image: 'data:image/png;base64,BBBB', sceneId: 'garden', dateLabel: 'Sep 10, 2026' });
    if (engine.photoAlbum(camPet)[0].id !== second.id) fail('newer photographs should sit first');
    if (!engine.photoAlbum(camPet)[1] || engine.photoAlbum(camPet)[1].id !== shot.id) fail('older photographs should stay in the album');

    for (let i = 0; i < engine.PHOTO_ALBUM_MAX + 5; i++) {
      engine.addPhoto(camPet, { image: `data:image/png;base64,${'C'.repeat(8)}${i}`, dateLabel: 'Sep 11, 2026' });
    }
    if (engine.photoAlbum(camPet).length !== engine.PHOTO_ALBUM_MAX) fail(`the album should keep ${engine.PHOTO_ALBUM_MAX} photographs at most`);
    if (engine.photoAlbum(camPet)[0].image.indexOf('C'.repeat(8) + String(engine.PHOTO_ALBUM_MAX + 4)) < 0) fail('the newest photograph should be kept when the album is full');

    if (!engine.removePhoto(camPet, engine.photoAlbum(camPet)[0].id)) fail('removePhoto should remove a photograph');
    if (engine.removePhoto(camPet, 'nope') !== false) fail('removePhoto should report when nothing matched');

    /* the album travels with the record */
    const camBack = engine.importPet(engine.exportString(camPet));
    if (!camBack.ok) fail('a pet with photographs failed to import');
    else {
      if (!Array.isArray(camBack.pet.photos) || camBack.pet.photos.length !== engine.photoAlbum(camPet).length) fail('the album was lost on export/import');
      if (camBack.pet.photos.length && camBack.pet.photos[0].image.indexOf('data:image/') !== 0) fail('imported photographs should keep their pictures');
    }
    const badImport = engine.importPet(JSON.stringify({
      format: 'habitat.pet', version: 1, name: 'Bad', breed: camPet.breed, kind: camPet.kind,
      photos: [{ image: 'nope' }, { image: 'data:image/png;base64,OK', id: 'p1' }, null],
    }));
    if (!badImport.ok) fail('a record with stray photo entries failed to import');
    else if (badImport.pet.photos.length !== 1) fail('only real photographs should survive an import');
  } catch (e) {
    fail('camera checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('camera: the scene and pose become a keepsake card, kept in the album on the record');

  /* 28. the turning year: each season has its own quest chain, its own finds
     out on adventures, its own contest class and its own look in every room */
  try {
    if (engine.nextSeasonId('spring') !== 'summer') fail('spring should turn to summer');
    if (engine.nextSeasonId('summer') !== 'autumn') fail('summer should turn to autumn');
    if (engine.nextSeasonId('autumn') !== 'winter') fail('autumn should turn to winter');
    if (engine.nextSeasonId('winter') !== 'spring') fail('winter should turn to spring');

    const seasonRoster = engine.storeRoster('2026-05-05');
    const sp = engine.candidateToPet(seasonRoster[0], { name: 'Season', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(sp);
    const seasonNow = engine.seasonState(sp);
    if (!seasonIds.includes(seasonNow.id)) fail(`seasonState returned an unknown season ${seasonNow.id}`);
    const daysLeft = engine.seasonDaysLeft(sp);
    if (!(daysLeft >= 1 && daysLeft <= 93)) fail(`seasonDaysLeft out of range: ${daysLeft}`);
    const fullChain = engine.seasonQuests(sp);
    if (fullChain.length !== seasonNow.quests.length) fail('seasonQuests should return the whole chain');
    if (!fullChain[0].unlocked) fail('the first quest of the season should be open');
    if (fullChain[1].unlocked) fail('the second quest should wait for the first');

    /* the chain counts only what happens during this season, in order */
    const sp2 = engine.candidateToPet(seasonRoster[1], { name: 'Fresh', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(sp2);
    sp2.seasons = { active: seasonNow.id, completed: [], progress: {}, baseline: null };
    const firstQuest = seasonNow.quests[0];
    if (firstQuest.track === 'cozyHour') sp2.counters.cozyMinutes = 500;
    else sp2.counters[firstQuest.track] = 50;
    const freshChain = engine.seasonQuests(sp2);
    if (freshChain[0].current !== 0) fail('counters from before the season should not count toward the chain');
    if (!freshChain[0].unlocked || freshChain[1].unlocked) fail('a fresh chain should open only its first quest');
    if (firstQuest.track === 'cozyHour') sp2.counters.cozyMinutes = (sp2.seasons.baseline.cozyMinutes || 0) + 60;
    else sp2.counters[firstQuest.track] = (sp2.seasons.baseline[firstQuest.track] || 0) + firstQuest.need;
    const stepped = engine.seasonQuests(sp2);
    if (!stepped[0].complete) fail('meeting the ask should complete the first quest');
    if (!stepped[1].unlocked) fail('completing a quest should open the next in the chain');
    const claimed = engine.claimSeasonQuests(sp2);
    if (!claimed.length || claimed[0].id !== firstQuest.id) fail('claimSeasonQuests should return the newly finished quest');
    if (engine.claimSeasonQuests(sp2).length) fail('a claimed quest should not be claimed twice');
    if (!(sp2.seasons.completed || []).includes(firstQuest.id)) fail('a claimed quest should be recorded as done');

    /* a later quest stays shut while the one before it is unfinished */
    const sp3 = engine.candidateToPet(seasonRoster[2], { name: 'Order', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(sp3);
    sp3.seasons = { active: seasonNow.id, completed: [], progress: {}, baseline: null };
    engine.seasonState(sp3);
    const q2 = seasonNow.quests[1];
    if (q2.track === 'cozyHour') sp3.counters.cozyMinutes = (sp3.seasons.baseline.cozyMinutes || 0) + 60;
    else sp3.counters[q2.track] = (sp3.seasons.baseline[q2.track] || 0) + q2.need;
    const ordered = engine.seasonQuests(sp3);
    if (ordered[0].complete) fail('skipping ahead should not complete the first quest');
    if (ordered[1].complete) fail('a quest behind an unfinished one should stay waiting');

    /* when the season turns, the chain starts fresh */
    sp2.seasons.active = engine.nextSeasonId(seasonNow.id);
    const turned = engine.seasonState(sp2);
    if (turned.id !== seasonNow.id) fail('seasonState should follow the real date');
    if (!sp2.seasons.baseline || typeof sp2.seasons.baseline !== 'object') fail('a new season should snapshot a fresh baseline');
    if (engine.seasonQuests(sp2)[0].current !== 0) fail('a new season should start its chain from zero');

    /* every season leaves its own find on every adventure path */
    for (const season of seasonIds) {
      for (const spot of ADVENTURE_SPOTS) {
        const f = engine.seasonalAdventureFind(spot.id, season);
        if (typeof f !== 'string' || !f.length) fail(`seasonalAdventureFind(${spot.id}, ${season}) missing`);
      }
    }
    if (engine.seasonalAdventureFind('nowhere', 'spring') !== null) fail('unknown spot should give no seasonal find');

    const advPet = engine.candidateToPet(seasonRoster[3], { name: 'Rambler', owner: { id: 'o1', name: 'Sam' } });
    engine.tick(advPet);
    if (!engine.sendAdventure(advPet, 'meadow')) fail('could not send a pet on an adventure');
    let report = null;
    for (let i = 0; i < 8 && engine.adventureWaiting(advPet); i++) {
      const moment = engine.adventureMoment(advPet);
      const r = engine.respondToAdventure(advPet, moment.choices[0].id);
      if (r && r.done) report = r.report;
    }
    if (!report) fail('the adventure did not finish with a report');
    else {
      const expected = engine.seasonalAdventureFind('meadow', report.season);
      if (!expected) fail('the adventure report did not name a season');
      else if (!(report.finds || []).includes(expected)) fail('the adventure should bring home the seasonal find');
      if (report.seasonalFind !== expected) fail('the report should name its seasonal find');
    }

    /* the ring holds each season's own class beside the standing three */
    for (const c of SEASONAL_CLASSES) {
      const cls = engine.contestClassById(c.id);
      if (!cls || cls.id !== c.id) fail(`contestClassById could not find ${c.id}`);
      if (!engine.seasonalClassFor(c.season) || engine.seasonalClassFor(c.season).id !== c.id) fail(`seasonalClassFor(${c.season}) should be ${c.id}`);
      const forSeason = engine.contestClassesForSeason(c.season);
      if (!forSeason.find((x) => x.id === c.id)) fail(`the ring in ${c.season} should include ${c.id}`);
      if (forSeason.length !== 4) fail(`the ring in ${c.season} should hold three standing classes and one seasonal, got ${forSeason.length}`);
      const criteria = engine.contestCriteriaFor(c.id);
      if (!Array.isArray(criteria) || criteria.length !== 4) fail(`contestCriteriaFor(${c.id}) should return its four criteria`);
      const routine = engine.contestRoutine(advPet, c.id);
      if (!routine || !routine.rows || routine.rows.length !== 4) fail(`seasonal routine ${c.id} should have four rows`);
      else {
        if (routine.max !== 100) fail(`seasonal routine ${c.id} max should be 100, got ${routine.max}`);
        for (const row of routine.rows) {
          if (!row.label || !row.line || row.line.length < 8) fail(`seasonal routine ${c.id} row ${row.id} is missing its judge line`);
          if (row.points < 0 || row.points > row.max) fail(`seasonal routine ${c.id} row ${row.id} out of range`);
        }
      }
      const res = engine.runContest(advPet, c.id);
      if (!res || !res.className) fail(`runContest could not run the seasonal class ${c.id}`);
    }

    /* photographs keep the season they were taken in */
    const shimPhoto2 = path.join(shimDir, 'photo_shim2.mjs');
    fs.writeFileSync(shimPhoto2, `export * from '${SRC}/photo.js';\n`);
    const photo2 = await import('file://' + shimPhoto2);
    const cardBreed = BREEDS.find((b) => b.id === sp.breed);
    const springCard = photo2.photoCardSVG(cardBreed, sp, { sceneId: 'garden', phase: 'day', dayPart: 'day', dateLabel: 'today', season: 'spring' });
    const winterCard = photo2.photoCardSVG(cardBreed, sp, { sceneId: 'garden', phase: 'day', dayPart: 'day', dateLabel: 'today', season: 'winter' });
    if (springCard === winterCard) fail('a photograph taken in another season should wear that season');
    if (springCard.includes('undefined') || winterCard.includes('undefined')) fail('a seasonal photograph produced undefined');
  } catch (e) {
    fail('season checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('seasons turn: own quest chains, finds, contest classes and a different look in every room');

  /* 29. the owner demo and the crossing seam: labelled plainly, switchable in
     one place, and previewed with an exact diff against the stored pet */
  try {
    const shimLink = path.join(shimDir, 'store_link_shim.mjs');
    fs.writeFileSync(shimLink, `export * from '${SRC}/store.js';\n`);
    const linkStore = await import('file://' + shimLink);

    /* the demo owner account is labelled as a demo and its access stated plainly */
    const demo = linkStore.DEMO_ACCOUNT;
    if (!demo || demo.demo !== true) fail('the owner account should be flagged as a demo');
    if (demo.role !== 'owner') fail('the demo owner account should keep the owner role');
    if (!demo.notes || demo.notes.length < 30) fail('the demo account should carry a plain note about what it is');
    const demoAccess = linkStore.accountAccess({ ...demo });
    if (!demoAccess.demo || demoAccess.label !== 'Demo owner account') fail('accountAccess should label the demo owner account as a demo');
    if (!demoAccess.summary || demoAccess.summary.length < 20) fail('the demo account needs a plain summary');
    if (!Array.isArray(demoAccess.rows) || demoAccess.rows.length < 3) fail('the demo account access should be stated in rows');
    const accessText = demoAccess.rows.map((r) => `${r.label} ${r.detail}`).join(' ').toLowerCase();
    for (const word of ['seed', 'seam', 'pay', 'local']) {
      if (!accessText.includes(word)) fail(`the demo account access should plainly mention "${word}"`);
    }
    const localAccess = linkStore.accountAccess({ id: 'owner_x', name: 'X', handle: 'x', role: 'caregiver' });
    if (localAccess.demo) fail('a local account should not be labelled demo');
    if (!localAccess.rows.some((r) => /owner/i.test(r.label + r.detail))) fail('a local account should say what belongs to the owner');

    /* the seeded owner account on a fresh state is labelled demo */
    try { linkStore.init(); } catch (e) {}
    const seeded = linkStore.getState().accounts.find((a) => a.id === demo.id);
    if (!seeded || seeded.demo !== true) fail('the seeded owner account should be labelled as a demo');
    if (!seeded.notes || !/demo/i.test(seeded.notes)) fail('the seeded owner account should say plainly that it is a demo');

    /* only the demo owner can flip the seam, and the seam is saved in state */
    const owner = { ...demo };
    const caregiver = { id: 'owner_local', name: 'Local', handle: 'local', role: 'caregiver' };
    if (!linkStore.canFlipCrossing(owner)) fail('the demo owner should be able to flip the seam');
    if (linkStore.canFlipCrossing(caregiver)) fail('a local account should not be able to flip the seam');
    if (linkStore.setCrossingMode(false, caregiver).ok) fail('a local account should not flip the seam');
    if (!linkStore.CROSSING.shouldSendOriginal()) fail('a refused flip should not change the seam');
    const flipped = linkStore.setCrossingMode(false, owner);
    if (!flipped.ok || flipped.mode !== 'copy') fail('the demo owner should be able to set the seam to a copy');
    if (linkStore.CROSSING.shouldSendOriginal()) fail('setting the seam to copy should make shouldSendOriginal false');
    if (linkStore.getState().crossing.petCrossesItself !== false) fail('the seam setting should be saved in state');
    if (linkStore.crossingSeam().mode !== 'copy') fail('crossingSeam should report the copy mode');
    if (!/copy/i.test(linkStore.crossingSeam().label)) fail('crossingSeam should label the copy mode plainly');

    const linkRoster = engine.storeRoster('2026-10-10');
    const linkPet = engine.candidateToPet(linkRoster[0], { name: 'Crossy', owner: { id: demo.id, name: demo.name } });
    engine.tick(linkPet);
    engine.addPhoto(linkPet, { image: 'data:image/png;base64,AAAA', sceneId: 'home', dateLabel: 'Oct 10' });

    const beforeJson = JSON.stringify(linkPet);
    const copyPreview = linkStore.crossingPreview(linkPet);
    if (JSON.stringify(linkPet) !== beforeJson) fail('the crossing preview should not touch the stored pet');
    if (!copyPreview || copyPreview.mode !== 'copy') fail('the crossing preview should follow the copy seam');
    if (copyPreview.record.crossing.mode !== 'copy') fail('the crossing record should say it is a copy');
    if (copyPreview.record.home.habitat !== 'habitat-store') fail('the crossing record should be marked as going to the store');
    if (copyPreview.record === linkPet) fail('the crossing record should be its own copy');

    const changedPaths = copyPreview.changes.map((c) => c.path);
    if (!changedPaths.includes('home.habitat')) fail('the diff should show the home habitat change');
    if (!changedPaths.includes('crossing')) fail('the diff should show the transit crossing field');
    const habitatChange = copyPreview.changes.find((c) => c.path === 'home.habitat');
    if (!habitatChange || habitatChange.before !== 'habitat-pets' || habitatChange.after !== 'habitat-store') fail('the home habitat diff should show stored -> crossing');
    const crossingChange = copyPreview.changes.find((c) => c.path === 'crossing');
    if (!crossingChange || crossingChange.before !== null || !crossingChange.after || crossingChange.after.from !== 'habitat-pets') fail('the crossing field diff should show it was not set and where it goes');

    const crossKeys = copyPreview.crosses.map((c) => c.key);
    for (const k of ['name', 'breed', 'care', 'ribbons', 'tricks', 'contest', 'photos', 'seasons', 'crossings']) {
      if (!crossKeys.includes(k)) fail(`the what-crosses list should include ${k}`);
    }
    if (!copyPreview.crosses.every((c) => c.label && c.summary)) fail('every crossed field should have a plain label and summary');
    if (!copyPreview.unchangedKeys.includes('name') || !copyPreview.unchangedKeys.includes('care') || !copyPreview.unchangedKeys.includes('ribbons')) fail('unchanged fields should stay in the unchanged list');
    if (copyPreview.unchangedKeys.includes('home')) fail('the changed home field should not be listed as unchanged');
    if (!Array.isArray(copyPreview.stays) || copyPreview.stays.length < 2) fail('the preview should say what stays here');
    if (!copyPreview.stays.map((s) => s.detail).join(' ').toLowerCase().includes('stays here')) fail('the copy preview should say the stored pet stays here');
    if (!linkStore.crossingFieldLabel('care') || linkStore.crossingFieldLabel('care') === 'care') fail('record fields should have readable labels');

    /* in copy mode the stored pet keeps its home */
    const copyPet = JSON.parse(beforeJson);
    linkStore.completeCrossingOut(copyPet);
    if (copyPet.home.habitat !== 'habitat-pets') fail('in copy mode the stored pet should stay in Habitat Pets');
    if (!(copyPet.counters.crossings > linkPet.counters.crossings)) fail('a crossing should still be logged on the stored pet');
    if (!/copy/i.test(copyPet.crossings[0].note)) fail('the copy crossing log should say a copy went');

    /* the original seam: the pet itself crosses */
    linkStore.setCrossingMode(true, owner);
    const originalPreview = linkStore.crossingPreview(linkPet);
    if (originalPreview.mode !== 'original' || originalPreview.record.crossing.mode !== 'original') fail('the seam should switch the crossing preview to the pet itself');
    if (!originalPreview.stays.map((s) => s.detail).join(' ').toLowerCase().includes('away at the store')) fail('the original preview should say the stored record is marked as away');
    const originalPet = JSON.parse(beforeJson);
    linkStore.completeCrossingOut(originalPet);
    if (originalPet.home.habitat !== 'habitat-store') fail('when the pet itself crosses, the stored record should be marked as away at the store');
    if (!/same pet/i.test(originalPet.crossings[0].note)) fail('the original crossing log should say it is the same pet');
    /* restore the seam so the rest of the app starts as before */
    linkStore.setCrossingMode(true, owner);
  } catch (e) {
    fail('owner demo and crossing seam checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('owner demo labelled with its access, crossing seam switchable in one place with a preview and diff');

  /* 30. motion, sound and haptics: every care action has its own beat and
     voice, the synth is tuned soft, haptics have patterns, and reduced
     motion is respected in CSS and in the scripts */
  try {
    const audioSrc = read('audio.js');
    const cssSrc30 = fs.readFileSync(path.resolve(SRC, '..', 'styles.css'), 'utf8');
    const screensSrc30 = read('screens.js');
    const appSrc30 = read('app.js');
    const uiSrc30 = read('ui.js');

    /* the synth is tuned: no square waves, a low-pass roll-off, a compressor
       and a ceiling on tone frequencies */
    if (/type:\s*'square'/.test(audioSrc)) fail('the synth should not use a square wave');
    if (!/type = 'lowpass'/.test(audioSrc)) fail('the master chain should roll off the top end with a low-pass filter');
    if (!audioSrc.includes('createDynamicsCompressor')) fail('the master chain should smooth peaks with a compressor');
    if (!audioSrc.includes('MAX_TONE_HZ')) fail('tone frequencies should be capped');

    const soundsBlock = audioSrc.slice(audioSrc.indexOf('const SOUNDS = {'), audioSrc.indexOf('export function sfx'));
    const soundNames = new Set([...soundsBlock.matchAll(/^\s{2}([a-zA-Z0-9_]+):\s*\(\)/gm)].map((m) => m[1]));
    const careSounds = ['pet', 'feed', 'water', 'brush', 'wash', 'play', 'train', 'sleep', 'lie', 'getup', 'winddown', 'walk', 'shutter'];
    for (const s of careSounds) if (!soundNames.has(s)) fail(`care action sound "${s}" is missing`);
    if (!soundNames.has('care')) fail('the post-play sound "care" is missing');

    /* every sfx name used anywhere in the app has a sound behind it */
    const usedSfx = new Set();
    const usedHaptic = new Set();
    const literalNames = (src, call, into) => {
      for (const m of src.matchAll(new RegExp(`${call}\\(([^)]*)\\)`, 'g'))) {
        const arg = m[1];
        const re = /'([a-zA-Z0-9_]+)'/g;
        let q;
        while ((q = re.exec(arg))) {
          const before = arg.slice(Math.max(0, q.index - 6), q.index);
          if (/(===|!==|==|!=)\s*$/.test(before)) continue; // a compared value, not a sound name
          into.add(q[1]);
        }
      }
    };
    for (const f of files) {
      if (f === 'audio.js') continue;
      const src = read(f);
      literalNames(src, 'sfx', usedSfx);
      literalNames(src, 'haptic', usedHaptic);
    }
    for (const name of usedSfx) if (!soundNames.has(name)) fail(`sfx "${name}" is used but has no sound`);
    if (usedSfx.size < 10) fail('the app should call its own named sounds');

    /* haptics: a pattern for every kind, used through the Vibration API */
    const hapticBlock = audioSrc.slice(audioSrc.indexOf('const HAPTIC_PATTERNS = {'), audioSrc.indexOf('export function haptic'));
    const hapticNames = new Set([...hapticBlock.matchAll(/^\s{2}([a-zA-Z0-9_]+):\s*\[/gm)].map((m) => m[1]));
    for (const k of ['soft', 'light', 'medium', 'heavy', 'success', 'pop', 'error']) {
      if (!hapticNames.has(k)) fail(`haptic pattern "${k}" is missing`);
    }
    for (const name of usedHaptic) if (!hapticNames.has(name)) fail(`haptic "${name}" is used but has no pattern`);
    if (!audioSrc.includes('navigator.vibrate')) fail('haptics should use the Vibration API where supported');
    if (usedHaptic.size < 4) fail('the app should use haptic feedback on care and results');

    /* every care action has its own animation beat and CSS keyframes */
    const beatsBlock = screensSrc30.slice(screensSrc30.indexOf('const CARE_BEATS = {'), screensSrc30.indexOf('export function playCareBeat'));
    const beats = [...beatsBlock.matchAll(/^\s{2}([a-z]+): \{ cls: 'is-act-([a-z]+)'/gm)].map((m) => ({ kind: m[1], cls: m[2] }));
    const beatKinds = new Set(beats.map((b) => b.kind));
    for (const kind of ['feed', 'water', 'brush', 'wash', 'play', 'train', 'sleep', 'lie', 'getup', 'winddown', 'walk']) {
      if (!beatKinds.has(kind)) fail(`care action ${kind} has no animation beat`);
    }
    for (const b of beats) {
      if (!cssSrc30.includes(`.pet-wrap.is-act-${b.cls}`)) fail(`care action beat ${b.cls} has no CSS rule`);
      if (!cssSrc30.includes(`@keyframes act-${b.cls}`)) fail(`care action beat ${b.cls} has no keyframes`);
    }
    const beatCalls = (screensSrc30.match(/playCareBeat\(/g) || []).length;
    if (beatCalls < 8) fail(`care actions should call playCareBeat (found ${beatCalls} references)`);
    if (!cssSrc30.includes('.fx-crumb') || !cssSrc30.includes('.fx-bubble')) fail('care particles for feeding and washing are missing');
    if (!cssSrc30.includes('@keyframes walk-bob')) fail('the walking pet should have its own step animation');

    /* reduced motion: the device setting and the in-app switch both apply */
    if (!cssSrc30.includes('html.is-reduced-motion')) fail('the reduced-motion class should pause animations in CSS');
    if (!cssSrc30.includes('prefers-reduced-motion: reduce')) fail('the device reduced-motion setting should be respected in CSS');
    if (!screensSrc30.includes('S.motionReduced()')) fail('screens should respect reduced motion');
    if (!uiSrc30.includes('S.motionReduced()')) fail('confetti should respect reduced motion');
    if (!appSrc30.includes('is-reduced-motion')) fail('the app should mirror reduced motion onto the page');
    if (!screensSrc30.includes("toggleRow('reducedMotion'")) fail('settings should offer the reduce motion switch');

    const shimStore30 = path.join(shimDir, 'store_motion_shim.mjs');
    fs.writeFileSync(shimStore30, `export * from '${SRC}/store.js';\n`);
    const store30 = await import('file://' + shimStore30);
    if (typeof store30.motionReduced !== 'function') fail('store.motionReduced missing');
    else if (typeof store30.motionReduced() !== 'boolean') fail('motionReduced should return a boolean');

    const shimAudio30 = path.join(shimDir, 'audio_shim.mjs');
    fs.writeFileSync(shimAudio30, `export * from '${SRC}/audio.js';\n`);
    const audio30 = await import('file://' + shimAudio30);
    for (const fn of ['sfx', 'haptic', 'setMuted', 'isMuted', 'unlock']) {
      if (typeof audio30[fn] !== 'function') fail(`audio.${fn} missing`);
    }
    audio30.sfx('tap');
    audio30.haptic('light');
  } catch (e) {
    fail('motion, sound and haptics checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('motion, sound and haptics: tuned synth, a sound and beat per care action, haptics and reduced motion');

  /* 31. a gentle return after days away: a short kind account, no guilt, and
     one quick tap back to comfort */
  try {
    if (typeof engine.LONG_ABSENCE_MS !== 'number' || engine.LONG_ABSENCE_MS < 12 * 3600000 || engine.LONG_ABSENCE_MS > 48 * 3600000) {
      fail(`LONG_ABSENCE_MS should be about a day, got ${engine.LONG_ABSENCE_MS}`);
    }
    const DAY = 24 * 60 * 60 * 1000;
    if (!/day/.test(engine.absenceLabel(DAY))) fail('absenceLabel should call one day a day');
    if (!/three days/.test(engine.absenceLabel(3 * DAY))) fail('absenceLabel should call three days three days');
    if (!/week/.test(engine.absenceLabel(9 * DAY))) fail('absenceLabel should call a week or more weeks');
    for (const k of ['welcomeBack', 'welcomeBackLow', 'welcomeBackGood', 'settleIn']) {
      if (!Array.isArray(SPEECH[k]) || SPEECH[k].length < 2) fail(`speech bucket ${k} is missing`);
    }

    const retRoster = engine.storeRoster('2026-11-11');
    const homePet = engine.candidateToPet(retRoster[0], { name: 'Homecoming', owner: { id: 'o1', name: 'Sam' } });
    homePet.care.lastTick = engine.petNow(homePet) - 3 * DAY;
    homePet.care.lastSeen = homePet.care.lastTick;
    const awayRes = engine.tick(homePet);
    if (!(awayRes.advancedMs > 2.9 * DAY)) fail('a three day gap should advance three days');
    if (!awayRes.events.some((e) => e.type === 'returned')) fail('a long absence should raise the returned event');
    for (const k of ['hunger', 'thirst', 'cleanliness', 'energy', 'happiness', 'bond']) {
      if (!(homePet.care.needs[k] >= 0)) fail(`need ${k} went negative in a long absence`);
    }
    if (!(homePet.care.needs.hunger >= 3 && homePet.care.needs.thirst >= 3 && homePet.care.needs.cleanliness >= 5)) {
      fail('a long absence should leave the pet at honest floors, not below them');
    }

    const curSeason = engine.seasonForDate(new Date(engine.petNow(homePet)));
    homePet.seasons = { active: engine.nextSeasonId(curSeason), completed: [], progress: {} };
    engine.sendAdventure(homePet, 'meadow');
    const account = engine.returnAccount(homePet, { awayMs: awayRes.advancedMs, events: awayRes.events });
    if (!account || !account.greeting || !account.doing || !account.needsLine || !account.quickLine) fail('returnAccount should give a short account');
    if (account.name !== homePet.name) fail('the return account should name the pet');
    if (!/day/.test(account.duration)) fail('the return account should say how long it was');
    if (!account.lowNeeds.includes('hungry') || !account.lowNeeds.includes('sleepy')) fail('the return account should notice when a pet is hungry or sleepy');
    if (!account.notes.some((n) => n.kind === 'season')) fail('the return account should mention the season turning');
    if (!account.notes.some((n) => n.kind === 'adventure')) fail('the return account should mention a waiting adventure note');
    const retText = `${account.greeting} ${account.doing} ${account.needsLine} ${account.quickLine} ${account.notes.map((n) => n.text).join(' ')}`.toLowerCase();
    for (const bad of ['neglect', 'abandon', 'starving', 'your fault', 'how could you', 'shame', 'guilty', 'punish', 'scold']) {
      if (retText.includes(bad)) fail(`the return account should never guilt or scold (found "${bad}")`);
    }
    if (!/tap/.test(account.quickLine) || !/meal/.test(account.quickLine)) fail('the return account should point to the one-tap way back');

    /* growing up while away is mentioned kindly */
    const growPet = engine.candidateToPet(retRoster[1], { name: 'Sprout', owner: { id: 'o1', name: 'Sam' } });
    growPet.times.createdAt = engine.petNow(growPet) - 3 * DAY;
    growPet.stage = 'newborn';
    growPet.care.lastTick = engine.petNow(growPet) - 2 * DAY;
    const growRes = engine.tick(growPet);
    if (!growRes.events.some((e) => e.type === 'growth')) fail('an absence across a growth stage should report growth');
    const growAccount = engine.returnAccount(growPet, { awayMs: growRes.advancedMs, events: growRes.events });
    if (!growAccount.notes.some((n) => n.kind === 'growth' && /grew/i.test(n.text))) fail('the return account should mention growing up kindly');

    /* the one-tap way back: ordinary care actions that put the pet right */
    const beforeNeeds = { ...homePet.care.needs };
    const settle = engine.settleBackIn(homePet);
    if (!settle || !Array.isArray(settle.steps) || settle.steps.length < 4) fail('settleBackIn should report the care steps');
    if (!settle.steps.includes('feed') || !settle.steps.includes('water')) fail('settleBackIn should include a meal and a drink');
    if (!settle.steps.includes('nap')) fail('settleBackIn should let a tired pet rest');
    const after = homePet.care.needs;
    if (!(after.hunger > beforeNeeds.hunger + 20)) fail('settleBackIn should feed the pet properly');
    if (!(after.thirst > beforeNeeds.thirst + 20)) fail('settleBackIn should water the pet');
    if (!(after.cleanliness > beforeNeeds.cleanliness + 20)) fail('settleBackIn should clean the pet');
    if (!(after.energy > beforeNeeds.energy + 20)) fail('settleBackIn should restore a tired pet');
    if (!(after.happiness > beforeNeeds.happiness + 10)) fail('settleBackIn should lift the mood');
    for (const k of Object.keys(after)) if (after[k] > 100 || after[k] < 0) fail(`settleBackIn pushed ${k} out of range`);
    if (!homePet.journal.some((e) => /settled/i.test(e.text))) fail('settling back in should be noted kindly on the record');

    /* the return sheet is wired from the app and never shows a scolding meter */
    const screensSrc31 = read('screens.js');
    const appSrc31 = read('app.js');
    if (!/export function openWelcomeBack/.test(screensSrc31)) fail('the welcome back sheet is missing');
    if (!appSrc31.includes('openWelcomeBack(')) fail('the app should open the welcome back sheet');
    if (!appSrc31.includes('LONG_ABSENCE_MS')) fail('the app should use the long absence threshold');
    if (!appSrc31.includes('returnAccount(')) fail('the app should build the return account');
    if (!appSrc31.includes('settleBackIn(') && !screensSrc31.includes('settleBackIn(')) fail('settling back in should be reachable from the UI');
  } catch (e) {
    fail('gentle return checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('gentle return: a short kind account after days away and one quick tap back to comfort');

  /* 32. accessibility: keyboard reach, labels, live regions, sheet focus
     order and a motion-reduced mode that stays legible */
  try {
    const indexSrc32 = fs.readFileSync(path.resolve(SRC, '..', 'index.html'), 'utf8');
    const cssSrc32 = fs.readFileSync(path.resolve(SRC, '..', 'styles.css'), 'utf8');
    const uiSrc32 = read('ui.js');
    const screensSrc32 = read('screens.js');
    const appSrc32 = read('app.js');
    const miniSrc32 = read('minigames.js');

    if (!indexSrc32.includes('lang="en"')) fail('the document should declare its language');
    if (!indexSrc32.includes('class="skip-link"') || !indexSrc32.includes('href="#main"')) fail('a skip link to main content is missing');
    if (!/id="sr-live"[^>]*aria-live="polite"/.test(indexSrc32)) fail('the polite live region is missing');
    if (!/id="sr-alert"[^>]*aria-live="assertive"/.test(indexSrc32)) fail('the assertive live region is missing');
    if (!/id="toasts"[^>]*aria-live="polite"/.test(indexSrc32)) fail('toasts should be a polite live region');

    if (!uiSrc32.includes('export function announce')) fail('announce helper missing');
    if (!uiSrc32.includes('export function trapFocus')) fail('focus trap helper missing');
    if (!uiSrc32.includes("e.key === 'Escape'") || !uiSrc32.includes("e.key !== 'Tab'")) fail('sheets should close on Escape and cycle Tab');
    if (!uiSrc32.includes('previous.focus')) fail('closing a dialog should restore focus');
    if (!uiSrc32.includes('aria-labelledby') || !uiSrc32.includes('onDismiss')) fail('dialogs should be labelled and report dismissal');
    if (!uiSrc32.includes('announce(node.textContent')) fail('toasts should announce results through the live region');
    if (!uiSrc32.includes('role="meter"') || !uiSrc32.includes('aria-valuenow')) fail('care meters should expose their values to assistive tech');

    if (!screensSrc32.includes('aria-label="Pet ${esc(pet.name)}"')) fail('the pet should be a labelled keyboard control');
    if (!screensSrc32.includes('id="pet-bubble" role="button" tabindex="0" aria-live="polite"')) fail('pet speech should be a labelled live region');
    if (!screensSrc32.includes('role="progressbar"')) fail('the walk progress should expose a progressbar');
    if (!screensSrc32.includes('data-course-act="place"')) fail('the training course needs a keyboard placement button');
    if (!screensSrc32.includes('aria-pressed=')) fail('filter controls should expose their pressed state');
    if ((screensSrc32.match(/aria-live="polite"/g) || []).length < 5) fail('screens should provide live regions for speech and results');
    if ((screensSrc32.match(/addEventListener\('keydown'/g) || []).length < 3) fail('screens need keyboard handlers for pet, speech and walk');
    if ((screensSrc32.match(/trapFocus\(/g) || []).length < 2) fail('course and walk overlays should manage focus');

    if (!appSrc32.includes('role="heading" aria-level="1"')) fail('screen titles should be headings');
    if (!appSrc32.includes('aria-label="Main navigation"')) fail('the tab bar should be a labelled navigation landmark');
    if (!appSrc32.includes('aria-current="page"')) fail('the active tab should expose its current state');
    if (!appSrc32.includes('id="main" tabindex="-1"')) fail('main content should be a skip-link focus target');
    if (!appSrc32.includes('trapFocus(host') || !appSrc32.includes('gameUntrap')) fail('the game overlay should trap and restore focus');
    if (!appSrc32.includes('announce(')) fail('the app should announce game results and events');

    if (!miniSrc32.includes('function makeCanvasAccessible')) fail('mini game canvases need an accessible setup');
    if ((miniSrc32.match(/makeCanvasAccessible\(canvas/g) || []).length < 3) fail('all three mini game canvases should be focusable and labelled');
    if ((miniSrc32.match(/addEventListener\('keydown'/g) || []).length < 3) fail('all three mini games need keyboard controls');
    if (!miniSrc32.includes('ArrowLeft') || !miniSrc32.includes('ArrowRight')) fail('keyboard controls should use arrow keys');

    if (!cssSrc32.includes('.skip-link')) fail('the skip link needs styles');
    if (!cssSrc32.includes('.pet-wrap:focus-visible')) fail('keyboard focus on the pet should be visible');
    if (!cssSrc32.includes('.game-cv:focus-visible')) fail('keyboard focus on game canvases should be visible');
    if (!cssSrc32.includes('@media (prefers-reduced-motion: reduce)')) fail('device reduced-motion should be respected in CSS');
    if (!cssSrc32.includes('html.is-reduced-motion .pet-wrap.is-cozy') || !cssSrc32.includes('html.is-reduced-motion .pet-wrap[data-behaviour="doze"]')) {
      fail('reduced motion should keep the cozy and dozing poses legible without animation');
    }
  } catch (e) {
    fail('accessibility checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('accessibility: labelled controls, live regions, sheet focus order, keyboard play and legible reduced motion');

  /* 33. settings as a real preferences surface: care, sound, time and
     accessibility grouped, an honest in-app-only daily reminder, and a
     published choice between exact numbers and a softer felt sense */
  try {
    const screensSrc33 = read('screens.js');
    const appSrc33 = read('app.js');
    const uiSrc33 = read('ui.js');
    const storeSrc33 = read('store.js');

    const shimStore33 = path.join(shimDir, 'store_prefs_shim.mjs');
    fs.writeFileSync(shimStore33, `export * from '${SRC}/store.js';\n`);
    const store33 = await import('file://' + shimStore33);
    const blankDefaults = store33.getState().settings;
    if (blankDefaults.careStyle !== 'numbers' && blankDefaults.careStyle !== 'felt') fail('settings should default to a known care style');
    if (typeof blankDefaults.reminderTime !== 'string') fail('settings should keep a reminder time string');
    if (!('lastReminderDay' in blankDefaults)) fail('settings should track the last reminder day');
    if (typeof blankDefaults.notifications !== 'boolean') fail('settings should keep the in-app reminders switch');
    if (typeof store33.normalizeReminderTime !== 'function') fail('store.normalizeReminderTime missing');
    if (store33.normalizeReminderTime('8:05') !== '08:05') fail('normalizeReminderTime should zero-pad hours');
    if (store33.normalizeReminderTime('23:59') !== '23:59') fail('normalizeReminderTime should accept a late time');
    if (store33.normalizeReminderTime('24:00') !== '') fail('normalizeReminderTime should reject an impossible hour');
    if (store33.normalizeReminderTime('noon') !== '') fail('normalizeReminderTime should reject non-times');
    if (typeof store33.reminderCheck !== 'function') fail('store.reminderCheck missing');
    else {
      const prefsState = store33.getState().settings;
      const saved = { reminderTime: prefsState.reminderTime, notifications: prefsState.notifications, lastReminderDay: prefsState.lastReminderDay };
      prefsState.reminderTime = '08:00';
      prefsState.notifications = true;
      prefsState.lastReminderDay = null;
      const early = store33.reminderCheck(new Date(2026, 0, 2, 7, 30));
      if (early.due) fail('a reminder should not be due before its time');
      const dueNow = store33.reminderCheck(new Date(2026, 0, 2, 8, 30));
      if (!dueNow.due) fail('a reminder should be due after its time has passed today');
      if (dueNow.day !== '2026-01-02') fail('a reminder check should name the local day');
      prefsState.lastReminderDay = dueNow.day;
      const already = store33.reminderCheck(new Date(2026, 0, 2, 9, 0));
      if (already.due) fail('a reminder should show only once a day');
      const tomorrow = store33.reminderCheck(new Date(2026, 0, 3, 8, 1));
      if (!tomorrow.due) fail('a reminder should be due again the next day');
      prefsState.notifications = false;
      const muted = store33.reminderCheck(new Date(2026, 0, 4, 12, 0));
      if (muted.due) fail('reminders should respect the switch being off');
      prefsState.notifications = true;
      prefsState.reminderTime = '';
      const unset = store33.reminderCheck(new Date(2026, 0, 5, 12, 0));
      if (unset.due) fail('no reminder time should mean no reminder');
      prefsState.reminderTime = 'not a time';
      const bad = store33.reminderCheck(new Date(2026, 0, 6, 12, 0));
      if (bad.due) fail('an invalid reminder time should not fire');
      prefsState.reminderTime = saved.reminderTime;
      prefsState.notifications = saved.notifications;
      prefsState.lastReminderDay = saved.lastReminderDay;
    }

    /* settings are grouped into care, sound, time and accessibility */
    for (const title of ['Care', 'Sound', 'Time', 'Accessibility']) {
      if (!screensSrc33.includes(`<div class="section-title">${title}</div>`)) fail(`settings should group preferences under ${title}`);
    }
    if (!screensSrc33.includes('data-care-style="numbers"') || !screensSrc33.includes('data-care-style="felt"')) {
      fail('settings should offer precise and soft care styles');
    }
    if (!screensSrc33.includes('type="time"') || !screensSrc33.includes('for="reminder-time"')) {
      fail('settings should offer a labelled daily reminder time');
    }
    if (!screensSrc33.includes('id="reminder-status"') || !screensSrc33.includes('aria-live="polite"')) {
      fail('the daily reminder should report its state to assistive tech');
    }
    if (!screensSrc33.includes('In-app only') || !screensSrc33.includes('cannot wake your phone')) {
      fail('the reminder should be honest that it is in-app only');
    }
    if (!screensSrc33.includes('reminderStatusText') || !screensSrc33.includes('reminderTime')) {
      fail('settings should show and save the daily reminder time');
    }
    for (const key of ['showMeters', 'gentleMode', 'sound', 'notifications', 'seedLabel']) {
      if (!screensSrc33.includes(`toggleRow('${key}'`)) fail(`settings should keep the ${key} switch`);
    }
    if (!storeSrc33.includes('reminderCheck') || !appSrc33.includes('reminderCheck(')) {
      fail('the app should check the daily reminder on return and while open');
    }
    if (!appSrc33.includes('maybeDailyReminder(') || !appSrc33.includes('lastReminderDay')) {
      fail('the daily reminder should only show once a day');
    }

    /* precise or soft: numbers and words both come from the same meter data */
    const shimUi33 = path.join(shimDir, 'ui_prefs_shim.mjs');
    fs.writeFileSync(shimUi33, `export * from '${SRC}/ui.js';\n`);
    const ui33 = await import('file://' + shimUi33);
    if (typeof ui33.feelingWord !== 'function') fail('ui.feelingWord missing');
    else {
      if (ui33.feelingWord('hunger', 90) !== 'Full') fail('a full pet should read full in soft mode');
      if (ui33.feelingWord('hunger', 10) !== 'Hungry') fail('a hungry pet should read hungry in soft mode');
      if (ui33.feelingWord('cleanliness', 20) !== 'Mucky') fail('a mucky pet should read mucky in soft mode');
      if (ui33.feelingWord('energy', 0) !== 'Tired') fail('a tired pet should read tired in soft mode');
      for (const k of ['hunger', 'thirst', 'cleanliness', 'energy', 'happiness', 'bond']) {
        const seen = new Set([0, 25, 50, 75, 100].map((v) => ui33.feelingWord(k, v)));
        if (seen.size < 3) fail(`feelingWord should give distinct words for ${k}`);
      }
      const feltMeter = ui33.meterHTML({ key: 'hunger', label: 'Hunger', value: 90, color: '#000', icon: 'bowl', felt: true });
      if (!feltMeter.includes('Full') || !feltMeter.includes('meter__val--word')) fail('felt meters should show a word instead of a number');
      const preciseMeter = ui33.meterHTML({ key: 'hunger', label: 'Hunger', value: 90, color: '#000', icon: 'bowl', felt: false });
      if (!preciseMeter.includes('>90<')) fail('precise meters should still show the exact number');
      const quietMeter = ui33.meterHTML({ key: 'hunger', label: 'Hunger', value: 10, color: '#000', icon: 'bowl', quiet: true });
      if (quietMeter.includes('is-low')) fail('gentle mode should keep low meters quiet');
      const lowMeter = ui33.meterHTML({ key: 'hunger', label: 'Hunger', value: 10, color: '#000', icon: 'bowl', quiet: false });
      if (!lowMeter.includes('is-low')) fail('low meters should still be marked when gentle mode is off');
    }
    if (!appSrc33.includes('feelingWord') || !screensSrc33.includes('feelingWord')) fail('felt mode should reach the live meters and care sheets');
    if (!screensSrc33.includes('careStyle === \'felt\'') && !screensSrc33.includes("careStyle === 'felt'")) fail('screens should read the care style preference');
    if (!screensSrc33.includes('gentleMode !== false') || !appSrc33.includes('gentleMode !== false')) fail('gentle mode should quiet urgent dots and low-meter nudges');
    if (!screensSrc33.includes('seedLabel !== false')) fail('the seed label preference should hide seed and demo chips');
  } catch (e) {
    fail('settings preferences checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('preferences: grouped care, sound, time and accessibility, honest in-app reminder, precise or soft numbers');

  /* 34. a gentle daily routine: up to three chosen care moments ticked off on
     Home for a small lift and a warm line from the pet, with no guilt, no
     streak to lose, and a card that folds away when not in use */
  try {
    const moments = roster.ROUTINE_MOMENTS;
    if (!Array.isArray(moments) || moments.length < 4) fail('routine moments missing');
    else {
      const ids = new Set();
      for (const m of moments) {
        if (!m.id || ids.has(m.id)) fail(`routine moment ${m.id || '?'} has no unique id`);
        ids.add(m.id);
        if (!m.label) fail(`routine moment ${m.id}: missing label`);
        if (!m.blurb) fail(`routine moment ${m.id}: missing blurb`);
        if (!m.line || m.line.length < 12) fail(`routine moment ${m.id}: missing warm line from the pet`);
        if (!m.icon || !iconNames.has(m.icon)) fail(`routine moment ${m.id}: icon "${m.icon}" not in icons.js`);
      }
      for (const id of ['morning-meal', 'afternoon-play', 'evening-winddown']) {
        if (!ids.has(id)) fail(`routine should offer the ${id} moment`);
      }
    }

    const shimStore34 = path.join(shimDir, 'store_routine_shim.mjs');
    fs.writeFileSync(shimStore34, `export * from '${SRC}/store.js';\n`);
    const store34 = await import('file://' + shimStore34);
    if (typeof store34.localDayKey !== 'function') fail('store.localDayKey missing');
    else if (store34.localDayKey(new Date(2026, 0, 2, 15, 0)) !== '2026-01-02') fail('localDayKey should format the local day');
    if (typeof store34.routineFor !== 'function' || typeof store34.setRoutine !== 'function') fail('routine store helpers missing');
    else {
      const rid = 'pet_routine_check';
      if (store34.getState().routines) delete store34.getState().routines[rid];
      const emptyR = store34.routineFor(rid, '2026-02-01');
      if (emptyR.moments.length || emptyR.done.length || emptyR.folded) fail('a fresh routine should be empty and unfolded');
      const capped = store34.setRoutine(rid, { moments: ['morning-meal', 'afternoon-play', 'evening-winddown', 'quiet-sit'] }, '2026-02-01');
      if (capped.moments.length !== 3) fail('a routine should hold at most three moments');
      const dup = store34.setRoutine(rid, { moments: ['morning-meal', 'morning-meal', 'afternoon-play'] }, '2026-02-01');
      if (dup.moments.length !== 2) fail('a routine should not repeat the same moment');
      store34.setRoutine(rid, {
        moments: ['morning-meal', 'afternoon-play', 'evening-winddown'],
        done: ['morning-meal', 'not-a-moment'],
        claimed: ['afternoon-play', 'not-a-moment'],
      }, '2026-02-01');
      const ticked = store34.routineFor(rid, '2026-02-01');
      if (!ticked.done.includes('morning-meal') || ticked.done.includes('not-a-moment')) fail('routine ticks should only keep chosen moments');
      if (!ticked.claimed.includes('afternoon-play') || ticked.claimed.includes('not-a-moment')) fail('routine rewards should only keep chosen moments');
      const nextDay = store34.routineFor(rid, '2026-02-02');
      if (nextDay.moments.length !== 3) fail('a new day should keep the chosen routine moments');
      if (nextDay.done.length !== 0 || nextDay.claimed.length !== 0) fail('a new day should start the ticks fresh with no penalty');
      store34.setRoutine(rid, { folded: true }, '2026-02-02');
      if (!store34.routineFor(rid, '2026-02-02').folded) fail('the routine card should remember being folded away');
      if (!store34.routineFor(rid, '2026-02-03').folded) fail('folded state should carry across days');
      if (store34.getState().routines) delete store34.getState().routines[rid];
    }

    if (typeof engine.routineMomentLift !== 'function') fail('engine.routineMomentLift missing');
    else {
      const routinePet = engine.candidateToPet(engine.storeRoster('2026-12-12')[0], { name: 'Routine', owner: { id: 'o1', name: 'Sam' } });
      routinePet.care.needs.happiness = 50;
      routinePet.care.needs.bond = 20;
      const lift = engine.routineMomentLift(routinePet, 'afternoon-play');
      if (!lift || !lift.line) fail('ticking a routine moment should give a warm line from the pet');
      if (!(routinePet.care.needs.happiness > 50)) fail('ticking a routine moment should lift happiness');
      if (!(routinePet.care.needs.bond > 20)) fail('ticking a routine moment should lift bond');
      const happyBefore = routinePet.care.needs.happiness;
      if (engine.routineMomentLift(routinePet, 'not-a-moment') !== null) fail('an unknown routine moment should be ignored');
      if (routinePet.care.needs.happiness !== happyBefore) fail('an unknown routine moment should not change needs');
    }

    const screensSrc34 = read('screens.js');
    const cssSrc34 = fs.readFileSync(path.resolve(SRC, '..', 'styles.css'), 'utf8');
    if (!screensSrc34.includes('function routineCard')) fail('home should have a Today routine card');
    if (!screensSrc34.includes('data-routine-step') || !screensSrc34.includes('role="checkbox"')) fail('routine steps should be tickable checkboxes');
    if (!screensSrc34.includes('data-routine="fold"') || !screensSrc34.includes('data-routine="unfold"')) fail('the routine card should fold away and open again');
    if (!screensSrc34.includes('openRoutineSheet') || !screensSrc34.includes('data-routine-pick')) fail('players should choose up to three routine moments');
    if (!screensSrc34.includes('routineMomentLift(pet')) fail('ticking off a routine moment should use the engine lift');
    if (!screensSrc34.includes('setRoutine(pet.id')) fail('the routine should be saved per pet');
    if (!/skip one/i.test(screensSrc34)) fail('the routine card should say skipping a moment is fine');
    if (!/not a debt|nothing is lost/i.test(screensSrc34)) fail('the routine wording should never guilt the player');
    if (!cssSrc34.includes('.routine-step') || !cssSrc34.includes('.routine-card__ic')) fail('the routine card needs styles');
  } catch (e) {
    fail('daily routine checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('daily routine: chosen moments, ticked off with a lift, folded away, never a guilt trip');

  /* 35. playdates: a short outing with a neighbour from the herbarium, shaped by
     the one choice, lifting the pet, and written into history and the book */
  try {
    const roster35 = engine.storeRoster('2026-04-04');
    const pdCand = roster35[0];
    const pdOther = roster35.find((c) => c.breedId !== pdCand.breedId) || roster35[1] || roster35[0];
    const pdPet = engine.candidateToPet(pdCand, { name: 'Pip', owner: { id: 'o1', name: 'Sam' } });
    const pdFriend = {
      breedId: pdOther.breedId,
      name: 'Nell',
      personality: pdOther.personality,
      traits: pdOther.traits.slice(0, 2),
      coat: pdOther.coat,
      stage: 'adult',
    };
    if (!Array.isArray(roster.PLAYDATE_ACTS) || roster.PLAYDATE_ACTS.length < 3) fail('playdate activities missing');
    for (const act of roster.PLAYDATE_ACTS) {
      if (!act.label || !act.blurb) fail(`playdate act ${act.id}: missing label or blurb`);
      if (!Array.isArray(act.yours) || !act.yours.length || !Array.isArray(act.reply) || !act.reply.length) fail(`playdate act ${act.id}: missing exchange lines`);
      if (!act.how || !act.where || !act.journal || !act.note) fail(`playdate act ${act.id}: missing a record line`);
    }
    const pdBeforeHappy = pdPet.care.needs.happiness;
    const pdBeforeBond = pdPet.care.needs.bond;
    const pdBeforeJournal = (pdPet.journal || []).length;
    const pdRes = engine.carePlaydate(pdPet, pdFriend, 'leaf');
    if (!pdRes || !pdRes.act || pdRes.act.id !== 'leaf') fail('a playdate should run the chosen act');
    else {
      if (!(pdPet.care.needs.happiness > pdBeforeHappy)) fail('a playdate should lift happiness a little');
      if (!(pdPet.care.needs.bond > pdBeforeBond)) fail('a playdate should lift bond a little');
      if ((pdPet.journal || []).length !== pdBeforeJournal + 1) fail('a playdate should be written into the pet history');
      if (!String(pdPet.journal[0].text).includes('Nell')) fail('the playdate history line should name the neighbour');
      if (!pdRes.yourLine || !pdRes.reply || !pdRes.close) fail('a playdate should have an exchange and a closing line');
      if (!pdRes.encounter || pdRes.encounter.how !== 'playdate' || !pdRes.encounter.howLabel || !pdRes.encounter.where) fail('a playdate should press an encounter with how and where');
      if (pdRes.encounter.breedId !== pdFriend.breedId) fail('the playdate encounter should sit under the neighbour breed page');
      if (!pdRes.encounter.note || !pdRes.encounter.note.text || pdRes.encounter.note.by !== 'Pip') fail('the herbarium note should be the pet note about the visit');
      if (pdRes.encounter.note.text.includes('{')) fail('the playdate note left a placeholder unfilled');
    }
    for (const act of roster.PLAYDATE_ACTS) {
      const r = engine.carePlaydate(pdPet, pdFriend, act.id);
      if (!r || r.act.id !== act.id) fail(`playdate act ${act.id} should run`);
      if (r && r.encounter && r.encounter.note.text.includes('{')) fail(`playdate act ${act.id} left a placeholder unfilled`);
    }

    const shim35 = path.join(shimDir, 'scenes_pd_shim.mjs');
    fs.writeFileSync(shim35, `export * from '${SRC}/scenes.js';\n`);
    const scenes35 = await import('file://' + shim35);
    if (typeof scenes35.playdateSceneSVG !== 'function') fail('playdateSceneSVG missing');
    else {
      const pdBase = scenes35.playdateSceneSVG(null, 'spring');
      const pdLeaf = scenes35.playdateSceneSVG('leaf', 'spring');
      const pdSnack = scenes35.playdateSceneSVG('snack', 'spring');
      const pdSit = scenes35.playdateSceneSVG('sit', 'spring');
      if (new Set([pdBase, pdLeaf, pdSnack, pdSit]).size < 4) fail('each playdate choice should shape a different garden scene');
      for (const s of [pdBase, pdLeaf, pdSnack, pdSit]) {
        if (!s.includes('<svg')) fail('a playdate scene was not svg');
        if (s.includes('NaN') || s.includes('undefined')) fail('a playdate scene produced NaN or undefined');
      }
    }

    const pdScreens = read('screens.js');
    const pdApp = read('app.js');
    const pdCss = fs.readFileSync(path.resolve(SRC, '..', 'styles.css'), 'utf8');
    if (!pdApp.includes("id: 'playdates'")) fail('Playdates should be offered in More');
    if (!pdApp.includes("case 'playdates': return playdatesScreen(ctx)")) fail('the playdates screen should have a route');
    if (!pdScreens.includes('export function playdatesScreen')) fail('the playdates screen is missing');
    if (!pdScreens.includes('playdateSceneSVG(')) fail('the playdates screen should shape the garden with the choice');
    if (!pdScreens.includes('carePlaydate(pet')) fail('choosing an activity should use the engine playdate');
    if (!pdScreens.includes('recordEncounter(friend.breedId')) fail('a playdate should be pressed into the breed herbarium page');
    if (!pdScreens.includes('data-pd-act=')) fail('the playdates screen needs its three activity choices');
    if (!pdScreens.includes('id="pd-done"')) fail('the playdates screen needs a Done button back to Home');
    if (!pdCss.includes('.pd-bubble') || !pdCss.includes('.pd-act') || !pdCss.includes('.pd-card')) fail('playdate bubbles, cards and activities need styles');
  } catch (e) {
    fail('playdate checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('playdates: a neighbour outing shaped by the choice, lifted, and written into history and the herbarium');

  /* 36. room decorator: furnishings on floor and table spots, saved with the
     pet, drawn in the room and photographs, and lived in by the pet */
  try {
    const furns = roster.FURNISHINGS;
    const spots = roster.ROOM_SPOTS;
    if (!Array.isArray(furns) || furns.length < 5) fail('furnishings missing');
    else for (const id of ['bed', 'bowl', 'toy-basket', 'plant', 'window-seat']) {
      if (!furns.some((f) => f.id === id)) fail(`furnishing ${id} missing`);
    }
    if (!Array.isArray(spots) || spots.length < 4) fail('room spots missing');
    else {
      if (!spots.some((s) => s.kind === 'floor')) fail('room needs floor spots');
      if (!spots.some((s) => s.kind === 'table')) fail('room needs table spots');
      const spotIds = new Set();
      for (const s of spots) {
        if (!s.id || spotIds.has(s.id)) fail(`room spot ${s.id || '?'} has no unique id`);
        spotIds.add(s.id);
        if (!s.label) fail(`room spot ${s.id}: missing label`);
        if (!['floor', 'table'].includes(s.kind)) fail(`room spot ${s.id}: unknown kind ${s.kind}`);
        if (!(s.x > 0 && s.x < 400 && s.y > 0 && s.y < 260)) fail(`room spot ${s.id}: out of the room`);
      }
    }

    const decRoster = engine.storeRoster('2026-03-03');
    const decPet = engine.candidateToPet(decRoster[0], { name: 'Pip', owner: { id: 'o1', name: 'Sam' } });
    if (!Array.isArray(decPet.decor) || decPet.decor.length) fail('a fresh pet should start with an empty room layout');
    if (engine.unlockedFurnishings(decPet).length !== furns.length) fail('every unlocked furnishing should be offered');
    engine.setDecor(decPet, [
      { item: 'bed', spot: 'left' },
      { item: 'bowl', spot: 'table' },
      { item: 'plant', spot: 'sill' },
      { item: 'toy-basket', spot: 'left' },
      { item: 'window-seat', spot: 'nope' },
      { item: 'nope', spot: 'rug' },
      { item: 'bed', spot: 'left' },
      { item: 'bowl', spot: 'right' },
    ]);
    const dl = engine.decorList(decPet);
    if (dl.length !== 3) fail(`the layout should keep only three valid placements, got ${dl.length}`);
    if (!dl.some((p) => p.item === 'bed' && p.spot === 'left')) fail('a valid placement should be kept');
    if (dl.some((p) => p.item === 'bowl' && p.spot === 'right')) fail('one furnishing should not be placed twice');
    if (dl.some((p) => p.item === 'toy-basket')) fail('a spot should hold only one furnishing');
    const bedSpot = engine.decorSpot(decPet, 'bed');
    if (!bedSpot || bedSpot.id !== 'left' || bedSpot.item !== 'bed') fail('decorSpot should find where a furnishing sits');
    engine.setDecor(decPet, [{ item: 'bed', spot: 'table' }]);
    if (engine.decorList(decPet).length !== 0) fail('a bed should not sit on a table spot');

    engine.setDecor(decPet, [
      { item: 'bed', spot: 'left' },
      { item: 'bowl', spot: 'table' },
      { item: 'toy-basket', spot: 'rug' },
      { item: 'plant', spot: 'sill' },
      { item: 'window-seat', spot: 'right' },
    ]);
    const decRound = engine.importPet(engine.exportString(decPet));
    if (!decRound.ok) fail('a pet with a room layout should export and import cleanly');
    else if (engine.decorList(decRound.pet).length !== 5) fail('the room layout should survive export and import');

    const scenePlain = scenes.sceneSVG('home', 'day', 'spring');
    const sceneDecor = scenes.sceneSVG('home', 'day', 'spring', engine.decorList(decPet));
    if (sceneDecor === scenePlain) fail('the room scene should show placed furnishings');
    if (sceneDecor.includes('NaN') || sceneDecor.includes('undefined')) fail('the decorated room produced NaN/undefined');
    for (const f of furns) {
      const spotFor = f.kinds.includes('table') ? 'sill' : 'right';
      const fScene = scenes.sceneSVG('home', 'night', 'winter', [{ item: f.id, spot: spotFor }]);
      if (fScene === scenes.sceneSVG('home', 'night', 'winter')) fail(`furnishing ${f.id} did not change the room`);
      if (fScene.includes('NaN') || fScene.includes('undefined')) fail(`furnishing ${f.id} produced NaN/undefined`);
      const fCard = scenes.furnishingCardSVG(f.id);
      if (!fCard || !fCard.includes('<svg') || fCard.includes('NaN') || fCard.includes('undefined')) fail(`furnishing card for ${f.id} is broken`);
    }

    const shimDecPhoto = path.join(shimDir, 'photo_decor_shim.mjs');
    fs.writeFileSync(shimDecPhoto, `export * from '${SRC}/photo.js';\n`);
    const photoDec = await import('file://' + shimDecPhoto);
    const decBreed = BREEDS.find((b) => b.id === decPet.breed);
    const decPlainCard = photoDec.photoCardSVG(decBreed, decPet, { sceneId: 'home', phase: 'day', dayPart: 'day', dateLabel: 'today' });
    const decRoomCard = photoDec.photoCardSVG(decBreed, decPet, { sceneId: 'home', phase: 'day', dayPart: 'day', dateLabel: 'today', decor: engine.decorList(decPet) });
    if (decPlainCard === decRoomCard) fail('photographs should show the saved room layout');
    if (decRoomCard.includes('NaN') || decRoomCard.includes('undefined')) fail('a photograph of the decorated room produced NaN/undefined');

    if (typeof behaviour.restSpot !== 'function') fail('behaviour.restSpot missing');
    else if (typeof behaviour.sceneXToBrain !== 'function') fail('behaviour.sceneXToBrain missing');
    else {
      const noBed = engine.candidateToPet(decRoster[1], { name: 'NoBed', owner: { id: 'o1', name: 'Sam' } });
      const plainRest = behaviour.restSpot(noBed);
      if (!(plainRest >= -1 && plainRest <= 1)) fail('a pet without a bed should still have a resting spot in the room');
      const bedPet = engine.candidateToPet(decRoster[2], { name: 'Bed', owner: { id: 'o1', name: 'Sam' } });
      engine.setDecor(bedPet, [{ item: 'bed', spot: 'right' }]);
      const bedRest = behaviour.restSpot(bedPet);
      const expectX = behaviour.sceneXToBrain(engine.decorSpot(bedPet, 'bed').x);
      if (Math.abs(bedRest - expectX) > 0.001) fail('a pet with a bed should rest at the bed');
      if (behaviour.goToSpot(bedPet, 'bowl') !== false) fail('goToSpot should fail for an unplaced furnishing');
      engine.setDecor(bedPet, [{ item: 'bed', spot: 'right' }, { item: 'bowl', spot: 'left' }, { item: 'toy-basket', spot: 'rug' }]);
      const bBrain = behaviour.brainFor(bedPet);
      if (behaviour.goToSpot(bedPet, 'bowl') !== true) fail('goToSpot should send the pet to a placed bowl');
      if (bBrain.state !== 'wander') fail('goToSpot should walk the pet to the spot');
      if (Math.abs(bBrain.targetX - behaviour.sceneXToBrain(engine.decorSpot(bedPet, 'bowl').x)) > 0.001) fail('goToSpot should target the placed furnishing');
      bedPet.home.scene = 'garden';
      if (behaviour.goToSpot(bedPet, 'bowl') !== false) fail('spots belong to the home room only');
    }

    const decScreens = read('screens.js');
    const decApp = read('app.js');
    const decPhoto = read('photo.js');
    const decCss = fs.readFileSync(path.resolve(SRC, '..', 'styles.css'), 'utf8');
    if (!decApp.includes("case 'decorate': return decorateScreen(ctx)")) fail('the decorator should have its own route');
    if (!decScreens.includes('export function decorateScreen')) fail('the decorator screen is missing');
    if (!decScreens.includes('data-act="decorate"')) fail('the room should offer a way into the decorator');
    if (!decScreens.includes('id="decor-save"') || !decScreens.includes('id="decor-back"')) fail('the decorator needs Save and Back buttons');
    if (!decScreens.includes('E.setDecor(pet')) fail('saving the room should store the layout on the pet');
    if (!decScreens.includes('furnishingCardSVG(')) fail('the shelf strip should show illustrated furnishing cards');
    if (!decScreens.includes('decorList(pet)')) fail('the home scene and photographs should use the saved layout');
    if (!decPhoto.includes('opts.decor')) fail('photo cards should draw the saved room layout');
    if (!decCss.includes('.decor-screen') || !decCss.includes('.decor-spot') || !decCss.includes('.decor-card')) fail('the decorator needs styles');
  } catch (e) {
    fail('room decorator checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('room decorator: floor and table spots, saved with the pet, drawn in the room and photos, lived in');

  /* 37. favourite things: a favourite food, toy and resting spot learned from
     what the player actually uses, hinted first, then hearted and rewarded */
  try {
    const favRoster = engine.storeRoster('2026-05-05');
    const favPet = engine.candidateToPet(favRoster[0], { name: 'Pip', owner: { id: 'o1', name: 'Sam' } });
    const plainPet = engine.candidateToPet(favRoster[0], { name: 'Pip', owner: { id: 'o1', name: 'Sam' } });
    const favMem = engine.memoryOf(favPet);
    if (!favMem.toys || typeof favMem.toys !== 'object') fail('memory should carry a toy use map');
    if (!favMem.rests || typeof favMem.rests !== 'object') fail('memory should carry a resting spot use map');
    for (const kind of ['food', 'toy', 'rest']) {
      if (engine.favouriteFor(favPet, kind) !== null) fail(`a new pet should have no known favourite ${kind} yet`);
    }
    const emptySum = engine.favouriteSummary(favPet);
    if (emptySum.knownCount !== 0) fail('a new pet should have nothing known yet');
    if (!emptySum.note) fail('the profile note should say it is still finding out');

    /* a first taste is only a hint; enough use makes a favourite */
    engine.careFeed(favPet, 'fruit');
    if (engine.favouriteFor(favPet, 'food') !== null) fail('one meal should not settle a favourite food yet');
    const foodHint = engine.favouriteHint(favPet, 'food');
    if (!foodHint || foodHint.name !== 'fruit') fail('one fruit meal should be a hint towards fruit');
    const hintLines = engine.favouriteLines(favPet);
    if (!hintLines.some((l) => l.includes('fruit'))) fail('pet speech should hint at the food it is leaning towards');
    if (/\{\w+\}/.test(hintLines.join(' '))) fail('a favourite hint left a placeholder unfilled');
    engine.careFeed(favPet, 'fruit');
    engine.careFeed(favPet, 'fruit');
    if (engine.favouriteFor(favPet, 'food') !== 'fruit') fail('three fruit meals should make fruit the favourite food');
    const favLines = engine.favouriteLines(favPet);
    if (!favLines.some((l) => l.includes('fruit'))) fail('pet speech should name the known favourite food');
    if (/\{\w+\}/.test(favLines.join(' '))) fail('a favourite speech line left a placeholder unfilled');
    if (!engine.petSpeechLines(favPet).some((l) => l.includes('fruit'))) fail('the pet should be able to say its favourite food');
    favPet.care.needs.happiness = 40;
    plainPet.care.needs.happiness = 40;
    const favFeed = engine.careFeed(favPet, 'fruit');
    const plainFeed = engine.careFeed(plainPet, 'fruit');
    if (!favFeed.favourite) fail('feeding the favourite food should report a favourite treat');
    if (plainFeed.favourite) fail('a food the other pet has not settled on should not report a favourite treat');
    if (!(favPet.care.needs.happiness > plainPet.care.needs.happiness)) fail('feeding the favourite food should lift happiness a little more');

    /* the same for toys: played with, not chosen in a menu */
    engine.carePlay(favPet, { game: 'fetch', score: 60, won: true, toyId: 'toy-ball' });
    if (engine.favouriteFor(favPet, 'toy') !== null) fail('one play should not settle a favourite toy yet');
    const toyHint = engine.favouriteHint(favPet, 'toy');
    if (!toyHint || toyHint.id !== 'toy-ball') fail('one play with a toy should be a hint towards it');
    engine.carePlay(favPet, { game: 'fetch', score: 60, won: true, toyId: 'toy-ball' });
    if (engine.favouriteFor(favPet, 'toy') !== 'toy-ball') fail('two plays with a toy should make it the favourite toy');
    if (engine.favouriteLabel('toy', 'toy-ball') !== 'Chirpy Ball') fail('a favourite toy should read by its name');
    const toyPlay = engine.carePlay(favPet, { game: 'fetch', score: 60, won: true, toyId: 'toy-ball' });
    if (!toyPlay.favourite) fail('playing with the favourite toy should report a favourite');
    const otherToy = engine.carePlay(favPet, { game: 'fetch', score: 60, won: true, toyId: 'toy-rope' });
    if (otherToy.favourite) fail('playing with another toy should not report a favourite');
    if (!engine.favouriteLines(favPet).some((l) => l.includes('Chirpy Ball'))) fail('pet speech should name the known favourite toy');

    /* resting spot: where the pet actually settles in the room */
    const restPet = engine.candidateToPet(favRoster[1], { name: 'Settle', owner: { id: 'o1', name: 'Sam' } });
    const naturalSpot = engine.restingSpotId(restPet);
    if (!roster.ROOM_SPOTS.some((s) => s.id === naturalSpot && s.kind === 'floor')) fail('a pet should rest at a real floor spot');
    engine.setDecor(restPet, [{ item: 'bed', spot: 'left' }]);
    if (engine.restingSpotId(restPet) !== 'left') fail('a placed bed should set where the pet rests');
    for (let i = 0; i < 2; i++) engine.careSleep(restPet);
    if (engine.favouriteFor(restPet, 'rest') !== null) fail('two rests should not settle a favourite resting spot yet');
    if (engine.favouriteHint(restPet, 'rest') === null) fail('resting in one spot should be a hint');
    const thirdRest = engine.careSleep(restPet);
    if (engine.favouriteFor(restPet, 'rest') !== 'left') fail('three rests in one spot should make it the favourite resting spot');
    if (!thirdRest.favourite) fail('resting at the favourite spot should report a favourite');
    if (engine.favouriteLabel('rest', 'left') !== 'in the left corner') fail('a favourite resting spot should read as a place');
    if (!engine.favouriteLines(restPet).some((l) => l.includes('in the left corner'))) fail('pet speech should name the favourite resting spot');
    const otherRest = engine.careLie(restPet);
    if (!otherRest.favourite) fail('lying down at the favourite spot should report a favourite');

    const favSum = engine.favouriteSummary(favPet);
    if (favSum.knownCount !== 2) fail(`two settled favourites should be known, got ${favSum.knownCount}`);
    if (!favSum.rows.some((r) => r.kind === 'food' && r.known && r.name === 'fruit')) fail('the profile note should show the favourite food');
    if (!favSum.rows.some((r) => r.kind === 'toy' && r.known && r.name === 'Chirpy Ball')) fail('the profile note should show the favourite toy');
    if (!favSum.note || !favSum.note.includes('fruit')) fail('the profile note should carry the known favourites');

    const favBack = engine.importPet(engine.exportString(favPet));
    if (!favBack.ok) fail('a pet with favourites should export and import cleanly');
    else {
      if (engine.favouriteFor(favBack.pet, 'food') !== 'fruit') fail('favourite food lost on export/import');
      if (engine.favouriteFor(favBack.pet, 'toy') !== 'toy-ball') fail('favourite toy lost on export/import');
      if ((engine.memoryOf(favBack.pet).toys['toy-ball'] || 0) < 3) fail('toy use counts lost on export/import');
    }

    const favScreens = read('screens.js');
    const favApp = read('app.js');
    const favCss = fs.readFileSync(path.resolve(SRC, '..', 'styles.css'), 'utf8');
    if (!favScreens.includes('favouriteFor(pet, \'food\')')) fail('the feed sheet should show the favourite food');
    if (!favScreens.includes('favouriteFor(pet, \'toy\')')) fail('the play sheet should show the favourite toy');
    if (!favScreens.includes('favouriteFor(pet, \'rest\')')) fail('the room should show the favourite resting spot');
    if (!favScreens.includes('favouriteSummary(pet)')) fail('the profile should note the pet\'s favourite things');
    if (!favScreens.includes('SPEECH.favFoodUse') || !favScreens.includes('SPEECH.favRestUse')) fail('care actions should give a warm line for favourites');
    if (!favApp.includes('SPEECH.favToyUse')) fail('playing with a favourite toy should give a warm line');
    if (!favScreens.includes('fav-heart')) fail('favourites should appear with a little heart');
    if (!favCss.includes('.fav-heart')) fail('the little heart needs a style');
  } catch (e) {
    fail('favourite things checks threw: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  }
  ok('favourite things: learned from use, hinted first, hearted and warmly rewarded once known');

  console.log('\n' + (failures ? `${failures} FAILURE(S)` : 'ALL CHECKS PASSED'));
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error('validator crashed:', e); process.exit(2); });
