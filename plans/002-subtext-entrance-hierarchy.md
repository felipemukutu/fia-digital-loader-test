# 002 — Split subtext opacity/position so it reads as secondary to the headline

- **Status**: TODO
- **Commit**: N/A (repositório sem git inicializado no momento da auditoria)
- **Severity**: MEDIUM
- **Category**: Easing & Duration / Cohesion

## Problem

`.hero__subtext` (the small "A flexibilidade do digital..." card) uses the exact same single-tween pattern as the headline: one `power2.out` ease driving both `opacity` and `y` together. Once plan 001 gives the headline its own stronger, split entrance, the subtext needs a deliberately gentler version of the same technique — otherwise it will look identical in weight to the headline again, undoing the hierarchy plan 001 introduces.

`src/main.js:154` (line shifted since this plan was written, code unchanged) — current:

```js
tl.to('.hero__subtext', { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' }, growthEnd + 0.1)
```

`src/style.css:180-193` — current (offset unchanged by this plan, shown for context):

```css
.hero__subtext {
  position: absolute;
  z-index: 12;
  left: 65.69%;
  top: 78.01%;
  width: 28.61%;
  min-width: 300px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: #ffffff;
  opacity: 0;
  transform: translateY(16px);
}
```

## Target

Same split-tween technique as the headline (plan 001), but with shorter durations so it settles faster and reads as lighter/secondary. The 16px offset stays as-is — it's already the "intermediate" tier between the headline's 24px (primary, plan 001) and the nav's 10px (structural chrome, plan 003), so no CSS change is needed here, only the JS split.

`src/main.js` — replace the subtext tween at line 154:

```js
const subtextStart = growthEnd + 0.1
tl.to('.hero__subtext', { opacity: 1, duration: 0.35, ease: 'power1.out' }, subtextStart)
tl.to('.hero__subtext', { y: 0, duration: 0.6, ease: 'easeOutStrong' }, subtextStart)
```

## Repo conventions to follow

- This plan depends on the `easeOutStrong` custom ease. If `src/main.js` does not yet contain the following block (check right under the `import gsap from 'gsap'` line), add it — otherwise skip, it's already there (most likely added by plan 001):

  ```js
  import { CustomEase } from 'gsap/CustomEase'
  // ...
  gsap.registerPlugin(CustomEase)
  CustomEase.create('easeOutStrong', '0.23, 1, 0.32, 1')
  ```

- Follow the same inline-ease-string convention used throughout `src/main.js` (no separate tokens file — see plan 001's "Repo conventions" for the same note).
- Use a local variable for the shared start time (`subtextStart`) exactly like `headlineStart` in plan 001 and `centerDotStart`/`crossfadeStart`/`growthStart` earlier in the file, instead of repeating `growthEnd + 0.1` twice.

## Steps

1. If the `CustomEase` import + `easeOutStrong` registration block described above is not already present in `src/main.js`, add it directly under `import gsap from 'gsap'`. If it's already there (e.g. plan 001 ran first), do not duplicate it.
2. Replace the single subtext tween at `src/main.js:154` with the two-tween version shown in Target.

## Boundaries

- Do NOT change `.hero__subtext`'s CSS `transform: translateY(16px)` — that offset is correct as-is for this element's hierarchy tier.
- Do NOT change the subtext's start time relative to `growthEnd` (`growthEnd + 0.1`) — the cascade stagger spacing is already validated.
- Do NOT touch `.nav`, `.hero__headline`, `.hero-media__overlay`, or `.hero__dots-decorative` — covered by plans 001, 003, and 004.
- Do NOT touch anything before the `// 6. Overlay escuro...` section of `src/main.js`.
- If the current code at `src/main.js:154` does not match what's quoted above, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts without errors; no console warnings about an unrecognized ease.
- **Feel check**: reload and watch the subtext card appear after the headline (plan 001 applied).
  - The subtext should visibly settle faster/lighter than the headline — less "hang time," a quicker, smaller gesture.
  - It should not compete with the headline for attention; if anything it should feel like it arrives just after the headline has already landed.
  - DevTools Animations panel at 10% playback: the subtext's `y` tween should show the same strong-deceleration shape as the headline's, just compressed into a shorter duration.
  - Toggle `prefers-reduced-motion`: subtext should appear immediately in place (already handled by the existing `body.no-anim .hero__subtext` rule, untouched by this plan).
- **Done when**: the subtext animates via two independent tweens as specified, using the shared `easeOutStrong` ease for `y`, and visibly reads as lighter/faster than the headline from plan 001.
