// ALL tuning numbers live here. Game logic must read from CONFIG, never hard-code values.
// Rates are "per second" unless the name says otherwise. Mood/happiness run 0..100.
export const CONFIG = {
  display: {
    width: 360, // portrait 9:16, scaled to fit the phone
    height: 640,
    font: '"Press Start 2P", monospace',
    // Press Start 2P is drawn on an 8px grid: keep sizes multiples of 8.
    fontSize: { small: 8, medium: 16, large: 24, huge: 32 },
    minTap: 60, // minimum tap target, logical px
    colors: {
      bg: 0x1a0f0a,
      wall: 0x3b2418,
      floor: 0x24160f,
      table: 0x6b4226,
      tableEdge: 0x3e2413,
      bar: 0x5a3318,
      door: 0x2e4a2a,
      sign: 0x0f3d1f,
      signText: '#ffd27f',
      text: '#fff3d6',
      dim: '#a08a6a',
      good: 0x5fd35f,
      warn: 0xffc23f,
      bad: 0xe0453a,
      beer: 0xd8901c,
      foam: 0xfff3d6,
      glass: 0x9ab7c4,
      bubble: '#fff3d6',
      bubbleText: '#1a0f0a',
      button: 0x7a1f2b, // Hearts maroon
      buttonText: '#fff3d6',
    },
  },

  // Pub layout (logical px). Seats are computed from the mate count, never hard-coded.
  layout: {
    hudTop: 36, // sign height
    bar: { x: 0, y: 112, w: 76, h: 150 }, // tap the bar = full round
    door: { x: 290, y: 112, w: 70, h: 150 }, // Rossi peeks here later
    tables: { top: 300, bottom: 600, maxPerRow: 4, edgePad: 12 }, // rows of seats behind tables
    mate: { w: 56, h: 64, offsetY: -52 }, // body drawn this far above the table line
    pint: { w: 24, h: 36, offsetY: -12 }, // glass on the table in front of the mate
    happinessBar: { w: 48, h: 6, offsetY: 30 },
    bubble: { offsetY: -96, wrap: 116, sec: 2.2 },
  },

  round: {
    durationSec: 300, // ~5 real minutes per pub
    clockStartMin: 17 * 60, // 5:00pm
    clockEndMin: 25 * 60, // 1:00am closing (minutes since midnight of day 1)
    lastOrdersWarnSec: 20, // show "LAST ORDERS" this long before closing
  },

  kitty: {
    start: 60, // £
    pintPrice: 5,
    roundDiscount: 0.15, // full round from the bar is 15% off
    chipIn: {
      firstDelaySec: 6,
      intervalMinSec: 9,
      intervalMaxSec: 14,
      amounts: [5, 5, 10, 10, 20],
      lifetimeSec: 2.6, // tap it before it's gone
      intervalRampMult: 0.85, // interval multiplier at full difficulty (slightly more often)
    },
  },

  pints: {
    drainSec: 30, // seconds to finish a full pint at difficulty 1
    emptyAt: 0.02, // pint counts as empty at or below this
    bevvyPerPint: 1, // bevvy added per full pint drunk
  },

  mood: {
    start: 70,
    max: 100,
    emptyGraceSec: 2, // an empty pint is "neglected" after this long
    emptyDrainPerSec: 2, // per neglected empty pint, x difficulty
    skintDrainPerSec: 3, // kitty can't afford a pint: mood falls fast, x difficulty
    allFullRegenPerSec: 0.25, // no empties at the table
    pintBonus: 1, // single pint bought
    roundBonus: 6, // full round from the bar
    lowWarn: 30, // bar turns red below this
  },

  happiness: {
    start: 80,
    emptyPerSec: -8,
    drinkingPerSec: 3,
  },

  // Difficulty factor rises across the round: start -> end, shaped by curve (1 = linear, >1 = late spike).
  // Mates multiply their own rates by state.difficulty.
  ramp: { start: 1.0, end: 1.8, curve: 1.3 },

  // Football result (screen comes later). Each is a modifier pushed onto state.modifiers.
  // Multiplier keys are read via state.mult(key); unknown keys default to 1.
  results: {
    default: 'draw',
    hearts: { id: 'hearts', label: 'Hearts win', moodStart: 85, moodDrain: 0.8, fightChance: 1.2 },
    draw: { id: 'draw', label: 'Draw', moodStart: 70 },
    hibs: { id: 'hibs', label: 'Hibs win', moodStart: 50, drinkSpeed: 1.25, fightChance: 1.6 },
  },

  // Random events (later). Placeholder.
  events: {
    enabled: false,
    list: [],
  },

  // Ordered mate registry. Adding a mate = one module in src/mates/<module>.js + one entry here.
  // Per-mate tuning goes in the entry; the module reads it from this.cfg.
  mates: [
    { id: 'nick', name: 'Nick', module: 'nick', color: 0xe07a2e, drinkSpeed: 1.0 },
    { id: 'cameron', name: 'Cameron', module: 'cameron', color: 0x3f7fd9, drinkSpeed: 1.0 },
    { id: 'hammy', name: 'Hammy', module: 'hammy', color: 0x9c6bd1, drinkSpeed: 1.15 },
    // startsPresent: false once Rossi's door-catching mechanic exists.
    { id: 'rossi', name: 'Rossi', module: 'rossi', color: 0x47b39c, drinkSpeed: 0.9, startsPresent: true },
  ],

  // Pubs are level objects. MVP = a crawl of length 1.
  pubs: [
    // background: own art key (falls back to pub_NN, then pub_background tinted by `tint`).
    { id: 'grays_mill', name: 'The Grays Mill', background: 'pub_01', tint: 0xffffff, rules: [], durationSec: 300 },
  ],

  // Shared text. Keep it short and punchy.
  text: {
    title: 'LAST\nORDERS',
    subtitle: 'Keep the lads\nhappy till closing',
    start: 'START',
    muteOn: 'SOUND: OFF',
    muteOff: 'SOUND: ON',
    bar: 'BAR',
    barHint: 'ROUND',
    door: 'DOOR',
    kitty: 'KITTY',
    mood: 'MOOD',
    emptyPint: ['Is it no your round?', 'Whose round is it?', "I'm dry here", 'Pint, mate?'],
    thanks: ['Cheers big man', 'Get in', 'Legend', 'Lovely stuff'],
    roundCheer: ['ROUND!', 'Get them in!', 'Gonnae no stop'],
    skint: ["Kitty's skint!", 'Nae money!', 'Empty kitty'],
    absent: 'Aye I\'ll be there in 20',
    lastOrders: 'LAST ORDERS!',
    closing: "CLOSING TIME!\nYou got them\nthrough the night",
    moodZero: "EVERYONE'S\nGONE HOME",
    playAgain: 'AGAIN',
  },
};
