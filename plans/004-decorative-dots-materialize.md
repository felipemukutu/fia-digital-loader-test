# 004 — Give the decorative dots grid a subtle materialize instead of a flat fade

- **Status**: TODO
- **Commit**: N/A (repositório sem git inicializado no momento da auditoria)
- **Severity**: LOW (additive)
- **Category**: Missed opportunity / Cohesion

## Problem

`.hero__dots-decorative` (the small 15×3 dot-grid brand accent near the subtext card, unrelated to the loader's own grid) is the last element in the post-growth cascade and currently just fades in via opacity with no transform at all — the only element in the entire cascade with zero physicality. It's the lowest-hierarchy element (a background brand flourish, not content), so it should stay the most restrained of the five, but a bare opacity fade with no motion at all under-uses the small amount of "delight budget" the audit playbook allows for rare, first-time moments like this hero intro.

`src/main.js:155` — current:

```js
tl.to('.hero__dots-decorative', { opacity: 1, duration: 0.6, ease: 'power2.out' }, growthEnd + 0.25)
```

`src/style.css:209-216` — current:

```css
.hero__dots-decorative {
  position: absolute;
  z-index: 12;
  left: 19.24%;
  top: 55.75%;
  width: 75.07%;
  opacity: 0;
}
```

## Target

Add a subtle `scale` alongside the existing opacity fade — per the audit playbook's physicality rule, never `scale(0)`; use `0.9–0.97`. Since this is the most restrained, lowest-hierarchy element in the cascade, use the gentle end of that range (`0.96`) and the softest available ease (`sine.out`) — deliberately weaker than the `easeOutStrong` custom ease used for the headline/subtext/nav in plans 001–003, to keep this element visually subordinate.

`src/style.css:209-216` — add `transform` and `transform-origin`:

```css
.hero__dots-decorative {
  position: absolute;
  z-index: 12;
  left: 19.24%;
  top: 55.75%;
  width: 75.07%;
  opacity: 0;
  transform: scale(0.96);
  transform-origin: center;
}
```

`src/main.js` — replace the tween at line 155:

```js
const decorativeStart = growthEnd + 0.25
tl.to('.hero__dots-decorative', { opacity: 1, duration: 0.6, ease: 'power1.out' }, decorativeStart)
tl.to('.hero__dots-decorative', { scale: 1, duration: 0.7, ease: 'sine.out' }, decorativeStart)
```

## Repo conventions to follow

- This plan does NOT need the `easeOutStrong` custom ease from plans 001–003 — it intentionally uses only GSAP's built-in `power1.out` and `sine.out`, keeping this element's motion visibly gentler than the primary content elements. Do not add the `CustomEase` import/registration for this plan alone.
- GSAP's `scale` property (used here) tweens the CSS `transform: scale()` directly and composes correctly with the `transform-origin: center` set in CSS — no extra setup needed, matching how `width`/`height` are already tweened elsewhere in this file without special plugin setup.

## Steps

1. In `src/style.css`, add `transform: scale(0.96);` and `transform-origin: center;` to the `.hero__dots-decorative` rule (currently lines 209-216).
2. In `src/main.js`, replace the single tween at line 155 with the two-tween version shown in Target, using a `decorativeStart` variable instead of repeating `growthEnd + 0.25` twice.

## Boundaries

- Do NOT change the decorative dots' start time relative to `growthEnd` (`growthEnd + 0.25`) — the stagger spacing is already validated.
- Do NOT add the `CustomEase`/`easeOutStrong` setup for this plan — it's intentionally out of scope here (see Repo conventions).
- Do NOT touch `.nav`, `.hero__headline`, `.hero__subtext`, or `.hero-media__overlay` — covered by plans 001, 002, and 003.
- Do NOT touch anything before the `// 6. Overlay escuro...` section of `src/main.js`.
- If the current code at `src/main.js:155` or `src/style.css:209-216` does not match what's quoted above, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts without errors.
- **Feel check**: reload and watch the decorative dots grid appear last, after the subtext.
  - It should look like it gently "settles into" its final size rather than snapping to full scale immediately — the effect should be subtle enough that a casual viewer wouldn't consciously notice a scale animation happened, only that it feels a touch more alive than a flat fade.
  - It must still clearly read as the most restrained/quietest entrance of the five cascade elements — if it draws more attention than the headline, the scale range or ease is wrong.
  - DevTools Animations panel at 10% playback: confirm the `scale` tween has a smooth, gentle deceleration with no visible overshoot (an overshoot would mean the wrong ease was used — `sine.out` never overshoots, only `back`/`elastic` would).
  - Toggle `prefers-reduced-motion` and reload: the dots grid should appear immediately at `opacity: 1`. Note: the existing `body.no-anim .hero__dots-decorative { opacity: 1; transform: none; }` rule already resets the transform, so no additional reduced-motion change is needed for this plan.
- **Done when**: the decorative dots grid animates via two tweens (opacity + scale) as specified, using only built-in GSAP eases, and visibly reads as gentler than every other element in the cascade.
