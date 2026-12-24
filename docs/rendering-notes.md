# Rendering notes

How GitHub shows the profile's SVGs, as measured on 2026-12-19.

## Hero in WebKit

WebKit paints anything inside a `foreignObject` that gets its own render layer without the SVG's viewBox scale: `position: relative/absolute`, `opacity`, `transform` and their animations, and likely overflow clipping. Slides animated with opacity and `translateY` came out unscaled and shifted, and vanished at 390px.

The hero therefore stacks slides in one grid cell, switches them with `visibility` on a `steps()` timeline, fades the titles with `color` keyframes, fades the screenshots under a curtain and marks the current slide with one pip per project, filled by `background-color` and `border-color` keyframes on the same `steps()` timeline. `scripts/hero.test.ts` fails the build if any of the risky properties appear in the hero CSS.

## Reel screenshots

Each slide shows a 400x225 colour screenshot beside the project title, the same one in both themes. `npm run reel` crops `reel/<shot>.png` to fill twice that size in Chromium and writes one WebP per project to `reel.json`, which the Worker bundles. `npm run build` fails if a project's `shot` has no entry there.

The sources in `reel/` are captured by hand, because no project's landing URL gives a useful picture on its own:

- `duoprint`: a stand-in, the snapping demo on kridi.dev/shop. duoprint.design answers a headless browser with a Cloudflare challenge.
- `slopmachine`: `docs/itch/assets/screenshot-cards.png` from the game's repo. The itch.io page only shows a run button.
- `gym`: gym.kridi.dev as it loads, dark scheme.
- `tokens`: claude-tokens.pages.dev a few seconds after a key press.
- `bahn`: bahn.kridi.dev with `?from=08000207&to=08011160&months=12&threshold=20`.

On 2026-12-22, from a local Worker, the `<img>` elements with data URIs inside the `foreignObject` painted on all five slides in Chromium and WebKit at 846 and 390, light and dark, and on the first slide under reduced motion when WebKit opened the SVG directly. Not checked on the live profile yet. The hero response is 216 KB, about 182 KB of it screenshots.

The screenshots fade through the background colour: a `.curtain` div sits over them in the same grid cell and animates its `background-color` between the theme background and the same colour at zero alpha, once per slot, so the `visibility` switch happens while it is opaque. On 2026-12-22, from local SVG files, the curtain faded in Chromium and WebKit at 846 and 390, light and dark, and stayed clear under reduced motion when WebKit opened the SVG directly. An `opacity` animation on the images made them vanish in WebKit at 390, and `background-image` keyframes crossfaded in Chromium but cut in WebKit. Not checked on the live profile yet.

A one-bit dithered version in the theme colours (77 KB) was tried first and dropped: the projects were hard to recognise.

## Hero from the Worker

The Worker draws the hero at `/hero.svg` with the latest public push as its footer row, and carries the lag marker. The activity card and its `/card/activity.svg` route are gone. The Worker bundles `content.json` and `reel.json`, so a change to either reaches the hero only after a deploy. `preview.html` loads the hero from `wrangler dev` on port 8787.

On 2026-12-22, from a local Worker, the footer held a 46-character repo name beside "59 MINUTES AGO" in Chromium and WebKit at 846 and 390, light and dark. Not checked on the live profile yet.

## Light and dark

- Logged out, github.com/kridijaw follows the OS color scheme: the `<picture>` source switched with `prefers-color-scheme` in Chromium and WebKit (`npm run shots -- --url https://github.com/kridijaw`).
- Logged in with a GitHub theme that differs from the OS: not checked yet.

## Reduced motion

Playwright's `reducedMotion` emulation does not reach an SVG loaded through `<img>`, in either engine. Opened directly, the SVG stops animating as intended. Whether a real OS setting reaches the hero on GitHub is not checked yet.

## Mobile app

Not checked yet.

## Camo lag

GitHub serves README images through Camo. `scripts/camo-lag.ts` bumps a counter in the Worker and polls the hero's Camo URL until the change shows. Until 2026-12-22 it polled the activity card, which the runs below measured.

With `Cache-Control: no-cache` and an ETag, two runs on 2026-12-19 took 61.2 s and 55.1 s.

With `Cache-Control: max-age=0, no-cache, no-store, must-revalidate` and the same ETag, four runs on 2026-12-19 took 0.3 to 0.4 s. Camo passes that header on and answers `x-cache: MISS` with `age: 0`, so it no longer caches the SVGs at all.

## Card and pet on the profile

In the README since 2026-12-19: both render on github.com/kridijaw in Chromium and WebKit at 1280 and 390 (`npm run shots -- --url https://github.com/kridijaw`).

Both follow the color scheme like the hero: the README wraps each in a `<picture>` whose dark source is the plain URL and whose fallback `<img>` adds `?theme=light`. On 2026-12-19 the live profile showed the light cards in light mode and the dark ones in dark mode, in Chromium and WebKit at 1280 and 390.

Click test on 2026-12-19, when a GET on `/pet/feed` still fed the pet and answered 302 (see "Pet page" for what it does now): the pet's Camo URL went from "NEVER UPDATED" to "UPDATED 2026-12-19 14:24 UTC" on the first poll, about a second later, so the lag can be far below the minute measured above.

## Pet motion

One sprite pixel of the chick is 4 units, on the card and on the page.

- On the grid: every idle motion of the body, eyes, beak, feet, strand, wings and vein. It uses `step-end` timing, translations in multiples of 4px and drawn frames switched by `opacity`, never `rotate()` or `scale()`. The one exception is the mirror of the side view, a stepped `scaleX(-1)`. In the reactions `.tilt`, the pupils, the strand's bob, the folding wings, the mug and the drawn frames step the same way, and the shadow widens in one step when the chick falls asleep.
- Smooth: the pat, the squashes and the jump on `.hop` with its shadow, the strand whip and the wing flaps in reactions, the falling feed seeds, the vein's fade on a sleep tap, the marks set in the font (notes, Zs, hearts, snore letters) and the drool.

Each group in `chick()` has one job:

- `.hop`: one-shot moves of the whole body, plus the pat loop.
- `.breath`: idle breathing. The feet sit outside it and stay on the ground.
- `.tilt`: reactions.
- `.lean`: the mood's idle gesture (sway, nod, dip). Reactions pause `.lean` and `.breath` and never animate them.
- `.leap` around `.hop`, and `.duck` inside `.lean`: moved by the acts only, the whole chick and the body over its feet.

The card wraps the chick in more groups for the roam:

- `.roam`: the chick's place on the card.
- `.front`: the front view with its hearts and notes, shown during a rest.
- `.turn`: holds the views from the side and from behind in `worker/chick-side.ts` and mirrors them when the chick faces left.
- `.waddle`: beside `.turn`, because it faces the visitor both ways.
- One group per view inside `.turn`, of which at most one shows: `.walk` and `.stand` for all four moods that roam, `.dash` for happy and hungry, `.skip` and `.back` for happy, `.bow` for content and hungry.

`.walk` and `.dash` alternate the feet between `.stride` and `.pass` and lift the body in `.gait`. `.skip` lifts feet and body together in `.bounce`. `.bow` is a drawn frame of its own. `.waddle` faces the visitor and has its own section below. `.back` is the front body without a face. The other views share one profile (strand, body and face), drawn once in `<defs>` as `side-<mood>` and shown with `<use>`, which paints in Chromium and WebKit, inline and inside `<img>`.

### Waddle

`waddle()` in `worker/chick.ts` draws two steps, `.stride` and `.pass`. Each holds a lean over the planted foot with the other one in the air (`.heel`, the first 70 % of the frame) and then the upright chick with both feet down (`.level`). So a waddle starts from the pose of the rest and ends in it.

- Only the ball (body, wings and cups) is mirrored between the two leans. The strand, the sheen and the eyes move with the tilt but keep their side.
- The lifted foot lands 8 units ahead, which is what the next frame moves the chick, so no planted foot slides. `.land` runs on the keyframes of `.turn` and mirrors that foot about its usual place on the way left.
- A waddle to the left starts half a loop later, so the leading foot lifts first both ways.
- Tired keeps the sunk body and the wide stance of its rest. The toes are painted over the leaning body, which would hide them.

### Acts

While the chick faces the visitor it plays acts: short gestures of held poses, listed in `ACTS` in `worker/pet-acts.ts`. `REPERTOIRE` holds the acts of each mood with their weights:

- Happy: wave, beam, cheer, kiss, dance, wink, sit.
- Content: wave, wink, curious, sit, hum, fluff, peer.
- Hungry: beg, plead, rumble, daydream, peer.
- Tired: yawn, doze, rub, nap, sigh.
- Grumpy: huff, humph, stomp, sulk, melt.
- Asleep: peek, bubble, munch, slump, paddle.

A pose names a drawn frame per slot (`face`, `left`, `right`, `hands`, `feet`, `mark`), a tilt and a shift in pixels. Whatever it leaves out stays as the mood draws it. The frames are in `worker/chick-poses.ts`. `chick()` adds the ones the mood's acts use, each in an `.alt` group that is hidden at rest. A frame hides the part it stands in for, and `hands` also hides the wings that reach over the body. The tilted chick (`.cocked`) is one drawn frame. Its cups, wings, strand and face are the usual ones, moved along without turning. It replaces everything in `.upright`.

`actStyle()` writes one track per part that moves, on the cycle of the script. The tracks of the acts keep their names on the narrow layout, like the pat loops and for the same reason. On the page a reaction puts every part of an act back in its place with `!important`, which wins over a running animation and leaves its time alone.

Every script starts with the first act of the mood 400 ms after the image loads. After that the acts are drawn by weight, never the same one twice in a row, with calm between them in which the chick only looks at the visitor:

| happy        | content      | hungry       | tired      | grumpy     | asleep   |
| ------------ | ------------ | ------------ | ---------- | ---------- | -------- |
| 1.2 to 2.8 s | 1.8 to 4.2 s | 1.2 to 2.8 s | 2.5 to 6 s | 2.2 to 5 s | 4 to 9 s |

### Last action

The top line of the card and the page names the last action and its age ("fed 5 minutes ago"). It stays until the next action. A state stored before the action was kept reads "updated" instead.

For an hour (`RECENT_MS`) the chick on the card also shows it with an act from `AFTER` in `worker/pet-acts.ts`: `snack` after a feed, `sip` after a coffee. The act goes first in the mood's list, so it is the greeting, and it comes back by weight like the others. After a pat the chick plays the pat itself, twice in a row as the greeting and at most twice more per cycle, in every mood. Sleep has none, because the asleep look shows it. The card carries the frames of that one act only. The page leaves it out, because the reaction has just played there.

### Frames and roam

The drawn frames are `open`, `shut` and `wide` for the eyes, `rest`, `gape` and `chomp` for the beak, `small` and `big` for the vein. The happy and asleep looks draw their eyes without frames. The card carries `wide`, `gape` and `chomp` too, but only the page shows them. The rule that hides the wide eyes selects `.eye .wide`, because the card's wide layout is a `.wide` group too.

The notes leave from the left earcup and the hearts from the right, so they never meet.

On the card the happy, content, hungry and tired looks roam. Grumpy and asleep stay at home, and the page has no roam. The Worker draws a seed per request. `script()` in `worker/pet-script.ts` turns it into moves, pauses and acts, and `worker/pet-roam.ts` compiles the moves and pauses into keyframes. `stay()` draws only acts and pats, for the page and for the two moods that stay at home. So every card and every page differs on every request, and the card never answers 304.

The script:

- It runs for 180 s and repeats. It opens with a rest, because the loop restarts on every load and the first seconds should face the visitor, and ends in a rest at the same place.
- Places are slots from 0 (home) to 23. A slot is 16 units on the wide layout and 8 on the narrow one, so the far edge is at 368 and 184. Tired stays within slot 12.
- Moves and pauses alternate. Each mood draws them by weight:

|                                                | happy                            | content                        | hungry                   | tired                  |
| ---------------------------------------------- | -------------------------------- | ------------------------------ | ------------------------ | ---------------------- |
| `waddle`: ms per frame, lift, longest in slots | 200, 0, 14                       | 240, 0, 10                     | 200, 0, 12               | 400, 0, 6              |
| `walk`                                         | 100, 8, 24                       | 150, 4, 16                     | 150, 4, 20               | 300, 4, 6              |
| `dash`                                         | 50, 4, 10                        |                                | 75, 4, 10                |                        |
| `skip`                                         | 120, 12, 12                      |                                |                          |                        |
| Shortest move in slots                         | 4                                | 3                              | 3                        | 2                      |
| Weights of the gaits                           | waddle 5, skip 3, walk 2, dash 1 | waddle 3, walk 2               | waddle 5, walk 2, dash 2 | waddle 3, walk 2       |
| Weights of the pauses                          | rest 9, twirl 3, look 1          | rest 9, peck 2, look 1, halt 1 | rest 9, peck 3, look 1   | rest 9, look 1, halt 1 |
| Acts in a rest                                 | 1 to 2                           | 1 to 3                         | 1 to 2                   | 1 to 3                 |

- A frame of any gait moves the chick 8 units.
- `rest` shows the front view with the idle motion and its acts. It lasts as long as they and the calm around them take. `halt` stands in side view. `look` stands, looks back mirrored in place, and turns forward again. `peck` bows two to four times. `twirl` turns twice on the spot, 110 ms per quarter.
- One script serves both layouts, and every beat starts at the same time on both. A narrow move covers half the distance in half the frames, so it ends early and its pause shows from then on.

The pat is drawn like an act: at most two per cycle for happy and content, on the card only in a rest at slot 21 or lower, so the hearts stay clear of the timestamp. For the hour after a pat every mood has them, and the script starts at slot 21 or lower too, because it greets with a pat.

A pat replaces two idle loops on the parts it moves, so it carries them itself:

- The blinks between the pats sit on the cycle of the script, at the times of the mood's own blink loop. That keeps the tired blinks in step with the nod.
- The wing flaps animate `rotate`, not `transform`, and run beside the drag of the breath.

All tracks on the cycle of the script print their percentages with 4 decimals. With 3, a key on a 180 s cycle can be 0.9 ms off, more than the 0.5 ms by which the frames script seeks past a step.

The narrow layout swaps every roam loop by `animation-name`, the gaits included. Crossing 500px restarts the loops whose name changes, and an `<img>` can cross it while it loads. While `stride`, `pass` and `gait` kept their names, the feet ran out of step with the position. The pat loops keep their names: their times are the same on both layouts, and each pat has at least 1.2 s to spare at both ends of its rest, except the greeting, which starts 0.4 s into the first one. One image URL shown on both sides of 500px on the same page restarts all the time.

`npm run frames:pet` renders the motion without a Worker and writes PNGs to `.shots/frames` (`--out` changes the folder, `--only` takes the start of a name):

- `react-<action>-<mood>`: a reaction on one look, a frame every 50 ms, with the idle loops held at 1250 ms.
- `idle-<mood>`: the first 9.7 s of the page's loops, a frame every 100 ms.
- `acts-<mood>`: every pose of every act, one row per act, with the acts after an action last.
- `loop-pat-<mood>`: the first pat of the page with seed 1, for happy and content.
- `rest`: all six looks without animation.
- `side`: the front view of each walker beside its side view on `stride`, on `pass`, mirrored and standing, the lean and the upright pose of both steps of the waddle, then bowed for content and hungry, and in the air of a skip and from behind for happy, in both themes.
- `roam-<mood>` and `roam-narrow-<mood>`: the card on the wide and the narrow layout, with a seed that shows every act of the mood. The strip has the first eight stages of the script, the first of each move and pause that is still missing, and the first pat. The seeds are picked so that the four moods start at different places and the pat is away from home. The script fails if the chick is off its position, faces the wrong way, shows any view but the right one, or is less than 12 units from the top line, which reads "had coffee 59 minutes ago", the longest there is.
- With each roam strip the same checks run over the whole 180 s, without a picture, for the seeds 1 to 5 and the first seed that reaches the mood's farthest slot. They also want the front view 650 ms into every pat. The smallest gap to the timestamp is printed per layout.
- `roam-webkit-<mood>` and `roam-webkit-narrow-<mood>`: the same from WebKit.
- `cards-chromium` and `cards-webkit`: the six cards in both themes and a narrow column in dark, loaded through `<img>`, after 1.6 s. The script fails if two shots a second apart are equal.
- `cards-chromium-late` and `cards-webkit-late`: the same cards after 5 s.

The reaction, idle, act and pat strips, `rest` and `side` come from Chromium only.

On 2026-12-23, with the roam added:

- Roam strips: all 16 passed in Chromium and WebKit, wide and narrow. The first frame is already in side view, the feet alternate, the chick faces the way it walks, and it stands in front view at every stop. The pat of happy and content plays at home.
- Room beside a full timestamp, over the whole loop in 50 ms steps: happy comes closest, 26 units on wide and 28 on narrow in Chromium, one more each in WebKit. The strips sample that rest while the sway leans left, where wide reads 34.
- Cards inside `<img>`: all 18 drew and animated in both engines. After 5 s content stood at the middle stop and happy at the far one, on wide and narrow.
- Feet against position inside `<img>`, on the light happy, content and tired cards at 846px, eight loads each: Chromium showed no mismatch. In WebKit content and tired showed none, and happy was out of step in 3 loads, for at most 2 % of the shots. The cause of that rest is not known.
- The dark content card grew from 45.6 KB to 51.2 KB.

Not checked on the live profile yet.

On 2026-12-23, with the seeded script and the new acts:

- Whole cycles: place, view, facing and the front view 650 ms into each pat held in Chromium and WebKit, wide and narrow, for all four moods and the seeds 1 to 5, which include one that reaches the farthest slot of each mood.
- Smallest gap to a full timestamp at the checked times: 29.2 units on wide and 15.2 on narrow in Chromium, 30.2 and 16.2 in WebKit. The box includes hidden parts. After a pat an invisible heart rests to the right of the chick. With the far edge at slot 24 it came within 7.2 units on narrow in Chromium, so the edge moved to slot 23.
- Visible hearts of a pat at slot 21, in 50 ms steps: at least 61.9 units from the timestamp, the mood word and the meters on wide and 31.9 on narrow in Chromium, one more each in WebKit.
- Strips: the first frame is a walking view, the feet alternate, and a skip leaves the shadow on the ground. In both engines and layouts the look back is an exact mirror in place, and the bowed and the standing frame share the bottom row of their feet, compared pixel by pixel on one look per mood and one peck for content and hungry.
- Cards inside `<img>`: all 18 drew and animated in both engines. After 5 s hungry was pecking, and grumpy and asleep stood at home.
- `card-happy-dark.svg` grew from 51.2 KB to 78.0 KB and `card-hungry-dark.svg` from 45.1 KB to 71.0 KB, both with seed 1.
- The WebKit feet mismatch of the happy card from the entry above was not measured again.

Not checked on the live profile yet.

On 2026-12-24, with the acts and the waddle:

- Share of the cycle in the front view on wide, over 300 seeds: happy 77 %, content 80 %, hungry 74 %, tired 85 %. The waddle adds 7 to 10 % that also faces the visitor. Before, the front view had 59, 56, 27 and 78 %.
- Whole cycles and strips: place, view, facing and the front view in each pat held in Chromium and WebKit, wide and narrow. The smallest gap to a full timestamp is unchanged, 29.2 units on wide and 15.2 on narrow in Chromium, one more each in WebKit.
- Cards inside `<img>`: all 18 drew and animated in both engines, with the greeting on screen after 1.6 s.
- The largest happy card over 100 seeds is 58.5 KB without the font, under the 64 KB that `worker/pet-card.test.ts` allows.

Not checked on the live profile yet.

On 2026-12-24, with the last action on the card:

- Whole cycles and strips after a coffee: place, view, facing and the front view in each pat held in Chromium and WebKit, wide and narrow. The smallest gap to the top line is 53.2 units on wide and 60.2 on narrow in Chromium, one more each in WebKit.
- Cards inside `<img>`, dark at 846 and light at 358: after 1.1 s each of the three acts was on screen in both engines, and a coffee 60 minutes old showed the usual greeting.
- The largest card over 100 seeds is the happy one after a feed, 62.8 KB without the font.
- `npm run shots:pet` passed in both engines, from a local Worker.

Not checked on the live profile yet.

On 2026-12-24, with the upright pose in the waddle:

- Feet: in 7200 frame changes of the waddles of all four moods, seeds 1 to 3, no foot on the ground moved, in Chromium and WebKit, wide and narrow.
- Whole cycles and strips: place, view, facing and the front view in each pat held in both engines, wide and narrow. The smallest gaps to the top line are unchanged.
- Share of the cycle on wide, over 300 seeds, front view and waddle: happy 73 and 15 %, content 76 and 12 %, hungry 70 and 14 %, tired 83 and 8 %.
- The acts, idle and rest sheets are the same files as before the change.
- The largest card over 100 seeds is the happy one, 62.6 KB without the font.

Not checked on the live profile yet.

On 2026-12-24, with the pat as the act after a pat:

- Greeting strips of all five moods: both pats show the hop and the three rising hearts in Chromium and WebKit.
- Every pat of the seeds 0 to 11 in all five moods, in 100 ms steps, 59 minutes after a pat: the front view shows throughout, and the visible hearts stay at least 134.7 units from the top line, the mood word and the meters on wide and 145.7 on narrow in Chromium, one more each in WebKit.
- Whole cycles and strips after a coffee: the checks held in both engines, and the smallest gaps to the top line are unchanged.
- The reaction to a pat on the page differs from before only in the smoothing of the wing edges.
- The largest card over 300 seeds is the hungry one after a pat, 60.4 KB without the font. Equal keys of the pats now share a block, which took 3 KB off the happy card and 5 KB off the content one.

Not checked on the live profile yet.

## Pet page

The pet card links to `/pet`, an HTML page with the chick, its mood, the meters and four buttons. A GET on `/pet/<action>`, where the README linked before, serves the same page and does not change the pet. A POST to `/pet/<action>` performs the action and answers with the new stage, which the page swaps in. The POST needs `Sec-Fetch-Site: same-origin` and gets a 403 without it. The limit is 20 POSTs per minute per IP. Above it the answer is a 429 with the unchanged pet.

A tap plays a sound and a reaction of 1.3 to 1.6 s. The pat is the card's own, and the other three are:

- Feed: three seeds drop onto the open beak, each gets a chomp, and a gulp follows.
- Coffee: the chick lifts a mug with both wings, takes three gulps with its eyes shut, then jumps with wide eyes and jitters. The wings on the mug are drawn with it, and the ones at the sides are hidden until it is gone.
- Sleep: the chick yawns, shuts its eyes, sinks onto its feet and starts to snore. On an asleep chick it is one deep breath.

The `.lean` and `.breath` loops pause during a reaction. A stage with the same mood is swapped in silently when the reaction ends. A changed mood arrives behind a squash: 90 ms down on the old look, the swap, 240 ms back up on the new one. A failed POST, or an answer without a stage, ends in the same 240 ms. The meters then step to their new level, one row every 70 ms.

Each cue in `worker/pet-reactions.ts` is a list of tones, built from the instruments in `worker/pet-voice.ts` and synthesized in the page. A tone is a set of harmonics or band-passed noise with its own envelope, a pitch that runs through several points on a smooth curve, and optionally a flutter in loudness or a vibrato. An instrument layers a few of them: a nibble is a soft pop and two crumbs, a note is a struck bar with an overtone. Everything also passes through a short synthetic room.

The chick's calls are coos below 2 kHz: a scoop up into a note, nearly a pure tone, with a slow vibrato. Chirps at the pitch of a real chick grated when they repeated.

The tones follow the drawn motion: a nibble per chomp, a gulp and two coos for feed, three rising coos over a purr for the pat, a sip per gulp, a coo on the jump and a giggle per jitter for coffee, and a yawn, three falling notes and a snore per letter for sleep. An asleep chick purrs in and whistles out once instead. Each tap shifts its cue by up to a semitone either way.

A changed mood lands with a short motif of its own, except asleep, since the sleep cue already ends in snores. The meters tick once per row of the one that moves most, rising in pitch as it fills and falling as it drains.

`npm run sounds:pet` writes the page with its POSTs answered locally to `.shots/pet-sounds.html` (`--out` changes the folder), to listen to the cues without a Worker, the rate limit or a change to the pet. Each tap there lands on the next of the six moods, whatever the action.

Under reduced motion the reaction, the squash and the ticking are left out. The cue and the motif stay, the ticks go with the ticking. The mute button keeps its state in `localStorage`.

`npm run shots:pet` opens the page from `wrangler dev` in Chromium and WebKit at 1280 and 390, light and dark, and saves one screenshot at rest and one halfway through the reaction. After each tap it fails unless the POST answered 200, the stage was replaced, the console is free of errors and the page created the sound sources of the cue, the motif and the ticks: one per tone, plus one each for a flutter and a vibrato. One more run per engine mutes the page, reloads it and fails unless the button still reads "sound off" and a tap creates no sound source. It keeps the page from reaching the speakers, so it does not show that a cue is audible. A run sends 10 POSTs, so leave a minute between runs.

On 2026-12-22, from a local Worker, with the first version of the reactions:

- Requests with curl: GET 200, POST without the header 403, POST with it 200, and 429 once the limit was reached.
- Page: `npm run shots:pet` passed in Chromium and WebKit at 1280 and 390, light and dark. At 390 and 360 the four buttons stayed in one row and nothing overflowed.
- Reactions: all four showed in both engines. With reduced motion emulated, none ran and the buttons unlocked as soon as the POST was answered.
- Sound: each cue created its oscillators in both engines, and none while muted, also after a reload. With the output silenced, the `AudioContext` was running and the cues peaked at about 0.15 of full scale. Nobody has listened to them yet.

On 2026-12-22, after the motion was rebuilt:

- Cards: all 12 drew completely and animated inside `<img>` in Chromium and WebKit.
- Idle strips in Chromium: the blinks are flat drawn rows, the content look sways through three positions without rotating, and the grumpy look taps one foot.
- Pat strips (`loop-pat`) in Chromium: the hearts rise on the right, the notes on the left, and no heart touches a note.
- Reaction strips in Chromium: each seed is one pixel above the open beak 50 ms before its chomp and gone at it (the contact lasts 40 ms and showed only in extra frames between the 50 ms steps), the cup stays below the shut eyes, and the falling asleep ends on the same row as the asleep look.
- `.lean` and `.breath` were paused in every look and reaction, in Chromium and WebKit.
- `npm run shots:pet` passed again in both engines, from a local Worker.
- Taps from a local Worker in both engines, read out frame by frame: a changed mood ran the cut, the swap and the landing, an unchanged one was swapped without them, a blocked POST ended in the landing, and the meters moved one row at a time. With reduced motion emulated, a sleep tap swapped the stage at once without cut or landing.

On 2026-12-24, after the sounds were rebuilt from instruments:

- Every cue, motif and the ticks, rendered offline in Chromium and WebKit: the loudest 400 ms lie between -22 and -30 LUFS, the two engines differ by at most 0.5 dB, the highest peak is 0.19 of full scale, and the room has died away 140 ms after the longest cue.
- `npm run shots:pet` passed in both engines, from a local Worker.
- Judged by spectrogram and loudness only. Nobody has listened to them yet.

Not checked on the live profile yet.
