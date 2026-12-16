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
    mate: { w: 76, h: 96, offsetY: -68, spriteScale: 1 }, // body drawn this far above the table line; sprites are 96x96, drawn 1:1
    pint: { w: 24, h: 36, offsetY: -12 }, // glass on the table in front of the mate
    happinessBar: { w: 48, h: 6, offsetY: 30 },
    bubble: { offsetY: -128, wrap: 116, sec: 2.2 },
    hint: { x: 180, y: 522 }, // tutorial tap hints (floor under the table)
    eventTicker: { x: 180, y: 100 }, // "HIBS FANS IN 18s" under the HUD
    banner: { x: 180, y: 196 }, // event banners, between bar and door (clear of speech bubbles)
    mute: { x: 40, y: 604, w: 64, h: 60 }, // bottom-left corner
    dev: { x: 314, y: 592, w: 52, h: 52, tap: 72, glowColor: 0x9fd8ff, bubbleWrap: 170 }, // bottom-right corner
  },

  round: {
    durationSec: 300, // ~5 real minutes per pub
    clockStartMin: 17 * 60, // 5:00pm
    clockEndMin: 25 * 60, // 1:00am closing (minutes since midnight of day 1)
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

  // Sickness: shared by every mate (Mate base). Risk = drunk / limit, where drunk rises with the
  // bevvy he sips x his CONFIG.mates `sickProne` (default 1) x mult('sickRisk').
  sick: {
    limit: 5, // pints of bevvy before he boaks
    soberPerSec: 0.01,
    greenAt: 0.65, // green + wobble; tapping him now sends him out for fresh air
    wobbleDeg: 6,
    greenBubbleEverySec: 6, // someone remarks on it this often while he's green
    freshAirSec: 4, // away outside, pint paused
    freshAirSobers: 1.8, // pints knocked off his risk on return
    moodPenalty: -18,
    uselessSec: 15, // sat there covered in it, not drinking
    resetTo: 0.15, // fraction of the limit left after
    greenColor: 0x6fa83a, // placeholder block colour when green / sick
    tint: 0x9fe07a, // real sprite tint when he has no <id>_green / <id>_sick art
    splatColor: 0x8fd14f,
    text: {
      green: ['Gonnae no', 'Absolute state of him', "He's gone green", 'Get him outside'],
      freshAir: ['Fresh air. Aye', 'Just need a minute'],
      back: ['Better', 'Right as rain'],
      sickFloat: 'BOAK!',
      react: ['Oh no', 'Absolute state of him', 'Ya clown'],
      notNow: ['Leave him', 'Gie him a minute'],
      recovered: ["I'm fine. I'm FINE", 'Right, whose round?'],
      stat: 'Times sick',
    },
    // {name} is replaced with the mate's name.
    title: { minSick: 2, title: 'The Splash Zone: {name}', line: '{name} was sick {n} times. Bring a mop.', priority: 6 },
  },

  // Difficulty factor rises across the round: start -> end, shaped by curve (1 = linear, >1 = late spike).
  // Mates multiply their own rates by state.difficulty.
  // Starts below 1 so pub 1's opening (the tutorial hints) is gentle.
  ramp: { start: 0.85, end: 1.9, curve: 1.3 },

  // Football result, picked on the screen after START. Each is a modifier pushed onto state.modifiers.
  // Multiplier keys are read via state.mult(key); unknown keys default to 1.
  results: {
    default: 'draw',
    order: ['hearts', 'draw', 'hibs'], // button order on the result screen
    question: 'HOW DID\nTHE GAME GO?',
    hearts: {
      id: 'hearts', label: 'HEARTS WIN', name: 'Hearts win', blurb: 'Mood high. Hibs fans sore.', color: 0x7a1f2b,
      moodStart: 85, moodDrain: 0.75, fightChance: 1.25,
    },
    draw: { id: 'draw', label: 'DRAW', name: 'draw', blurb: 'A normal night. Allegedly.', color: 0x555555, moodStart: 70 },
    hibs: {
      id: 'hibs', label: 'HIBS WIN', name: 'Hibs win', blurb: 'Drown the sorrows. Cameron raging.', color: 0x1f6b35,
      moodStart: 50, drinkSpeed: 1.25, fightChance: 1.7,
    },
  },

  // Tap hints at the start of a pub with `tutorial: true` (pub 1), shown in order, hintSec each.
  tutorial: {
    hintSec: 4.5,
    hints: [
      'TAP AN EMPTY\nPINT: BUY ONE',
      'TAP THE BAR\nFOR A ROUND',
      'TAP COINS FOR\nTHE KITTY',
      'ROSSI PEEKS IN\nTHE DOOR. GRAB HIM',
      'TAP NICK WHEN\nHE MINGS',
      'TAP HAMMY WHEN\nHE NEEDS FAGS',
      'TAP CAMERON TO\nDRAG HIM BACK',
    ],
  },

  // Random events (light touch). The gap between events is divided by state.difficulty, so they
  // come more often late on. None start in the last quietEndSec (the last orders bell has that).
  events: {
    enabled: true,
    firstAfterSec: 45, // after the tutorial hints
    gapMinSec: 30,
    gapMaxSec: 50,
    quietEndSec: 25,
    list: [
      {
        id: 'hibs_fans', weight: 1, durationSec: 20, sfx: 'creak',
        modifier: { fightChance: 2 }, // Cameron's fight meter rises twice as fast
        banner: 'HIBS FANS\nWALK IN!', ticker: 'HIBS FANS IN', tickerColor: '#7fe04a',
        say: ['Oh here we go', 'Dinnae look at them', 'Sit DOWN'],
      },
      {
        id: 'jukebox', weight: 1, durationSec: 10, sfx: 'coin',
        moodBoost: 8, // instant
        moodPerSec: 1.2, // extra while it plays
        banner: 'JUKEBOX\nBANGER!', ticker: 'TUUUNE', tickerColor: '#ffd27f',
        say: ['TUUUNE!', 'Oh I love this one', 'TURN IT UP'],
      },
    ],
    // Last orders bell: one final round from the bar for a big bonus.
    lastOrders: {
      atClockMin: 24 * 60 + 40, // 12:40am (~12 real seconds before closing)
      banner: 'LAST ORDERS!\nGET A ROUND IN',
      ticker: 'LAST ORDERS: TAP THE BAR',
      tickerColor: '#ffd27f',
      bonusMood: 25,
      bonusText: 'LAST ROUND!',
    },
  },

  // End-screen titles that aren't any one mate's (mates bring their own via getTitles()).
  // The highest priority is the headline; the next few are listed under it.
  titles: {
    babysitter: {
      title: 'Designated Babysitter', line: 'Closing time. No scraps, no boak, nobody left.', priority: 9,
      // "Clean win": made it to closing, everyone present, and these stats are 0 for every mate.
      badKeys: ['fights', 'sick', 'stinkMaxed', 'walkouts'],
    },
    lastOrdersHero: { title: 'Last Orders Hero', line: 'Got the last round in.', priority: 2 },
    earlyDoors: { title: 'Early Doors', line: 'Everyone home before nine. Shocking.', priority: 1, beforeClockMin: 21 * 60 },
    survivor: { title: 'Survivor', line: 'You got them to closing. Somehow.', priority: 0 },
    homeTime: { title: 'Home Time', line: 'Not your night. Same again next year.', priority: 0 },
    alsoMax: 3, // extra titles listed under the headline one
  },

  // Ordered mate registry. Adding a mate = one module in src/mates/<module>.js + one entry here.
  // Per-mate tuning goes in the entry; the module reads it from this.cfg.
  // Rates marked "x difficulty" are also multiplied by state.difficulty (the ramp) and by the
  // state.mult() key named next to them, so results / pub rules / events can push them around.
  // Titles: { title, line, priority, ...threshold }; the end screen shows the highest priority.
  mates: [
    {
      id: 'nick', name: 'Nick', module: 'nick', color: 0xe07a2e, drinkSpeed: 1.0, sickProne: 1, // average
      stink: {
        start: 0,
        max: 100,
        risePerSec: 1.6, // x difficulty x mult('stink'): ~60s to max at 5pm, ~35s by closing
        linesFrom: 15, // green stink lines appear above this, growing to max
        high: 60, // "stinky" look; neighbours suffer; group mood drains
        washMin: 25, // tapping him below this: "I'm fresh!" (or buys a pint if he's dry)
        neighbourHappinessPerSec: -6,
        moodPerSecHigh: -0.4,
        complainEverySec: 4, // a neighbour says "Christ, Nick" this often while he's high
        maxedMoodPenalty: -18, // one-off hit when he maxes out
        moodPerSecMaxed: -1.2, // on top of moodPerSecHigh until he's washed
        washSec: 4, // away at the toilets (pint not drunk)
        cleanLookSec: 4, // `nick_clean` + sparkle after a wash
        lineColor: 0x7fe04a,
      },
      text: {
        complain: ['Christ, Nick', 'Is that you, Nick?', 'Mingin', 'Gonnae no, Nick'],
        maxed: ['ABSOLUTE STATE OF HIM', 'THE HUM!'],
        maxedFloat: 'STINK OUT!',
        offToWash: ['Fine, FINE', 'Back in a sec', 'Wash? Me?'],
        back: ['Fresh as a daisy', 'Smell that', 'Clean as a whistle'],
        fresh: ["I'm fresh!", 'Lynx Africa, mate'],
        statWashes: 'Washes',
        statMaxed: 'Stink-outs',
      },
      titles: {
        valet: { minWashes: 5, title: "Nick's Personal Valet", line: 'Five washes. Get him a sponsor.', priority: 5 },
        noseBlind: { minMaxed: 2, title: 'Nose Blind', line: 'Let Nick hum twice.', priority: 3 },
      },
    },
    {
      id: 'cameron', name: 'Cameron', module: 'cameron', color: 0x3f7fd9, drinkSpeed: 0.7, sickProne: 1, // slow drinker
      wander: {
        firstMinSec: 34, // first wander after the tutorial hints (pub 1 is gentle)
        firstMaxSec: 42,
        minSec: 16, // between wanders, / (difficulty x mult('wander'))
        maxSec: 28,
        walkSec: 1.2, // walk time each way
        spot: { x: 183, y: 205 }, // the strangers' table
        strangers: { dx: 46, w: 36, h: 52, color: 0x777777 },
        table: { w: 70, h: 18, dy: 30, color: 0x5a3720 },
      },
      fight: {
        max: 100,
        risePerSec: 8, // while wandering, x difficulty x mult('fightChance'): ~12s to a fight at 5pm
        decayPerSec: 12, // back at the table
        showFrom: 1, // "!" shows above this
        orangeAt: 40,
        redAt: 70,
        angryAt: 55, // `cameron_angry` look
        moodPenalty: -22,
        scrapSec: 2.2, // dust cloud before the bouncer drags him out
        bouncerWalkSec: 0.9,
        powEverySec: 0.45,
        bouncer: { w: 60, h: 72, color: 0x4a4a4a, standDx: 30 },
        barredSec: 60,
        colors: { yellow: '#ffe14a', orange: '#ff9a2e', red: '#ff3b2e' },
      },
      text: {
        wander: ['Back in 5', 'Is that big Davie?', 'Just saying hello'],
        comeBack: ['Aye aye, coming', 'Was only chatting', 'Alright, alright'],
        fight: 'FIGHT!',
        pow: ['POW!', 'BIFF!', 'WALLOP!'],
        barred: 'BARRED',
        bouncer: 'BOUNCER',
        sheepish: ['Sorry lads...', 'Wisnae me', "He started it"],
        statFights: 'Fights',
        statRescues: 'Rescues',
      },
      titles: {
        fightClub: { minFights: 2, title: 'Fight Club Promoter', line: 'Two scraps. The bouncer knows your name.', priority: 6 },
        peacekeeper: { maxFights: 0, minRescues: 3, title: 'UN Peacekeeper', line: 'Cameron never landed a punch.', priority: 3 },
      },
    },
    {
      id: 'hammy', name: 'Hammy', module: 'hammy', color: 0x9c6bd1, drinkSpeed: 1.3, sickProne: 1, // fast drinker
      cigs: {
        packSize: 20,
        perSec: 0.3, // x difficulty x mult('cigBurn'): a pack lasts ~65s at 5pm
        shopAt: 3, // tap him at or below this to send him to the shop
        shopSec: 5,
        happinessPerSecOut: -6,
        moodPerSecOut: -0.8, // agitated with no fags
        nagEverySec: 3.5,
        icon: { dx: 36, dy: -14, w: 18, h: 24, color: 0xeeeeee },
      },
      text: {
        needFag: ['Need a fag', 'Gasping here', 'Anyone got a fag?'],
        offToShop: ['Shop. Back in 5', 'Getting fags'],
        backFromShop: ['Twenty Regal. Sorted', "That's better"],
        statFags: 'Fag runs',
      },
      titles: {
        fagMule: { minRuns: 6, title: 'Fag Mule', line: 'Six trips to the shop for Hammy.', priority: 2 },
      },
    },
    {
      id: 'rossi', name: 'Rossi', module: 'rossi', color: 0x47b39c, drinkSpeed: 1.3, sickProne: 1, startsPresent: false, // fast drinker
      door: {
        firstMinSec: 8,
        firstMaxSec: 14,
        minSec: 10, // between peeks, x rarerMult by closing, / mult('rossiPeek')
        maxSec: 18,
        rarerMult: 1.8,
        peekSecStart: 1.5, // how long his head is round the door at 5pm...
        peekSecEnd: 0.9, // ...and at closing
        peek: { w: 48, h: 64, dx: -8, tapW: 80, tapH: 120 },
        catchMoodBonus: 15,
      },
      jacket: {
        minSec: 25, // between "I'm off" attempts once he's in, / difficulty
        maxSec: 40,
        windowSec: 3, // tap him in this long to sit him down
        sitMoodBonus: 3,
        leaveMoodPenalty: -10,
      },
      text: {
        absent: "Aye I'll be there in 20",
        fake: ['Just leaving now 👍', 'Bus was full', "Something's come up", '10 mins!', 'Is it the usual place?'],
        captured: 'ROSSI CAPTURED!',
        arrive: ['Alright lads', 'Told you I was coming', "Mine's a pint"],
        jacket: ['Right, I better...', 'Might head actually', 'Early one for me'],
        sit: ['Go on then, one more', 'Fine. ONE more'],
        leave: 'Early start the morra',
        statCaptured: 'Captured',
        statWalkouts: 'Walkouts',
        statAtClosing: 'At closing',
        yes: 'Yes',
        no: 'No',
      },
      titles: {
        whisperer: { title: 'Rossi Whisperer', line: 'Rossi was there at closing. A Christmas miracle.', priority: 7 },
        noShow: { title: 'Rossi: No Show', line: 'Rossi never appeared. Classic.', priority: 8 },
        revolvingDoor: { minWalkouts: 2, title: 'Revolving Door', line: 'Rossi left twice. Lock the door next time.', priority: 4 },
      },
    },
  ],

  // Pubs are level objects. MVP = a crawl of length 1.
  pubs: [
    // background: own art key (falls back to pub_NN, then pub_background tinted by `tint`).
    { id: 'grays_mill', name: 'The Grays Mill', background: 'pub_01', tint: 0xffffff, rules: [], durationSec: 300, tutorial: true },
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
    closing: 'CLOSING TIME!',
    moodZero: "EVERYONE'S\nGONE HOME",
    endClosing: 'MADE IT TO\nCLOSING TIME!',
    endMood: 'EVERYONE WENT\nHOME AT {time}',
    endAfter: 'After a {result}',
    endKitty: 'Kitty spent',
    endRounds: 'Rounds',
    endMissed: 'Coins missed',
    endAlso: 'ALSO',
    devLine: 'The developer never left his laptop.',
    share: 'SHARE',
    copied: 'Copied!',
    shareFail: "Couldn't share",
    shareTitle: 'Last Orders',
    shareClosing: 'I got the lads to closing time!',
    shareMood: 'Everyone went home at {time}.',
    playAgain: 'AGAIN',
    soundOn: 'SND\nON',
    soundOff: 'SND\nOFF',
    dev: 'DEV',
    devLines: ['Nearly done, one more bug', 'Claude, fix the Rossi bug', "I'll be over in a minute",
      'It works on my machine', 'Just pushing to main', 'Two minutes, honest'],
  },
};
