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

  // Pub layout (logical px), "layout D". Seats are computed from the mate count, never hard-coded.
  // Top to bottom: top bar (kitty / pub name / clock), mood bar, bar + door strip, two rows of
  // tables, event-banner strip at the bottom. Change the strip by editing bar / door only.
  layout: {
    // kitty left, pub name (small) between it and the clock (name.x centre, wraps at name.wrap), clock right
    topBar: { h: 34, color: 0x0f3d1f, name: { x: 172, wrap: 128 } },
    moodBar: { y: 40, h: 14, pad: 6 }, // full width, just under the top bar
    // Bar and door stand on the floor: their bottom edge (y + h) is where the background's wall meets the floor.
    bar: { x: 0, y: 104, w: 84, h: 136, counterH: 76, highlight: { x: 2, y: 122, w: 80, h: 118 } }, // tap the bar = full round (shows "ROUND £x"); shelf of bottles above the counter; highlight = outline round the taps + counter
    door: { x: 272, y: 98, w: 67, h: 115, frame: 6 }, // Rossi peeks round it (outlined while he does)
    // Pulsing outline on things you can tap right now (the bar; the door while Rossi peeks).
    tapHighlight: { color: 0xffd27f, width: 2, radius: 4, alphaMin: 0.2, alphaMax: 0.9, periodSec: 1.4 },
    // Background art is zoomed/shifted so floorY (where the bar meets the floor in the 360x640 processed art)
    // lands on the bar's bottom edge (bar.y + bar.h). Re-measure floorY and bar/door if the background art changes.
    // paintedBar / paintedDoor: the art already shows them, so the game draws only their labels and tap areas
    // (move bar / door above to sit over the painted ones).
    backgroundArt: { floorY: 262, paintedBar: true, paintedDoor: true },
    // Rows of mates behind front-on tables. seat.y = the table's centre line. 4 mates -> 2+2.
    // Rows = min(maxRows, ceil(n / maxPerRow)), balanced (5 -> 3+2, 7 -> 4+3); bodies shrink to fit.
    tables: { rowY: [372, 558], maxPerRow: 2, maxRows: 2, edgePad: 12, h: 40, inset: 10 },
    // Body box (sprites are 128x128, drawn 1:1 at full size). bottom = body's bottom edge relative to
    // the table line (tables cover his waist). gap = min space between bodies in a row.
    mate: { w: 136, h: 152, bottom: -6, gap: 8, spriteScale: 1 },
    // art: with pint_empty.png the glass is drawn at this scale and the beer sits inside it (glass multiplied over it):
    //   beerW / beerH / beerBottom (from the glass centre, down) in logical px, measured from the 128px art.
    pint: { w: 24, h: 36, offsetY: -8, art: { scale: 0.28, beerW: 16, beerH: 23, beerBottom: 12 } }, // glass on the table in front of the mate (from the table line)
    happinessBar: { w: 48, h: 6, offsetY: 14 }, // on the table's front edge, under the pint
    bubble: { dy: 24, emptyDy: -14, wrap: 152, sec: 2.2 }, // bubble bottom = body top + dy (empty seat: seat centre + emptyDy)
    coin: { dx: -44, dy: 30, size: 30, tap: 64 }, // chip-in coin: from the body's top centre (top-left, clear of bubbles and Cameron's "!")
    banner: { x: 180, y: 598 }, // event banners ("HIBS FANS IN"): the strip under the tables
    eventTicker: { x: 180, y: 630 }, // "HIBS FANS IN 18s" under the banner
    // Developer cameo (src/dev.js): hidden for now. Set show: true to put him back at the end of the bar.
    dev: { show: false, x: 40, y: 236, w: 52, h: 52, tap: 72, glowColor: 0x9fd8ff, bubbleWrap: 170 },
  },

  round: {
    durationSec: 60, // default real seconds per pub (a pub's own durationSec wins)
    // The clock runs over the whole crawl: 5:00pm at the start of pub 1 to 1:00am at the end of
    // the last pub (12 pubs -> 40 game-minutes each).
    clockStartMin: 17 * 60, // 5:00pm
    clockEndMin: 25 * 60, // 1:00am closing (minutes since midnight of day 1)
  },

  // The crawl: pubs in CONFIG.pubs order, a walk between each. Saved to localStorage after every pub.
  crawl: {
    storageKey: 'lastOrders.crawl',
    freshAirMood: 8, // group mood top-up on the walk between pubs
    walkSobers: 1.2, // pints knocked off everyone's sick risk on the walk
    tallyMax: 4, // notable lines in the walk's "last pub" tally (e.g. "Nick: Washes +2")
    tallySkip: ['pints', 'rescues', 'pubsThere'], // stat keys never listed as tally lines
    walk: {
      tapDelaySec: 0.8, // tap lock so a late tap from the pub doesn't skip the card
      streetY: 318, // pavement line the mates walk on (code-drawn street)
      artStreetY: 335, // same, with street_walk.png: mates' bottom edge sits on the snowy wall top (y 341 in the art)
      mateScale: 0.5, // mate sprites on the street
      speed: 26, // px per second, left to right, wrapping
      gap: 72, // between walking mates
      snow: 70, // falling flakes
      sky: 0x0d1630,
      ground: 0xdfe7f0,
      buildings: [0x2a2438, 0x332a3f, 0x241f30],
      window: 0xffd27f,
    },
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
  // When a mate has idle art but not this state's art, the idle sprite is shown with this tint.
  spriteFallbackTints: {
    stinky: 0xc8e070, // yellowy-green
    angry: 0xff8a8a, // red-faced
    jacket: 0xc8c8e8, // cold blue, coat on
    green: 0x9fe07a,
    sick: 0x9fe07a,
  },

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
  // Starts below 1 so pub 1's opening is gentle.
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

  // One-time intro, on pubs with `tutorial: true` (pub 1). Plays when the round starts unless this
  // device has seen it (localStorage `storageKey`); the title screen's HOW TO PLAY clears the flag.
  // The game is paused while it shows. Each step highlights a target:
  //   target: 'pint' | 'coin' | 'body' (a mate: `mate` id, else the first one here) | 'bar' | 'door'
  //   demo:   passed to mate.introDemo(demo, on) to fake the look for the step ('empty', 'green',
  //           'self' = the mate module's own thing, e.g. Nick's stink, Rossi's head round the door)
  tutorial: {
    storageKey: 'lastOrders.introSeen',
    counter: '{i} OF {n}',
    next: 'TAP TO GO ON',
    last: "TAP TO START. GOOD LUCK",
    dim: 0.7, // screen dim behind the highlight
    pad: 8, // highlight margin round the target
    wrap: 260, // bubble text width
    steps: [
      { target: 'pint', mate: 'hammy', demo: 'empty', text: 'EMPTY PINT? TAP IT TO BUY HIM ANOTHER' },
      { target: 'bar', text: 'TAP THE BAR FOR A ROUND. CHEAPER, AND THE LADS LOVE IT' },
      { target: 'coin', mate: 'cameron', text: 'COIN OVER A HEID? TAP IT QUICK. TOPS UP THE KITTY' },
      { target: 'body', mate: 'nick', demo: 'self', text: 'UNCLE SMELLY. TAP HIM TO SEND HIM FOR A WASH' },
      { target: 'body', mate: 'cameron', demo: 'green', text: 'GONE GREEN? TAP HIM OUTSIDE FOR AIR. OR HE BOAKS' },
      { target: 'door', mate: 'rossi', demo: 'self', text: 'ROSSI PEEKS ROUND THE DOOR. TAP HIM BEFORE HE BOTTLES IT' },
    ],
  },

  // Random events (light touch). The gap between events is divided by state.difficulty, so they
  // come more often late on. None start in the last quietEndSec (the last orders bell has that).
  events: {
    enabled: true,
    firstAfterSec: 12, // into each pub, x mult('eventGap')
    gapMinSec: 24, // x mult('eventGap'), / difficulty
    gapMaxSec: 40,
    quietEndSec: 8,
    // Pick weight = weight x mult('weight_<id>') (pub rules can make one more likely).
    list: [
      {
        id: 'hibs_fans', weight: 1, durationSec: 15, sfx: 'creak',
        modifier: { fightChance: 2 }, // Cameron's fight meter rises twice as fast
        banner: 'HIBS FANS\nWALK IN!', ticker: 'HIBS FANS IN', tickerColor: '#7fe04a',
        say: ['Oh here we go', 'Dinnae look at them', 'Sit DOWN'],
      },
      {
        id: 'jukebox', weight: 1, durationSec: 8, sfx: 'coin',
        moodBoost: 8, // instant
        moodPerSec: 1.2, // extra while it plays
        banner: 'JUKEBOX\nBANGER!', ticker: 'TUUUNE', tickerColor: '#ffd27f',
        say: ['TUUUNE!', 'Oh I love this one', 'TURN IT UP'],
      },
    ],
    // Last orders bell: one final round from the bar for a big bonus. Rings only in a pub whose
    // rules set the 'lastOrdersBell' flag (The Nash), this many real seconds before it shuts.
    lastOrders: {
      secLeft: 22,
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
        linesDy: 20, // stink lines rise from this far below the top of his body box
      },
      text: {
        complain: ['Christ, Nick', 'Is that you, Nick?', 'Mingin', 'Gonnae no, Nick'],
        maxed: ['ABSOLUTE STATE OF HIM', 'THE HUM!'],
        maxedFloat: 'STINK OUT!',
        offToWash: ['Fine, FINE', 'Back in a sec', 'Wash? Me?'],
        back: ['Fresh as a daisy', 'Smell that', 'Clean as a whistle'],
        fresh: ["I'm fresh!", 'Lynx Africa, mate'],
        // Toilets condemned (the Tynie): tapping him gets one of these instead of a wash.
        noWash: ['Bogs are CONDEMNED', "I'm no going in THERE", 'Seen the Tynie bogs?', 'Worse than me in there'],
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
        firstMinSec: 10, // first wander in each pub
        firstMaxSec: 20,
        minSec: 16, // between wanders, / (difficulty x mult('wander'))
        maxSec: 28,
        walkSec: 1.2, // walk time each way
        spot: { x: 180, y: 166 }, // the strangers' table at the back wall, between bar and door (his body centre there)
        bodyScale: 0.55, // his body box shrinks to this at the strangers' table (same size as the strangers)
        strangers: { dx: 68, y: 170, w: 64, h: 64, color: 0x777777 },
        // Table in front of them (covers their waists): top edge at topY, front panel h tall, legs down to legY
        // (stops above the front row of mates).
        table: { topY: 190, w: 52, h: 14, legW: 6, legY: 216, color: 0x6b4226, edge: 0x3e2413 },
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
        bouncer: { w: 72, h: 96, color: 0x4a4a4a, standDx: 40 },
        barredSec: 25, // from this pub only: new pub, new bouncer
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
        icon: { dx: 42, dy: -8, w: 18, h: 24, color: 0xeeeeee }, // fag packet on the table (from the pint), count under it,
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
        peek: { w: 67, h: 115, dx: 0, tapW: 72, tapH: 115 }, // peek art includes its own door edge, so it fills the door
        catchMoodBonus: 15,
      },
      // On the crawl, at each new pub: if he's with you he may have slipped off on the walk (likelier
      // below highMood); if he isn't, he may text that he'll skip this one (no peeks this pub).
      crawl: { highMood: 60, leaveChance: 0.1, leaveChanceLowMood: 0.35, skipPubChance: 0.25 },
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
        statPubs: 'Pubs with us',
        slipped: ['Gone home. Night lads x', 'Slipped off. Early start', 'Got a taxi. Sorry lads'],
        nextOne: "I'll meet you at the next one",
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

  // Pub rules, composable (a pub lists 0-2 rule ids). Each rule can have:
  //   modifier: { <multKey>: x } pushed onto state.modifiers as `rule_<id>` (read via state.mult(key))
  //   flags:    [...] read via state.has(flag), for things that aren't a multiplier:
  //     noNames (name tags hidden), mirror (seats mirrored, bodies flipped), noWash (Nick can't
  //     wash), roundsOnly (no single pints), noPhones (Rossi's texts hidden), lastOrdersBell
  //   name (walk card + bottom ticker), card (walk card text), banner (flashed when the pub opens).
  rules: {
    jumpers: { name: 'CHRISTMAS JUMPERS', card: 'Jumpers on. No rule. Ease yourself in.', banner: 'CHRISTMAS\nJUMPERS ON!' },
    no_names: {
      name: 'NO FIRST NAMES', card: 'Name tags off. Know your mates by their faces.', banner: 'NO FIRST\nNAMES!',
      flags: ['noNames'],
    },
    wrong_hand: {
      name: 'WRONG HAND ONLY', card: 'Drink with your wrong hand. The whole table is back to front.', banner: 'WRONG HAND\nONLY!',
      flags: ['mirror'],
    },
    toilets_condemned: {
      name: 'TOILETS CONDEMNED', banner: 'THE TYNIE BOGS\nARE CONDEMNED!', flags: ['noWash'],
      card: "You've seen the news. Nobody's going in the Tynie bogs. Nick can't wash. Breathe through your mouth.",
    },
    hibs_in: {
      name: 'HIBS FANS IN', card: "Place is full of Hibs fans. Cameron's fuse is twice as short.", banner: 'HIBS FANS\nIN!',
      modifier: { fightChance: 2 },
    },
    rounds_only: {
      name: 'ROUNDS ONLY', card: 'No single pints. Rounds from the bar or nothing.', banner: 'ROUNDS\nONLY!',
      flags: ['roundsOnly'],
    },
    shots: { name: 'SHOTS', card: 'A shot with every drink. Double bevvy. Watch for green faces.', banner: 'SHOTS!', modifier: { bevvy: 2 } },
    no_phones: {
      name: 'NO PHONES', card: 'Phones away. No texts from Rossi. Watch that door.', banner: 'NO\nPHONES!',
      flags: ['noPhones'],
    },
    smoking_area: {
      name: 'SMOKING AREA', card: "Out the back. Hammy's fags last, but it's Baltic: mood drains faster.", banner: 'SMOKING\nAREA!',
      modifier: { cigBurn: 0, moodDrain: 1.5 },
    },
    karaoke: {
      name: 'KARAOKE', card: 'Bangers all night. Cameron keeps wandering off to grab the mic.', banner: 'KARAOKE!',
      modifier: { wander: 1.8, eventGap: 0.5, weight_jukebox: 4 },
    },
    fancy_round: { name: 'FANCY ROUND', card: 'Cocktails. Drinks cost double. Mind the kitty.', banner: 'FANCY\nROUND!', modifier: { drinkPrice: 2 } },
    last_orders: {
      name: 'LAST ORDERS', card: 'Everything maxed. When the bell goes, get the big round in.', banner: 'LAST PUB!\nEVERYTHING MAXED',
      flags: ['lastOrdersBell'],
      modifier: { drinkSpeed: 1.2, moodDrain: 1.2, stink: 1.3, fightChance: 1.4, wander: 1.3, cigBurn: 1.3, sickRisk: 1.2, eventGap: 0.7 },
    },
  },

  // Pubs are level objects, played in this order (the real route). rules: ids from CONFIG.rules.
  // Every pub uses the shared pub_background art, untinted (Rossi's door peek is cut from it).
  pubs: [
    { id: 'grays_mill', name: 'The Grays Mill', background: 'pub_background', rules: ['jumpers'], durationSec: 60, tutorial: true },
    { id: 'brass_monkey', name: 'The Brass Monkey', background: 'pub_background', rules: ['no_names'], durationSec: 60 },
    { id: 'statfords', name: 'Statfords Bar', background: 'pub_background', rules: ['wrong_hand'], durationSec: 60 },
    { id: 'tynecastle_arms', name: 'The Tynecastle Arms', background: 'pub_background', rules: ['toilets_condemned'], durationSec: 60 },
    { id: 'ardmillan', name: 'Ardmillan Hotel', background: 'pub_background', rules: ['hibs_in'], durationSec: 60 },
    { id: 'caley_sample_rooms', name: 'The Caley Sample Rooms', background: 'pub_background', rules: ['rounds_only'], durationSec: 60 },
    { id: 'athletic_arms', name: 'Athletic Arms', background: 'pub_background', rules: ['shots'], durationSec: 60 },
    { id: 'golden_rule', name: 'The Golden Rule', background: 'pub_background', rules: ['no_phones'], durationSec: 60 },
    { id: 'bensons', name: 'Bensons Bar', background: 'pub_background', rules: ['smoking_area'], durationSec: 60 },
    { id: 'dickens', name: 'Dickens Lounge', background: 'pub_background', rules: ['karaoke'], durationSec: 60 },
    { id: 'ventoux', name: 'The Ventoux', background: 'pub_background', rules: ['fancy_round'], durationSec: 60 },
    { id: 'nash', name: 'The Nash', background: 'pub_background', rules: ['last_orders'], durationSec: 60 },
  ],

  // Shared text. Keep it short and punchy.
  text: {
    title: 'LAST\nORDERS',
    subtitle: 'Keep the lads\nhappy till closing',
    start: 'START',
    muteOn: 'SOUND: OFF',
    muteOff: 'SOUND: ON',
    howToPlay: 'HOW TO PLAY',
    continueCrawl: 'CONTINUE: PUB {n}',
    roundsOnly: ['Rounds only, pal', 'Rules is rules. ROUND', 'Bar. Round. Now'],
    ruleTicker: 'RULE: {rules}',
    pubDone: 'DRINK UP!\nNEXT PUB',
    walkDone: 'PUB {n} DONE',
    walkPints: 'PINTS {pints}   SPENT {spent}',
    walkFresh: 'FRESH AIR: MOOD +{n}',
    walkNext: 'PUB {n} OF {total}   {time}',
    walkNoRules: 'No rule. Enjoy it.',
    walkKitty: 'KITTY {kitty}   MOOD {mood}',
    tapToGo: 'TAP TO GO IN',
    barHint: 'ROUND',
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
    endPubs: 'PUBS: {n}/{total}',
    endClosing: 'ALL {total} PUBS. LEGEND',
    endMood: "Everyone's gone home\nafter Pub {pub} ({time})",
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
    shareClosing: 'PUBS {n}/{total}. I got the lads round all {total} pubs!',
    shareMood: "PUBS {n}/{total}. Everyone's gone home after Pub {pub} ({name}).",
    playAgain: 'AGAIN',
    dev: 'DEV',
    devLines: ['Nearly done, one more bug', 'Claude, fix the Rossi bug', "I'll be over in a minute",
      'It works on my machine', 'Just pushing to main', 'Two minutes, honest'],
  },
};
