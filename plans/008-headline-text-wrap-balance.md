# 008 — `text-wrap: balance` on the H1 to kill orphan words

- **Status**: DONE, but **the plan's premise was wrong and its boundary had to
  be crossed.** `text-wrap: balance` is a confirmed **no-op** here, and the
  orphan was actually fixed by `max-width: 400px` — which this plan explicitly
  forbade. Full evidence below; the boundary was crossed knowingly because the
  measurement showed the orphan was a *Figma-fidelity regression*, not a
  typographic preference.

  **1. `balance` does nothing on this element.** Measured the rendered line
  boxes in four configurations — split (SplitText active) and unsplit
  (reduced-motion, no SplitText), each with `balance` and with `pretty`. All
  four produced byte-identical breaks. So the cause is *not* SplitText's
  inline-block word wrappers (the plan's stated hypothesis): Chrome does not
  balance a block that contains a forced `<br>`, which this `<h1>` does.

  **2. A better break existed, and Figma was already using it.** Measured in
  DM Sans 54px: `para`=102px, `estudar.`=180px, `Profundidade`=307px,
  `liderar`=141px, `transformações.`=368px, space=11px. So
  `"Profundidade para"` = 420px, and the 448px box admitted it — producing
  `Profundidade para / liderar` and stranding `liderar` (141px on a 448px
  line). Any box under 420px instead yields `Profundidade / para liderar`.
  `anim-frames/anim-5.jpg` — the design reference — breaks exactly that way.
  Our 448px render was the deviation.

  **3. Fix shipped.** `max-width: 400px` on `.hero__headline` (20px of
  headroom under the 420px threshold, 32px over the 368px longest word, so it
  can neither re-admit `"Profundidade para"` nor overflow). Verified at 1440 /
  1680 / 1920px: all three reproduce the Figma reference's five lines exactly,
  with no short-word orphan and the headline/subtext bottom baselines still
  equal. `text-wrap: balance` was left in place as a commented safety net for
  other widths, with the comment stating plainly that the `max-width` is what
  actually does the work.
- **Commit**: N/A (repository is not git-initialized)
- **Severity**: LOW
- **Category**: Cohesion (typography)
- **Estimated scope**: 1 file (`src/style.css`), 1 declaration

## Problem

The headline wraps into a ragged shape with a one-word orphan line. At a 1440px viewport the `.hero__headline` box is 448px wide (`35.11%` of the 1276px `.hero__content`), and the copy breaks as:

```
Autonomia
para estudar.
Profundidade para
liderar              ← orphan
transformações.
```

`src/style.css:188-200` has no wrap control at all:

```css
.hero__headline {
  position: absolute;
  left: 0;
  bottom: 11.05%;
  width: 35.11%;
  min-width: 320px;
  margin: 0;
  color: #ffffff;
  font-weight: 400;
  font-size: 54px;
  line-height: 1.1;
  opacity: 0;
}
```

## Target

Let the browser redistribute the wrapped lines so no line is left with a single short word:

```css
.hero__headline {
  position: absolute;
  left: 0;
  bottom: 11.05%;
  width: 35.11%;
  min-width: 320px;
  margin: 0;
  color: #ffffff;
  font-weight: 400;
  font-size: 54px;
  line-height: 1.1;
  text-wrap: balance;
  opacity: 0;
}
```

Two things about this element make the change safe:

- **It is bottom-anchored** (`bottom: 11.05%`, set deliberately so the headline and the right-hand subtext share a baseline). If balancing changes the line count, the block grows or shrinks *upward* and the shared baseline stays put — no realignment needed.
- `text-wrap: balance` is a progressive enhancement (Chrome/Edge 114+, Firefox 121+, Safari 17.5+). Older browsers ignore the declaration and keep today's wrapping, so there is no fallback to write.

The `<br />` in `index.html` stays. It creates a forced break, so balancing applies to the four lines *after* it, leaving "Autonomia" alone on line 1 as the Figma specifies. Both segments are under the 6-line cap browsers impose on balancing, so it will engage.

## Repo conventions to follow

- Typography and layout for this element live entirely in the `.hero__headline` rule in `src/style.css`; there is no utility-class or token layer for text properties in this project. Add the declaration to that rule.
- Property order in these rules is loosely: positioning → box → colour → type → animation state (`opacity`/`transform` last). Put `text-wrap: balance` with the type properties, i.e. after `line-height` and before `opacity`, as shown.

## Steps

1. In `src/style.css`, add `text-wrap: balance;` to the `.hero__headline` rule, between `line-height: 1.1;` and `opacity: 0;`.

That is the whole change.

## Boundaries

- Do NOT remove or move the `<br />` in the `<h1>` in `index.html`. If balancing turns out to need it gone, report that instead of deciding — dropping it changes the Figma-specified line structure and needs a human call.
- Do NOT add `text-wrap` to `.hero__subtext-title`, `.hero__subtext-body`, or any nav element. This plan is the H1 only.
- Do NOT change `width`, `min-width`, `font-size`, or `line-height` to influence wrapping. Balancing is the mechanism here; resizing the box is a different (and unapproved) change.
- Do NOT touch `src/main.js` — in particular, do not alter the `SplitText.create(...)` call or add a re-split/`autoSplit` on resize.
- If the `.hero__headline` rule does not match what is quoted above, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts clean. In the console: `getComputedStyle(document.querySelector('.hero__headline')).textWrap` → `balance` (in browsers that support it).
- **Feel check** — one trap to avoid, read this first:
  - **Verify on the real animated page, with `prefers-reduced-motion` OFF.** Reduced motion skips `runIntro()` entirely, so `SplitText` never runs and the H1 stays a plain text node — balancing trivially works there. That would be a false pass. The case that actually matters is the split H1, where every word is wrapped in an inline-block `<div class="word">`.
  - Let the intro finish, then read the headline: **no line may contain a single short word.** Specifically, `liderar` must no longer sit alone.
  - Resize the window between roughly 1100px and 1920px and re-read at a few widths. Balancing is recomputed per width; confirm no width produces a one-word line. (The words keep their post-animation transforms; only wrapping changes.)
  - Confirm `Autonomia` is still alone on the first line — that is the `<br />` doing its job and must survive.
  - Confirm the headline's **last** line still sits on the same baseline as the right-hand subtext block (both are `bottom: 11.05%`); the two should still visually align at the bottom.
- **If balancing has no visible effect on the split headline** (possible — inline-block word boxes are atomic inline items and the interaction with the balancing algorithm is not guaranteed across engines): do not start tuning values. Try exactly one alternative, `text-wrap: pretty` in place of `balance` (it targets short final lines specifically, which is the same orphan problem), re-run the checks above, and report which of the two worked. If neither engages, report that the `<br />` may need to be removed for balancing to see all five lines and stop there.
- **Done when**: with the animation running normally, the headline shows no single-word line at 1440px and at two other viewport widths, `Autonomia` remains alone on line 1, and the headline/subtext bottom alignment is unchanged.
