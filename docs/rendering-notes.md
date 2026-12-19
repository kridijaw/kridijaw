# Rendering notes

How GitHub shows the profile's SVGs, as measured on 2026-12-19.

## Hero in WebKit

WebKit paints anything inside a `foreignObject` that gets its own render layer without the SVG's viewBox scale: `position: relative/absolute`, `opacity`, `transform` and their animations, and likely overflow clipping. Slides animated with opacity and `translateY` came out unscaled and shifted, and vanished at 390px.

The hero therefore stacks slides in one grid cell, switches them with `visibility` on a `steps()` timeline, fades with `color` keyframes and marks the current slide with one pip per project, filled by `background-color` and `border-color` keyframes on the same `steps()` timeline. `scripts/hero.test.ts` fails the build if any of the risky properties appear in the hero CSS.

## Light and dark

- Logged out, github.com/kridijaw follows the OS color scheme: the `<picture>` source switched with `prefers-color-scheme` in Chromium and WebKit (`npm run shots -- --url https://github.com/kridijaw`).
- Logged in with a GitHub theme that differs from the OS: not checked yet.

## Reduced motion

Playwright's `reducedMotion` emulation does not reach an SVG loaded through `<img>`, in either engine. Opened directly, the SVG stops animating as intended. Whether a real OS setting reaches the hero on GitHub is not checked yet.

## Mobile app

Not checked yet.

## Camo lag

GitHub serves README images through Camo. `scripts/camo-lag.ts` bumps a counter in the Worker and polls the card's Camo URL until the change shows.

With `Cache-Control: no-cache` and an ETag, two runs on 2026-12-19 took 61.2 s and 55.1 s.

With `Cache-Control: max-age=0, no-cache, no-store, must-revalidate` and the same ETag, four runs on 2026-12-19 took 0.3 to 0.4 s. Camo passes that header on and answers `x-cache: MISS` with `age: 0`, so it no longer caches the SVGs at all.

## Card and pet on the profile

In the README since 2026-12-19: both render on github.com/kridijaw in Chromium and WebKit at 1280 and 390 (`npm run shots -- --url https://github.com/kridijaw`).

Both follow the color scheme like the hero: the README wraps each in a `<picture>` whose dark source is the plain URL and whose fallback `<img>` adds `?theme=light`. On 2026-12-19 the live profile showed the light cards in light mode and the dark ones in dark mode, in Chromium and WebKit at 1280 and 390.

Click test: `/pet/feed` answered 302, and the pet's Camo URL went from "NEVER UPDATED" to "UPDATED 2026-12-19 14:24 UTC" on the first poll, about a second later, so the lag can be far below the minute measured above.

## Pet buttons

The pet's actions are four static SVG buttons in one line under the pet, each an `<img>` with a percentage `width`. GitHub's markdown API keeps those widths and the `<p>` wrappers, so the buttons scale with the card and the row spans it exactly. With no whitespace between the links, the row did not wrap in Chromium or WebKit at 800 or 390 in a local copy of the README page. GitHub also wraps each `<picture>` in a `themed-picture` element. On 2026-12-19 the live profile showed the row flush with the pet card, unwrapped, in Chromium and WebKit at 1280 and 390, light and dark.
