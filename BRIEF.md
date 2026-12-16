# Brief: "Last Orders" (working title): a mobile browser game for the lads

## What this is
A small, silly, tap-based management game for a Christmas night out on **27 December 2026**, after Hearts v Hibs. The group opens one shared link on their phones in the pub. You play the friend keeping the group together until closing time: keep the pints full, keep Nick clean, stop Cameron fighting, keep Hammy in cigs (and stop him being sick), and somehow get Rossi to turn up and stay.

It's a throwaway joke game. Make it fun, readable when tipsy, and done quickly. Don't over-engineer it.

## Hard requirements
- **Runs in a phone browser from a single URL.** Portrait layout (9:16), touch controls, no install, no login.
- **Static site only.** No backend. Deploy to GitHub Pages (or Netlify). Include deploy instructions.
- **Stack:** Phaser 3 + Vite, plain JavaScript. Use another stack only if you have a clear reason.
- **Big tap targets** (minimum about 60px). Players will be drunk with greasy thumbs. No precise drags, and no tiny buttons.
- **One round lasts about 5–6 minutes.**
- **All tuning numbers go in one `config.js`** (decay rates, timers, costs, difficulty ramp) so they can be tweaked without touching game logic.
- **Placeholder art first.** Use coloured blocks with name labels so the game is playable before any sprites exist. Real sprites get dropped into `/public/sprites/` later (see Art below).

## Scope: MVP = one pub
**The MVP is a single pub level**, played as one self-contained round of about 5 minutes (5:00pm to closing). Get that fun first. The 12-pub crawl below is **phase 2**. Don't build it yet, but structure the code so a "pub" is a level object (name, background, rules, duration) and the MVP is simply a crawl of length 1.

## Phase 2: the 12 Pubs of Christmas
The night is a **pub crawl of 12 pubs**. Each pub is a short level with its own **rule** that changes the gameplay, like the real 12 Pubs of Christmas rules.

- **The scene:** one pub table, seen front-on in pixel art. The mates sit around it, with the bar on one side and the door on the other. Each mate has a pint glass that visibly drains. Each pub has a different background and a different name on a sign at the top.
- **Pub length:** each pub lasts about **75 real seconds**, and **ends when everyone has finished their drinks and the timer runs out**. A full crawl takes roughly 15 minutes.
- **The game clock** runs from **5:00pm to 1:00am** across the crawl, about 40 in-game minutes per pub. Difficulty rises with each pub: things drain faster and events happen more often.
- **Between pubs** there's a short "walking to the next pub" transition. It shows the mates trudging along a pixel street in the snow, the next pub's name and its rule card (for example "PUB 5: THE ROYAL OAK. Rule: no toilets"), and a quick tally of how the last pub went.
- **What carries over between pubs:** the kitty, everyone's bevvy level, Nick's stink, Hammy's cigs, whether Rossi is with you, and Group Mood (partly topped up by the fresh air, a small bonus).
- **Group Mood** is the bar at the top. Every problem you neglect drains it. If it reaches zero, the crawl ends: "Everyone's gone home after Pub X."
- **To win**, finish all 12 pubs. Your score is how many pubs you got through plus the stats.
- **Save progress after each pub** in localStorage, so a crawl can be resumed if the phone locks or someone gets a call. Add a "Continue crawl" button on the title screen.

### Pub rules (one per pub, defined in `config.js`)
Each rule is a modifier on the normal game. Suggested set, in order:

| # | Pub | Rule | Effect in game |
|---|-----|------|----------------|
| 1 | The Grays Mill | Christmas jumpers on | No modifier. This is the tutorial pub, so show short tap hints. |
| 2 | The Brass Monkey | No toilets | You can't send Nick to wash, so his stink builds unchecked. |
| 3 | Statfords Bar | Wrong hand only | The table layout is mirrored left to right. |
| 4 | The Tynecastle Arms | No first names | The name labels are hidden, so players have to know the mates by sight. |
| 5 | Ardmillan Hotel | Hibs fans in | A group of Hibs fans is in the pub, so Cameron's fight meter rises twice as fast. |
| 6 | The Caley Sample Rooms | Rounds only | You can't buy single pints, only full rounds from the bar. |
| 7 | Athletic Arms | Shots | Every drink counts as double bevvy, which is dangerous for Hammy. |
| 8 | The Golden Rule | No phones | Rossi's texts don't show, so you only find out about him from the door peeks. |
| 9 | Bensons Bar | Smoking area | Hammy's cigs don't run down, but mood drains faster from the cold. |
| 10 | Dickens Lounge | Karaoke | Jukebox boosts happen often, but Cameron wanders off more. |
| 11 | The Ventoux | Fancy round | Drinks cost double, putting pressure on the kitty. |
| 12 | The Nash | Last orders | Everything is maxed out, and the last-orders bell gives one final big-bonus round. |

This is the real crawl route, in order. Keep the pub names, backgrounds and rules data-driven in `config.js` so they're easy to reorder or reassign. Rules should be composable, so a pub can have zero, one or two rules.

### Pizza stop: Pizzeria 1926 (phase 2, optional)
This is a food break that sits between two pubs. Its position goes in `config.js` (default: after pub 6, halfway through). It's a short non-pub scene, not a full level:
- **Costs a chunk of the kitty.** The player can choose to **skip it** and keep the money.
- **Soaks up the bevvy:** everyone's bevvy level goes down a good amount, and Hammy's sick risk resets.
- **Mood boost** for the whole group.
- **Pick one topping as a buff** for the next few pubs:
  - **Margherita:** pints drain slower for the next 2 pubs.
  - **Pepperoni:** Cameron's fight meter is calmer for the next 2 pubs, because he's too full to fight.
  - **Garlic bread:** a big mood boost, but Nick's stink rises twice as fast for the next 2 pubs.
- **Rossi bonus:** if Rossi isn't with you, there's a good chance he turns up for the pizza, because he'd never miss free food.
- Sprite: `pizzeria_1926.png` (portrait background), plus a pizza box icon.

### Rossi on a crawl
Rossi fits the crawl format. At the start of each pub he may text "I'll meet you at the next one." If you've caught him, he can still slip off during the walk between pubs. There's a random chance he's "gone home" at the start of the next pub unless mood is high.

## Pre-game: the result
Before the game starts, a screen asks **"How did the game go?"** with three options: Hearts win / Draw / Hibs win. It sets the night's starting conditions:
- **Hearts win:** mood starts high and decays slowly. Hibs fans in the pub are sore, so Cameron's fight chance goes up a bit.
- **Draw:** normal settings.
- **Hibs win:** mood starts low and everyone drinks faster to drown their sorrows. Cameron's fight chance goes up a lot.

## The pints & the kitty
- Each mate's pint drains over time. When it's empty his happiness drops and a speech bubble appears ("Is it no your round?").
- **Tap an empty pint** to buy that person one drink from the **kitty**.
- **Tap the bar** to buy a **full round** for everyone. It costs more, but there's a small discount and a mood bonus.
- **The kitty** starts with a set amount (for example £60). Every so often a mate **chips in**: a coin or note pops up above someone's head, and you tap it to add money to the kitty. If you miss it, it's gone.
- If the kitty runs out, you can't buy drinks and mood falls fast. That tension is the point.
- Every pint drunk adds to that mate's **bevvy level**, which feeds Hammy's sick mechanic and the end-of-night stats.

## The characters

### Nick: the stink
- Has a **stink meter** that rises steadily and faster as the night goes on. Draw green stink lines that get bigger as it rises.
- At high stink, the mates next to him lose happiness ("Christ, Nick").
- **Tap Nick** to send him for a wash. He disappears to the toilets for a few seconds, which also means his pint isn't being drunk, then comes back with a sparkle and the stink reset.
- If his stink maxes out, people at nearby tables move away and there's a big mood penalty.

### Cameron: the wanderer
- Every so often Cameron **gets up and wanders** to another table in the pub to chat to strangers.
- The longer he's away, the higher his **fight meter** rises, shown as a "!" above his head going from yellow to orange to red.
- **Tap Cameron** to drag him back to the table.
- If the meter maxes out, a **fight** breaks out: a cartoon dust-cloud scrap and a bouncer appears. Big mood hit, and Cameron is **barred for a period** (out of the game for about 60 seconds, then he sheepishly comes back).
- The football result changes how quickly fights happen (see above).

### Hammy: cigs & sickness
- Has a **cig count** shown as a small packet icon that goes down over time.
- When it hits zero he gets agitated. Tap him to send him **to the shop**. He's gone for a few seconds and returns with a fresh packet.
- He also has a **sick risk** tied to his bevvy level. Once it gets high he starts going green and wobbling.
- **Tap the water glass** that appears next to him to sober him up a bit.
- If he goes too far, he is **sick on himself**. Show a comedy splat. There's a mood penalty and he's useless for a while.
- This creates a trade-off: buying rounds keeps everyone happy but pushes Hammy towards disaster.

### Rossi: the flake
- Rossi **isn't there at the start.** His seat is empty, with a phone notification bubble: "Aye I'll be there in 20."
- At random times he **pokes his head round the pub door** for about 1.5 seconds. **Tap him** to grab him and bring him in. If you miss him, another fake text pops up ("Just leaving now 👍", "Bus was full", "Something's come up").
- The pop-ups get rarer and shorter as the night goes on.
- Once he's in, he gives a big mood bonus and counts as a "Rossi Captured" stat.
- But every so often he **stands up and puts his jacket on**. You have to tap him within a short window to sit him back down. If you miss, he leaves ("Early start the morra") and you're back to catching him at the door.
- If Rossi never turns up all night, that gets its own end-screen award.

## Random events (light touch, optional if time is short)
- **Hibs fans walk in:** Cameron's fight meter rises faster for a while.
- **Jukebox banger:** everyone's mood gets a short boost.
- **Last orders bell at 12:45am:** one final chance to buy a round for a big bonus.

## End-of-night screen
- Show the stats: **pubs completed out of 12** (the headline number), how many pubs Rossi was there for, pints drunk per person, kitty spent, times Nick was washed, fights, times Hammy was sick, and Rossi captured (or not).
- Give a **banter title** based on how the night went, for example:
  - "Designated Babysitter" for a clean win
  - "Rossi Whisperer" if Rossi was there at closing
  - "Fight Club Promoter" for 2+ fights
  - "The Splash Zone" if Hammy was sick 2+ times
  - "Nick's Personal Valet" for 5+ washes
  - "Rossi: No Show" if he never appeared
- Add a **"Share score"** button that uses the Web Share API, falling back to copying text, so people can post their result in the group chat. Then a **Play again** button.

## Art
Pixel art, generated separately in **Nano Banana**. The build must work with placeholders and pick up real sprites automatically when the files exist.

**Sprite specs**
- Each character is a 64×64 sprite (can be scaled up crisply with `pixelArt: true`).
- Nano Banana won't give transparent backgrounds reliably, so assume sprites come on a **flat magenta (#FF00FF) background**. Include a small Node script (`npm run sprites`) that strips the magenta to transparency and downscales or snaps images to 64×64.
- Needed files (in `/public/sprites/`):
  - `nick_idle.png`, `nick_stinky.png`, `nick_clean.png`
  - `cameron_idle.png`, `cameron_angry.png`
  - `hammy_idle.png`, `hammy_green.png`, `hammy_sick.png`
  - `rossi_idle.png`, `rossi_jacket.png`, `rossi_door_peek.png`
  - `bouncer.png`, `pint_full.png`, `pint_empty.png`, `water.png`, `cig_pack.png`, `coin.png`
  - `pub_background.png` (portrait, 360×640): a cosy Scottish pub at Christmas with tinsel, a bar on one side and a door on the other. This is the default for every pub.
  - Optional per-pub backgrounds: `pub_01.png` to `pub_12.png`. Use one if it exists, otherwise fall back to the default. Tint the default differently per pub so the levels still feel distinct without custom art.
  - `street_walk.png`: a snowy Edinburgh street at night, for the transition between pubs.
- Characters are told apart mainly by **name labels and one distinguishing feature each**. The user will provide descriptions or photos to guide the generation.

**Suggested Nano Banana prompt template** (put this in the README):
> 16-bit pixel art sprite, 64x64, single character, front-facing, seated at a pub table, Scottish man in his 30s wearing a maroon football scarf, [DESCRIPTION / STATE e.g. "with green stink lines coming off him"], chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites

Generate all characters in one session so the style matches.

## Sound (nice to have)
Tiny chiptune SFX made in code (for example jsfxr): a pour sound, a cash register, a splash, a fight "pow", and a door creak for Rossi. No music needed. Add a mute toggle, because it'll be played in a loud pub anyway.

## Build order
1. Scaffold Phaser + Vite. Portrait canvas with placeholder table and four seats, and the game clock running.
2. Pints, kitty, chip-in coins and Group Mood. **This should be playable at this point.**
3. Nick, then Hammy, then Cameron, then Rossi, each with their own meter and tap behaviour.
**MVP (one pub):**
1. Scaffold Phaser + Vite. Portrait canvas with placeholder table and four seats, and the game clock running.
2. Pints, kitty, chip-in coins and Group Mood. **This should be playable at this point.**
3. Nick, then Hammy, then Cameron, then Rossi, each with their own meter and tap behaviour.
4. Football-result screen and the difficulty ramp across the evening.
5. End screen, banter titles, share button.
6. Sprite loading with placeholder fallback, plus the magenta-strip script.
7. SFX, random events, developer cameo and polish.
8. Deploy to GitHub Pages and give me the URL steps.

**Phase 2 (after the MVP is fun):**
9. The 12-pub crawl: pub transitions, carry-over state, save/resume, and real pub names from the user.
10. The pub rules, one at a time. Each one should be a small modifier, not special-case code scattered around.
11. The extra mates: Simon, Iain and Paddy.
12. The Pizzeria 1926 pizza stop.

## Tone
Affectionate slagging between mates. Fun, not mean-spirited. Keep the text short and punchy, with Scottish phrasing where it fits ("Whose round is it?", "Gonnae no", "Absolute state of him"). Use a pixel font with large text.

## Character names
Nick, Cameron, Hammy and Rossi for the MVP. Put names in `config.js` so they can be changed.

## Build for more mates later (important for architecture)
After the MVP, three more mates will be added: **Simon, Iain and Paddy**, each with their own mechanic (to be decided). Don't build them now, but structure the code so adding a mate is cheap:
- Write each mate as **his own module** (for example `src/mates/nick.js`) on top of a shared base. The base handles the pint, happiness, seat, sprite and tap handling. Each module adds only its own meter and tap behaviour.
- Register the mates in a list in `config.js`. Adding a mate should mean writing one new module and adding one entry to the list. The game loop, HUD and end screen shouldn't need changes.
- **Seat layout should cope with 4–7 mates.** In portrait, plan for a second table or a long table that spans the screen. Don't hard-code four seats.
- End-screen stats and banter titles should also be **registered per mate**, so each new character brings his own.

## The developer cameo (cheap, include in MVP if time allows)
In the corner of the pub, the user (the person who made the game) sits alone on a laptop the whole night, coding this game. It's an inside joke.
- He's a static or lightly animated sprite (typing, with the screen glow flickering) that is **not part of the group** and has no meters.
- Tapping him shows a random speech bubble, for example "Nearly done, one more bug", "Claude, fix the Rossi bug", "I'll be over in a minute", "It works on my machine".
- Optional end-screen line: "The developer never left his laptop."
- Sprite: `dev_laptop.png` (64×64, hunched over a glowing laptop with a pint going flat beside him).
