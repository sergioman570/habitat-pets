/* Habitat Pets — import and round-trip test suite.
   Proves that export, import and crossing preserve care state, ribbons,
   tricks, lineage and history, and that the written record specification
   covers every field the app actually writes.

   Run with: node tests/record-import.test.mjs ./src */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] || path.join(ROOT, 'src'));

let failures = 0;
const fail = (msg) => { console.log('FAIL  ' + msg); failures++; };
const ok = (msg) => console.log('ok    ' + msg);

function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') {
    const out = {};
    for (const k of Object.keys(v).sort()) out[k] = canon(v[k]);
    return out;
  }
  return v;
}

function brief(v) {
  let s;
  try { s = JSON.stringify(v); } catch (e) { s = String(v); }
  if (s == null) s = String(v);
  return s.length > 220 ? s.slice(0, 220) + '...' : s;
}

function eq(actual, expected, msg) {
  if (JSON.stringify(canon(actual)) !== JSON.stringify(canon(expected))) {
    fail(`${msg}\n      got:      ${brief(actual)}\n      expected: ${brief(expected)}`);
  }
}

function assert(cond, msg) {
  if (!cond) fail(msg);
}

function omit(obj, keys) {
  const c = JSON.parse(JSON.stringify(obj));
  for (const k of keys) delete c[k];
  return c;
}

const shimDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hprecord-'));
async function loadModule(name) {
  const shim = path.join(shimDir, `${name}_shim.mjs`);
  const target = pathToFileURL(path.join(SRC, `${name}.js`)).href;
  fs.writeFileSync(shim, `export * from '${target}';\n`);
  return import(pathToFileURL(shim).href);
}

async function main() {
  /* a small in-memory localStorage so store helpers never complain in Node */
  try {
    if (typeof globalThis.localStorage === 'undefined') {
      const map = new Map();
      globalThis.localStorage = {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => { map.set(k, String(v)); },
        removeItem: (k) => { map.delete(k); },
      };
    }
  } catch (e) {}

  const roster = await loadModule('roster');
  const engine = await loadModule('engine');
  const store = await loadModule('store');
  const { NEED_KEYS } = roster;

  const DAY = 24 * 60 * 60 * 1000;

  function buildRichPet() {
    const t = Date.now();
    const pet = engine.seedDemoPet({
      name: 'Lumen',
      breedId: 'bordercollie',
      owner: { id: 'owner_sam', name: 'Sam' },
      stage: 'adult',
      bond: 78,
      at: t - 20 * DAY,
    });
    pet.stage = 'adult';
    pet.quirk = 'sits oddly on the stairs';
    pet.times.createdAt = t - 20 * DAY;
    pet.times.homeAt = t - 20 * DAY;
    pet.times.clockOffsetMs = 0;
    pet.times.stageEnteredAt = { newborn: t - 20 * DAY, young: t - 15 * DAY, adult: t - 6 * DAY };
    pet.times.lastGrowthCheck = t - 60000;
    pet.flags.demo = false;
    pet.flags.seeded = true;
    pet.care.needs = { hunger: 62, thirst: 57, cleanliness: 43, energy: 68, happiness: 74, bond: 77 };
    pet.samples.peakBond = 86;
    pet.samples.neglectRun = 7200000;
    pet.care.neglectPeak = 7200000;
    pet.care.daysTogether = 20;
    pet.care.careStreakDays = 4;
    pet.care.lastCareDay = '2026-01-02';
    pet.care.timesFed = 12;
    pet.care.timesWatered = 11;
    pet.care.timesGroomed = 7;
    pet.care.timesPlayed = 9;
    pet.care.timesPetted = 15;
    pet.care.timesTrained = 5;
    pet.care.lastTick = t - 1800000;
    pet.care.lastSeen = t - 900000;
    pet.care.lastCare = t - 600000;
    pet.care.asleepUntil = t + 1200000;
    pet.care.cozyUntil = t + 600000;

    engine.markNameKnown(pet, 1);
    engine.carePet(pet);
    engine.careFeed(pet, 'kibble');
    engine.careWater(pet);
    engine.noteVisit(pet);
    engine.noteScene(pet, 'garden');
    const mem = engine.memoryOf(pet);
    mem.places.contests.blossom = 1;
    mem.places.spots.creekside = 2;
    mem.counts.greetings = 3;

    pet.tricks = { sit: 2, recall: 1, paw: 1 };
    pet.training = {
      sit: { progress: 40, sessions: 3, best: 94 },
      recall: { progress: 12, sessions: 1, best: 71 },
    };
    pet.lineage = {
      parents: [{ name: 'Ada' }],
      grandparents: ['Wren', 'Moss'],
      origin: 'adopted',
      siblings: [{ name: 'Pip' }],
    };
    pet.unlocks = ['toy-ball', 'acc-flower'];
    pet.accessory = 'acc-flower';
    pet.contest = {
      ...pet.contest,
      obedience: { rank: 2, xp: 144, entries: 9, best: 81, wins: 2, qualifying: 2 },
      blossom: { rank: 1, xp: 40, entries: 2, best: 69, wins: 1, qualifying: 1 },
    };
    pet.ribbons = [
      { id: 'rib_two', at: t - 3 * DAY, class: 'blossom', className: 'The First Bloom', place: 2, rank: 'Beginner', score: 66 },
      { id: 'rib_one', at: t - 8 * DAY, class: 'obedience', className: 'Obedience', place: 1, rank: 'Novice', score: 74 },
    ];
    pet.adventuresDone = 6;
    pet.walkLog = [
      { at: t - DAY, route: 'Round the Block', routeId: 'block', finds: ['a good stick', 'a leaf'], minutes: 20 },
    ];
    pet.adventureLog = [
      {
        at: t - 2 * DAY,
        spot: 'The Long Meadow',
        spotId: 'meadow',
        finds: ['a pressed wildflower', 'a soft willow catkin'],
        story: 'Set off down the path with the grass up to the shoulder and the day wide open. Came home tired, muddy and extremely pleased.',
        season: 'spring',
        path: [{
          moment: 'A gap in the hedge.',
          choice: 'Poke your nose in and see',
          reply: 'Nose first into the hedge.',
          story: 'Poked a nose into the gap in the hedge.',
          find: 'a pressed wildflower',
        }],
      },
    ];
    engine.addPhoto(pet, {
      image: 'data:image/png;base64,AAAA',
      sceneId: 'garden', sceneName: 'Garden', phase: 'day', dayPart: 'morning',
      mood: 'happy', dateLabel: 'Jan 2', width: 480, height: 600,
    });
    engine.addPhoto(pet, {
      image: 'data:image/jpeg;base64,BBBB',
      sceneId: 'home', sceneName: 'Living Room', phase: 'night', dayPart: 'night',
      mood: 'content', dateLabel: 'Jan 3',
    });
    pet.crossings = [
      { at: t - 2 * DAY, direction: 'out', from: 'habitat-pets', to: 'habitat-store', note: 'A copy crossed to the Habitat pet store; this one stayed.' },
      { at: t - 10 * DAY, direction: 'in', from: 'habitat-store', to: 'habitat-pets', note: 'Arrived from the Habitat pet store as the same pet.' },
    ];
    pet.rhythm = {
      windDownDay: '2026-01-02',
      windDownAt: t - 3600000,
      disturbedUntil: t + 300000,
      nightDay: '2026-01-01',
      nightWakes: 2,
    };
    engine.pushJournal(pet, 'home', 'Came home for the first time and had a look round the room.');
    engine.pushJournal(pet, 'walk', 'Went for a walk: Round the Block.');
    pet.seasons = {
      active: 'spring',
      completed: ['spring-1', 'spring-2'],
      progress: {},
      baseline: { ...pet.counters },
    };

    engine.sendAdventure(pet, 'hilltop', { random: () => 0.4 });
    const moment = engine.adventureMoment(pet);
    if (moment && moment.choices.length) engine.respondToAdventure(pet, moment.choices[0].id);

    /* keep the fixture's care values steady after construction */
    pet.care.needs = { hunger: 62, thirst: 57, cleanliness: 43, energy: 68, happiness: 74, bond: 77 };
    pet.care.asleepUntil = t + 1200000;
    pet.care.cozyUntil = t + 600000;
    return pet;
  }

  /* ---------------------------------------------------------------- spec doc */
  const docPath = path.join(ROOT, 'docs', 'record-shape.md');
  let doc = '';
  try { doc = fs.readFileSync(docPath, 'utf8'); } catch (e) { fail('docs/record-shape.md should exist'); }
  if (doc) {
    assert(doc.includes(engine.RECORD_FORMAT), 'the specification should name the habitat.pet format');
    assert(new RegExp('Record version:\\*\\* `' + engine.RECORD_VERSION + '`').test(doc), 'the specification should state the current record version');
    assert(/##\s+Top-level fields/.test(doc), 'the specification should have a top-level fields section');
    assert(/##\s+Import rules/.test(doc), 'the specification should document import rules');
    assert(/##\s+Crossing rules/.test(doc), 'the specification should document crossing rules');
  }

  /* document completeness: every field the app writes must be named in the spec */
  const probe = buildRichPet();
  const exportedProbe = engine.exportPet(probe);
  const crossingProbe = store.prepareCrossing(probe).record;
  const docFields = new Set();
  function collect(value, addKeys, pathParts) {
    if (Array.isArray(value)) {
      if (value.length) collect(value[0], addKeys, pathParts.concat('[]'));
      return;
    }
    if (!value || typeof value !== 'object') return;
    for (const [k, v] of Object.entries(value)) {
      const childPath = pathParts.concat(k);
      const joined = childPath.join('.');
      const topLevel = pathParts.length === 0;
      const inPlaces = pathParts.length === 2 && pathParts[0] === 'memory' && pathParts[1] === 'places';
      if (inPlaces) {
        addKeys.add(k);
        continue;
      }
      const isIdMap = (topLevel && (k === 'tricks' || k === 'training' || k === 'contest'))
        || joined === 'memory.foods' || joined === 'memory.games' || joined === 'memory.tricks'
        || joined === 'care.lastActionAt'
        || joined === 'seasons.progress'
        || joined === 'seasons.baseline';
      if (isIdMap) {
        addKeys.add(k);
        const inspectValues = (topLevel && (k === 'training' || k === 'contest'));
        if (inspectValues) {
          const vals = Object.values(v || {});
          if (vals.length) collect(vals[0], addKeys, childPath.concat('<id>'));
        }
        continue;
      }
      addKeys.add(k);
      collect(v, addKeys, childPath);
    }
  }
  collect(probe, docFields, []);
  collect(exportedProbe, docFields, []);
  collect(crossingProbe, docFields, []);
  if (doc) {
    const missing = [...docFields].filter((k) => !doc.includes('`' + k + '`')).sort();
    if (missing.length) fail(`the specification is missing fields: ${missing.join(', ')}`);
  }
  ok(`specification covers every field (${docFields.size} field names checked)`);

  /* ---------------------------------------------------------------- export */
  const pet = buildRichPet();
  const liveBefore = JSON.parse(JSON.stringify(pet));
  const t0 = Date.now();
  const exported = engine.exportPet(pet);
  const t1 = Date.now();
  assert(exported.format === 'habitat.pet', 'export should set the format');
  assert(exported.version === 1, 'export should set version 1');
  assert(typeof exported.exportedAt === 'number' && exported.exportedAt >= t0 && exported.exportedAt <= t1, 'export should stamp exportedAt');
  assert(exported.care.lastTick >= t0 && exported.care.lastTick <= t1, 'export should stamp care.lastTick at the export instant');
  assert(!('asleepUntil' in exported.care), 'export should strip transient care.asleepUntil');
  assert(!('cozyUntil' in exported.care), 'export should strip transient care.cozyUntil');
  assert(!('disturbedUntil' in exported.rhythm), 'export should strip transient rhythm.disturbedUntil');
  assert(pet.care.asleepUntil === liveBefore.care.asleepUntil && pet.care.cozyUntil === liveBefore.care.cozyUntil, 'export should not mutate the stored pet');
  assert(pet.rhythm.disturbedUntil === liveBefore.rhythm.disturbedUntil, 'export should not mutate stored rhythm state');
  const str = engine.exportString(pet);
  const parsedStr = JSON.parse(str);
  assert(parsedStr.format === 'habitat.pet' && parsedStr.version === 1 && parsedStr.name === 'Lumen', 'exportString should produce a valid habitat.pet JSON document');
  ok('export strips transient fields and writes format, version and timestamps');

  /* ---------------------------------------------------------------- round trip */
  const before = JSON.parse(JSON.stringify(exported));
  const res1 = engine.importPet(JSON.stringify(before));
  assert(res1.ok, 'an exported record should import cleanly');
  assert(Array.isArray(res1.errors) && res1.errors.length === 0, 'a clean import should report no errors');
  const p1 = res1.pet;
  assert(p1.format === 'habitat.pet' && p1.version === 1, 'import should stamp current format and version');
  assert(p1.exportedAt === before.exportedAt, 'import should keep the exportedAt metadata');
  for (const k of ['id', 'name', 'kind', 'breed', 'tier', 'traits', 'personality', 'coat', 'quirk', 'stage', 'seed', 'home', 'resident', 'lineage', 'tricks', 'training', 'unlocks', 'accessory', 'contest', 'adventure', 'adventuresDone', 'walkLog', 'photos', 'memory', 'seasons', 'times', 'samples', 'flags', 'ribbons', 'journal', 'adventureLog']) {
    eq(p1[k], before[k], `round trip should preserve ${k} exactly`);
  }
  eq(p1.care.needs, before.care.needs, 'round trip should preserve care needs exactly');
  eq(omit(p1.care, ['cozyUntil', 'asleepUntil']), omit(before.care, ['cozyUntil', 'asleepUntil']), 'round trip should preserve the rest of care state exactly');
  assert(p1.care.cozyUntil === null, 'import should reset transient care.cozyUntil to null');
  assert(!('asleepUntil' in p1.care), 'an exported record has no care.asleepUntil after import');
  assert(p1.rhythm.disturbedUntil === null, 'import should reset transient rhythm.disturbedUntil to null');
  eq(omit(p1.rhythm, ['disturbedUntil']), omit(before.rhythm, ['disturbedUntil']), 'round trip should preserve the rest of rhythm');
  eq(p1.crossings.slice(1), before.crossings, 'round trip should preserve every prior crossing in order');
  const arrival = p1.crossings[0];
  assert(arrival && arrival.direction === 'in' && arrival.to === 'habitat-pets', 'import should prepend the arrival crossing');
  assert(arrival.from === (before.home?.habitat || 'habitat-store'), 'the arrival crossing should record where the pet came from');
  assert(typeof arrival.at === 'number' && typeof arrival.note === 'string' && arrival.note.length > 8, 'the arrival crossing should have a time and a note');
  assert(p1.crossings.length === before.crossings.length + 1, 'import should add exactly one crossing entry');
  assert(p1.counters.crossings === before.counters.crossings + 1, 'import should increment counters.crossings once');
  eq(omit(p1.counters, ['crossings']), omit(before.counters, ['crossings']), 'import should preserve every other counter exactly');
  assert(p1.care.cozyUntil === null && !('asleepUntil' in p1.care), 'transient care fields should not leak back from an export');
  ok('round trip preserves care state, ribbons, tricks, training, lineage, memory, photos and history');

  /* ---------------------------------------------------------------- second round trip */
  const exp2 = engine.exportPet(p1);
  const res2 = engine.importPet(engine.exportString(p1));
  assert(res2.ok, 'a second export should import cleanly');
  const p2 = res2.pet;
  for (const k of ['lineage', 'tricks', 'training', 'ribbons', 'journal', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest', 'adventure']) {
    eq(p2[k], p1[k], `second round trip should still preserve ${k}`);
  }
  eq(p2.care.needs, p1.care.needs, 'second round trip should still preserve care needs');
  eq(p2.crossings.slice(1), exp2.crossings, 'second import should keep the first arrival entry and all earlier crossings');
  assert(p2.crossings.length === exp2.crossings.length + 1 && p2.counters.crossings === p1.counters.crossings + 1, 'each import logs exactly one arrival');
  ok('repeated export and import is stable, keeping history and adding one arrival each time');

  /* ---------------------------------------------------------------- crossing */
  const seamCopy = store.setCrossingMode(false, { role: 'owner' });
  assert(seamCopy.ok && seamCopy.mode === 'copy', 'the owner should be able to set the seam to copy');
  const crossPet = buildRichPet();
  const crossSnapshot = JSON.parse(JSON.stringify(crossPet));
  const previewCopy = store.crossingPreview(crossPet);
  const prepCopy = store.prepareCrossing(crossPet);
  assert(JSON.stringify(canon(crossPet)) === JSON.stringify(canon(crossSnapshot)), 'preparing a crossing should not touch the stored pet');
  assert(prepCopy.mode === 'copy' && previewCopy.mode === 'copy', 'crossing preview and prepare should follow the seam');
  assert(prepCopy.record !== crossPet, 'a crossing record should be its own copy');
  assert(prepCopy.record.home.habitat === 'habitat-store', 'the crossing record should be marked as going to the store');
  assert(prepCopy.record.crossing && prepCopy.record.crossing.from === 'habitat-pets' && prepCopy.record.crossing.to === 'habitat-store' && prepCopy.record.crossing.mode === 'copy' && typeof prepCopy.record.crossing.at === 'number', 'the crossing record should carry the transit marker');
  const changedPaths = previewCopy.changes.map((c) => c.path).sort();
  eq(changedPaths, ['crossing', 'home.habitat'], 'crossing should change exactly the habitat and transit marker');
  for (const k of ['care', 'ribbons', 'tricks', 'training', 'lineage', 'journal', 'crossings', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest', 'unlocks', 'counters', 'times', 'samples', 'flags']) {
    assert(previewCopy.unchangedKeys.includes(k), `crossing should leave ${k} untouched`);
  }
  for (const k of ['care', 'ribbons', 'tricks', 'training', 'lineage', 'journal', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest', 'tricks']) {
    const ra = prepCopy.record[k];
    const rb = crossSnapshot[k];
    eq(ra, rb, `the crossing record should carry ${k} unchanged from the stored pet`);
  }
  eq(prepCopy.record.care.needs, crossSnapshot.care.needs, 'the crossing record should carry care needs exactly');

  const importedCross = engine.importPet(JSON.stringify(prepCopy.record));
  assert(importedCross.ok, 'a crossing record should import cleanly');
  const ic = importedCross.pet;
  assert(ic.home.habitat === 'habitat-store', 'importing a crossing record should keep its transit habitat');
  eq(ic.crossing, prepCopy.record.crossing, 'import should preserve the crossing transit marker');
  eq(ic.care.needs, crossSnapshot.care.needs, 'crossing import should preserve care needs exactly');
  eq(omit(ic.care, ['cozyUntil', 'asleepUntil']), omit(crossSnapshot.care, ['cozyUntil', 'asleepUntil']), 'crossing import should preserve care state');
  for (const k of ['ribbons', 'tricks', 'training', 'lineage', 'journal', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest', 'unlocks', 'accessory', 'adventuresDone']) {
    eq(ic[k], crossSnapshot[k], `crossing import should preserve ${k} exactly`);
  }
  eq(ic.crossings.slice(1), crossSnapshot.crossings, 'crossing import should preserve prior crossings in order');
  assert(ic.crossings[0].direction === 'in' && ic.crossings[0].from === 'habitat-store', 'crossing arrival should come from the store');
  assert(ic.counters.crossings === crossSnapshot.counters.crossings + 1, 'crossing import should count the arrival');
  eq(omit(ic.counters, ['crossings']), omit(crossSnapshot.counters, ['crossings']), 'crossing import should preserve other counters');

  /* copy mode outbound: the stored pet stays home */
  const copyOut = buildRichPet();
  const copyOutBefore = JSON.parse(JSON.stringify(engine.exportPet(copyOut)));
  store.completeCrossingOut(copyOut);
  assert(copyOut.home.habitat === 'habitat-pets', 'in copy mode the stored pet should stay in Habitat Pets');
  assert(copyOut.crossings[0].direction === 'out' && /copy/i.test(copyOut.crossings[0].note), 'copy mode should log that a copy went out');
  eq(copyOut.crossings.slice(1), copyOutBefore.crossings, 'outbound copy crossing should preserve earlier crossings');
  assert(copyOut.counters.crossings === copyOutBefore.counters.crossings + 1, 'outbound copy crossing should count once');
  for (const k of ['ribbons', 'tricks', 'training', 'lineage', 'journal', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest']) {
    eq(copyOut[k], copyOutBefore[k], `outbound copy crossing should preserve ${k}`);
  }
  eq(copyOut.care.needs, copyOutBefore.care.needs, 'outbound copy crossing should preserve care needs');

  /* original mode outbound: the stored record is marked away */
  const seamOrig = store.setCrossingMode(true, { role: 'owner' });
  assert(seamOrig.ok && seamOrig.mode === 'original', 'the owner should be able to set the seam to original');
  const origOut = buildRichPet();
  const origOutBefore = JSON.parse(JSON.stringify(engine.exportPet(origOut)));
  store.completeCrossingOut(origOut);
  assert(origOut.home.habitat === 'habitat-store', 'in original mode the stored record should be marked as away at the store');
  assert(origOut.crossings[0].direction === 'out' && /same pet/i.test(origOut.crossings[0].note), 'original mode should log that the same pet crossed');
  eq(origOut.crossings.slice(1), origOutBefore.crossings, 'outbound original crossing should preserve earlier crossings');
  assert(origOut.counters.crossings === origOutBefore.counters.crossings + 1, 'outbound original crossing should count once');
  for (const k of ['ribbons', 'tricks', 'training', 'lineage', 'journal', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest']) {
    eq(origOut[k], origOutBefore[k], `outbound original crossing should preserve ${k}`);
  }
  eq(origOut.care.needs, origOutBefore.care.needs, 'outbound original crossing should preserve care needs');

  /* inbound: the arrival is logged and the pet lands back home */
  const inbound = JSON.parse(JSON.stringify(ic));
  const inboundBefore = JSON.parse(JSON.stringify(inbound));
  store.completeCrossingIn(inbound);
  assert(inbound.home.habitat === 'habitat-pets', 'crossing back in should set the habitat to Habitat Pets');
  assert(inbound.crossings[0].direction === 'in', 'crossing back in should log an arrival');
  eq(inbound.crossings.slice(1), inboundBefore.crossings, 'crossing back in should preserve earlier crossings');
  assert(inbound.counters.crossings === inboundBefore.counters.crossings + 1, 'crossing back in should count once');
  for (const k of ['ribbons', 'tricks', 'training', 'lineage', 'journal', 'memory', 'photos', 'walkLog', 'adventureLog', 'seasons', 'contest']) {
    eq(inbound[k], inboundBefore[k], `crossing back in should preserve ${k}`);
  }
  eq(inbound.care.needs, inboundBefore.care.needs, 'crossing back in should preserve care needs');
  store.setCrossingMode(true, { role: 'owner' });
  ok('crossing preserves care, ribbons, tricks, training, lineage and history in both modes');

  /* ---------------------------------------------------------------- import validation */
  const badJson = engine.importPet('{not json');
  assert(!badJson.ok && badJson.errors.length > 0, 'invalid JSON should be refused with an error');
  const empty = engine.importPet({});
  assert(!empty.ok && empty.errors.length > 0, 'an empty object should be refused');
  const badFormat = engine.importPet({ format: 'habitat.notpet', name: 'X', breed: 'labrador', kind: 'dog' });
  assert(!badFormat.ok && badFormat.errors.some((e) => /format/i.test(e)), 'an unknown format should be refused');
  const future = engine.importPet({ version: 99, name: 'X', breed: 'labrador', kind: 'dog' });
  assert(!future.ok && future.errors.some((e) => /version/i.test(e)), 'a newer record version should be refused');
  const badBreed = engine.importPet({ name: 'X', breed: 'unicorn', kind: 'dog' });
  assert(!badBreed.ok && badBreed.errors.some((e) => /breed/i.test(e)), 'an unknown breed should be refused');
  const badKind = engine.importPet({ name: 'X', breed: 'labrador', kind: 'dragon' });
  assert(!badKind.ok && badKind.errors.some((e) => /kind/i.test(e)), 'an unknown kind should be refused');
  const noName = engine.importPet({ breed: 'labrador', kind: 'dog' });
  assert(!noName.ok && noName.errors.some((e) => /name/i.test(e)), 'a missing name should be refused');
  ok('invalid records are refused with clear errors');

  /* ---------------------------------------------------------------- legacy and partial records */
  const legacy = engine.importPet({ name: 'Old Timer', breed: 'labrador', kind: 'dog' });
  assert(legacy.ok, 'a minimal legacy record should import');
  const lg = legacy.pet;
  assert(lg.format === 'habitat.pet' && lg.version === 1, 'a legacy record should be upgraded to the current format and version');
  assert(typeof lg.id === 'string' && lg.id.length > 0, 'a legacy record should get a record id');
  assert(lg.care && lg.care.needs, 'a legacy record should get care needs');
  for (const k of NEED_KEYS) {
    assert(typeof lg.care.needs[k] === 'number' && lg.care.needs[k] >= 0 && lg.care.needs[k] <= 100, `legacy record need ${k} should be a 0-100 number`);
  }
  assert(lg.tricks && typeof lg.tricks === 'object', 'a legacy record should get a tricks map');
  assert(lg.training && typeof lg.training === 'object', 'a legacy record should get a training map');
  assert(Array.isArray(lg.ribbons) && Array.isArray(lg.journal) && Array.isArray(lg.walkLog) && Array.isArray(lg.photos), 'a legacy record should get its history arrays');
  assert(Array.isArray(lg.crossings) && lg.crossings.length >= 1 && lg.crossings[0].direction === 'in', 'a legacy record should get its arrival crossing');
  assert(lg.lineage && Array.isArray(lg.lineage.parents) && Array.isArray(lg.lineage.grandparents) && lg.lineage.origin === 'imported', 'a legacy record without lineage should default to imported');
  assert(lg.seasons && lg.times && lg.memory && lg.counters && lg.flags && lg.rhythm && lg.samples, 'a legacy record should get seasons, times, memory, counters, flags, rhythm and samples');
  assert(lg.care.asleepUntil === undefined || lg.care.asleepUntil === null || typeof lg.care.asleepUntil === 'number', 'legacy care sleep field should be absent or valid');
  ok('legacy and partial records import with complete defaults');

  /* ---------------------------------------------------------------- import normalisation and caps */
  const nowT = Date.now();
  const fixture = {
    name: 'Caps',
    breed: 'beagle',
    kind: 'dog',
    care: {
      needs: { hunger: 250, thirst: -12, cleanliness: 'nope', energy: 55, happiness: 40, bond: 20 },
      lastTick: nowT + 5 * DAY,
      cozyUntil: nowT + 10000,
      asleepUntil: 12345,
      lastSeen: 1234,
    },
    rhythm: { disturbedUntil: nowT + 50000, windDownDay: '2026-01-01', nightWakes: 2 },
    counters: { crossings: 5, feeds: 3 },
    ribbons: Array.from({ length: 70 }, (_, i) => ({ id: 'rib_' + i, at: i, class: 'obedience', className: 'Obedience', place: 1, rank: 'Novice', score: 60 })),
    journal: Array.from({ length: 250 }, (_, i) => ({ at: i, kind: 'note', text: 'entry ' + i })),
    walkLog: Array.from({ length: 40 }, (_, i) => ({ at: i, route: 'Block', routeId: 'block', finds: [], minutes: 20 })),
    crossings: Array.from({ length: 70 }, (_, i) => ({ at: i, direction: 'in', from: 'habitat-store', to: 'habitat-pets', note: 'n' + i })),
    photos: [
      ...Array.from({ length: 35 }, (_, i) => ({ id: 'p' + i, image: 'data:image/png;base64,AA' + i, at: i })),
      { id: 'bad1', image: 'not-a-data-url' },
      { id: 'bad2', image: 42 },
      null,
    ],
    tricks: { sit: 2, recall: 1 },
    training: {
      sit: { progress: 15, sessions: 2, best: 88, junk: 'drop me' },
      'not-a-trick': { progress: 90, sessions: 9, best: 99 },
    },
    unlocks: ['toy-ball'],
    lineage: { parents: [{ name: 'Ann' }], grandparents: ['Gus'], origin: 'adopted', siblings: [] },
    seasons: { active: 'winter', completed: ['winter-1'], progress: {}, baseline: { feeds: 2 } },
  };
  const norm = engine.importPet(JSON.stringify(fixture));
  assert(norm.ok, 'the normalisation fixture should import');
  const np = norm.pet;
  assert(np.format === 'habitat.pet' && np.version === 1, 'normalised import should carry current format and version');
  eq(np.care.needs, { hunger: 100, thirst: 0, cleanliness: 0, energy: 55, happiness: 40, bond: 20 }, 'needs should be coerced and clamped to 0-100');
  assert(np.care.cozyUntil === null, 'care.cozyUntil should reset to null on import');
  assert(np.care.asleepUntil === 12345, 'a supplied care.asleepUntil should be kept');
  assert(np.rhythm.disturbedUntil === null && np.rhythm.nightWakes === 2 && np.rhythm.windDownDay === '2026-01-01', 'rhythm should reset only the disturbed window');
  assert(np.care.lastTick <= Date.now() && np.care.lastTick < fixture.care.lastTick, 'a future lastTick should be clamped to import time');
  assert(np.ribbons.length === 60 && np.ribbons[0].id === 'rib_0' && np.ribbons[59].id === 'rib_59', 'ribbons should keep the newest 60');
  assert(np.journal.length === 220 && np.journal[0].text === 'entry 0' && np.journal[219].text === 'entry 219', 'journal should keep the newest 220');
  assert(np.walkLog.length === 30 && np.walkLog[29].at === 29, 'walkLog should keep the newest 30');
  assert(np.crossings.length === 61 && np.crossings[0].direction === 'in' && np.crossings[1].note === 'n0' && np.crossings[60].note === 'n59', 'crossings should cap supplied entries at 60 then prepend the arrival');
  assert(np.photos.length === 30 && np.photos.every((p) => typeof p.image === 'string' && p.image.startsWith('data:image/')), 'photos should drop invalid entries and keep the newest 30');
  assert(np.photos[0].id === 'p0' && np.photos[29].id === 'p29', 'photo order should be preserved after filtering');
  eq(np.training, { sit: { progress: 15, sessions: 2, best: 88 } }, 'training should keep only known tricks and normalised fields');
  eq(np.tricks, { sit: 2, recall: 1 }, 'tricks should be preserved');
  eq(np.lineage, fixture.lineage, 'lineage should be preserved');
  eq(np.seasons, fixture.seasons, 'seasons should be preserved');
  assert(np.counters.crossings === 6 && np.counters.feeds === 3, 'crossings counter increments once while other counters stay');
  ok('import normalises needs, caps long lists, filters photos and training, and resets transient fields');

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL RECORD TESTS PASSED');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error('record test suite crashed:', e);
  process.exit(2);
});
