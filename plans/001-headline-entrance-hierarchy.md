# 001 — Give the headline its own confident entrance curve

- **Status**: SUPERSEDED — the user requested a word-by-word split-text entrance
  instead (2026-08-07). `src/main.js` now splits `#hero-headline` with GSAP
  `SplitText` (`type: 'words'`) and animates `split.words` with a 0.05s
  per-word stagger using the same `easeOutStrong` custom ease this plan
  introduced — so the ease token lives on, but the single opacity/y tween
  described below was replaced, not layered on top of. Do not execute this
  plan as written; it would conflict with the current code.
- **Commit**: N/A (repositório sem git inicializado no momento da auditoria)
- **Severity**: MEDIUM
- **Category**: Easing & Duration / Physicality & origin
- **Estimated scope**: 2 files, ~10 lines changed

## Problem

`.hero__headline` fades in and slides up using a single GSAP tween that applies the exact same easing curve (`power2.out`) to both `opacity` and `y`, and uses the same generic 16px offset every other secondary element in the cascade also uses. The headline is the largest, most important element of the whole reveal (54px, the "payoff" text of the entire animation) but currently animates with no more confidence or distinctiveness than the subtext card below it.

`src/main.js:120` — current:

```js
tl.to('.hero__headline', { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' }, growthEnd - 0.05)
```

`src/style.css:164-178` — current:

```css
.hero__headline {
  position: absolute;
  z-index: 12;
  left: 5.69%;
  top: 60.14%;
  width: 31.11%;
  min-width: 320px;
  margin: 0;
  color: #ffffff;
  font-weight: 400;
  font-size: 54px;
  line-height: 1.1;
  opacity: 0;
  transform: translateY(16px);
}
```

## Target

Split `opacity` and `y` into two independent tweens sharing the same start time, so opacity resolves quickly (readability first) while the vertical settle uses a stronger, more deliberate curve. Use the exact strong ease-out cubic-bezier from the audit playbook (`0.23, 1, 0.32, 1`), registered once as a named GSAP `CustomEase`. Bump the initial offset from the generic 16px to 24px — the headline is the primary element in this cascade and should move with more presence than the secondary ones (nav, subtext).

`src/main.js` — after the existing `import gsap from 'gsap'` line (line 1), add the one-time custom ease setup if it is not already present anywhere else in the file:

```js
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import './style.css'
import { buildGrid, COLS, GRID_WIDTH, GRID_HEIGHT } from './grid.js'

gsap.registerPlugin(CustomEase)
CustomEase.create('easeOutStrong', '0.23, 1, 0.32, 1')
```

Then replace the headline tween at `src/main.js:120`:

```js
const headlineStart = growthEnd - 0.05
tl.to('.hero__headline', { opacity: 1, duration: 0.4, ease: 'power1.out' }, headlineStart)
tl.to('.hero__headline', { y: 0, duration: 0.7, ease: 'easeOutStrong' }, headlineStart)
```

`src/style.css:164-178` — change only the `transform` line:

```css
.hero__headline {
  position: absolute;
  z-index: 12;
  left: 5.69%;
  top: 60.14%;
  width: 31.11%;
  min-width: 320px;
  margin: 0;
  color: #ffffff;
  font-weight: 400;
  font-size: 54px;
  line-height: 1.1;
  opacity: 0;
  transform: translateY(24px);
}
```

## Repo conventions to follow

- There are no shared easing tokens in this codebase yet — GSAP eases are passed as inline strings on each `.to()` call (see `src/main.js:51,65,93,110` for the existing pattern of inline `ease: '...'`). Follow that same inline-string convention; do not introduce a separate tokens file for this small a codebase.
- `CustomEase` ships inside the already-installed `gsap` package (`node_modules/gsap/CustomEase.js`, confirmed present in gsap@3.15.0) — importing it from `'gsap/CustomEase'` is not a new dependency.
- The timeline in `src/main.js` positions every tween with an explicit absolute time (e.g. `tl.to(el, {...}, 1.3)`), never with GSAP's relative `"+=0.2"` syntax. Keep using explicit computed variables (`headlineStart`) the same way `centerDotStart`, `crossfadeStart`, and `growthStart` already do earlier in the file.

## Steps

1. Open `src/main.js`. If no line in the file already imports `CustomEase` and calls `CustomEase.create('easeOutStrong', ...)`, add the import and the two setup lines shown above, directly under the existing `import gsap from 'gsap'` line. If another plan already added this exact block, skip this step — do not duplicate the import or the registration.
2. Replace the single headline tween at `src/main.js:120` with the two-tween version shown in Target, using a `headlineStart` variable instead of repeating `growthEnd - 0.05` twice.
3. In `src/style.css`, change `.hero__headline`'s `transform: translateY(16px);` (currently line 177) to `transform: translateY(24px);`. Do not change any other property on this rule.

## Boundaries

- Do NOT touch the grid reveal, percentage counter, center-dot crossfade, or image growth sections of `src/main.js` (everything before the `// 6. Overlay escuro...` comment) — that part of the timeline is already approved and out of scope.
- Do NOT change the headline's start time relative to `growthEnd` (`growthEnd - 0.05`) — the stagger spacing between the 5 cascade elements has already been validated as correct.
- Do NOT touch `.nav`, `.hero__subtext`, `.hero-media__overlay`, or `.hero__dots-decorative` in this plan — they are covered by plans 002, 003, and 004.
- If the current code at `src/main.js:120` or `src/style.css:177` does not match what's quoted above (drift since this plan was written), STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts without errors; open the browser console and confirm no GSAP warnings about an unrecognized ease named `easeOutStrong`.
- **Feel check**: reload the page and watch the moment the hero image finishes growing.
  - The headline's text should become fully legible (opacity settled) noticeably before its vertical slide finishes settling — the two should not look perfectly locked together anymore.
  - The upward slide should have a distinct "confident glide with a soft landing" quality compared to the subtext card underneath it, which should still feel a notch more restrained (this is expected — subtext is fixed in plan 002).
  - In Chrome DevTools → More tools → Animations, find the headline's `y` tween, set playback to 10%, and scrub it: the motion should decelerate hard and land smoothly, with no linear-feeling middle section.
  - Toggle `prefers-reduced-motion` (Rendering panel) and reload: the headline should appear immediately at full opacity with no offset (this path is untouched by this plan — `body.no-anim .hero__headline` in `src/style.css` already forces `opacity:1; transform:none`).
- **Done when**: the headline animates via two independent tweens (opacity + y) as specified, the CSS offset reads `24px`, and the reduced-motion fallback still shows the headline fully in place with no transform.
