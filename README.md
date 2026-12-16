# Last Orders

A daft tap-based pub management game for the Hearts v Hibs Christmas night out (27 Dec 2026).
Keep the pints full, keep Nick clean, stop Cameron fighting, keep Hammy in cigs, and get Rossi
to turn up. Phaser 3 + Vite, plain JavaScript, static site. See `BRIEF.md` for the full design.

## Run it

Needs Node 20+.

```powershell
npm install
```

```powershell
npm run dev
```

Opens on http://localhost:5173. Other commands: `npm run build` (output in `dist/`),
`npm run preview` (serve the build), `npm run sprites` (see below).

### Test on your phone

`npm run dev` already listens on your network (`--host`). With the phone on the **same Wi-Fi**
as the PC:

1. Look at the terminal: Vite prints a `Network:` line such as `http://192.168.1.23:5173/`.
2. Open that address in the phone's browser. Changes reload live.
3. If it won't load, Windows Firewall is probably blocking Node: allow "Node.js" on private
   networks when Windows asks (or in *Windows Defender Firewall → Allow an app*), and make sure
   the Wi-Fi is set to a *Private* network.

Tuning numbers (timers, decay rates, prices, mate text) all live in `src/config.js`.

## Sprites

The game runs fine with **no art at all**: every object is drawn as a coloured block with a name
label. Real sprites are picked up automatically when a PNG with the right name exists in
`public/sprites/`. Restart `npm run dev` after adding new files (the list of sprites is worked out
when the dev server starts or the site is built).

### Needed files

All characters and props are 64×64; backgrounds are 360×640 (portrait).

| File | What |
|------|------|
| `nick_idle.png` | Nick, normal |
| `nick_stinky.png` | Nick with green stink lines |
| `nick_clean.png` | Nick fresh from a wash, sparkling |
| `cameron_idle.png` | Cameron, normal |
| `cameron_angry.png` | Cameron raging, fists up |
| `hammy_idle.png` | Hammy, normal |
| `hammy_green.png` | Hammy going green and wobbly |
| `hammy_sick.png` | Hammy after being sick on himself |
| `rossi_idle.png` | Rossi, sitting down |
| `rossi_jacket.png` | Rossi standing, putting his jacket on |
| `rossi_door_peek.png` | Rossi's head poking round the pub door |
| `bouncer.png` | The bouncer |
| `dev_laptop.png` | The developer, hunched over a glowing laptop, flat pint beside him |
| `pint_full.png` | Full pint |
| `pint_empty.png` | Empty pint glass |
| `cig_pack.png` | Packet of cigs |
| `coin.png` | Coin / note for the chip-in |
| `pub_background.png` | **Background, 360×640.** Cosy Scottish pub at Christmas, tinsel, bar on one side, door on the other. Default for every pub. |
| `pub_01.png` … `pub_12.png` | *Optional* per-pub backgrounds (phase 2). Without them, `pub_background.png` is tinted differently per pub. |
| `street_walk.png` | *Phase 2.* Background: snowy Edinburgh street at night |
| `pizzeria_1926.png` | *Phase 2.* Background: Pizzeria 1926 |
| `pizza_box.png` | *Phase 2.* Pizza box icon |

### Workflow

1. Generate the image in Nano Banana (prompt below) on a **flat magenta #FF00FF background**.
2. Save it into `sprites_raw/` (in the project root; it's gitignored) **named exactly as in the
   table**, e.g. `sprites_raw/nick_stinky.png`. PNG, JPG or WebP all fine.
3. Run:

   ```powershell
   npm run sprites
   ```

   For characters and props it removes the magenta (including slightly-off magenta and the
   pinkish edge pixels), trims the empty space, shrinks to fit 64×64 (keeping the shape, centred)
   with hard pixel edges. Backgrounds (`pub_background`, `pub_NN`, `street_walk`,
   `pizzeria_1926`) are cropped to fill 360×640 instead, with no magenta removal. Results go to
   `public/sprites/`, with one log line per file.
4. Restart `npm run dev` and check it in the game.

If bits of a character vanish (e.g. a purple jacket) lower the tolerance; if a pink halo is
left, raise it (default 110):

```powershell
npm run sprites -- --tol 80
```

Other options: `--in <folder>`, `--out <folder>`, `--size <px>`.

For code: draw things with `spriteOrPlaceholder()` and backgrounds with `pubBackground()` /
`backgroundOrPlaceholder()` from `src/sprites.js`; never add a sprite key directly.

### Nano Banana prompt

**Ready-to-paste full prompts for every file are in [SPRITE_PROMPTS.md](SPRITE_PROMPTS.md).**

Generate all the characters in **one session** so the style matches. Attach the mate's photo
(reference photos live in `public/images/`, which is never committed) and fill in `[DESCRIPTION]`.

Template:

> 16-bit pixel art sprite, 64x64, single character, front-facing, seated at a pub table, Scottish
> man in his 30s wearing a maroon football scarf, [DESCRIPTION], [STATE], chunky outlines, limited
> palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites

Descriptions (from the reference photos; paste one in place of `[DESCRIPTION]`):

- **Nick:** short ginger hair swept up into a little quiff with short sides, freckles, clean-shaven, big friendly smile, tan button-up overshirt over a white T-shirt, smartwatch
- **Cameron:** short and stocky, short dark brown hair, brown moustache and chin stubble, cheeky open-mouthed grin, navy and mustard-yellow horizontal striped top
- **Hammy:** big broad build, shaved bald head, short ginger-brown beard, round cheerful face, navy polo shirt with a small white dot pattern and gold-tipped collar
- **Rossi:** tall and lanky, thick dark brown hair swept over to one side, clean-shaven, smug half-smile, light blue pinstripe banker's shirt with a dark tie under an eccentric brown tweed blazer
- **Developer (you):** add your own, e.g. hair, facial hair, what you usually wear

State line per file (replaces `[STATE]`):

| File | State line |
|------|-----------|
| `nick_idle.png` | relaxed, holding a pint, smiling |
| `nick_stinky.png` | with big green wavy stink lines coming off him and a couple of flies buzzing round |
| `nick_clean.png` | freshly washed, damp hair, sparkles and a little shine around him, looking pleased |
| `cameron_idle.png` | relaxed, holding a pint, chatty grin |
| `cameron_angry.png` | standing up, red-faced, fists raised, shouting, ready for a scrap |
| `hammy_idle.png` | relaxed, holding a pint, cigarette tucked behind his ear |
| `hammy_green.png` | face turned green, sweating, swaying, hand over his mouth |
| `hammy_sick.png` | slumped, sick splattered down his front, looking sorry for himself |
| `rossi_idle.png` | sitting down, holding a pint, looking at his phone |
| `rossi_jacket.png` | standing up, halfway into a long dark overcoat over his tweed blazer, phone in hand, sheepish look |
| `rossi_door_peek.png` | only his head and one hand poking round the edge of a wooden pub door, cheeky grin |

Any mate can be sick now. Hammy's green and sick art is used if it exists. For the others you can
optionally add `<name>_green.png` and `<name>_sick.png` with the same state lines as Hammy's;
without them the game just tints the mate green.

Props and others use the same style but swap the character part of the template:

| File | Prompt subject |
|------|----------------|
| `bouncer.png` | huge bald bouncer in a black bomber jacket and earpiece, arms crossed, stern |
| `dev_laptop.png` | man in his 30s hunched alone over a glowing laptop, screen light on his face, a flat half-drunk pint beside him (use the developer's photo) |
| `pint_full.png` | single full pint glass of lager with a white head, no character |
| `pint_empty.png` | single empty pint glass with a bit of foam left, no character |
| `cig_pack.png` | single packet of cigarettes, no character |
| `coin.png` | single gold pound coin with a little shine, no character |
| `pizza_box.png` | single closed pizza box, no character |

Backgrounds: ask for **portrait 9:16, full scene, no magenta, no people, no text**:

- `pub_background.png`: cosy traditional Scottish pub interior at Christmas, tinsel and fairy
  lights, wooden bar on the left, front door on the right, empty table in the middle, front-on view
- `street_walk.png`: snowy Edinburgh street at night, tenements, street lamps, falling snow
- `pizzeria_1926.png`: small warm Italian pizzeria at night, pizza oven, checked tablecloths

### Multi-angle and animation sheets (future)

For later animation, such as Rossi walking to the door or Cameron wandering to another table, you can
get several angles or frames of one mate in a single image. The game doesn't slice sheets yet: the
`npm run sprites` script would need a small change to cut a grid into `rossi_walk_0.png`,
`rossi_walk_1.png` and so on.

What works, from community guides:

1. **Approve one idle sprite first** and attach it as the reference for every sheet. Say "keep the
   face, hair, outfit and colours identical to the reference".
2. **Name the layout and the cell count**, and say what goes in each cell: "1 row of 4 equal square
   cells", "2x2 grid".
3. **Lock the geometry**: same scale in every cell, feet on the same baseline, facing the same
   way, no panel borders, labels or text, and a wide empty magenta margin around each pose.
4. **Lock the pixels**: "hard pixel edges, no anti-aliasing, limited palette".
5. **Repeat the mate's key features** in every prompt (e.g. "tweed blazer, swept dark hair") so
   they don't drift.
6. **Expect clean-up.** Characters stay consistent, but spacing and foot height wobble, so frames
   need slicing into equal cells and lining up on the baseline. Short loops of 2 to 4 frames are
   the most reliable.

Turnaround (four angles):

> 16-bit pixel art character turnaround sheet of the same character as the reference image,
> 1 row of 4 equal square cells: front view, 3/4 view facing right, side view facing right, back
> view. Standing, full body. [DESCRIPTION]. Keep the face, hair, outfit and colours identical to
> the reference. Same scale in every cell, feet on the same baseline, wide empty margin around
> each pose, no borders, no labels, no text, hard pixel edges, no anti-aliasing, limited palette,
> flat solid magenta #FF00FF background

Walk cycle (e.g. Rossi heading for the door on the right):

> 16-bit pixel art sprite sheet, 4-frame side-view walk cycle of the same character as the
> reference image, walking to the right wearing his long coat over a tweed blazer, phone in hand.
> 1 row of 4 equal square cells, one frame per cell: contact, down, passing, up. Same scale in
> every cell, feet on the same baseline, wide empty margin around each pose, no borders, no
> labels, no text, hard pixel edges, no anti-aliasing, limited palette, flat solid magenta
> #FF00FF background

Sources: [designhero character sheets](https://blog.designhero.tv/character-sheet/),
[vidguy games guide](https://www.vidguy.ai/blog/nano-banana-3-prompting-guide-games),
[makepixel pixel art tests](https://makepixel.ai/guide/nano-banana-3-pixel-art-review/),
[geekvibesnation walk cycles](https://geekvibesnation.com/nano-banana-pro-sprite-sheets-make-the-walk-cycle-work),
[Rosebud sprite sheet guide](https://lab.rosebud.ai/blog/how-to-create-a-sprite-sheet-with-ai-using-google-gemini-and-nano-banana-easy-guide).

## Deploy

The game is live at **https://jimbodajam.github.io/last-orders/**. That's the link to send to
the group chat.

How it gets there:

1. Merge (or push) to `main`.
2. GitHub Actions runs `.github/workflows/deploy.yml`: `npm ci`, `npm run build`, then uploads
   `dist/` to GitHub Pages. Watch it under the repo's **Actions** tab; it takes a minute or two.
3. Reload the link on your phone. (If it looks stale, the phone has cached the old page: pull to
   refresh, or open it in a private tab.)

One-off setup (already done): in the repo's **Settings → Pages**, *Source* is set to
**GitHub Actions**. The build uses relative paths (`base: './'` in `vite.config.js`), so it
works under `/last-orders/` without any repo name hard-coded.

To check a production build locally before merging:

```powershell
npm run build
```

```powershell
npm run preview
```

`npm run preview` also listens on your network, so the phone steps in *Test on your phone* work
with the port it prints (usually 4173).
