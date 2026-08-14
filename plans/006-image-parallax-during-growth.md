# 006 — Parallax: the photo inside the frame moves at a different rate than the frame

- **Status**: DONE, with one deviation the plan itself authorized — the image
  ease shipped as **`power1.inOut`**, not `power2.inOut`. Measured with
  `power2.inOut` the two curves diverged by only **4.6 percentage points** at
  peak, which is imperceptible; `power1.inOut` (the plan's documented tuning
  knob) raises that to **12.1pp** while keeping the endpoints in sync.
  Verified: settles at exactly `matrix(1, 0, 0, 1, 0, 0)`, endpoints aligned
  to 0.0pp, no console errors.

  **Finding the plan got wrong:** the plan claimed this mechanism makes the
  image "consistently lag" the frame. It cannot. Two eases normalised over the
  *same* window both start at 0 and end at 1, so they must cross — measured,
  the image runs *ahead* of the frame for the first half (peak +11.7pp at
  3100ms) and *behind* it for the second half (peak −12.1pp at 3700ms). The
  effect is therefore a symmetric crossover, not a one-directional lag. A true
  consistent lag requires the image tween to outlast the frame's (a trailing
  settle), which this plan explicitly forbade. Left as shipped because the
  crossover reads well at 12pp; revisit only if a directional lag is wanted.
- **Commit**: N/A (repository is not git-initialized)
- **Severity**: LOW (additive polish on an approved effect)
- **Category**: Missed opportunity / Physicality
- **Estimated scope**: 2 files (`src/style.css`, `src/main.js`), ~8 lines

> **Line numbers below are as of the file state before plan 005 is applied.** If
> plan 005 has already run, the `src/main.js` numbers shift by a few lines —
> locate the code by its quoted text instead, which is unique in the file.

## Problem

During the growth, the photo is welded rigidly to its frame. `src/style.css:87-95` pins the image to the container on all four sides at 100%/100%:

```css
.hero-media__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 60% 35%;
  opacity: 0;
}
```

So as the container's `width`/`height` are tweened (`src/main.js:110-119`), the image content is resampled at exactly the frame's rate — every pixel of the photo tracks the frame 1:1. The reframing that `object-fit: cover` produces is nice, but there is no depth: nothing in the shot moves relative to anything else, so the growth reads as a flat scale of a picture rather than a camera pulling back through a window.

## Target

Give the image its own scale animation that starts and ends in perfect sync with the frame but travels through the middle at a different rate. The image starts overscaled at `1.3` and settles to exactly `1.0`; the frame keeps its existing `power3.inOut`, while the image uses `power2.inOut`.

**Why this produces parallax:** for `inOut` curves, a higher power spends more of its time parked near the two endpoints and rushes harder through the middle. `power3.inOut` (frame) therefore overtakes `power2.inOut` (image) during the middle third and falls back into step at the end. That differential *is* the parallax. Because both tweens share `growthStart` and `growthDuration`, they are exactly aligned at both ends — so there is no orphaned settle after the frame stops, and the resting framing is still precisely the designed one (`scale(1)` + `object-position: 60% 35%`).

`src/style.css:87-95` — add the initial overscale:

```css
.hero-media__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 60% 35%;
  opacity: 0;
  transform: scale(1.3);
  transform-origin: center;
  will-change: transform, opacity;
}
```

`src/main.js` — add one tween immediately after the existing growth tween (the one ending in `}, growthStart,\n  )`), inside section 5, at the same start position:

```js
  // Parallax: a foto tem a MESMA janela de tempo do frame, mas uma curva menos
  // extrema. Em curvas inOut, potências maiores correm mais no meio — então o
  // frame (power3) passa à frente da foto (power2) no miolo da animação e volta
  // a casar no fim. Esse atraso relativo é o parallax. Fim em scale(1) exato,
  // então o enquadramento em repouso continua sendo o do design.
  tl.to(
    heroMediaImgEl,
    {
      scale: 1,
      duration: growthDuration,
      ease: 'power2.inOut',
    },
    growthStart,
  )
```

## Repo conventions to follow

- `heroMediaImgEl` is already resolved at `src/main.js:14` — reuse it, do not re-query the DOM.
- Every tween in this file is positioned with an explicit computed variable (`growthStart` at `src/main.js:108`, `growthDuration` at `:109`). Reuse both by name so the two tweens can never drift apart.
- The file's convention is inline ease strings (`'power3.inOut'`, `'sine.inOut'`, `'power2.out'` — `src/main.js:57,71,99,116`). `'power2.inOut'` follows it; do not register a `CustomEase` for this.
- **Do not "correct" `1.3` down to the `0.9–0.97` range.** That rule in `AUDIT.md` §3 ("never `scale(0)`… target `scale(0.9–0.97)`") governs UI elements *popping in from smaller*. This is the opposite technique: a parallax overscale that *settles down* to 1. Clamping it to `0.97` would destroy the effect.

## Steps

1. In `src/style.css`, add `transform: scale(1.3);`, `transform-origin: center;` and `will-change: transform, opacity;` to the `.hero-media__img` rule. Change none of its existing properties — `object-fit: cover` and `object-position: 60% 35%` must stay exactly as they are, since the transform composes on top of them rather than replacing them.
2. In `src/main.js`, insert the commented `tl.to(heroMediaImgEl, { scale: 1, ... }, growthStart)` block from Target directly after the existing growth tween's closing `)`, before the `// 6. Overlay escuro...` comment.

## Boundaries

- Do NOT change the frame's growth tween — `width`, `height`, `duration`, `ease: 'power3.inOut'` and its start position all stay exactly as they are. The parallax comes from the *difference* between the two curves, so altering the frame's curve defeats it.
- Do NOT change `growthDuration` or `growthStart`, and do NOT give the image tween its own duration or start value. They must remain literally the same variables.
- Do NOT touch the photo crossfade tween (`heroMediaImgEl` `opacity` at `src/main.js:94-102`) — it is a separate, earlier beat.
- Do NOT add a reduced-motion branch. It is already covered: `body.no-anim .hero-media__img` (`src/style.css:254,261-262`) sets `transform: none`, and at specificity `(0,2,1)` it outranks the `.hero-media__img` rule's `(0,1,0)`, so the overscale is reset rather than stuck.
- Do NOT touch `src/grid.js`.
- If any cited code does not match what is quoted above, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts clean, no console errors. In the console after the intro finishes: `getComputedStyle(document.getElementById('hero-media-img')).transform` → `matrix(1, 0, 0, 1, 0, 0)` (i.e. settled at exactly scale 1, not left at 1.3).
- **Feel check** — this is the part that cannot be judged from the code, so do it properly:
  - Reload and watch the growth at DevTools Animations panel 10% playback. Pick a fixed landmark in the photo (the earring, the highlight on the cheekbone) and watch it against the frame's edge: mid-growth the landmark should visibly *trail* the expanding edge, then catch up as the frame settles. If the landmark tracks the edge rigidly, the effect is not there.
  - If the parallax is too subtle to notice at full speed, change **only** the image tween's ease to `'power1.inOut'` (a bigger gap from the frame's `power3.inOut` = more lag). If it is too strong / feels like the photo is sliding, go to `'power2.5.inOut'`. Do not adjust the `1.3` scale to tune strength — the curve gap is the tuning knob; the scale value controls how tight the initial crop is.
  - Confirm the final resting frame is unchanged from before this plan: the woman's eyes should sit at the same place they did previously (compare against `anim-frames/anim-5.jpg`).
  - **Performance**: record a DevTools Performance profile across the growth. The frame's `width`/`height` animation already forces layout each frame and this adds a composited transform on a large image on top of it. Confirm no dropped frames and no long-task spikes during the growth window. If frames drop, report it rather than silently reducing the effect.
  - Toggle `prefers-reduced-motion` and reload: the hero must appear immediately with the photo at scale 1 and correct framing — not zoomed in.
- **Done when**: the photo demonstrably lags the frame mid-growth at 10% playback, settles at exactly `scale(1)` with the original framing, the profile shows no dropped frames, and reduced-motion shows an unzoomed hero.
