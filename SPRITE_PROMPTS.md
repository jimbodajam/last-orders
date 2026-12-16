# Sprite prompts: copy and paste

Each block is one full prompt. Save the result into `sprites_raw/` under the filename in the heading, then run `npm run sprites` (and restart `npm run dev` to see new files).

Tips:
- Make everything in **one Nano Banana chat** so the style matches.
- For a mate's extra states, attach his approved `_idle` sprite (in `public/sprites/`) as the reference.

## Status

| # | File | Status | Why it matters |
|---|------|--------|----------------|
| 1 | street_walk.png | optional | The walk between pubs (the game draws a street in code until then). |
| – | dev_laptop.png, pint_full.png, sheets | skip for now | Not shown in the game yet. |
| ✓ | pub_background (v2), stranger, bouncer, coin, cig_pack, pint_empty | done | |
| ✓ | nick_idle, nick_stinky, nick_clean, nick_green, nick_sick | done | |
| ✓ | cameron_idle, cameron_angry, cameron_green, cameron_sick | done | |
| ✓ | hammy_idle, hammy_green, hammy_sick | done | |
| ✓ | rossi_idle, rossi_jacket, rossi_door_scene (makes rossi_door_peek), rossi_green, rossi_sick | done | |

---

## Still needed

Only one, and it's optional:

### street_walk.png
The walk between pubs. Optional: the game already draws a decent street in code. The mates are chest-up sprites, so they walk along behind a low snowy wall halfway down the screen; the top and bottom of the screen get covered by the tally and the rule card. Attach the pub background as a style reference. Send it over and Claude will line the wall up with where the mates walk.
```text
16-bit pixel art background, portrait 9:16, same style as the reference image, snowy Edinburgh street at night near Tynecastle, front-on view. Top half: a row of sandstone tenements with warm lit windows, a couple of glowing street lamps, a small lit pub sign, snow on the roofs, falling snow. Exactly halfway down the image a low snow-topped stone wall runs straight across the full width; below the wall, a dark wet road with snow at the edges fills the bottom half. Nothing else in the bottom half. No people, no cars, no text, chunky outlines, limited palette
```


---

## Not used by the game yet (skip)

### dev_laptop.png
Replace the bracket with your own look. The dev cameo is hidden for now.
```text
16-bit pixel art sprite, 64x64, single character, man in his 30s, [YOUR LOOK: hair, facial hair, clothes], hunched alone over a glowing laptop, screen light on his face, a flat half-drunk pint beside him, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### pint_full.png
```text
16-bit pixel art sprite, 64x64, single full pint glass of lager with a white head, no character, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### Sheets (animation, later)

Attach the mate's approved `_idle` sprite as the reference.

#### Rossi turnaround
```text
16-bit pixel art character turnaround sheet of the same character as the reference image, 1 row of 4 equal square cells: front view, 3/4 view facing right, side view facing right, back view. Standing, full body. Tall lanky Scottish man in his 30s wearing a maroon football scarf, thick dark brown hair swept over to one side, clean-shaven, light blue pinstripe banker's shirt with a dark tie under an eccentric brown tweed blazer. Keep the face, hair, outfit and colours identical to the reference. Same scale in every cell, feet on the same baseline, wide empty margin around each pose, no borders, no labels, no text, hard pixel edges, no anti-aliasing, limited palette, flat solid magenta #FF00FF background
```

#### Rossi walking to the door
```text
16-bit pixel art sprite sheet, 4-frame side-view walk cycle of the same character as the reference image, walking to the right wearing a long dark overcoat over his tweed blazer, phone in hand, maroon football scarf, thick dark brown hair swept over to one side. 1 row of 4 equal square cells, one frame per cell: contact, down, passing, up. Same scale in every cell, feet on the same baseline, wide empty margin around each pose, no borders, no labels, no text, hard pixel edges, no anti-aliasing, limited palette, flat solid magenta #FF00FF background
```

---

## Done (here in case you want to redo one)

### pub_background.png (v2: bar and door painted in)
In use. If you regenerate it, tell Claude so the bar/door tap areas and floor line in CONFIG.layout get re-measured.
```text
16-bit pixel art background, portrait 9:16, cosy traditional Scottish pub interior at Christmas, same style as the reference image, front-on view. The back wall fills only the top third of the image and the wooden floorboards fill the bottom two thirds, with the line where the wall meets the floor at one third of the way down. Back wall: dark wood panelling, tinsel and warm fairy lights, a few framed football photos, a fireplace with stockings in the centre. On the left quarter, against the back wall: a wooden bar counter with three beer taps on top and a shelf of bottles on the wall behind it, standing on the floor. On the right quarter, in the back wall: an open pub entrance doorway with a wooden frame and a door ajar, a glimpse of the snowy night street outside and a small lit exit sign above it, its threshold on the floor. Keep the area in front of the fireplace and all the floorboards empty and uncluttered. No tables, no chairs, no Christmas tree, no people, no text, chunky outlines, limited palette
```

### Nick
### nick_idle.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, Scottish man in his 30s wearing a maroon football scarf, short ginger hair swept up into a little quiff with short sides, freckles, clean-shaven, big friendly smile, tan button-up overshirt over a white T-shirt, smartwatch, relaxed, smiling, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### nick_stinky.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, Scottish man in his 30s wearing a maroon football scarf, short ginger hair swept up into a little quiff with short sides, freckles, clean-shaven, tan button-up overshirt over a white T-shirt, smartwatch, with big green wavy stink lines coming off him and a couple of flies buzzing round, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### nick_green.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, Scottish man in his 30s wearing a maroon football scarf, short ginger hair swept up into a little quiff with short sides, freckles, clean-shaven, tan button-up overshirt over a white T-shirt, smartwatch, face turned green, sweating, swaying, hand over his mouth, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### nick_sick.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, Scottish man in his 30s wearing a maroon football scarf, short ginger hair swept up into a little quiff with short sides, freckles, clean-shaven, tan button-up overshirt over a white T-shirt, smartwatch, slumped, sick splattered down his front, looking sorry for himself, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### Cameron
### cameron_idle.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, short stocky Scottish man in his 30s wearing a maroon football scarf, short dark brown hair, brown moustache and chin stubble, navy and mustard-yellow horizontal striped top, relaxed, cheeky open-mouthed chatty grin, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### cameron_angry.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, short stocky Scottish man in his 30s wearing a maroon football scarf, short dark brown hair, brown moustache and chin stubble, navy and mustard-yellow horizontal striped top, standing up, red-faced, fists raised, shouting, ready for a scrap, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### cameron_green.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, short stocky Scottish man in his 30s wearing a maroon football scarf, short dark brown hair, brown moustache and chin stubble, navy and mustard-yellow horizontal striped top, face turned green, sweating, swaying, hand over his mouth, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### cameron_sick.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, short stocky Scottish man in his 30s wearing a maroon football scarf, short dark brown hair, brown moustache and chin stubble, navy and mustard-yellow horizontal striped top, slumped, sick splattered down his front, looking sorry for himself, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### Hammy
### hammy_idle.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, big broad Scottish man in his 30s wearing a maroon football scarf, shaved bald head, short ginger-brown beard, round cheerful face, navy polo shirt with a small white dot pattern and gold-tipped collar, relaxed, cigarette tucked behind his ear, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### hammy_green.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, big broad Scottish man in his 30s wearing a maroon football scarf, shaved bald head, short ginger-brown beard, navy polo shirt with a small white dot pattern and gold-tipped collar, face turned green, sweating, swaying, hand over his mouth, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### hammy_sick.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, big broad Scottish man in his 30s wearing a maroon football scarf, shaved bald head, short ginger-brown beard, navy polo shirt with a small white dot pattern and gold-tipped collar, slumped, sick splattered down his front, looking sorry for himself, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### Rossi
### rossi_idle.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, tall lanky Scottish man in his 30s wearing a maroon football scarf, thick dark brown hair swept over to one side, clean-shaven, smug half-smile, light blue pinstripe banker's shirt with a dark tie under an eccentric brown tweed blazer, sitting down, looking at his phone, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### rossi_jacket.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, tall lanky Scottish man in his 30s wearing a maroon football scarf, thick dark brown hair swept over to one side, clean-shaven, light blue pinstripe banker's shirt with a dark tie under an eccentric brown tweed blazer, standing up, halfway into a long dark overcoat over his tweed blazer, phone in hand, sheepish look, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### rossi_door_scene.jpg (Rossi peeking round the painted doorway)
Attach **two images**: the current pub background (`sprites_raw/pub_background.jpg`) and Rossi's full-size idle (`sprites_raw/rossi_idle.jpeg`). Save the result as `sprites_raw/scenes/rossi_door_scene.jpg`: `npm run sprites` keeps only what changed inside the door box and writes `rossi_door_peek.png`. If the background is ever regenerated, redo this edit from the new one.
```text
Edit the first image (the pub interior). Keep everything exactly the same: same framing, same size, same pixel art style, same colours, nothing moved. The only change: add the man from the second image peeking into the pub round the left edge of the open entrance doorway on the right of the room. Only his head, one shoulder and one hand gripping the door frame are visible, leaning in from outside, cheeky grin, maroon football scarf, brown tweed blazer, thick dark brown hair swept to one side, snow on his shoulders. He stays inside the doorway opening and is the same scale as a person standing in that doorway. Do not add anything else, no text
```

### rossi_green.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, tall lanky Scottish man in his 30s wearing a maroon football scarf, thick dark brown hair swept over to one side, clean-shaven, light blue pinstripe banker's shirt with a dark tie under an eccentric brown tweed blazer, face turned green, sweating, swaying, hand over his mouth, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### Props and extras

### stranger.png
Shown small (40x60) at the back table, so keep it simple and bold.
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, random Scottish pub punter in his 30s wearing a green and white Hibs football scarf, smug grin, plain dark jacket, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### bouncer.png
```text
16-bit pixel art sprite, 64x64, single character, front-facing, huge bald bouncer in a black bomber jacket and earpiece, arms crossed, stern, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### nick_clean.png
Attach `nick_idle` as the reference.
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, Scottish man in his 30s wearing a maroon football scarf, short ginger hair swept up into a little quiff with short sides, freckles, clean-shaven, tan button-up overshirt over a white T-shirt, smartwatch, freshly washed, damp hair, sparkles and a little shine around him, looking pleased, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### rossi_sick.png
Attach `rossi_idle` as the reference.
```text
16-bit pixel art sprite, 64x64, single character, front-facing, upper body from the chest up, seated, arms resting low, tall lanky Scottish man in his 30s wearing a maroon football scarf, thick dark brown hair swept over to one side, clean-shaven, light blue pinstripe banker's shirt with a dark tie under an eccentric brown tweed blazer, slumped, sick splattered down his front, looking sorry for himself, no table, no drink, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### coin.png
```text
16-bit pixel art sprite, 64x64, single gold pound coin with a little shine, no character, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### cig_pack.png
```text
16-bit pixel art sprite, 64x64, single packet of cigarettes, no character, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```

### pint_empty.png
The game draws the beer over this glass, so keep it a clear, see-through empty glass.
```text
16-bit pixel art sprite, 64x64, single clear empty pint glass, see-through, no beer, no foam, no character, chunky outlines, limited palette, flat solid magenta #FF00FF background, no text, consistent style with previous sprites
```
