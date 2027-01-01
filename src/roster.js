/* Habitat Pets — roster
   Original designs. Ordinary breed names for dogs and cats; plain-word
   monkey kinds. Every breed carries its own coat, markings, build and
   personality pool, so pets look and behave like individuals. */

export const KINDS = {
  dog: {
    id: 'dog',
    label: 'Dog',
    plural: 'Dogs',
    blurb: 'Loyal, bouncy, always first to the door.',
    quirks: ['paws at the bowl', 'sniffs everything twice', 'trots in circles when pleased'],
  },
  cat: {
    id: 'cat',
    label: 'Cat',
    plural: 'Cats',
    blurb: 'Composed, particular, secretly thrilled to see you.',
    quirks: ['slow-blinks at you', 'sits on whatever you just put down', 'kneads the rug'],
  },
  monkey: {
    id: 'monkey',
    label: 'Little monkey',
    plural: 'Little monkeys',
    blurb: 'Clever fingers, huge curiosity, endless mischief.',
    quirks: ['turns objects over in both hands', 'hangs upside down to think', 'grooms your sleeve'],
  },
};

/* ---------- personality bank ---------- */
/* Personality is a real modifier, not a label: it nudges how needs drift
   and how well certain activities land. */
export const PERSONALITIES = {
  playful: {
    label: 'Playful',
    line: 'Bounces before you even finish the word "play".',
    mods: { playGain: 1.3, happinessDecay: 1.1, idle: 'zoomies' },
  },
  calm: {
    label: 'Calm',
    line: 'Settles like a kettle coming off the boil.',
    mods: { energyDecay: 0.88, happinessDecay: 0.9, idle: 'breathe' },
  },
  bold: {
    label: 'Bold',
    line: 'Walks into every room like it owns the place.',
    mods: { contestBonus: 3, happinessDecay: 0.96, idle: 'prowl' },
  },
  shy: {
    label: 'Shy',
    line: 'Warms up slowly, then never leaves your side.',
    mods: { bondGain: 1.22, contestBonus: -2, happinessDecay: 1.06, idle: 'hide' },
  },
  curious: {
    label: 'Curious',
    line: 'Has to investigate every noise, box and shadow.',
    mods: { trainGain: 1.18, adventureFind: 1.15, idle: 'sniff' },
  },
  cuddly: {
    label: 'Cuddly',
    line: 'Believes laps were invented for it personally.',
    mods: { petGain: 1.35, bondDecay: 0.85, idle: 'lean' },
  },
  proud: {
    label: 'Proud',
    line: 'Wins are expected. Compliments are noted.',
    mods: { contestBonus: 5, petGain: 0.9, idle: 'preen' },
  },
  goofy: {
    label: 'Goofy',
    line: 'Falls over with joy at least twice an hour.',
    mods: { playGain: 1.15, happinessDecay: 0.94, idle: 'wobble' },
  },
  gentle: {
    label: 'Gentle',
    line: 'Takes treats like they might break.',
    mods: { trainGain: 1.1, bondDecay: 0.9, idle: 'breathe' },
  },
  mischievous: {
    label: 'Mischievous',
    line: 'Keeps a running list of things it is not allowed to do.',
    mods: { playGain: 1.2, cleanDecay: 1.15, idle: 'peek' },
  },
  dignified: {
    label: 'Dignified',
    line: 'Accepts affection as a formal honour.',
    mods: { showBonus: 4, playGain: 0.92, idle: 'preen' },
  },
  chatty: {
    label: 'Chatty',
    line: 'Narrates the entire day, in detail.',
    mods: { bondGain: 1.1, happinessDecay: 0.93, idle: 'talk' },
  },
  drowsy: {
    label: 'Drowsy',
    line: 'Naps are a lifestyle, not a state.',
    mods: { energyDecay: 0.78, playGain: 0.9, idle: 'nap' },
  },
  eager: {
    label: 'Eager',
    line: 'Already at the door before the leash is in sight.',
    mods: { trainGain: 1.15, energyDecay: 1.08, idle: 'perk' },
  },
  picky: {
    label: 'Picky',
    line: 'Reviews food like a restaurant critic.',
    mods: { hungerDecay: 1.12, feedGain: 0.9, idle: 'snub' },
  },
  velcro: {
    label: 'Velcro',
    line: 'Your shadow, but with more licking.',
    mods: { bondDecay: 0.78, bondGain: 1.15, idle: 'lean' },
  },
  dramatic: {
    label: 'Theatrical',
    line: 'Treats every small event like the third act.',
    mods: { playGain: 1.1, happinessDecay: 1.14, contestBonus: 1, idle: 'wobble' },
  },
};

/* ---------- trait bank ---------- */
/* Traits stack with personality. Each one does one small honest thing. */
export const TRAITS = {
  'food-motivated': { label: 'Food-motivated', note: 'Hunger climbs faster, but meals land like festivals.' },
  snoozer: { label: 'Snoozer', note: 'Energy drains slowly.' },
  sunworshipper: { label: 'Sun-worshipper', note: 'Happiness holds up longer in daylight hours.' },
  chatterbox: { label: 'Chatterbox', note: 'Talks more, bonds a touch faster.' },
  fastlearner: { label: 'Fast learner', note: 'Learns tricks quicker.' },
  dramatic: { label: 'Dramatic', note: 'Reacts big — and recovers from sulks quickly.' },
  tidy: { label: 'Tidy', note: 'Stays clean longer.' },
  athletic: { label: 'Athletic', note: 'Better at fetch and agility.' },
  showy: { label: 'Showy', note: 'Judges love it in the show ring.' },
  scavenger: { label: 'Scavenger', note: 'Finds more on adventures.' },
  lightfooted: { label: 'Light-footed', note: 'Rarely gets properly muddy.' },
  greedy: { label: 'Greedy', note: 'Happiness from meals is larger.' },
  nightowl: { label: 'Night-owl', note: 'Happiest after dark.' },
  earlybird: { label: 'Early-bird', note: 'Happiest at sunrise.' },
  sturdy: { label: 'Sturdy', note: 'Shrugs off neglect faster.' },
  mumbler: { label: 'Quiet type', note: 'Says less, means more.' },
  velcro: { label: 'Velcro', note: 'Stays close, bonds faster, handles time apart worst.' },
};

export const TRAIT_KEYS = Object.keys(TRAITS);

/* ---------- breeds ---------- */
/* coat: base / shade / belly / ear / nose / eye
   marks: none patch stripes spots socks mask blaze points saddle freckles ringtail
   build: ear floppy|pointy|round|tufted|fold ; muzzle broad|short|long|flat ;
          tail wag|curl|fluff|ring|whip ; face dog|cat|monkey */
export const BREEDS = [
  /* ---------------- dogs ---------------- */
  {
    id: 'labrador', kind: 'dog', name: 'Labrador', tier: 'free',
    blurb: 'A steady, sunny sort of dog. Will love everyone and everything at once.',
    coat: { base: '#e6c48c', shade: '#cfa966', belly: '#f7e6c4', ear: '#c69a58', nose: '#40332a', eye: '#3d2c1d' },
    marks: 'none', build: { ear: 'floppy', muzzle: 'broad', tail: 'wag', face: 'dog', size: 1.06 },
    personalities: ['playful', 'eager', 'gentle', 'goofy'],
    traits: ['food-motivated', 'athletic', 'fastlearner', 'velcro'],
  },
  {
    id: 'beagle', kind: 'dog', name: 'Beagle', tier: 'free',
    blurb: 'A nose with a dog attached. Follows a scent until the world disappears.',
    coat: { base: '#f4efe3', shade: '#e2dbc9', belly: '#fffdf6', ear: '#c98f52', nose: '#2e2620', eye: '#3b2a1c' },
    marks: 'saddle', build: { ear: 'floppy', muzzle: 'broad', tail: 'whip', face: 'dog', size: 0.92 },
    personalities: ['curious', 'chatty', 'goofy', 'eager'],
    traits: ['scavenger', 'chatterbox', 'food-motivated', 'athletic'],
  },
  {
    id: 'bordercollie', kind: 'dog', name: 'Border Collie', tier: 'free',
    blurb: 'Reads the room, the weather and your posture, then plans a route.',
    coat: { base: '#2c2a28', shade: '#1b1917', belly: '#f7f4ee', ear: '#211f1d', nose: '#1a1715', eye: '#6b4a24' },
    marks: 'blaze', build: { ear: 'pointy', muzzle: 'long', tail: 'feather', face: 'dog', size: 0.98 },
    personalities: ['curious', 'eager', 'bold', 'proud'],
    traits: ['fastlearner', 'athletic', 'nightowl', 'showy'],
  },
  {
    id: 'poodle', kind: 'dog', name: 'Poodle', tier: 'free',
    blurb: 'Soft on the surface and quietly the cleverest one in the room.',
    coat: { base: '#f2e7d8', shade: '#ddcbb4', belly: '#fffaf2', ear: '#e3d2bc', nose: '#3a2f27', eye: '#4a382a' },
    marks: 'none', build: { ear: 'floppy', muzzle: 'long', tail: 'fluff', face: 'dog', size: 0.95 },
    personalities: ['dignified', 'proud', 'gentle', 'curious'],
    traits: ['showy', 'fastlearner', 'tidy', 'mumbler'],
  },
  {
    id: 'corgi', kind: 'dog', name: 'Corgi', tier: 'free',
    blurb: 'Small legs, enormous opinions, surprisingly quick when it matters.',
    coat: { base: '#dd9349', shade: '#c3762c', belly: '#fbf1dd', ear: '#c97a33', nose: '#2f2620', eye: '#3a2a1b' },
    marks: 'blaze', build: { ear: 'pointy', muzzle: 'short', tail: 'wag', face: 'dog', size: 0.78 },
    personalities: ['goofy', 'bold', 'eager', 'proud'],
    traits: ['athletic', 'chatterbox', 'food-motivated', 'earlybird'],
  },
  {
    id: 'terrier', kind: 'dog', name: 'Jack Russell Terrier', tier: 'free',
    blurb: 'Runs hot. Digs first and asks whether that was allowed later.',
    coat: { base: '#f6f2e8', shade: '#ddd7c8', belly: '#fffefb', ear: '#caa87f', nose: '#33291f', eye: '#402c19' },
    marks: 'patch', build: { ear: 'fold', muzzle: 'short', tail: 'whip', face: 'dog', size: 0.82 },
    personalities: ['mischievous', 'bold', 'eager', 'playful'],
    traits: ['athletic', 'scavenger', 'lightfooted', 'dramatic'],
  },
  {
    id: 'greyhound', kind: 'dog', name: 'Greyhound', tier: 'free',
    blurb: 'A quiet sofa specialist with the occasional burst of pure speed.',
    coat: { base: '#8d8b8a', shade: '#6f6d6c', belly: '#cfcdc9', ear: '#7d7b7a', nose: '#2b2724', eye: '#3a3128' },
    marks: 'none', build: { ear: 'fold', muzzle: 'long', tail: 'whip', face: 'dog', size: 1.02 },
    personalities: ['calm', 'dignified', 'shy', 'gentle'],
    traits: ['snoozer', 'athletic', 'mumbler', 'lightfooted'],
  },
  {
    id: 'samoyed', kind: 'dog', name: 'Samoyed', tier: 'paid',
    blurb: 'A whole cloud with a smile and a strong interest in your lap.',
    coat: { base: '#fcfaf5', shade: '#eae3d6', belly: '#ffffff', ear: '#f1ebdf', nose: '#33292a', eye: '#3b2c26' },
    marks: 'none', build: { ear: 'pointy', muzzle: 'broad', tail: 'fluff', face: 'dog', size: 1.04 },
    personalities: ['cuddly', 'chatty', 'goofy', 'gentle'],
    traits: ['showy', 'chatterbox', 'velcro', 'sturdy'],
    rare: true,
  },
  {
    id: 'dalmatian', kind: 'dog', name: 'Dalmatian', tier: 'paid',
    blurb: 'Spotted, springy, and convinced exercise is a personality.',
    coat: { base: '#fdfcf9', shade: '#eeeae2', belly: '#ffffff', ear: '#3c3a38', nose: '#2e2a28', eye: '#3a3026' },
    marks: 'spots', build: { ear: 'floppy', muzzle: 'long', tail: 'whip', face: 'dog', size: 1.0 },
    personalities: ['eager', 'bold', 'playful', 'proud'],
    traits: ['athletic', 'earlybird', 'showy', 'sturdy'],
    rare: true,
  },
  {
    id: 'afghan', kind: 'dog', name: 'Afghan Hound', tier: 'paid',
    blurb: 'Silk, drama and the confident assumption that it is being admired.',
    coat: { base: '#d9b47c', shade: '#bd945a', belly: '#efdcba', ear: '#c9a06a', nose: '#3a2c22', eye: '#4a3620' },
    marks: 'mask', build: { ear: 'floppy', muzzle: 'long', tail: 'ring', face: 'dog', size: 1.04 },
    personalities: ['dignified', 'proud', 'shy', 'calm'],
    traits: ['showy', 'tidy', 'mumbler', 'nightowl'],
    rare: true,
  },

  /* ---------------- cats ---------------- */
  {
    id: 'mainecoon', kind: 'cat', name: 'Maine Coon', tier: 'free',
    blurb: 'The size of a small dog, with a lion\u2019s ruff and a patient soul.',
    coat: { base: '#a07b52', shade: '#7f5e3b', belly: '#e3d2b6', ear: '#8d6a45', nose: '#5a4030', eye: '#7a9a4a' },
    marks: 'stripes', build: { ear: 'tufted', muzzle: 'broad', tail: 'fluff', face: 'cat', size: 1.05 },
    personalities: ['gentle', 'calm', 'dignified', 'cuddly'],
    traits: ['sturdy', 'snoozer', 'tidy', 'showy'],
  },
  {
    id: 'siamese', kind: 'cat', name: 'Siamese', tier: 'free',
    blurb: 'Loud, luminous, and emotionally invested in every word you say.',
    coat: { base: '#f4e7d3', shade: '#e3d2b7', belly: '#fdf5e9', ear: '#4c3a35', nose: '#6a4f45', eye: '#5a9bd4' },
    marks: 'points', build: { ear: 'pointy', muzzle: 'flat', tail: 'whip', face: 'cat', size: 0.92 },
    personalities: ['chatty', 'curious', 'velcro', 'bold'],
    traits: ['chatterbox', 'velcro', 'fastlearner', 'dramatic'],
  },
  {
    id: 'britishshorthair', kind: 'cat', name: 'British Shorthair', tier: 'free',
    blurb: 'Round, plush and utterly unbothered by anything dramatic.',
    coat: { base: '#9aa3a9', shade: '#7e8890', belly: '#c7ced2', ear: '#8b9499', nose: '#4a4a4d', eye: '#c99a3f' },
    marks: 'none', build: { ear: 'round', muzzle: 'short', tail: 'fluff', face: 'cat', size: 0.98 },
    personalities: ['calm', 'dignified', 'cuddly', 'gentle'],
    traits: ['snoozer', 'sturdy', 'tidy', 'mumbler'],
  },
  {
    id: 'bengal', kind: 'cat', name: 'Bengal', tier: 'free',
    blurb: 'Half house cat, half small leopard, entirely in charge of the house.',
    coat: { base: '#d2a367', shade: '#a97c40', belly: '#f6e4c6', ear: '#b98f52', nose: '#5b3a2c', eye: '#8fae4e' },
    marks: 'spots', build: { ear: 'pointy', muzzle: 'short', tail: 'ring', face: 'cat', size: 0.96 },
    personalities: ['mischievous', 'bold', 'playful', 'curious'],
    traits: ['athletic', 'scavenger', 'lightfooted', 'nightowl'],
  },
  {
    id: 'ragdoll', kind: 'cat', name: 'Ragdoll', tier: 'free',
    blurb: 'Goes limp when lifted and means it as a compliment.',
    coat: { base: '#f7f1e6', shade: '#e6ddcc', belly: '#fffdf7', ear: '#c9b8a4', nose: '#b08a84', eye: '#6fa3cc' },
    marks: 'mask', build: { ear: 'tufted', muzzle: 'short', tail: 'fluff', face: 'cat', size: 1.0 },
    personalities: ['cuddly', 'gentle', 'calm', 'shy'],
    traits: ['snoozer', 'velcro', 'tidy', 'showy'],
  },
  {
    id: 'russianblue', kind: 'cat', name: 'Russian Blue', tier: 'free',
    blurb: 'Grey as dusk, quiet as a thought, warm once you are trusted.',
    coat: { base: '#8c98a1', shade: '#727f89', belly: '#b8c2c9', ear: '#7e8b94', nose: '#4b5158', eye: '#5aa871' },
    marks: 'none', build: { ear: 'pointy', muzzle: 'short', tail: 'whip', face: 'cat', size: 0.94 },
    personalities: ['shy', 'calm', 'dignified', 'gentle'],
    traits: ['mumbler', 'tidy', 'lightfooted', 'snoozer'],
  },
  {
    id: 'sphynx', kind: 'cat', name: 'Sphynx', tier: 'paid',
    blurb: 'No coat, no filter, no patience for a cold room.',
    coat: { base: '#e8bfa6', shade: '#d3a184', belly: '#f4d8c5', ear: '#dfae93', nose: '#b98b76', eye: '#8fb6c9' },
    marks: 'freckles', build: { ear: 'pointy', muzzle: 'short', tail: 'whip', face: 'cat', size: 0.92 },
    personalities: ['velcro', 'chatty', 'mischievous', 'bold'],
    traits: ['velcro', 'chatterbox', 'dramatic', 'nightowl'],
    rare: true,
  },
  {
    id: 'norwegianforest', kind: 'cat', name: 'Norwegian Forest Cat', tier: 'paid',
    blurb: 'Built for weather, happy to come inside and dry off by the fire.',
    coat: { base: '#8a7b68', shade: '#6b5d4c', belly: '#d8ccb8', ear: '#776958', nose: '#4e4034', eye: '#88a860' },
    marks: 'saddle', build: { ear: 'tufted', muzzle: 'broad', tail: 'fluff', face: 'cat', size: 1.06 },
    personalities: ['calm', 'bold', 'gentle', 'proud'],
    traits: ['sturdy', 'athletic', 'showy', 'snoozer'],
    rare: true,
  },
  {
    id: 'scottishfold', kind: 'cat', name: 'Scottish Fold', tier: 'paid',
    blurb: 'Folded ears, round everything, permanently unimpressed by stairs.',
    coat: { base: '#dcc9b4', shade: '#c2ae97', belly: '#f2e7d8', ear: '#cbb7a0', nose: '#8f7563', eye: '#c69a45' },
    marks: 'blaze', build: { ear: 'fold', muzzle: 'flat', tail: 'fluff', face: 'cat', size: 0.9 },
    personalities: ['cuddly', 'calm', 'dignified', 'picky'],
    traits: ['snoozer', 'sturdy', 'tidy', 'showy'],
    rare: true,
  },
  {
    id: 'abyssinian', kind: 'cat', name: 'Abyssinian', tier: 'paid',
    blurb: 'Ticked coat, permanent engine idling, explorer of high shelves.',
    coat: { base: '#b9814e', shade: '#98663a', belly: '#e8c8a4', ear: '#a77444', nose: '#6b4a32', eye: '#a9b955' },
    marks: 'saddle', build: { ear: 'pointy', muzzle: 'short', tail: 'whip', face: 'cat', size: 0.95 },
    personalities: ['curious', 'playful', 'bold', 'eager'],
    traits: ['athletic', 'scavenger', 'fastlearner', 'earlybird'],
    rare: true,
  },

  /* ---------------- little monkeys ---------------- */
  {
    id: 'marmoset', kind: 'monkey', name: 'Marmoset', tier: 'free',
    blurb: 'A pocket-sized bundle of nervous energy and enormous ears.',
    coat: { base: '#c9b48f', shade: '#a99270', belly: '#efe4cf', ear: '#d8c8ab', nose: '#b08f7c', eye: '#3b3128' },
    marks: 'tufts', build: { ear: 'tufted', muzzle: 'short', tail: 'ring', face: 'monkey', size: 0.62 },
    personalities: ['curious', 'shy', 'chatty', 'playful'],
    traits: ['lightfooted', 'chatterbox', 'fastlearner', 'nightowl'],
  },
  {
    id: 'macaque', kind: 'monkey', name: 'Macaque', tier: 'free',
    blurb: 'Practical, dexterous and deeply interested in what you are holding.',
    coat: { base: '#a4876a', shade: '#856a50', belly: '#d8c8b0', ear: '#c0a080', nose: '#9c7a60', eye: '#4a3626' },
    marks: 'none', build: { ear: 'round', muzzle: 'broad', tail: 'whip', face: 'monkey', size: 0.9 },
    personalities: ['bold', 'mischievous', 'proud', 'curious'],
    traits: ['scavenger', 'sturdy', 'athletic', 'dramatic'],
  },
  {
    id: 'langur', kind: 'monkey', name: 'Langur', tier: 'free',
    blurb: 'Long-limbed, long-tailed, with a pale face like an old storyteller.',
    coat: { base: '#9a9488', shade: '#7a756a', belly: '#e7e2d6', ear: '#8a8478', nose: '#a89890', eye: '#3c3630' },
    marks: 'mask', build: { ear: 'round', muzzle: 'long', tail: 'whip', face: 'monkey', size: 1.0 },
    personalities: ['calm', 'gentle', 'dignified', 'curious'],
    traits: ['snoozer', 'athletic', 'mumbler', 'sturdy'],
  },
  {
    id: 'tamarin', kind: 'monkey', name: 'Tamarin', tier: 'free',
    blurb: 'A tiny lion\u2019s mane, a moustache, and absolutely no indoor voice.',
    coat: { base: '#c9843f', shade: '#a5672a', belly: '#e8b878', ear: '#b87838', nose: '#6b4a32', eye: '#3a2c1e' },
    marks: 'mane', build: { ear: 'round', muzzle: 'short', tail: 'ring', face: 'monkey', size: 0.6 },
    personalities: ['playful', 'eager', 'chatty', 'bold'],
    traits: ['chatterbox', 'athletic', 'food-motivated', 'earlybird'],
  },
  {
    id: 'capuchin', kind: 'monkey', name: 'Capuchin', tier: 'free',
    blurb: 'Tool-user in training. Has already worked out the lid.',
    coat: { base: '#7f6047', shade: '#634a35', belly: '#efe3d0', ear: '#a28a72', nose: '#94796a', eye: '#3d2f22' },
    marks: 'cap', build: { ear: 'round', muzzle: 'broad', tail: 'ring', face: 'monkey', size: 0.8 },
    personalities: ['mischievous', 'curious', 'bold', 'chatty'],
    traits: ['fastlearner', 'scavenger', 'athletic', 'dramatic'],
  },
  {
    id: 'spidermonkey', kind: 'monkey', name: 'Spider Monkey', tier: 'paid',
    blurb: 'All arms and tail. Anything reachable is already not safe.',
    coat: { base: '#54413a', shade: '#3d2e29', belly: '#8b7264', ear: '#4a3931', nose: '#7d6355', eye: '#3a2c1d' },
    marks: 'mask', build: { ear: 'round', muzzle: 'long', tail: 'ring', face: 'monkey', size: 1.0 },
    personalities: ['bold', 'playful', 'curious', 'proud'],
    traits: ['athletic', 'lightfooted', 'showy', 'nightowl'],
    rare: true,
  },
  {
    id: 'colobus', kind: 'monkey', name: 'Colobus', tier: 'paid',
    blurb: 'Black and white and built like a flag on windy days.',
    coat: { base: '#2f2b2a', shade: '#1d1a19', belly: '#f7f4ee', ear: '#2a2625', nose: '#1d1a19', eye: '#4a3a2a' },
    marks: 'cape', build: { ear: 'round', muzzle: 'short', tail: 'fluff', face: 'monkey', size: 1.02 },
    personalities: ['calm', 'dignified', 'gentle', 'shy'],
    traits: ['showy', 'sturdy', 'athletic', 'mumbler'],
    rare: true,
  },
  {
    id: 'howler', kind: 'monkey', name: 'Howler', tier: 'paid',
    blurb: 'Sings the whole neighbourhood awake and means every note.',
    coat: { base: '#8a3f2c', shade: '#6b2e1f', belly: '#c98058', ear: '#7a3826', nose: '#5c4436', eye: '#3f2e20' },
    marks: 'mane', build: { ear: 'round', muzzle: 'broad', tail: 'whip', face: 'monkey', size: 1.06 },
    personalities: ['proud', 'chatty', 'bold', 'dramatic'],
    traits: ['chatterbox', 'sturdy', 'showy', 'dramatic'],
    rare: true,
  },
];

export const BREED_BY_ID = new Map(BREEDS.map((b) => [b.id, b]));

export function breedsOf(kind) {
  return BREEDS.filter((b) => b.kind === kind);
}

export function breedById(id) {
  return BREED_BY_ID.get(id) || null;
}

export function breedsByTier(tier) {
  return BREEDS.filter((b) => b.tier === tier);
}

/* ---------- care topics used by dialogue ---------- */
export const NEED_META = {
  hunger: { label: 'Hunger', icon: 'bowl', color: '#c96b4a', decayMs: 1000 * 60 * 60 * 7 },
  thirst: { label: 'Thirst', icon: 'drop', color: '#5b93b8', decayMs: 1000 * 60 * 60 * 5 },
  cleanliness: { label: 'Cleanliness', icon: 'brush', color: '#7d9a6b', decayMs: 1000 * 60 * 60 * 11 },
  energy: { label: 'Energy', icon: 'moon', color: '#8b7bb8', decayMs: 1000 * 60 * 60 * 6 },
  happiness: { label: 'Happiness', icon: 'sun', color: '#d99b3f', decayMs: 1000 * 60 * 60 * 9 },
  bond: { label: 'Bond', icon: 'heart', color: '#d9758a', decayMs: 1000 * 60 * 60 * 34 },
};

export const NEED_KEYS = Object.keys(NEED_META);

/* ---------- life stages ---------- */
export const STAGES = {
  newborn: {
    id: 'newborn', label: 'Newborn', short: 'newborn',
    // real elapsed time from the moment of adoption to each stage
    toYoungMs: 1000 * 60 * 60 * 20,
    toAdultMs: 1000 * 60 * 60 * 96,
    scale: 0.62, headScale: 1.16,
    blurb: 'Tiny, wobbly, all paws and trust.',
  },
  young: {
    id: 'young', label: 'Young', short: 'young',
    scale: 0.82, headScale: 1.06,
    blurb: 'All legs and confidence, half of both justified.',
  },
  adult: {
    id: 'adult', label: 'Adult', short: 'adult',
    scale: 1.0, headScale: 1.0,
    blurb: 'Settled into itself, in the best way.',
  },
};

export const STAGE_ORDER = ['newborn', 'young', 'adult'];

/* ---------- bond tiers ---------- */
export const BOND_TIERS = [
  { at: 0, label: 'Cautious', note: 'Still deciding about you.' },
  { at: 15, label: 'Curious', note: 'Notices when you leave the room.' },
  { at: 32, label: 'Warm', note: 'Chooses the seat next to yours.' },
  { at: 52, label: 'Attached', note: 'Checks on you while you sleep.' },
  { at: 72, label: 'Devoted', note: 'Would follow you anywhere.' },
  { at: 90, label: 'Inseparable', note: 'Knows your footsteps from everyone else\u2019s.' },
];

export function bondTier(bond) {
  let tier = BOND_TIERS[0];
  for (const t of BOND_TIERS) if (bond >= t.at) tier = t;
  return tier;
}

/* ---------- contest classes ---------- */
export const CONTEST_CLASSES = [
  {
    id: 'obedience', name: 'Obedience', blurb: 'Sit, stay, recall, and the fine art of not eating the judge\u2019s shoe.',
    stats: ['train', 'bond'], icon: 'medal', tint: '#7d9a6b',
  },
  {
    id: 'agility', name: 'Agility & Fetch', blurb: 'Weave, hurdle, sprint, retrieve. Speed with a brain.',
    stats: ['athletic', 'play'], icon: 'flag', tint: '#c96b4a',
  },
  {
    id: 'show', name: 'Show', blurb: 'Grooming, poise, and being admired without fidgeting.',
    stats: ['clean', 'confidence'], icon: 'star', tint: '#8b7bb8',
  },
];

export const RANKS = ['Beginner', 'Novice', 'Open', 'Champion', 'Grand Champion'];

/* ---------- what a judge actually looks at ----------
   Four criteria per class, 25 points each. Each one is scored from the pet's
   real state, and the judge says something specific about it — a strength or
   a flaw, never a generic number. Bands: great / good / mixed / poor. */
export const CONTEST_CRITERIA = {
  obedience: [
    {
      id: 'recall', label: 'Recall', max: 25, how: 'Comes when called',
      great: 'Comes at a run, first time asked, straight to your feet.',
      good: 'Comes, with one glance at the door first.',
      mixed: 'Comes eventually, after a small detour past something interesting.',
      poor: 'Does not come. The judge waits, kindly, for a long moment.',
    },
    {
      id: 'sitstay', label: 'Sit and hold', max: 25, how: 'Sits and stays put',
      great: 'Sits on the first ask and holds it like a statue.',
      good: 'Sits well. A small shuffle of the paws.',
      mixed: 'Sits, then stands, then sits again — mostly a wiggle.',
      poor: 'Has not been taught to sit. The judge makes a gentle note.',
    },
    {
      id: 'heelwork', label: 'Heelwork', max: 25, how: 'Walks to heel',
      great: 'Walks at heel as though it were the easiest thing in the world.',
      good: 'Heels well, drifts a little at the turns.',
      mixed: 'Heels for a few steps, then remembers a smell.',
      poor: 'Walks wherever it likes. The lead goes taut twice.',
    },
    {
      id: 'focus', label: 'Focus', max: 25, how: 'Holds attention in the ring',
      great: 'Eyes on you the whole time. Nothing else in the room exists.',
      good: 'Attentive, with the occasional glance at the crowd.',
      mixed: 'Attention wanders. The judge has seen worse, and better.',
      poor: 'Would rather be elsewhere. It is very clear about this.',
    },
  ],
  agility: [
    {
      id: 'startline', label: 'Start and pace', max: 25, how: 'Starts clean and fast',
      great: 'Off the line like a shot, no hesitation at all.',
      good: 'A clean start and a steady pace.',
      mixed: 'Slow off the line, then finds a rhythm.',
      poor: 'Stands at the start looking at you. The clock runs.',
    },
    {
      id: 'weave', label: 'Weave', max: 25, how: 'Weaves the poles',
      great: 'Through the poles in one flowing line, no mistakes.',
      good: 'Weaves well, clips one pole near the end.',
      mixed: 'Gets through, with a couple of backtracks.',
      poor: 'Treats the poles as an obstacle to be avoided entirely.',
    },
    {
      id: 'hurdle', label: 'Hurdles', max: 25, how: 'Clears the hurdles',
      great: 'Clears every hurdle cleanly, and looks pleased about it.',
      good: 'Clears them all. One is a little untidy.',
      mixed: 'Knocks a bar. Recovers and carries on.',
      poor: 'Goes round the hurdles. Technically a route.',
    },
    {
      id: 'retrieve', label: 'Retrieve', max: 25, how: 'Returns the toy',
      great: 'Brings it straight back and releases it on the first ask.',
      good: 'Brings it back, holds on for a second before letting go.',
      mixed: 'Brings it halfway, gets distracted, brings it the rest of the way.',
      poor: 'Keeps the toy. Considers it theirs now.',
    },
  ],
  show: [
    {
      id: 'coat', label: 'Coat and condition', max: 25, how: 'Looks well kept',
      great: 'Immaculate. Every hair in place and shining.',
      good: 'Clean and tidy. One or two hairs out of line.',
      mixed: 'A little grubby from the day\u2019s adventures.',
      poor: 'Muddy and scruffy. The judge is too polite to say so directly.',
    },
    {
      id: 'carriage', label: 'Carriage', max: 25, how: 'Holds itself well',
      great: 'Holds itself beautifully — head up, tail just so.',
      good: 'Stands well, a little slouched at the shoulder.',
      mixed: 'Sits down when it should be standing.',
      poor: 'Slumps, sighs, and looks at the exit.',
    },
    {
      id: 'poise', label: 'Poise', max: 25, how: 'Stands still to be looked at',
      great: 'Stands perfectly still while being examined. A natural.',
      good: 'Mostly still, with a small hopeful look at the judge.',
      mixed: 'Fidgets. The judge waits for a calm moment.',
      poor: 'Will not hold still for long enough to be seen properly.',
    },
    {
      id: 'temperament', label: 'Temperament', max: 25, how: 'Manner in the ring',
      great: 'Charming. The judge is visibly won over.',
      good: 'Pleasant and easy. No complaints.',
      mixed: 'A little nervous. Wants to be somewhere quieter.',
      poor: 'Unsettled in the ring. It is not enjoying this, and it shows.',
    },
  ],
};

/* how many qualifying finishes at the current rank earn a promotion:
   consistency across events, not one lucky afternoon */
export const PROMOTION_NEED = [3, 4, 5, 6];

/* the score a finish must reach to count toward promotion at each rank */
export const PROMOTION_PAR = [46, 58, 70, 82];

/* the judge's closing remark, by place */
export const JUDGE_VERDICTS = {
  first: [
    'A clear winner. Everything the judge asked for was there.',
    'Took the class on merit. Nothing to fault.',
  ],
  second: [
    'A close second. One or two small things separated it from the winner.',
    'Very good indeed. The judge would like to see this one again.',
  ],
  third: [
    'Placed. There is real ability here, with rough edges still to sand down.',
    'Third, and worth the ribbon. The judge noted what to work on.',
  ],
  fourth: [
    'Just outside the ribbons. The judge wrote two words: nearly there.',
    'Fourth. A fair result on the day, and something to build on.',
  ],
  fifth: [
    'Fifth. Not its best afternoon, and the judge could see why.',
    'Fifth. The judge suggests a quieter run-up next time.',
  ],
  sixth: [
    'Last today, but the judge made a point of saying it was not for lack of trying.',
    'Sixth. Some days go like this. The judge is still watching with interest.',
  ],
};

/* ---------- unlocks ---------- */
export const UNLOCKS = [
  { id: 'toy-ball', kind: 'toy', name: 'Chirpy Ball', note: 'A ball that squeaks. Fetch feels livelier.', cost: { contests: 1 }, icon: 'ball', tint: '#c96b4a' },
  { id: 'toy-rope', kind: 'toy', name: 'Rope Tug', note: 'Tug-of-war gives happiness and energy.', cost: { play: 6 }, icon: 'rope', tint: '#7d9a6b' },
  { id: 'toy-puzzle', kind: 'toy', name: 'Treat Puzzle', note: 'Slower, brainier play that feeds a little too.', cost: { tricks: 2 }, icon: 'puzzle', tint: '#e8b04b' },
  { id: 'scene-garden', kind: 'scene', name: 'The Garden', note: 'A sunlit patch for naps and digging.', cost: { bond: 32 }, icon: 'leaf', tint: '#7d9a6b' },
  { id: 'scene-nook', kind: 'scene', name: 'Rainy Window Nook', note: 'Rain on glass and a cushion by the radiator.', cost: { contests: 4 }, icon: 'window', tint: '#7fa9c4' },
  { id: 'acc-bandana', kind: 'accessory', name: 'Striped Bandana', note: 'A jaunty triangle of fabric.', cost: { play: 3 }, icon: 'bandana', tint: '#c96b4a' },
  { id: 'acc-collar', kind: 'accessory', name: 'Brass Collar Tag', note: 'A little tag engraved with their name.', cost: { bond: 15 }, icon: 'tag', tint: '#e8b04b' },
  { id: 'acc-flower', kind: 'accessory', name: 'Daisy Clip', note: 'Fits behind one ear. Mildly undignified. Deeply loved.', cost: { contests: 2 }, icon: 'flower', tint: '#d98a92' },
  { id: 'acc-scarf', kind: 'accessory', name: 'Knitted Scarf', note: 'For the walk to the adventure gate.', cost: { adventures: 3 }, icon: 'scarf', tint: '#8b7bb8' },
  { id: 'perk-lullaby', kind: 'perk', name: 'Lullaby', note: 'Bedtime routine: energy returns faster while the room is dark.', cost: { tricks: 1 }, icon: 'moon', tint: '#8b7bb8' },
  { id: 'perk-treat-jar', kind: 'perk', name: 'Bottomless Treat Jar', note: 'Training goes further. It is a jar; it is never empty.', cost: { ranks: 1 }, icon: 'jar', tint: '#e8b04b' },
  { id: 'perk-gate-key', kind: 'perk', name: 'Crossing Sash', note: 'Your pet travels to Habitat wearing something smart.', cost: { crossovers: 1 }, icon: 'key', tint: '#7fa9c4' },
];

/* ---------- room furnishings: pieces to arrange around the home room ---------- */
/* Each piece lists the kinds of spot it can sit on (floor or table) and, where
   it has one, what the pet uses it for. */
export const FURNISHINGS = [
  { id: 'bed', name: 'Bed', kinds: ['floor'], use: 'doze', blurb: 'A soft place to curl up and doze.' },
  { id: 'bowl', name: 'Bowl', kinds: ['floor', 'table'], use: 'eat', blurb: 'Where meals are served.' },
  { id: 'toy-basket', name: 'Toy basket', kinds: ['floor'], use: 'play', blurb: 'A basket of things to chase.' },
  { id: 'plant', name: 'Plant', kinds: ['floor', 'table'], blurb: 'Something green and quietly growing.' },
  { id: 'window-seat', name: 'Window seat', kinds: ['floor'], use: 'watch', blurb: 'A padded perch for watching the room.' },
];

/* the spots a furnishing can be placed on: floor spots and table spots */
export const ROOM_SPOTS = [
  { id: 'left', label: 'Left corner', kind: 'floor', x: 100, y: 226 },
  { id: 'window', label: 'Under the window', kind: 'floor', x: 150, y: 200 },
  { id: 'rug', label: 'On the rug', kind: 'floor', x: 258, y: 242 },
  { id: 'right', label: 'Right corner', kind: 'floor', x: 322, y: 238 },
  { id: 'table', label: 'Side table', kind: 'table', x: 298, y: 196 },
  { id: 'sill', label: 'Windowsill', kind: 'table', x: 128, y: 136 },
];

/* ---------- scenes ---------- */
export const SCENES = {
  home: {
    id: 'home', name: 'Living Room', unlock: null,
    blurb: 'Rug, window, afternoon light.',
    palette: { sky: ['#cfe3ec', '#e9eddb'], floor: '#d9b98c', wall: '#e9d8bc', accent: '#c96b4a', detail: '#7d9a6b' },
  },
  garden: {
    id: 'garden', name: 'The Garden', unlock: 'scene-garden',
    blurb: 'Long grass and a sun-warmed flagstone.',
    palette: { sky: ['#b8dced', '#eef2cf'], floor: '#b7c48a', wall: '#dfecc4', accent: '#7d9a6b', detail: '#e8b04b' },
  },
  nook: {
    id: 'nook', name: 'Rainy Nook', unlock: 'scene-nook',
    blurb: 'Rain on the glass, cushion on the sill.',
    palette: { sky: ['#8fa4b3', '#c3ccd2'], floor: '#8a7d6d', wall: '#cdd3d6', accent: '#7fa9c4', detail: '#d98a92' },
  },
};

/* ---------- toys ---------- */
export const TOYS = {
  'toy-ball': { id: 'toy-ball', name: 'Chirpy Ball', gain: { happiness: 16, energy: -5 }, note: 'Squeak, chase, repeat.' },
  'toy-rope': { id: 'toy-rope', name: 'Rope Tug', gain: { happiness: 14, bond: 3, energy: -3 }, note: 'You pull, they win.' },
  'toy-puzzle': { id: 'toy-puzzle', name: 'Treat Puzzle', gain: { happiness: 12, hunger: 8, energy: -2 }, note: 'Think, nose, snack.' },
};

/* ---------- accessories ---------- */
export const ACCESSORIES = {
  'acc-bandana': { id: 'acc-bandana', name: 'Striped Bandana', slot: 'neck', style: 'bandana' },
  'acc-collar': { id: 'acc-collar', name: 'Brass Collar Tag', slot: 'neck', style: 'tag' },
  'acc-flower': { id: 'acc-flower', name: 'Daisy Clip', slot: 'head', style: 'flower' },
  'acc-scarf': { id: 'acc-scarf', name: 'Knitted Scarf', slot: 'neck', style: 'scarf' },
};

/* ---------- seasons ----------
   The year turns. Each season has its own chain of quests (done in order, one
   after the next), its own finds out on adventures, its own colours in every
   scene, and its own class in the contest ring. */
export const SEASONS = [
  {
    id: 'spring', name: 'First Thaw',
    theme: 'seedlings, mud, and the first warm afternoon',
    coming: 'Blossom on every branch and a great deal of mud on every paw.',
    quests: [
      { id: 'spring-1', title: 'Muddy Paws', ask: 'Wash your pet twice during the season.', track: 'washes', need: 2, reward: 'a bundle of seed packets' },
      { id: 'spring-2', title: 'First Fetch of the Year', ask: 'Win a round of fetch.', track: 'fetchWins', need: 1, reward: 'a slightly chewed tennis ball' },
      { id: 'spring-3', title: 'Sit for the Sweep', ask: 'Teach a trick to level 2.', track: 'trickLevel2', need: 1, reward: 'a ribbon for the collar' },
      { id: 'spring-4', title: 'The Long Thaw', ask: 'Care for your pet on three days this season.', track: 'daysCared', need: 3, reward: 'a jar of blossom honey' },
    ],
  },
  {
    id: 'summer', name: 'Long Light',
    theme: 'shade, water, staying up too late',
    coming: 'Long golden evenings, cold water, and no intention of going to bed early.',
    quests: [
      { id: 'summer-1', title: 'Sun-Warmed Nap', ask: 'Rest in the garden at least once.', track: 'gardenVisits', need: 1, reward: 'a patch of cool grass' },
      { id: 'summer-2', title: 'Three Good Meals', ask: 'Feed your pet three times.', track: 'feeds', need: 3, reward: 'a handmade bowl' },
      { id: 'summer-3', title: 'Evening Contest', ask: 'Enter any contest after dark.', track: 'eveningContests', need: 1, reward: 'a rosette that glows' },
      { id: 'summer-4', title: 'Hide and Seek in the Long Grass', ask: 'Win a round of find-it in the long grass.', track: 'findWins', need: 1, reward: 'a smooth white pebble' },
    ],
  },
  {
    id: 'autumn', name: 'Harvest Coat',
    theme: 'crisp air, thick fur, early lamps',
    coming: 'Amber leaves underfoot, a thicker coat coming in, and lamps lit before supper.',
    quests: [
      { id: 'autumn-1', title: 'Coat Care', ask: 'Brush your pet five times.', track: 'brushes', need: 5, reward: 'a good wooden brush' },
      { id: 'autumn-2', title: 'Long Walk', ask: 'Complete two adventures.', track: 'adventures', need: 2, reward: 'a map folded into a square' },
      { id: 'autumn-3', title: 'Best in Show', ask: 'Place in a Show class.', track: 'showPlaces', need: 1, reward: 'a velvet cushion' },
      { id: 'autumn-4', title: 'Gathering In', ask: 'Train with your pet three times.', track: 'trains', need: 3, reward: 'a basket of windfalls' },
    ],
  },
  {
    id: 'winter', name: 'Quiet Season',
    theme: 'lamplight, blankets, very long naps',
    coming: 'Frost on the window, a lamp left on, and the shortest afternoons of the year.',
    quests: [
      { id: 'winter-1', title: 'Warm and Fed', ask: 'Keep every need above 60 for an hour.', track: 'cozyHour', need: 1, reward: 'a wool blanket' },
      { id: 'winter-2', title: 'Trick Season', ask: 'Teach a new trick.', track: 'tricksLearned', need: 1, reward: 'a ribbon for the shelf' },
      { id: 'winter-3', title: 'Longest Night', ask: 'Visit your pet after midnight.', track: 'midnightVisits', need: 1, reward: 'a small lamp' },
      { id: 'winter-4', title: 'Hearth and Home', ask: 'Pet your pet five times in the quiet season.', track: 'pets', need: 5, reward: 'a knitted hot-water bottle cover' },
    ],
  },
];

/* ---------- seasonal finds, on every adventure spot ---------- */
export const SEASON_FINDS = {
  spring: {
    meadow: 'a soft willow catkin',
    creekside: 'a petal carried down on the water',
    oldorchard: 'a blossom from the old tree',
    hilltop: 'a first violet from the hill',
  },
  summer: {
    meadow: 'a blade of long cool grass',
    creekside: 'a flat stone still warm from the sun',
    oldorchard: 'a sun-warmed windfall apple',
    hilltop: 'a seed head from the long grass',
  },
  autumn: {
    meadow: 'a red leaf curled like a hand',
    creekside: 'a leaf floating like a little boat',
    oldorchard: 'a handful of bright orchard leaves',
    hilltop: 'a chestnut in its spiky shell',
  },
  winter: {
    meadow: 'a frostbitten stem of seed heads',
    creekside: 'a pane of thin clear ice',
    oldorchard: 'a frozen apple still on the branch',
    hilltop: 'a snowflake caught on a paw',
  },
};

/* ---------- seasonal contest classes ----------
   Each season holds its own class in the ring: four criteria, 25 points each,
   scored from the pet's real state just like the rest of the show. */
export const SEASONAL_CLASSES = [
  {
    id: 'blossom', season: 'spring', name: 'The First Bloom',
    blurb: 'A gentle spring class: polite, tidy, and pleased to see the judge.',
    stats: ['bond', 'clean'], icon: 'flower', tint: '#d98a92',
    criteria: [
      {
        id: 'recall', label: 'Spring recall', max: 25, how: 'Comes to the ring when named',
        great: 'Trots straight down the lane and sits before the judge asks.',
        good: 'Comes promptly, with one detour to smell the flowers.',
        mixed: 'Arrives eventually, wearing most of a flowerbed.',
        poor: 'Finds the blossom far more interesting than the judge.',
      },
      {
        id: 'sitstay', label: 'Blossom hold', max: 25, how: 'Sits and holds it',
        great: 'Sits and stays as though rooted to the spot.',
        good: 'Holds the sit well. A brief wobble in the middle.',
        mixed: 'Sits, considers standing, decides to sit again.',
        poor: 'Will not hold a sit for the length of one breath.',
      },
      {
        id: 'coat', label: 'Spring coat', max: 25, how: 'Clean and fresh',
        great: 'Clean and soft as new petals. Not a strand out of place.',
        good: 'Neat and tidy, with a little of the garden still on the paws.',
        mixed: 'A spring mud patch has survived the brushing.',
        poor: 'More mud than coat. The judge writes a careful note.',
      },
      {
        id: 'temperament', label: 'Good manners', max: 25, how: 'Manner in the ring',
        great: 'Charming and patient. The judge smiles more than once.',
        good: 'Gentle and easy. A credit to the season.',
        mixed: 'A little shy today. Wants to stand closer to you.',
        poor: 'Unsettled by the spring crowd and does not hide it.',
      },
    ],
  },
  {
    id: 'longlight', season: 'summer', name: 'Long Light Games',
    blurb: 'A bright, breezy summer class: quick feet, clean starts and a good chase.',
    stats: ['play', 'athletic'], icon: 'sun', tint: '#e8b04b',
    criteria: [
      {
        id: 'startline', label: 'Long start', max: 25, how: 'Starts clean and quick',
        great: 'Off the line at the first word, ears flying.',
        good: 'A clean start and a strong run.',
        mixed: 'Slow off the mark, then finds the summer mood.',
        poor: 'Stands in the sun and thinks about the grass.',
      },
      {
        id: 'weave', label: 'Sunlit weave', max: 25, how: 'Weaves the poles',
        great: 'Flows through the poles without touching one.',
        good: 'Weaves cleanly, clips the last pole lightly.',
        mixed: 'Gets through with a small tangle in the middle.',
        poor: 'Looks at the poles as though they were a fence.',
      },
      {
        id: 'retrieve', label: 'The long throw', max: 25, how: 'Returns the toy',
        great: 'Brings it straight back, drops it, and waits for the next throw.',
        good: 'Brings it back and holds on for a moment too long.',
        mixed: 'Brings it halfway, remembers the heat, comes back again.',
        poor: 'Keeps the toy. Lies down in the shade with it.',
      },
      {
        id: 'focus', label: 'Bright attention', max: 25, how: 'Holds attention in the ring',
        great: 'Watches you through every run, bright as the day itself.',
        good: 'Attentive, with a glance or two at the long grass.',
        mixed: 'Attention drifts off with every passing butterfly.',
        poor: 'Prefers the sun to the judge and is honest about it.',
      },
    ],
  },
  {
    id: 'harvest', season: 'autumn', name: 'The Harvest Cup',
    blurb: 'A steady autumn class: good footwork, a proud coat and something to carry home.',
    stats: ['clean', 'train'], icon: 'leaf', tint: '#c96b4a',
    criteria: [
      {
        id: 'heelwork', label: 'Harvest heel', max: 25, how: 'Walks to heel',
        great: 'Heels through the fallen leaves as though born to it.',
        good: 'Heels well. A slight pause at a rustle in the hedge.',
        mixed: 'Heels for a few steps, stops to inspect a leaf.',
        poor: 'Walks wherever the leaves suggest.',
      },
      {
        id: 'retrieve', label: 'The harvest carry', max: 25, how: 'Returns the toy',
        great: 'Carries it back with great care, like something valuable.',
        good: 'Brings it back and lets it go on the first ask.',
        mixed: 'Brings it back, drops it, sniffs it, picks it up again.',
        poor: 'Keeps it. Considers it a harvest of their own.',
      },
      {
        id: 'coat', label: 'Harvest coat', max: 25, how: 'A thick, clean coat',
        great: 'A thick, glossy coat. Every hair where it should be.',
        good: 'Clean and full. One or two leaf fragments at the ruff.',
        mixed: 'A good coat with a little of the orchard still in it.',
        poor: 'Scruffy and full of leaves. The judge is understanding.',
      },
      {
        id: 'poise', label: 'Still as a sheaf', max: 25, how: 'Stands still to be looked at',
        great: 'Stands perfectly still, head up, looking excellent.',
        good: 'Mostly still, with a hopeful look towards the table.',
        mixed: 'Fidgets once, then remembers the job.',
        poor: 'Sits down halfway through the examination.',
      },
    ],
  },
  {
    id: 'lantern', season: 'winter', name: 'The Lantern Class',
    blurb: 'A quiet winter evening class: good manners, a warm coat and a steady sit.',
    stats: ['clean', 'bond'], icon: 'moon', tint: '#8b7bb8',
    criteria: [
      {
        id: 'focus', label: 'Lantern attention', max: 25, how: 'Holds attention in the lamplight',
        great: 'Eyes on you as steady as lamplight through the dark.',
        good: 'Attentive, with the occasional glance at the shadows.',
        mixed: 'Attention wanders off into the dark corners.',
        poor: 'Would rather watch the door than the judge.',
      },
      {
        id: 'sitstay', label: 'Winter sit', max: 25, how: 'Sits and holds it',
        great: 'Sits on the first ask and holds it without a shiver.',
        good: 'Holds the sit well, with a small shuffle of cold paws.',
        mixed: 'Sits, stands to warm up, sits again.',
        poor: 'Too chilly to sit. The judge makes an allowance.',
      },
      {
        id: 'coat', label: 'Warm coat', max: 25, how: 'Clean and warm',
        great: 'Thick, clean and warm-looking. A picture in the lamplight.',
        good: 'Clean and tidy, with a little mud from the evening walk.',
        mixed: 'A mostly clean coat, a little rumpled by weather.',
        poor: 'Soggy and scruffy after a long winter walk.',
      },
      {
        id: 'temperament', label: 'Quiet company', max: 25, how: 'Manner in the ring',
        great: 'Calm, patient and quietly pleased to be there.',
        good: 'Gentle and good-humoured all the way through.',
        mixed: 'A little nervous in the dark. Stays close to you.',
        poor: 'Out of sorts altogether. The judge tries to be kind.',
      },
    ],
  },
];

/* ---------- adventure locations ---------- */
export const ADVENTURE_SPOTS = [
  {
    id: 'meadow', name: 'The Long Meadow', minutes: 25,
    blurb: 'Grass to the horizon and a very interesting smell on the wind.',
    tint: '#a9c47a', finds: ['a pressed wildflower', 'a smooth grey pebble', 'a feather bartered from a crow', 'half a biscuit, still good'],
  },
  {
    id: 'creekside', name: 'Creekside Path', minutes: 40,
    blurb: 'Cold water, flat stones, and something glinting under the bridge.',
    tint: '#8fc0d4', finds: ['a bottle cap worn smooth', 'a bead of blue glass', 'a lucky stone with a hole in it', 'a wet leaf shaped like a heart'],
  },
  {
    id: 'oldorchard', name: 'The Old Orchard', minutes: 65,
    blurb: 'Fallen apples, sleepy bees, and shade that smells of cider.',
    tint: '#d9a85c', finds: ['an apple with one bite out of it', 'a curl of dried peel', 'a snail shell, empty and perfect', 'a ribbon of bark'],
  },
  {
    id: 'hilltop', name: 'Hilltop Bench', minutes: 95,
    blurb: 'The whole town below and a bench that remembers everyone.',
    tint: '#b9c9d9', finds: ['a view worth the walk', 'a coin from a country you cannot place', 'a button, brass, very old', 'a note in tiny handwriting'],
  },
];

/* ---------- adventure moments: the little reports the pet sends back ----------
   Each outing draws a few of these moments. Every choice says what the pet
   does right away, what it becomes in the story, what it carries home, and
   what it costs or gives in the moment. */
export const ADVENTURE_MOMENTS = {
  meadow: [
    {
      id: 'meadow-hedge',
      text: 'There is a gap in the hedge and something pale inside it. It could be a flower. It could be a very old wrapper. What should I do?',
      choices: [
        {
          id: 'nose', label: 'Poke your nose in and see',
          reply: 'Nose first into the hedge. Tail going. The hedge rustles in a way that suggests a decision.',
          story: 'Poked a nose into the gap in the hedge and came out sneezing, holding something pale and soft.',
          find: 'a pressed wildflower', effect: { cleanliness: -4, happiness: 3 },
        },
        {
          id: 'watch', label: 'Sit and watch the gap a while',
          reply: 'Sits. Watches the hedge for a long, quiet minute. Something in there is deciding too.',
          story: 'Sat and watched the gap in the hedge until the wind moved it and something small came tumbling out.',
          find: 'a feather bartered from a crow', effect: { happiness: 2 },
        },
        {
          id: 'on', label: 'Leave it and carry on down the path',
          reply: 'One last sniff. Then on, with the hedge behind you.',
          story: 'Left the hedge alone and carried on down the path, which felt like the sensible thing.',
          effect: { energy: 1 },
        },
      ],
    },
    {
      id: 'meadow-dog',
      text: 'There is another dog three fields over. Very small. Very loud. It has noticed me.',
      choices: [
        {
          id: 'polite', label: 'Say hello and be polite',
          reply: 'Long, formal sniff. A small wag. The little dog wags back.',
          story: 'Met a small loud dog three fields over and was extremely polite about it.',
          effect: { happiness: 4 },
        },
        {
          id: 'run', label: 'Run with it for a minute',
          reply: 'Runs. Is run after. Circles back with grass in both ears.',
          story: 'Ran a fast circle with a small dog and lost track of who was chasing whom.',
          find: 'half a biscuit, still good', effect: { cleanliness: -5, energy: -4, happiness: 5 },
        },
        {
          id: 'close', label: 'Stay close to me and walk on',
          reply: 'Stays close to your voice and walks on without looking back. Mostly.',
          story: 'Walked on with a small dog shouting behind them and did not look back until the gate.',
          effect: { energy: 1 },
        },
      ],
    },
    {
      id: 'meadow-stone',
      text: 'There is a stream of little stones running down the hill. I have found one that is perfect. I am sitting on it. What now?',
      choices: [
        {
          id: 'bring', label: 'Bring it home',
          reply: 'Gets a better grip on it and carries it like a job.',
          story: 'Carried a smooth grey pebble all the way down the hill like a very important package.',
          find: 'a smooth grey pebble', effect: { energy: -2 },
        },
        {
          id: 'roll', label: 'Send it down the little stream',
          reply: 'A nudge. A wobble. A small splash. Very pleased.',
          story: 'Sent the perfect stone rolling down the little stream and watched it go, which was somehow even better than keeping it.',
          effect: { happiness: 3 },
        },
        {
          id: 'sit', label: 'Sit with it a while',
          reply: 'Sits on the stone. Sits on the hill. The sun moves a little.',
          story: 'Sat on a warm stone on the side of the hill long enough for the afternoon to change its mind about the weather.',
          effect: { energy: 2, happiness: 2 },
        },
      ],
    },
    {
      id: 'meadow-sun',
      text: 'There is a patch of sun on the hill with nobody in it. It looks like it was left there for me.',
      choices: [
        {
          id: 'nap', label: 'Take the nap',
          reply: 'Down. Out. The grass is warm. The world is very quiet.',
          story: 'Lay in a patch of sun on the hill until the patch moved and then lay in that one too.',
          effect: { energy: 4, happiness: 3, cleanliness: -1 },
        },
        {
          id: 'roll', label: 'Roll down the hill',
          reply: 'Up. Over. Down. Repeats the same manoeuvre three more times.',
          story: 'Rolled down the hill in a straight line, which nobody thought was possible, least of all them.',
          find: 'a pressed wildflower', effect: { cleanliness: -5, happiness: 5 },
        },
        {
          id: 'look', label: 'Look at the view, then come home',
          reply: 'Stands at the top and looks at everything for a long minute. Then turns back.',
          story: 'Stood at the top of the hill and looked at the whole day below before turning for home.',
          effect: { happiness: 2 },
        },
      ],
    },
  ],
  creekside: [
    {
      id: 'creekside-bridge',
      text: 'There is something glinting under the bridge. The water is cold and very good at being water.',
      choices: [
        {
          id: 'paddle', label: 'Paddle in and look',
          reply: 'In to the ankles. In to the chest. Comes out holding a small cold gleam.',
          story: 'Waded under the bridge with the water rushing past and came out holding something the river had been keeping.',
          find: 'a bead of blue glass', effect: { cleanliness: -5, energy: -2 },
        },
        {
          id: 'bank', label: 'Look from the bank',
          reply: 'Looks. Looks harder. A paw goes out and hooks it neatly.',
          story: 'Lay flat on the bank of the creek and hooked a bottle cap out of the shallows without getting wet at all.',
          find: 'a bottle cap worn smooth', effect: { energy: -1 },
        },
        {
          id: 'stones', label: 'Leave it and cross on the flat stones',
          reply: 'Leaves the gleam. Crosses on the flat stones. Mostly.',
          story: 'Crossed the creek on the flat stones without falling in, almost, which is a good result for a creek.',
          effect: { energy: -1 },
        },
      ],
    },
    {
      id: 'creekside-holey',
      text: 'I found a stone with a hole straight through it. You can see the sky through the hole. It is a very good hole.',
      choices: [
        {
          id: 'keep', label: 'Keep it for luck',
          reply: 'Carries it carefully. Shows it to a duck.',
          story: 'Found a lucky stone with a hole through it and carried it all the way along the creek, showing it to anyone who looked.',
          find: 'a lucky stone with a hole in it', effect: { energy: -1, happiness: 2 },
        },
        {
          id: 'swap', label: 'Leave it and find another',
          reply: 'Puts it down. Looks for another. Finds a wet leaf instead.',
          story: 'Put the holey stone down for the next traveller and picked up a leaf from the water instead.',
          find: 'a wet leaf shaped like a heart', effect: { happiness: 2 },
        },
        {
          id: 'sky', label: 'Look at the sky through it and move on',
          reply: 'Looks at the sky through the stone one more time. Then walks on.',
          story: 'Looked at the sky through a hole in a stone for a while and then went on with the afternoon.',
          effect: { happiness: 1 },
        },
      ],
    },
    {
      id: 'creekside-duck',
      text: 'A duck has been following me. I am not sure who is following whom. It has opinions.',
      choices: [
        {
          id: 'chat', label: 'Have a conversation with it',
          reply: 'A long, one-sided chat. The duck listens. The duck says something. It goes on.',
          story: 'Had a long and serious conversation with a duck that nobody else heard.',
          effect: { happiness: 4, energy: -1 },
        },
        {
          id: 'splash', label: 'Splash a paw and say hello properly',
          reply: 'Splash. The duck goes off in a huff, which is a duck thing to do.',
          story: 'Tried to introduce a paw to a duck and the duck left the conversation in a hurry.',
          effect: { energy: -2 },
        },
        {
          id: 'nod', label: 'Nod politely and walk on',
          reply: 'Nods to the duck. The duck nods back. Probably.',
          story: 'Said goodbye to a duck and left it to its afternoon on the water.',
          effect: {},
        },
      ],
    },
    {
      id: 'creekside-heartleaf',
      text: 'A leaf came down the creek shaped exactly like a heart. Or a pear. I have sniffed it and I am fairly sure it is a heart.',
      choices: [
        {
          id: 'take', label: 'Bring it home for me',
          reply: 'Picks it up by the stem, very gently, like it might break.',
          story: 'Brought a wet leaf up from the creek, held by the stem, like it was made for someone.',
          find: 'a wet leaf shaped like a heart', effect: { happiness: 2 },
        },
        {
          id: 'send', label: 'Send it on down the water',
          reply: 'A paw. A nudge. The leaf goes on its way, turning slowly.',
          story: 'Sent a leaf shaped like a heart down the creek and watched it out of sight.',
          effect: { happiness: 2 },
        },
        {
          id: 'race', label: 'Race it along the bank',
          reply: 'Two strides. The leaf is gone. The leaf wins.',
          story: 'Tried to race a leaf along the bank of the creek and lost cheerfully.',
          effect: { energy: -2, happiness: 1 },
        },
      ],
    },
  ],
  oldorchard: [
    {
      id: 'orchard-apple',
      text: 'An apple fell right next to me. I did not knock it down. This is a gift and I am treating it as one.',
      choices: [
        {
          id: 'bite', label: 'Have one bite',
          reply: 'One bite. Not two. A very polite amount of apple.',
          story: 'Was given an apple by the orchard itself and ate exactly one bite, which was extremely restrained.',
          find: 'an apple with one bite out of it', effect: { hunger: 6, cleanliness: -2 },
        },
        {
          id: 'birds', label: 'Leave it for the birds',
          reply: 'Looks at the apple. Looks at the sky. Decides to share.',
          story: 'Left the fallen apple where the birds could find it and watched who came down first.',
          effect: { happiness: 2 },
        },
        {
          id: 'chase', label: 'Roll it down the path',
          reply: 'A nudge with the nose. The apple rolls. The chase is on.',
          story: 'Rolled an apple down the orchard path and chased it into the nettles, where it got away.',
          effect: { cleanliness: -4, energy: -2, happiness: 2 },
        },
      ],
    },
    {
      id: 'orchard-bees',
      text: 'The bees are busy on the clover and are not interested in me at all. I find this slightly insulting.',
      choices: [
        {
          id: 'listen', label: 'Sit quietly and listen',
          reply: 'Sits still. The whole orchard hums. A bee lands on a paw and moves on.',
          story: 'Sat in the shade of the old orchard and listened to the whole thing hum until the bees accepted them.',
          effect: { energy: 2, happiness: 3 },
        },
        {
          id: 'sniff', label: 'Sniff the clover very carefully',
          reply: 'A careful sniff. Another sniff. A sneeze.',
          story: 'Sniffed a clover flower very carefully and sneezed, and found something underneath it.',
          find: 'a curl of dried peel', effect: { cleanliness: -1 },
        },
        {
          id: 'distance', label: 'Watch from a safe distance',
          reply: 'Watches from the shade. The bees keep working.',
          story: 'Watched the bees from the shade without bothering a single one of them.',
          effect: {},
        },
      ],
    },
    {
      id: 'orchard-snail',
      text: 'There is an empty snail shell under the leaves. It is perfect. It has been here longer than the tree.',
      choices: [
        {
          id: 'carry', label: 'Carry it home',
          reply: 'Picks it up with enormous care and does not set it down.',
          story: 'Carried an empty snail shell all the way across the orchard without letting it touch the ground.',
          find: 'a snail shell, empty and perfect', effect: { energy: -1 },
        },
        {
          id: 'look', label: 'Look at it and leave it',
          reply: 'Looks at it for a while. Puts a sniff on it. Leaves it.',
          story: 'Found a perfect empty snail shell under the leaves and left it exactly where it was.',
          effect: { happiness: 1 },
        },
        {
          id: 'cover', label: 'Tuck it back under the leaves',
          reply: 'A nudge of leaf over shell. Tidy. Respectful.',
          story: 'Tucked the empty snail shell back under the leaves so the next small thing could find it.',
          effect: { happiness: 1 },
        },
      ],
    },
    {
      id: 'orchard-bark',
      text: 'There is a piece of bark hanging off the old tree like a ribbon. It wants to be pulled. I can tell.',
      choices: [
        {
          id: 'pull', label: 'Pull it off',
          reply: 'A careful grip. A small tug. The bark comes away in one long strip.',
          story: 'Pulled a ribbon of bark off the old tree in one long strip, without damaging anything that mattered.',
          find: 'a ribbon of bark', effect: { energy: -1 },
        },
        {
          id: 'roots', label: 'Leave it and nose the roots instead',
          reply: 'Nose in the roots. Something under the leaves.',
          story: 'Left the bark hanging on the tree and found something hidden in the roots instead.',
          find: 'a curl of dried peel', effect: {},
        },
        {
          id: 'shade', label: 'Lie in the shade for a minute',
          reply: 'Down in the shade. The orchard smells of cider. The minute becomes two.',
          story: 'Lay under the old tree in the shade that smells of cider and let the afternoon be slow.',
          effect: { energy: 3, happiness: 2 },
        },
      ],
    },
  ],
  hilltop: [
    {
      id: 'hilltop-bench',
      text: 'The bench at the top is warm. There is something tucked into the crack at the back of it.',
      choices: [
        {
          id: 'reach', label: 'Dig it out',
          reply: 'A paw goes in. A paw comes out. A small brass thing is stuck to it.',
          story: 'Reached into the crack at the back of the bench and pulled out something small and old.',
          find: 'a button, brass, very old', effect: { energy: -1 },
        },
        {
          id: 'look', label: 'Look at it first',
          reply: 'Looks. Sniffs. Looks again. Wags a paw at it.',
          story: 'Found something tucked into the back of the bench and looked at it for a long time before deciding.',
          find: 'a coin from a country you cannot place', effect: { happiness: 2 },
        },
        {
          id: 'bench', label: 'Leave it and sit on the bench',
          reply: 'Climbs up. Sits. Looks at everything below.',
          story: 'Left the thing in the crack alone and sat on the warm bench like somebody who had built it.',
          effect: { energy: 2, happiness: 3 },
        },
      ],
    },
    {
      id: 'hilltop-view',
      text: 'I can see the whole town from up here. I can see our roof. It is very small and I am very high.',
      choices: [
        {
          id: 'stay', label: 'Stay and look for a while',
          reply: 'Stands at the edge. Looks for a long time. The wind moves their ears.',
          story: 'Stood at the top of the hill and looked at the whole town, including one particular roof, for a long time.',
          find: 'a view worth the walk', effect: { happiness: 4, energy: -1 },
        },
        {
          id: 'call', label: 'Come back to the path',
          reply: 'Comes back to the path and does not look down again.',
          story: 'Looked at the whole town once from the top and then came back to the path and got on with it.',
          effect: {},
        },
        {
          id: 'tell', label: 'Sit down and tell me what you see',
          reply: 'Sits. Looks. Listens to the wind.',
          story: 'Sat at the top of the hill and watched the town below until the light started to change.',
          effect: { happiness: 3, energy: 1 },
        },
      ],
    },
    {
      id: 'hilltop-note',
      text: 'There is a folded piece of paper under the bench. The handwriting is very small and very careful. I cannot read it but I am sure it is important.',
      choices: [
        {
          id: 'bring', label: 'Bring it home to me',
          reply: 'Picks up the paper by one corner and holds it like a letter.',
          story: 'Found a note in tiny careful handwriting under the bench and brought it home without creasing it.',
          find: 'a note in tiny handwriting', effect: { happiness: 2 },
        },
        {
          id: 'leave', label: 'Leave it under the bench',
          reply: 'Tucks it back with a paw. Under the bench. Where it lives.',
          story: 'Put the little folded note back under the bench and left it for the next person who came up the hill.',
          effect: { happiness: 1 },
        },
        {
          id: 'sniff', label: 'Give it one sniff and move on',
          reply: 'A sniff. A look. Then the bench and the wind again.',
          story: 'Gave the folded note one long sniff to be certain about it and then went back to the view.',
          effect: {},
        },
      ],
    },
    {
      id: 'hilltop-home',
      text: 'The way down is longer than the way up. I have decided to walk it anyway. I am just telling you in case.',
      choices: [
        {
          id: 'run', label: 'Come home at a run',
          reply: 'Off like a small streak of weather, down the hill.',
          story: 'Came down the hill at a run, skidding the last few steps and very proud of the stopping.',
          effect: { energy: -3, happiness: 3 },
        },
        {
          id: 'slow', label: 'Take your time',
          reply: 'Slower. The light goes gold. The hill goes quiet.',
          story: 'Walked down the hill slowly with the light going gold behind them and stopped twice to look back.',
          effect: { energy: -1, happiness: 2 },
        },
        {
          id: 'rest', label: 'Rest a minute first',
          reply: 'One more sit on the bench. One more look. Then the hill.',
          story: 'Sat on the bench one last time at the top of the hill before starting the long walk down.',
          effect: { energy: 2, happiness: 2 },
        },
      ],
    },
  ],
};

/* ---------- walks: taken together, right now, on a lead ---------- */
export const WALK_ROUTES = [
  {
    id: 'block', name: 'Round the Block', minutes: 6, tint: '#a9c47a',
    blurb: 'Past the blue door, the bins, and back again. The classic.',
    stops: [
      'sniffed the lamp post for a long time and learned everything about it',
      'met a very small dog and was very brave about it',
      'watched a cat in a window and said nothing at all',
    ],
    finds: ['a good stick', 'a leaf worth carrying', 'a smell from the bakery'],
  },
  {
    id: 'park', name: 'To the Park', minutes: 14, tint: '#8fc0d4',
    blurb: 'The long way, with grass at the end of it and a bench to sit on.',
    stops: [
      'ran a little bit, then stopped to think about it',
      'made friends with a bench and would not leave it',
      'sat in the grass and watched the whole sky go past',
    ],
    finds: ['a tennis ball, slightly flat', 'a feather from something blue', 'a conker in its shell'],
  },
  {
    id: 'river', name: 'By the River', minutes: 24, tint: '#7fa9c4',
    blurb: 'Water, ducks, and a long sit on the wall before the walk home.',
    stops: [
      'watched the water for a while without saying anything',
      'had a long, one-sided conversation with a duck',
      'stood at the edge and sniffed the whole wind',
    ],
    finds: ['a smooth river stone', 'a duck feather', 'a bottle cap worn smooth'],
  },
];

/* ---------- daily routine: gentle moments offered, never owed ---------- */
export const ROUTINE_MOMENTS = [
  {
    id: 'morning-meal', label: 'Morning meal', icon: 'bowl',
    blurb: 'A bowl first thing, or whenever the morning finds you.',
    line: 'A proper meal to start with. I am ready for the whole day now.',
  },
  {
    id: 'water-break', label: 'Fresh water', icon: 'drop',
    blurb: 'A cool top-up at some point in the day.',
    line: 'Fresh and cold. I feel like a new pet.',
  },
  {
    id: 'afternoon-play', label: 'Afternoon play', icon: 'ball',
    blurb: 'A game, a chase, a bit of nonsense together.',
    line: 'That was a good game. I am still catching my breath.',
  },
  {
    id: 'evening-brush', label: 'Evening brush', icon: 'brush',
    blurb: 'A slow brush as the day settles.',
    line: 'A good brush. I am extremely smooth now.',
  },
  {
    id: 'evening-winddown', label: 'Evening wind-down', icon: 'moon',
    blurb: 'Lamps low, one last look round the room, and their spot.',
    line: 'The lamps are low. I am finding my spot.',
  },
  {
    id: 'quiet-sit', label: 'Quiet sit', icon: 'hand',
    blurb: 'Sit together with nothing to do and nowhere to be.',
    line: 'Nothing to do and nowhere to be. This is good.',
  },
];

/* ---------- playdates: a short outing with a neighbour met in the herbarium ---------- */
/* Each act is one thing two pets can do together. The lines are said in the
   bubbles on the playdate screen; {friend} and {pet} are filled in by name. */
export const PLAYDATE_ACTS = [
  {
    id: 'leaf', label: 'Chase a leaf', icon: 'leaf', accent: 'sage',
    blurb: 'A gust brings one down. The two of you go after it.',
    yours: [
      'I saw it first. It went that way, past the flowerpot.',
      'Wait for me. I am going to jump the whole way there.',
      'It is faster than it looks. Do not let it reach the fence.',
    ],
    reply: [
      'You nearly had it. I was right behind you the whole time.',
      'Again. Send another one down. I have a technique now.',
      'It got away. We will get the next one together.',
    ],
    close: 'The leaf gets away over the fence. Nobody minds. Both of them are out of breath and very pleased.',
    journal: 'Chased a leaf around the garden with {friend}. The leaf won, and neither of them minded.',
    note: 'We chased a leaf until it escaped over the fence. I would do it again tomorrow.',
    how: 'Playdate \u2014 chased a leaf together',
    where: 'Next door, in the garden with the long lawn',
    happiness: 7, bond: 3,
  },
  {
    id: 'snack', label: 'Share a snack', icon: 'apple', accent: 'sky',
    blurb: 'One biscuit each, and a bowl put down in the middle.',
    yours: [
      'Half for you and half for me. That is the rule, I think.',
      'I have been thinking about these since the gate opened.',
      'I will sit very still and wait for my turn. Probably.',
    ],
    reply: [
      'The bowl is in the middle so it is fair. That is how it works.',
      'You can have the bigger piece. I have decided to be generous.',
      'Chew slowly. My person says it is better that way.',
    ],
    close: 'The bowl ends up completely empty and both of them are sitting very close to it.',
    journal: 'Shared a snack in the garden with {friend}. The bowl ended up empty in under a minute.',
    note: 'We shared a snack. I let them have the bigger half. This time.',
    how: 'Playdate \u2014 shared a snack',
    where: 'Next door, on the step by the kitchen door',
    happiness: 6, bond: 2,
  },
  {
    id: 'sit', label: 'Sit together', icon: 'sun', accent: 'sage',
    blurb: 'Nowhere to be. The two of you watch the garden turn gold.',
    yours: [
      'This spot has the last of the sun on it. I checked.',
      'We do not have to do anything. That is the best part.',
      'I will sit here and you sit there and the day can go as slowly as it likes.',
    ],
    reply: [
      'This is the good hour. I am glad you stayed for it.',
      'No games, no running. Just the garden and us being in it.',
      'We should do this more often. Sit. Say nothing. Watch the light.',
    ],
    close: 'The evening settles over the lawn. Neither of them is in any hurry to move.',
    journal: 'Sat in the garden with {friend} as the light turned gold. They did not do anything and it was good.',
    note: 'We sat together until the garden went gold. I hope they come back tomorrow.',
    how: 'Playdate \u2014 sat together in the garden',
    where: 'Next door, on the bench facing the last of the sun',
    happiness: 5, bond: 3,
  },
];

export const PLAYDATE_LINES = {
  greet: [
    'You came! I kept the good bit of the garden for you.',
    'Over here. The sun sits on this patch all afternoon.',
    'Hello! I heard the gate and I came straight over.',
  ],
  yourGreet: [
    'We came as soon as we could. Look at this garden.',
    'I have been looking forward to this all morning.',
    'Hello! I brought my person. They are very good at waiting.',
  ],
};

/* ---------- mini games ---------- */
export const GAMES = {
  fetch: { id: 'fetch', name: 'Fetch', blurb: 'Toss, chase, bring it back. Aim where the wind is not.' },
  hide: { id: 'hide', name: 'Find It', blurb: 'Something is hiding in the grass. Follow the wiggles.' },
  weave: { id: 'weave', name: 'Weave & Hurdle', blurb: 'Guide them down the lane. Poles, hurdles, and no time to think.' },
};

/* ---------- tricks ---------- */
export const TRICKS = [
  { id: 'sit', name: 'Sit', cue: 'Sit', levelMax: 3, blurb: 'The foundation of everything else.' },
  { id: 'recall', name: 'Come', cue: 'Come!', levelMax: 3, blurb: 'The single most useful trick there is.' },
  { id: 'paw', name: 'Paw', cue: 'Paw', levelMax: 3, blurb: 'A polite little handshake.' },
  { id: 'spin', name: 'Spin', cue: 'Spin', levelMax: 3, blurb: 'A full turn, with flare.' },
  { id: 'rollover', name: 'Roll Over', cue: 'Roll over', levelMax: 3, blurb: 'Absolute trust, performed casually.' },
  { id: 'bow', name: 'Take a Bow', cue: 'Bow', levelMax: 3, blurb: 'Show-ring polish.' },
  { id: 'fetch-trick', name: 'Fetch the Ball', cue: 'Fetch!', levelMax: 3, blurb: 'Retrieve, release, repeat.' },
  { id: 'quiet', name: 'Quiet', cue: 'Quiet', levelMax: 3, blurb: 'Stops the singing. Sometimes.' },
];

/* ---------- the obedience course: what the pet is telling you ---------- */
/* The course is read, not rolled: the pet shows you its tells, you place it,
   cue at the right moment and reward on the hold. */
export const TRAINING_TELLS = {
  settling: [
    'Looking round the room. Not with you yet.',
    'A slow sniff of the mat. Thinking about something else.',
    'Ears drifting sideways at a sound only they can hear.',
    'Shifting their weight, still deciding about this.',
  ],
  ready: [
    'Ears forward. Eyes on you. Still as a stone.',
    'Weight forward, watching your hand. Ready.',
    'Everything still and pointed at you. This is the moment.',
    'Head up, breathing even, waiting for the word.',
  ],
  restless: [
    'Nose down, tail going. About to break.',
    'A paw lifts, then shifts. Losing the stay.',
    'Looking at the door instead of you.',
    'Half up already. The moment is going.',
  ],
  winding: [
    'Gathering. Wait for it.',
    'Halfway there. Hold still.',
    'The shape is forming. Watch.',
  ],
  hold: [
    'Held. Now.',
    'Locked in. This is the moment.',
    'Steady, watching you. Now.',
  ],
  slip: [
    'Slipping away.',
    'That was the moment. They are losing it.',
    'Looking away. The hold has gone.',
  ],
  cueRight: [
    'Right on time. You read them well.',
    'Cued on the still moment. That is how it is done.',
  ],
  cueEarly: [
    'A moment too soon. They were still settling.',
    'Too early. They had not arrived yet.',
  ],
  cueLate: [
    'A moment too late. They had already drifted.',
    'Too late. The stillness had gone.',
  ],
  rewardPerfect: [
    'The reward landed right on the hold.',
    'Rewarded on the exact moment. That teaches it.',
  ],
  rewardGood: [
    'Good reward. Close to the centre of it.',
    'Nearly the exact moment. A hair off.',
  ],
  rewardEarly: [
    'The reward came early. The trick was not finished.',
    'Early. They were still getting there.',
  ],
  rewardLate: [
    'The reward came late. They had already broken the hold.',
    'Too late. The moment had passed.',
  ],
  rewardMissed: [
    'No reward. They gave up and looked away.',
    'The hold ran out. Nothing marked the moment.',
  ],
};

/* ---------- the herbarium: notes the pets make about the ones they meet ---------- */
/* Each breed is a page and each meeting is pressed into it: where you met,
   how, who they were, what they were like, and what the household made of them. */
export const HERBARIUM = {
  metResident: [
    'You came home smelling of a {breed}. I have opinions. I am still deciding which one.',
    'There is a {breed} on your sleeve. I sniffed it twice. Tell me about them.',
    'A {breed}. Hm. I saw the look on your face when you came back in.',
    'I do not know this {breed}. I look forward to having opinions about them.',
    'You were gone a while and came back with {breed} on your coat. I will allow it.',
  ],
  metOwn: [
    'I saw you stop at my row. I sat up a bit straighter. Did you notice?',
    'You looked at me properly, not at the card. Most people do not.',
    'I was the one not looking at the door. That was on purpose.',
    'I have been waiting all morning for someone who looks like they have time.',
    'You read my card all the way to the bottom. Nobody does that.',
  ],
  newResident: [
    'I have sniffed them. They are staying. I have decided that is fine.',
    'New one. Small. Smells of outside. I will show them where the bowls are.',
    'They looked at my spot first. I am choosing to take that as respect.',
    'I am going to sit with them until they stop being new.',
    'There is another one now. The house is fuller and I do not hate it.',
    'A {breed}, is it. I have met {breed}s before. I will be nice.',
    'They were nervous at the door. I walked ahead of them so they would not be.',
  ],
  arrival: [
    'First night. The floor is warm and someone is on the other side of the room.',
    'I have checked the whole house. It is acceptable. I will stay.',
    'New place. New people. One of them has already said my name.',
    'I was unsure all the way here. Then the door opened and I forgot to be.',
    'There is a lot to learn here. I have started with the good rug.',
  ],
};

/* ---------- speech ---------- */
/* Pet-voiced lines. Personality colours them, stage shapes them. */
export const SPEECH = {
  greetMorning: [
    'You\u2019re up! I have been up for ages. Look at this floor.',
    'Morning. I checked the whole house. It is still here.',
    'Oh good, you. The sun came in and I saved you the warm bit.',
  ],
  greetDay: [
    'You came back. I noticed the exact moment the door opened.',
    'Hello hello. Sit down. Put your hands where I can reach them.',
    'I have been thinking about you and also about lunch.',
  ],
  greetAfternoon: [
    'Afternoon. I have been in charge of the house since lunch and it is all still standing.',
    'Oh hello. The middle of the day is when I do my best supervising. You missed the start of it.',
    'You came back. I was just doing my rounds of the afternoon.',
  ],
  greetEvening: [
    'The light is going. You are here for the good bit of the evening.',
    'Evening. The lamps are on and I am starting to think about my spot.',
    'The day is closing. Sit down. This is the quiet part.',
  ],
  greetNight: [
    'It is late. I was keeping the quiet for you.',
    'Shh, everything is quiet. Come and be quiet with me.',
    'I do my best thinking after dark. You?',
  ],
  hungry: [
    'My bowl is visible from here and yet it is empty. Curious.',
    'I am not saying I am starving. I am saying I am listening for the tin.',
    'Is it food time? It feels like food time in my bones.',
  ],
  thirsty: [
    'The water tastes of afternoon. Could we refresh it?',
    'I have looked at the bowl. It is a bowl of nothing much.',
  ],
  dirty: [
    'There is garden in my fur and I am not sorry, but I am itchy.',
    'I may have rolled in something with a personality.',
  ],
  tired: [
    'I am going to lie down right here. Do not take it personally.',
    'My legs have stopped being interested in standing.',
  ],
  sad: [
    'A bit of a quiet day. A sit-down or a game would put me right.',
    'I am fine. I am just going to sit here for a bit.',
    'Come and sit with me. You don\u2019t have to say anything.',
  ],
  happy: [
    'This is a very good day and I have decided you are the reason.',
    'I could run. I could run right now. Should I run?',
  ],
  happyMorning: [
    'Morning! Everything is new and I have already checked most of it.',
    'This is a very good morning and I have decided you are the reason.',
  ],
  happyAfternoon: [
    'This is a very good afternoon and I have decided you are the reason.',
    'I could run. The afternoon is long enough for it. Should I run?',
  ],
  happyEvening: [
    'This is a very good evening and the room is warm and you are in it.',
    'The light is lovely and I am extremely pleased with how the day went.',
  ],
  pet: [
    'Right there. Yes. Do not stop. I will tell you when.',
    'That is the spot. That has always been the spot.',
    'I am going to lean now. Prepare yourself.',
  ],
  feed: [
    'Oh. Oh that is the good one.',
    'I ate it. I would like it noted that I ate it very fast.',
  ],
  water: ['Cold. Perfect. Thank you.', 'Much better. I can taste again.'],
  groom: [
    'That is a lot of brushing. I am tolerating it beautifully.',
    'I look incredible. I always looked incredible. Now it is official.',
  ],
  cozy: [
    'I am going to lie down right here beside you. Do not move.',
    'Yes. This. This is exactly what the floor is for.',
    'I will be very still and very close. That is all.',
  ],
  windDown: [
    'The light is going. I am going to find my spot and be very still there.',
    'Evening. One last look round the room, and then my spot.',
    'I am starting to settle. Keep the lamps low, please.',
  ],
  settled: [
    'This is my spot. I am here for the evening now.',
    'The room is low and quiet. I have decided to stay exactly here.',
  ],
  quietNight: [
    'Asleep. One eye is open. Barely.',
    'It is the quiet part of the night. Do not turn on the big light.',
    'I am asleep in my spot. If the floor creaks, I will hear it.',
  ],
  disturbed: [
    'Oh. Hello. I was asleep. I am awake now, apparently.',
    'I was having a very good sleep and then you came close.',
    'Hello. The night is still quiet. I am just looking at you for now.',
  ],
  wokeNight: [
    'Mm. I was asleep. That was nice, though.',
    'Oh. You. I was in the middle of a good dream about the garden.',
    'Hello. I am awake. It is still the quiet part of the night.',
  ],
  playStart: ['Finally. Let\u2019s go.', 'I have been ready since breakfast.'],
  trickSuccess: [
    'I did it! Did you see? I did it!',
    'Easy. Next one.',
    'That felt right. Again.',
  ],
  trickFail: [
    'I was going to do something. It has gone out of my head.',
    'Was that not it? It felt like it might be it.',
    'I got distracted by a sound that turned out to be nothing.',
  ],
  contestWin: [
    'The judge looked at me and I let them.',
    'I have a ribbon. I am going to carry it around for a while.',
  ],
  contestLose: [
    'We will be back. I know what went wrong and it was the wind.',
    'Second is a real place and I have decided to enjoy it.',
  ],
  adventureBack: [
    'You will not believe what I found. Where do you want the story?',
    'I am back. I am muddy. I have things to tell you.',
  ],
  adventureAway: [
    'I am off. Do not worry. I always come back.',
    'The gate is open. I will be careful, mostly.',
  ],
  asleep: ['Zzz. (muffled) \u2026two more minutes\u2026'],
  stageUp: [
    'I feel taller. Do I look taller? I feel like the room got smaller.',
    'Something has changed. I am the same, though. Mostly.',
  ],
  nameLearned: ['That is me. I know that is me.', 'I heard it. I heard it in your voice.'],

  /* ---------- coming back after days away: kind, never a telling-off ---------- */
  welcomeBack: [
    'You\u2019re back. I kept the place warm. Mostly by lying in it.',
    'Oh good, you. I have been holding the fort and doing my rounds.',
    'Hello you. I had a few long naps and kept an eye on the door.',
  ],
  welcomeBackLow: [
    'I could do with a meal, a drink and a brush, but I am fine \u2014 really.',
    'A bit peckish and a bit dusty. Nothing a proper meal will not put right.',
    'I am ready for a proper meal and a sit-down with you.',
  ],
  welcomeBackGood: [
    'I am in good shape and very glad you are here.',
    'Everything is still standing and I feel fine.',
  ],
  settleIn: [
    'Oh. That is better. I am going to curl up for a bit now.',
    'Much better. Thank you. I will be right here.',
    'A full bowl, a warm wash and you. That is the whole list.',
  ],

  /* ---------- memory: things this pet has learned about its caregiver ----------
     Placeholders are filled from the pet's own memory: {you} is the caregiver's
     name, {place}/{route}/{food}/{game}/{trick} are things you actually did. */
  greetStranger: [
    'Hello. I do not know you yet, but I am willing to start.',
    'You are new. I am going to watch you for a bit before I decide anything.',
    'New person. I have noted you. Stay where I can see you.',
  ],
  greetKnown: [
    'Oh good, it is you. I had a feeling it would be around now.',
    'I know that walk. I was already facing the door.',
    'You again. Excellent. I had hoped.',
  ],
  greetDevoted: [
    'You are back. I kept your spot warm and I have been keeping the door in my eyeline.',
    'There you are. I know your footsteps from everyone else\u2019s.',
    'You. Good. I was starting to tidy up in case you were coming.',
  ],
  memoryTime: [
    'You usually come about this time. I have started listening for the door.',
    'This is about when you turn up. I was ready.',
    'I have learned your hours. I wait for this bit of the day.',
  ],
  memoryPlace: [
    'We went to {place} together. I still think about it.',
    'I remember {place}. You were there, which was the best part.',
    '{place}. We should go back. I have been thinking about the smell.',
  ],
  memoryName: [
    '{you}. I know it is you. I would know your footsteps anywhere.',
    'You are {you}, and I have known that for a while now.',
    'I hear the name {you} in my head when the door goes.',
  ],
  memoryFood: [
    'You always bring the {food}. I have noticed. I notice every time.',
    'The {food}. That is the one you give me. I have been keeping count.',
    'Is it the {food} again? I hope it is the {food} again.',
  ],
  memoryGame: [
    'You always pick {game}. I am not complaining. I would pick it too.',
    'We always end up playing {game}. It is our thing now.',
    '{game} again? Good. I have been practising in my head.',
  ],
  memoryTrick: [
    'You taught me {trick}. I remember the day it finally clicked.',
    '{trick} was your idea. I am glad it was.',
    'I still do {trick} when I am thinking about you.',
  ],
  memoryWalk: [
    'We walked the {route} once. I can still smell it.',
    'The {route}. I think about that walk more than is sensible.',
    'I remember the {route}. Your pace and mine, side by side.',
  ],
  memoryFirst: [
    'I remember the day we met. You looked at me and I decided.',
    'The first day. I have kept it somewhere safe.',
  ],
  memoryComfort: [
    'You do not have to say anything. I am happy to sit here while you breathe.',
    'Some days you are quiet. I have learned what those days want, and it is mostly this.',
    'I know the sound of you thinking. It is fine. I am here.',
  ],
  arrived: [
    'Hello. I am {pet}. This is where I am going to live now. Do you have a rug?',
  ],

  /* ---------- favourite things: hints first, then a settled favourite ---------- */
  favHintFood: [
    'I think I might really like {food}. Too soon to say. Ask me again.',
    '{food} again? It is growing on me.',
    'I have been thinking about {food}. I am not sure what that means yet.',
  ],
  favFood: [
    'I have decided: {food} is my favourite.',
    'If you are holding {food}, I am already sitting.',
    'Everyone should know {food} is the best food there is.',
  ],
  favHintToy: [
    '{toy} is fun. Maybe my favourite? Let me test it again.',
    'I keep thinking about {toy}. I might be deciding something.',
  ],
  favToy: [
    '{toy} is my favourite toy. Nothing else comes close.',
    'Bring {toy}. Always {toy}.',
    'I love {toy}. I have always loved {toy}.',
  ],
  favHintRest: [
    'My favourite resting spot might be {rest}. I am still deciding.',
    'I could rest {rest} all day. Maybe that means something.',
  ],
  favRest: [
    'My favourite resting spot is {rest}. I have decided.',
    'The best resting spot in the room? {rest}, every time.',
    'My spot is {rest}. Do not move it.',
  ],
  favFoodUse: [
    'My favourite! I would know that smell anywhere.',
    'Oh. Oh yes. That is the one I love best.',
  ],
  favToyUse: [
    'My favourite toy! Again, again.',
    'This is the one I love best. You remembered.',
  ],
  favRestUse: [
    'My favourite resting spot. Perfect.',
    'This is the best spot in the whole room.',
  ],
};

export function pick(list, rng) {
  if (!list || !list.length) return '';
  const i = Math.floor((rng ? rng() : Math.random()) * list.length);
  return list[Math.min(i, list.length - 1)];
}
