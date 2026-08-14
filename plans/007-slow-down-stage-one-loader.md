# 007 — Slow down the stage-1 loader (grid reveal + counter)

- **Status**: DONE — applied as written, no deviations. Verified the derived
  chain against the table below: `gridRevealEnd` 2.10s, counter 2.20s,
  crossfade 2.40s, growth 2.65→4.25s, total 5.10s. No temporary logging left
  behind.
- **Commit**: N/A (repository is not git-initialized)
- **Severity**: LOW
- **Category**: Easing & duration
- **Estimated scope**: 1 file (`src/main.js`), 2 numeric constants

> **Line numbers are as of the file state before plans 005/006 are applied.**
> Both constants are unique in the file; locate them by name if numbers shifted.

## Problem

Stage 1 (the dot-grid sweep with the 0→100% counter) currently completes in **1.72s**, which is faster than the deliberate, cinematic pacing the rest of the sequence has. `src/main.js:46-49`:

```js
  const maxCol = COLS - 1
  const colStaggerStep = 0.08
  const dotFadeDuration = 0.6
  const gridRevealEnd = maxCol * colStaggerStep + dotFadeDuration
```

With `maxCol = 14` that is `14 × 0.08 + 0.6 = 1.72s`.

## Target

Widen both the per-column stagger and each dot's fade so stage 1 lands at **2.10s** (+22%), while leaving every downstream beat's *relative* spacing untouched — they are all derived from `gridRevealEnd`, so they shift automatically and keep their existing gaps.

```js
  const maxCol = COLS - 1
  const colStaggerStep = 0.1
  const dotFadeDuration = 0.7
  const gridRevealEnd = maxCol * colStaggerStep + dotFadeDuration
```

`14 × 0.1 + 0.7 = 2.10s`.

Resulting timeline, before → after (all derived, no other edits needed):

| Beat | Source | Before | After |
| --- | --- | --- | --- |
| grid reveal ends / counter hits 100% | `gridRevealEnd` | 1.72s | **2.10s** |
| counter tween length | `gridRevealEnd + 0.1` | 1.82s | 2.20s |
| `.hero-media` takes over center dot | `centerDotStart` | 1.72s | 2.10s |
| photo crossfade starts | `crossfadeStart` | 2.02s | 2.40s |
| growth starts | `growthStart` | 2.27s | 2.65s |
| growth ends | `growthEnd` | 3.87s | 4.25s |
| full sequence ends | `growthEnd + 0.25 + 0.6` | 4.72s | **5.10s** |

Noted, not re-opened: at 5.10s with the intro replaying on every page load and no skip affordance, this is a long first-paint-to-usable window. Both of those were deliberate calls made earlier in this project (`replay every load`, `no skip button`), so this plan does not revisit them — it only records that the tradeoff grows slightly here.

## Repo conventions to follow

- Every downstream timing in `runIntro()` is computed from the one before it (`centerDotStart = gridRevealEnd` at `src/main.js:81`, `crossfadeStart = centerDotStart + 0.3` at `:93`, `growthStart = crossfadeStart + 0.25` at `:108`, `growthEnd = growthStart + growthDuration` at `:123`). That chain is exactly why only two constants need to change — preserve it, and do not hardcode any absolute time.
- GSAP durations in this file are plain seconds as unprefixed decimals (`0.6`, `1.6`, `0.45`). Write `0.1`, not `.1`.

## Steps

1. In `src/main.js`, change `const colStaggerStep = 0.08` to `const colStaggerStep = 0.1`.
2. In `src/main.js`, change `const dotFadeDuration = 0.6` to `const dotFadeDuration = 0.7`.

That is the entire change. Do not edit anything else.

## Boundaries

- Do NOT touch `growthDuration` (`1.6`, `src/main.js:109`). The user asked for the *loader* to be slower, not the image growth — the growth's feel is already approved.
- Do NOT touch the post-growth cascade offsets (`growthEnd - 0.35`, `- 0.2`, `- 0.05`, `+ 0.1`, `+ 0.25`) or the `0.3` / `0.25` gaps between the center-dot, crossfade and growth beats. They are relative to `gridRevealEnd` and must keep their current spacing.
- Do NOT change the eases (`'power2.out'` on the dots, `'power3.out'` on the counter).
- Do NOT change `PITCH`, `DOT_SIZE`, `COLS`, `ROWS` or anything in `src/grid.js`.
- If either constant does not currently read `0.08` / `0.6`, STOP and report instead of improvising.

## Verification

- **Mechanical**: read the code back and confirm `14 * 0.1 + 0.7 === 2.1`. Optionally, temporarily add `console.log(tl.duration())` inside the timeline's `onComplete` (`src/main.js:37-40`), reload, confirm it logs approximately `5.1`, then **remove the log**.
- **Feel check**: reload and watch stage 1.
  - The right-to-left sweep should feel unhurried but must not stall — no column should sit visibly waiting for the next.
  - The counter must still reach exactly `100%` at the same instant the last (leftmost) dots finish. If `100%` lands noticeably before the sweep completes, the counter's `gridRevealEnd + 0.1` coupling was broken — recheck step 1/2 rather than adjusting the counter.
  - The whole sequence should still feel like one continuous piece, not "slow loader, then a separate fast animation."
  - Toggle `prefers-reduced-motion` and reload: instant final hero, unaffected by these constants.
- **Done when**: stage 1 measures ~2.1s, the full sequence ~5.1s, `100%` still coincides exactly with the end of the sweep, and no temporary logging is left behind.
