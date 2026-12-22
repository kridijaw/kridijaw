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

## Pet buttons

The pet's actions are four static SVG buttons in one line under the pet, each an `<img>` with a percentage `width`. GitHub's markdown API keeps those widths and the `<p>` wrappers, so the buttons scale with the card and the row spans it exactly. With no whitespace between the links, the row did not wrap in Chromium or WebKit at 800 or 390 in a local copy of the README page. GitHub also wraps each `<picture>` in a `themed-picture` element. On 2026-12-19 the live profile showed the row flush with the pet card, unwrapped, in Chromium and WebKit at 1280 and 390, light and dark.

## Pet page

The four buttons link to `/pet/<action>`. A GET there serves an HTML page with the chick, its mood, the meters and four real buttons, the linked one pulsing, and no longer changes the pet. A POST to the same path performs the action and answers with the new stage, which the page swaps in. The POST needs `Sec-Fetch-Site: same-origin` and gets a 403 without it. The limit is 20 POSTs per minute per IP. Above it the answer is a 429 with the unchanged pet.

A tap plays a sound and a reaction of 1.3 to 1.6 s. Under reduced motion the reaction is left out and the sound stays. The mute button keeps its state in `localStorage`.

`npm run shots:pet` opens the page from `wrangler dev` in Chromium and WebKit at 1280 and 390, light and dark, and saves one screenshot at rest and one halfway through the reaction. After each tap it fails unless the POST answered 200, the stage was replaced, the console is free of errors and the page created one oscillator per tone of the cue. One more run per engine mutes the page, reloads it and fails unless the button still reads "sound off" and a tap creates no oscillator. It keeps the page from reaching the speakers, so it does not show that a cue is audible. A run sends 10 POSTs, so leave a minute between runs.

On 2026-12-22, from a local Worker:

- Requests with curl: GET 200, POST without the header 403, POST with it 200, and 429 once the limit was reached.
- Page: `npm run shots:pet` passed in Chromium and WebKit at 1280 and 390, light and dark. At 390 and 360 the four buttons stayed in one row and nothing overflowed.
- Reactions: all four showed in both engines. With reduced motion emulated, none ran and the buttons unlocked as soon as the POST was answered.
- Sound: each cue created its oscillators in both engines, and none while muted, also after a reload. With the output silenced, the `AudioContext` was running and the cues peaked at about 0.15 of full scale. Nobody has listened to them yet.

Not checked on the live profile yet.
