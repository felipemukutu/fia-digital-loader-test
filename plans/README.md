# Animation plans — FIA Digital hero intro

Two batches of plans against the same page-load sequence in `src/main.js`
(`runIntro()`), `src/grid.js` and `src/style.css`.

- **001–004** — the 5-element fade-in cascade that plays *after* the hero
  image finishes growing to full-bleed (section `// 6. Overlay escuro…`).
- **005–008** — stage 1 (dot grid + counter), the growth itself, and headline
  typography.

| # | Title | Severity | Status |
| --- | --- | --- | --- |
| [005](005-center-dot-is-a-real-grid-dot.md) | Center cell becomes a real gradient dot that then grows | HIGH | **DONE** — as written |
| [006](006-image-parallax-during-growth.md) | Photo parallaxes against its frame during the growth | LOW (additive) | **DONE** — ease tuned to `power1.inOut` (4.6pp → 12.1pp divergence) |
| [007](007-slow-down-stage-one-loader.md) | Stage-1 loader slowed 1.72s → 2.10s | LOW | **DONE** — as written |
| [008](008-headline-text-wrap-balance.md) | `text-wrap: balance` on the H1 to kill orphan words | LOW | **DONE** — premise was wrong; fixed via `max-width: 400px` instead |
| [002](002-subtext-entrance-hierarchy.md) | Subtext split so it reads as secondary to the headline | MEDIUM | TODO (still valid) |
| [004](004-decorative-dots-materialize.md) | Decorative dots grid gets a subtle materialize | LOW (additive) | TODO (still valid) |
| [001](001-headline-entrance-hierarchy.md) | Headline gets its own confident entrance curve | MEDIUM | **SUPERSEDED** — shipped as a word-by-word `SplitText` reveal instead |
| [003](003-nav-internal-stagger.md) | Nav reveals logo → links → CTA instead of one block | LOW | **SUPERSEDED** — nav restructured to 2 blocks (logo, menu) instead of 3 |

## Recommended execution order

**005 → 007 → 006 → 008**, then 002 and 004 whenever.

- **005 first.** It is the only HIGH: it fixes a visible hole in the grid plus
  two registration bugs (the takeover square is teal `#08e7c7` where its
  neighbours are lime `#C2FA75`, and it has square corners where they have a
  3px radius). It also touches the growth tween (adding `borderRadius: 0`),
  so landing it before 006 avoids two plans editing that tween.
- **007 next.** Two constants, no overlap with anything — getting the final
  pacing in place makes every later feel-check happen at the real speed.
- **006 after those.** Its verification is almost entirely a feel-check
  against the growth, so it wants 005's clean handoff and 007's final timing
  already in place. It is the one plan whose target values may need tuning
  after looking at it (the plan says which knob to turn).
- **008 anytime.** Pure CSS on the H1, zero interaction with the other three.

**Line numbers:** 006, 007 and 008 cite `src/main.js` / `src/style.css` lines
as of the state *before* 005 is applied. 005 changes the line count in both
files, so if you run out of numeric order, locate the code by the quoted
snippets — each is unique in its file.

Plans 002 and 004 are independent of 005–008 (different elements, different
properties) and can run at any point.

## Observed but deliberately not planned

- **The growth animates `width`/`height`, not a transform** (`src/main.js`,
  section 5). `AUDIT.md` §5 says to animate `transform`/`opacity` only, and
  strictly speaking this is a violation — it forces layout every frame. It is
  left alone on purpose: the visual identity of the effect comes from
  `object-fit: cover` re-framing the photo as the box's aspect ratio changes
  from square to wide, which a `scale()` transform cannot reproduce (it would
  stretch the image instead of re-cropping it). The current approach is
  documented in a code comment and was validated on-device. Plan 006 adds a
  performance-profile step to confirm the added transform does not push it
  over budget.
- **The bottom-left notch in the grid stays.** Six cells are missing at the
  bottom-left to make room for the 72px percentage counter. That is correct,
  not a bug: the Figma asset itself contains exactly 99 of 105 cells for the
  same reason. Plan 005 brings us from 98 to 99 dots — i.e. to parity with
  Figma — by filling only the *center* cell.
- **5.1s total with replay on every load and no skip.** Plan 007 pushes the
  full sequence to ~5.1s. Replay-every-load and no-skip-button were both
  deliberate earlier decisions, so neither is re-opened here; 007 just records
  that the tradeoff grows slightly.

## Verifying 005–008 together

Reload with `prefers-reduced-motion` **off** (reduced motion skips the whole
timeline *and* `SplitText`, so it cannot validate any of these):

1. The grid sweeps right-to-left over ~2.1s with **no hole anywhere** — the
   center cell fills in with its row, in lime, like its neighbours.
2. The counter reaches exactly `100%` as the last leftmost dots land.
3. Nothing visibly changes in the middle at the handoff — no colour pop from
   lime to teal, no corner pop. Step through it at 10% playback.
4. The photo crossfades into that dot, then the frame grows; mid-growth a
   fixed landmark in the photo (the earring) visibly **trails** the expanding
   edge, catching up as the frame settles.
5. At full-bleed, the viewport corners are square (no white slivers).
6. The headline reveals word by word with **no single-word line**; `Autonomia`
   is still alone on line 1, and the headline's last line still shares a
   baseline with the right-hand subtext block.
