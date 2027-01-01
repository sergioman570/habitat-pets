# Habitat Pets — pet record specification (`habitat.pet`)

**Format:** `habitat.pet`
**Record version:** `1` (constant `RECORD_VERSION` in `src/engine.js`)
**Status:** implemented and covered by the import test suite in `tests/record-import.test.mjs`

This document is the written specification of a single pet record: every field,
its JSON type, and what it means. A pet record is self-contained. Care state,
history, ribbons, tricks, lineage and photographs all live inside it, so a record
that is exported, imported or carried through a crossing arrives as the same pet.

## Conventions

- A **timestamp** is an integer number of milliseconds since the Unix epoch,
  expressed on the pet's effective clock (`Date.now() + times.clockOffsetMs`).
- A **day key** is a local calendar date formatted `YYYY-MM-DD`.
- A **colour** is a six-digit hex string such as `#e6c48c`.
- An **id** is an opaque string. Treat ids as values to round-trip, not values to
  rebuild from other fields.
- `| null` means the field may be `null`. Optional fields may be absent on older
  or hand-written records and are filled in by the importer.
- Unknown top-level and nested fields are preserved on import and export, so
  records written by a newer build are not silently stripped by an older one.

## Versioning and compatibility

- `format` is the string `"habitat.pet"`. If present on import it must match
  exactly; any other value rejects the record.
- `version` is an integer schema version. The current version is `1`. A record
  with a higher `version` than the app understands is rejected; a record with no
  `version` is accepted and upgraded to `1` in memory.
- Version `1` is the initial published specification. Backward-compatible fields
  may be added in later versions; any breaking change increments `version`.
- Import is deliberately tolerant of legacy or partial records. Missing fields
  are filled from the pet's generated defaults (valid `breed` and `kind` are the
  only required identity fields, plus `name`). See **Import rules** below.

## Top-level fields

| Field | Type | Meaning |
| --- | --- | --- |
| `format` | string | Always `"habitat.pet"`. |
| `version` | integer | Schema version; currently `1`. |
| `exportedAt` | timestamp | Added by export: when this export was produced. Informational; retained on import until the next export. |
| `id` | string | Unique pet record id (`pet_…`). Preserved across export, import and crossing. |
| `name` | string | The pet's name. Required on import (non-empty). |
| `kind` | string | One of `dog`, `cat`, `monkey`. Required on import. |
| `breed` | string | Breed id from the roster. Required on import; an unknown breed is rejected. |
| `tier` | string | `free` or `paid` (store rarity label only; nothing is sold). |
| `traits` | array\<string\> | Trait ids from the roster that shape behaviour and care modifiers. |
| `personality` | string | Personality id from the roster. |
| `coat` | object | Coat colour swatches; see the `coat` table. |
| `quirk` | string | One individual mannerism sentence shown on the profile. |
| `stage` | string | Life stage: `newborn`, `young` or `adult`. Normally grown from age; preserved if supplied. |
| `seed` | integer | Breed seed the individual was generated from. |
| `home` | object | Where the pet lives and which room it is in; see the `home` table. |
| `resident` | object | The caregiver this record belongs to; see the `resident` table. |
| `care` | object | Needs, timestamps and lifetime care counters; see the `care` table. |
| `lineage` | object | Family history; see the `lineage` table. |
| `crossings` | array\<CrossingEntry\> | Crossing log, newest first (up to 60 supplied entries are kept on import, then one arrival entry is prepended). |
| `ribbons` | array\<RibbonEntry\> | Contest ribbons, newest first, capped at 60 on import. |
| `tricks` | object\<string, integer\> | Learned tricks: trick id → level (1–3). |
| `training` | object\<string, TrainingRecord\> | In-progress training-course practice per trick id; only known trick ids survive import. |
| `unlocks` | array\<string\> | Earned unlock ids (toys, scenes, accessories, perks). |
| `accessory` | string \| null | Id of the equipped accessory, or `null`. |
| `decor` | array\<DecorPlacement\> | Saved room layout for the home room; see the `decor` table. |
| `contest` | object\<string, ContestState\> | Contest progress keyed by class id (standing classes and any seasonal class), including seasonal classes such as `blossom`. |
| `adventure` | Adventure \| null | Active choose-your-path outing, or `null` when home. |
| `adventuresDone` | integer | Lifetime completed outings. |
| `walkLog` | array\<WalkEntry\> | Walk history, newest first, capped at 30 on import. |
| `photos` | array\<PhotoEntry\> | Keepsake photograph album, newest first; only valid `data:image/…` entries survive import, capped at 30. |
| `memory` | object | What the pet has learned about this caregiver; see the `memory` table. |
| `rhythm` | object | Day/night ritual state; see the `rhythm` table. |
| `journal` | array\<JournalEntry\> | The pet's history, newest first, capped at 220 on import. |
| `counters` | object\<string, number\> | Named event totals used by unlocks, contests, seasons and stats; see the `counters` table. |
| `seasons` | object | Seasonal chain state; see the `seasons` table. |
| `times` | object | Creation, stage and clock information; see the `times` table. |
| `samples` | object | Measured extremes; see the `samples` table. |
| `flags` | object | Honest provenance flags; see the `flags` table. |
| `adventureLog` | array\<AdventureLogEntry\> | Finished outing stories, newest first; created on first completion and capped at 40 when appended by the engine. |
| `crossing` | CrossingTransit | Optional transit marker added to a record prepared for crossing. Preserved if present; absent on ordinary records. |

### `coat`

| Field | Type | Meaning |
| --- | --- | --- |
| `base` | colour | Main coat colour. |
| `shade` | colour | Shadow/back tone. |
| `belly` | colour | Belly and chest tone. |
| `ear` | colour | Ear tone. |
| `nose` | colour | Nose tone. |
| `eye` | colour | Eye tone. |

### `home`

| Field | Type | Meaning |
| --- | --- | --- |
| `habitat` | string | `habitat-pets` while at home, `habitat-store` while away or prepared for the store. |
| `scene` | string | Scene id from the roster (for example `home`, `garden`, `nook`). |
| `residence` | string | Display name of the pet's default spot for its kind. |

### `resident`

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Caregiver account id. |
| `name` | string | Caregiver display name. |
| `kind` | string | Always `owner` for the caregiver of a pet record. |

### `care`

| Field | Type | Meaning |
| --- | --- | --- |
| `needs` | object | Current care meters; see `needs` below. |
| `lastTick` | timestamp | The last simulated care tick. Export sets it to the export instant. |
| `lastSeen` | timestamp | The last time the caregiver was seen with the pet. |
| `lastCare` | timestamp | The last time a care action was taken. |
| `totalCareActions` | integer | Lifetime care actions performed. |
| `careStreakDays` | integer | Days of consecutive care tracked on the record. |
| `lastCareDay` | day key \| null | Local day of the most recent counted care day. |
| `timesFed` | integer | Lifetime feeds. |
| `timesWatered` | integer | Lifetime fresh waters. |
| `timesGroomed` | integer | Lifetime brush/wash actions. |
| `timesPlayed` | integer | Lifetime games played. |
| `timesPetted` | integer | Lifetime pettings. |
| `timesTrained` | integer | Lifetime training sessions and quick teaches. |
| `neglectPeak` | number | Longest stretch in milliseconds with a need below 24 (statistic only; absence is never lethal). |
| `daysTogether` | integer | Whole days since adoption, updated on tick. |
| `nameKnown` | number | 0–1: how well the pet recognises its own name (set by name practice). |
| `lastActionAt` | object\<string, timestamp\> | Cooldown map keyed by action name such as `feed`, `water`, `brush`, `wash`, `sleep`, `pet`, `lie`, `train`, `play-<gameId>`. |
| `cozyUntil` | timestamp \| null | Transient lying-together end time. Omitted by export; reset to `null` on import. |
| `asleepUntil` | timestamp \| null | Transient nap end time. Omitted by export; kept if a record supplies it. |

#### `needs`

| Field | Type | Meaning |
| --- | --- | --- |
| `hunger` | number | 0–100 hunger comfort (decay floor 4). |
| `thirst` | number | 0–100 hydration (decay floor 4). |
| `cleanliness` | number | 0–100 coat cleanliness (decay floor 6). |
| `energy` | number | 0–100 energy (decay floor 4). |
| `happiness` | number | 0–100 happiness (decay floor 6). |
| `bond` | number | 0–100 bond with the caregiver (never decays below 45% of `samples.peakBond`). |

### `lineage`

| Field | Type | Meaning |
| --- | --- | --- |
| `parents` | array | Parent references; entries are strings or objects with a `name` (for example `{ "name": "Ada" }`). |
| `grandparents` | array | Grandparent references in the same shape as `parents`. |
| `origin` | string | How the line began, for example `adopted` or `imported`. |
| `siblings` | array | Sibling references; present from creation, empty until a future generation fills it. |

### `memory`

| Field | Type | Meaning |
| --- | --- | --- |
| `names` | object | Names the pet uses: see `names`. |
| `visits` | object | Visit counts by part of day: see `visits`. |
| `lastVisitAt` | timestamp \| null | Time of the last counted visit. |
| `lastVisitPart` | string \| null | Part of day of the last visit (`morning`, `afternoon`, `evening`, `night`). |
| `lastVisitDay` | day key \| null | Local day of the last counted visit. |
| `counts` | object | Lifetime interaction counts; see `counts`. |
| `places` | object | Favourite and visited places; see `places`. |
| `foods` | object\<string, integer\> | Food id → times fed. |
| `games` | object\<string, integer\> | Game id → times played. |
| `tricks` | object\<string, integer\> | Trick id → practice count. |
| `toys` | object\<string, integer\> | Toy id → times played with. |
| `rests` | object\<string, integer\> | Room spot id → times the pet rested there. |
| `firsts` | object | First-time timestamps; see `firsts`. |
| `recent` | array\<RecentMemory\> | Up to 10 recent shared moments, newest first; see `recent`. |

#### `names`

| Field | Type | Meaning |
| --- | --- | --- |
| `caregiver` | string | The caregiver name the pet has learned. |
| `pet` | string | The pet's own name. |

#### `visits`

| Field | Type | Meaning |
| --- | --- | --- |
| `morning` | integer | Visits counted in the morning. |
| `afternoon` | integer | Visits counted in the afternoon. |
| `evening` | integer | Visits counted in the evening. |
| `night` | integer | Visits counted at night. |

#### `counts`

| Field | Type | Meaning |
| --- | --- | --- |
| `visits` | integer | Counted visits. |
| `pettings` | integer | Times petted. |
| `feeds` | integer | Times fed. |
| `plays` | integer | Games played. |
| `walks` | integer | Walks taken together. |
| `adventures` | integer | Adventures completed. |
| `contests` | integer | Contests entered. |
| `trainings` | integer | Training sessions and quick teaches. |
| `greetings` | integer | Greetings noted. |

#### `places`

| Field | Type | Meaning |
| --- | --- | --- |
| `scenes` | object\<string, integer\> | Scene id → times visited. |
| `routes` | object\<string, integer\> | Walk route id → times walked. |
| `spots` | object\<string, integer\> | Adventure spot id → times visited. |
| `contests` | object\<string, integer\> | Contest class id → times entered. |

#### `firsts`

| Field | Type | Meaning |
| --- | --- | --- |
| `met` | timestamp | When the pet and caregiver met (defaults to creation time). |
| `firstFeed` | timestamp \| null | First meal. |
| `firstPlay` | timestamp \| null | First game. |
| `firstTrick` | timestamp \| null | First trick learned. |
| `firstWalk` | timestamp \| null | First walk. |
| `firstAdventure` | timestamp \| null | First outing. |
| `firstContest` | timestamp \| null | First contest. |
| `firstLie` | timestamp \| null | First time lying down together. |

#### `recent` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `kind` | string | Kind of shared moment (for example `scene`). |
| `label` | string | Human sentence describing the moment. |
| `at` | timestamp | When it happened. |

### `rhythm`

| Field | Type | Meaning |
| --- | --- | --- |
| `windDownDay` | day key \| null | Evening the pet last settled for the night. |
| `windDownAt` | timestamp \| null | Time of that wind-down. |
| `disturbedUntil` | timestamp \| null | Transient wake window during a quiet night. Omitted by export; reset to `null` on import. |
| `nightDay` | day key \| null | Night whose sleep has been journaled. |
| `nightWakes` | integer | Times the quiet night was disturbed. |

### `journal` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `at` | timestamp | When the entry was written. |
| `kind` | string | Entry category; observed kinds include `adopted`, `home`, `care`, `play`, `train`, `contest`, `adventure`, `walk`, `unlock`, `season`, `growth`, `night` and `note`. Unknown kinds are preserved. |
| `text` | string | The entry text. |

### `counters`

All counters are non-negative numbers (usually integers; `cozyMinutes` may be fractional).
Unknown counters are preserved. The standard counters are:

| Counter | Meaning |
| --- | --- |
| `feeds` | Meals served. |
| `waters` | Fresh waters given. |
| `brushes` | Brushings. |
| `washes` | Washes. |
| `plays` | Games played. |
| `pets` | Pettings. |
| `trains` | Training sessions and quick teaches. |
| `fetchWins` | Fetch games won. |
| `findWins` | Find-it games won. |
| `weaveWins` | Weave games won. |
| `contestWins` | First-place contest finishes. |
| `contests` | Contests entered. |
| `adventures` | Adventures completed. |
| `tricksLearned` | Tricks brought to level 1. |
| `trickLevel2` | Tricks brought to level 2. |
| `gardenVisits` | Visits to the garden scene. |
| `eveningContests` | Contests entered after dark. |
| `showPlaces` | Top-three places in Show. |
| `midnightVisits` | Visits after midnight (tracked for season quests). |
| `crossings` | Crossings logged (incremented on import and on every crossing). |
| `cozyMinutes` | Minutes spent comfortable or lying together. |
| `daysCared` | Distinct days with a care action. |
| `walks` | Walks completed. |
| `lies` | Times lying down together. |
| `windDowns` | Evening wind-downs completed. |
| `nameLearned` | Set to 1 when the pet knows its name. |
| `playdates` | Neighbour playdates taken part in. |

### `decor` entry

One furnishing placed in the home room. The saved layout travels with the pet
record and is what the room scene, the pet's habits and photographs use.

| Field | Type | Meaning |
| --- | --- | --- |
| `item` | string | Furnishing id: `bed`, `bowl`, `toy-basket`, `plant` or `window-seat`. |
| `spot` | string | Room spot id. Floor spots: `left`, `window`, `rug`, `right`. Table spots: `table`, `sill`. |

### `seasons`

| Field | Type | Meaning |
| --- | --- | --- |
| `active` | string \| null | Current season id (`spring`, `summer`, `autumn`, `winter`), or `null` before first use. |
| `completed` | array\<string\> | Season quest ids completed, for example `spring-1`. |
| `progress` | object | Reserved per-season progress map; reset to `{}` when the season changes. |
| `baseline` | object\<string, number\> | Snapshot of `counters` taken when the season began; season chains count only increments after it. May be absent until season state is read. |

### `times`

| Field | Type | Meaning |
| --- | --- | --- |
| `createdAt` | timestamp | When the pet was created/adopted. |
| `homeAt` | timestamp | When the pet first arrived home. |
| `clockOffsetMs` | number | Demo clock offset in milliseconds; `0` means real device time. |
| `stageEnteredAt` | object | When each stage was entered; see below. |
| `lastGrowthCheck` | timestamp | Last growth-stage check. |

#### `stageEnteredAt`

| Field | Type | Meaning |
| --- | --- | --- |
| `newborn` | timestamp \| null | When the newborn stage began. |
| `young` | timestamp \| null | When the young stage began. |
| `adult` | timestamp \| null | When the adult stage began. |

### `samples`

| Field | Type | Meaning |
| --- | --- | --- |
| `peakBond` | number | Highest bond ever reached; sets the bond decay floor. |
| `neglectRun` | number | Most recent measured stretch in milliseconds with a need under 24. |

### `flags`

| Field | Type | Meaning |
| --- | --- | --- |
| `demo` | boolean | True while the demo clock offset is over a minute. |
| `seeded` | boolean | True for a pre-made seed pet from the demo account. |

### `crossings` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `at` | timestamp | When the crossing was logged. |
| `direction` | string | `in` (arrived) or `out` (left). |
| `from` | string | Origin, typically `habitat-pets` or `habitat-store`. |
| `to` | string | Destination, typically `habitat-pets` or `habitat-store`. |
| `note` | string | Human description of what crossed. |

### `ribbons` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Ribbon id (`rib_…`). |
| `at` | timestamp | When it was awarded. |
| `class` | string | Contest class id (standing or seasonal). |
| `className` | string | Display name of the class at the time. |
| `place` | integer | Place achieved (1–3 are kept as ribbons). |
| `rank` | string | Rank label at the time. |
| `score` | number | Contest score 0–100. |

### `training` record

| Field | Type | Meaning |
| --- | --- | --- |
| `progress` | number | Practice points toward the next trick level (≥ 0). |
| `sessions` | integer | Completed course sessions (≥ 0). |
| `best` | number | Best single rep score (0–100). |

### `contest` state

| Field | Type | Meaning |
| --- | --- | --- |
| `rank` | integer | 0-based index into the rank ladder (0–4). |
| `xp` | number | Experience earned in this class. |
| `entries` | integer | Times entered. |
| `best` | number | Best score. |
| `wins` | integer | First-place finishes. |
| `qualifying` | integer | Qualifying finishes toward the next promotion (optional; treated as 0 if absent). |

### `adventure` (active)

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Outing id (`adv_…`). |
| `spotId` | string | Adventure spot id. |
| `startedAt` | timestamp | When the outing began. |
| `minutes` | integer | Planned length in minutes. |
| `createdAt` | timestamp | When the outing record was created. |
| `moments` | array\<string\> | Ordered moment ids drawn for this outing. |
| `step` | integer | Index of the next unanswered moment. |
| `picks` | array\<Pick\> | Answers so far; each has `momentId` and `choiceId`. |

Older timer-shaped adventures without `moments`, `step` or `picks` are normalised
on read.

### `walkLog` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `at` | timestamp | When the walk finished. |
| `route` | string | Route display name. |
| `routeId` | string | Route id. |
| `finds` | array\<string\> | Things brought back (at most 6). |
| `minutes` | integer | Route length in minutes. |

### `photos` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Photograph id (`photo_…`). |
| `at` | timestamp | When the photograph was taken. |
| `image` | string | Data URL beginning `data:image/`. |
| `sceneId` | string | Scene id shown in the photograph. |
| `sceneName` | string | Scene display name (may be empty). |
| `phase` | string | Lighting phase: `dawn`, `day`, `dusk` or `night`. |
| `dayPart` | string | Part of day label (`morning`, `afternoon`, `evening`, `night` or `day`). |
| `mood` | string | Mood id shown in the photograph. |
| `stage` | string | Life stage id shown in the photograph. |
| `dateLabel` | string | Human-readable date shown on the keepsake card. |
| `width` | integer | Picture pixel width (default 480). |
| `height` | integer | Picture pixel height (default 600). |

### `adventureLog` entry

| Field | Type | Meaning |
| --- | --- | --- |
| `at` | timestamp | When the outing ended. |
| `spot` | string | Spot display name. |
| `spotId` | string | Spot id. |
| `finds` | array\<string\> | Everything brought home, including the seasonal find. |
| `story` | string | The composed outing story. |
| `season` | string | Season id when the outing finished. |
| `path` | array\<PathStep\> | Choices made along the way; each has `moment` (text), `choice` (label), `reply`, `story` and `find` (string or `null`). |

### `crossing` (transit marker)

`crossing` is added by `prepareCrossing` to the copy of the record that travels
to the store and is preserved when such a record is imported.

| Field | Type | Meaning |
| --- | --- | --- |
| `from` | string | Always `habitat-pets` for an outgoing crossing. |
| `to` | string | Always `habitat-store` for an outgoing crossing. |
| `at` | timestamp | When the crossing record was prepared. |
| `mode` | string | `original` (the pet itself crosses) or `copy` (a copy crosses). |

## Export rules

`exportPet(pet)` (and `exportString`) produce a fresh JSON-safe clone:

1. Transient fields are removed: `care.asleepUntil`, `care.cozyUntil` and
   `rhythm.disturbedUntil`.
2. `care.lastTick` is set to the pet's effective time at export so care does not
   continue ageing a record that is sitting on a shelf.
3. `exportedAt` is added (the export instant).
4. `format` is set to `"habitat.pet"` and `version` to `1`.
5. Every other field — care state, ribbons, tricks, training, lineage, journal,
   crossings, memory, photos, seasons, contest record, unlocks, walk log,
   adventure log and unknown extra fields — is copied exactly.

## Import rules

`importPet(raw)` accepts a JSON string or object and returns `{ ok, pet, errors }`
(or `{ ok: false, errors }`). It never throws for malformed input.

### Rejected records

The import is refused when:

- the input is not valid JSON or not an object;
- `format` is present and is not `"habitat.pet"`;
- `version` is present and greater than `1`;
- `name` is missing or not a string;
- `breed` is missing or not a known breed id;
- `kind` is missing or not a known kind id (`dog`, `cat`, `monkey`).

### Normalisation on import

For an accepted record:

- Missing fields are filled from generated defaults for that breed, kind and
  name, so partial/legacy records import as complete records. `format` and
  `version` are set to the current constants.
- `id` is kept if supplied, otherwise generated.
- `care.needs` keeps all six need keys; each is coerced to a number (invalid → 0)
  and clamped to 0–100.
- `times.clockOffsetMs` is coerced to a number (invalid → 0).
- `care.lastTick` is clamped so it can never be later than the import instant.
- `care.cozyUntil` and `rhythm.disturbedUntil` are reset to `null`.
- `ribbons` are sliced to the newest 60; `journal` to the newest 220; `walkLog`
  to the newest 30; `photos` to the newest 30 valid entries.
- `photos` entries must be objects with a string `image` matching
  `/^data:image\//`; invalid entries are dropped.
- `tricks` must be an object (otherwise `{}`), preserved as supplied.
- `training` only keeps entries for known trick ids, normalised to non-negative
  numbers `progress`, `sessions` and `best`.
- `unlocks` is preserved if an array, otherwise `[]`.
- `decor` only keeps valid placements: a known furnishing (`bed`, `bowl`,
  `toy-basket`, `plant`, `window-seat`) on a known room spot (`left`, `window`,
  `rug`, `right` floor spots; `table`, `sill` table spots) of a kind the piece
  can sit on, with one placement per furnishing and one per spot.
- `lineage` is preserved when supplied (with `parents` and `grandparents`
  defaulted to arrays); otherwise it defaults to
  `{ "parents": [], "grandparents": [], "origin": "imported" }`.
- `seasons`, `contest`, `counters`, `memory`, `times`, `flags`, `samples`,
  `adventureLog` and other supplied fields are merged with defaults and
  preserved. Unknown extra fields are preserved.
- `stage` is preserved when supplied, otherwise derived from age.
- `adventure` is preserved when supplied, otherwise `null`.
- **Arrival is logged**: one new entry is prepended to `crossings`
  (`direction: "in"`, `from: obj.home.habitat || "habitat-store"`,
  `to: "habitat-pets"`, `note: "Arrived from the Habitat pet store as the same pet."`)
  and `counters.crossings` is incremented by 1. Every supplied crossing entry
  remains below it in order. The supplied `crossings` array is capped at 60
  before this prepend, so an imported record can hold up to 61 entries.
- `counters.crossings` is the only counter modified by import; all other
  counter values are preserved.

Everything else — care meters and care counters, ribbons, tricks, training,
lineage, journal, memory, photos, walk log, adventure log, seasons and contest
record — round-trips unchanged.

## Crossing rules

The crossing seam moves records between **Habitat Pets** and the **Habitat pet
store** without altering what the record means.

- `prepareCrossing(pet)` returns `{ mode, record }`. `record` is a deep clone of
  the stored pet with only two changes:
  1. `home.habitat` is set to `"habitat-store"`;
  2. the `crossing` transit marker described above is added.
  The stored pet is not modified.
- `mode` is `original` when the seam is set to "the pet itself crosses" and
  `copy` when it is set to "a copy crosses".
- Feeding that crossing `record` to `importPet` preserves care state, ribbons,
  tricks, training, lineage, journal, memory, photos, walk log, adventure log,
  seasons, contest record and all prior crossing entries (the arrival entry is
  prepended as described above).
- `completeCrossingOut(pet)` logs one `out` entry on the stored pet, increments
  `counters.crossings`, and only in `original` mode marks the stored record away
  (`home.habitat = "habitat-store"`). In `copy` mode the stored pet stays at
  home (`home.habitat` is unchanged).
- `completeCrossingIn(pet)` logs one `in` entry and sets
  `home.habitat = "habitat-pets"`.
- Crossings never touch `care.needs`, `ribbons`, `tricks`, `training`, `lineage`
  or `journal`.
