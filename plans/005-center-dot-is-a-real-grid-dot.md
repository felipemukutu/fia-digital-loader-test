# 005 — Center cell must be a real gradient dot that then becomes the growing image

- **Status**: DONE — applied as written, no deviations. Verified: 99 dots,
  1 `[data-center]`, center dot and `.hero-media` both computing
  `rgb(194, 250, 117)` and `3px` radius, both centred at (720, 512) at 16×16,
  radius reaching `0px` at full-bleed. Frame-by-frame across the 2.10s handoff
  shows no hole, no colour pop, no corner pop.
- **Commit**: N/A (repository is not git-initialized)
- **Severity**: HIGH
- **Category**: Physicality & origin / Cohesion
- **Estimated scope**: 3 files (`src/grid.js`, `src/style.css`, `src/main.js`), ~15 lines

## Problem

Three separate defects combine into one visible artifact: during the grid reveal there is a **hole** in the middle of the grid, and then a **teal, sharp-cornered** square pops into that hole — while every neighbouring dot in that row is **lime and 3px-rounded**.

**(a) The center cell is skipped entirely**, so the grid renders 98 dots instead of the 99 the Figma asset has (`105` cells − `6` reserved for the percentage counter). `src/grid.js:52`:

```js
if (isNotched(col, row)) continue
if (col === CENTER_COL && row === CENTER_ROW) continue
```

**(b) Wrong colour on the takeover element.** The grid's own gradient function returns `rgb(194,250,117)` (`#C2FA75`, lime) for the center column — verified: `CENTER_COL` is `7`, `t = 7/14 = 0.5`, which is `<= COLOR_THRESHOLD` (`0.567336`), so `colorForColumn(7)` returns `COLOR_START` unchanged. But `src/style.css:82` paints the takeover element teal:

```css
.hero-media {
  background: var(--color-teal);   /* #08e7c7 — wrong, neighbours are #C2FA75 */
}
```

**(c) Wrong corner radius on the takeover element.** `src/style.css:50-56` gives every dot a 3px radius; `.hero-media` (`src/style.css:73-85`) has none, so the takeover square has hard corners.

Two stale comments also describe the old behaviour and will mislead the next reader — `src/grid.js:43-44`:

```js
 * Monta o grid de dots dentro de `container` e retorna a lista de dots
 * (exceto a célula central, que é o "hero-media" por cima do grid).
```

and `src/main.js:79-80`:

```js
  // 3. O dot central só aparece DEPOIS que o grid termina de revelar — não faz
  //    parte do stagger, é o próximo beat da sequência.
```

## Target

The center cell becomes an ordinary grid dot — same gradient colour, same radius, revealed by the same stagger as its neighbours. `.hero-media` is then made visible **instantly and invisibly** on top of it at the exact same size, position, colour and radius, so the handoff is undetectable; the first visible change to that dot is the photo crossfade that already follows. The radius squares off to `0` as part of the existing growth tween, so the full-bleed background has no rounded-corner slivers.

This works because the geometry already lines up exactly — verified: grid is `1318×574` centred in a `1440×1024` viewport, so the center dot's box lands at `left: 712px, top: 504px`, size `16px`, giving a centre of **(720, 512)**, which is precisely the viewport centre that `.hero-media` is pinned to via `top:50%; left:50%; transform: translate(-50%,-50%)`.

`src/grid.js` — delete only the center-cell skip, and tag the cell instead:

```js
      if (isNotched(col, row)) continue

      const isCenter = col === CENTER_COL && row === CENTER_ROW
      const el = document.createElement('div')
      el.className = 'loader-dot'
      if (isCenter) el.dataset.center = 'true'
      el.style.left = `${col * PITCH}px`
      el.style.top = `${row * PITCH}px`
      el.style.backgroundColor = colorForColumn(col)
      container.appendChild(el)

      dots.push({ el, col, row })
```

`src/grid.js:42-45` — corrected docblock:

```js
/**
 * Monta o grid de dots dentro de `container` e retorna a lista de dots.
 * A célula central é um dot normal (mesma cor do gradiente, mesmo raio) e
 * recebe data-center="true": o "hero-media" é sobreposto exatamente sobre
 * ela no fim do stage 1 pra assumir o lugar dela sem transição visível.
 */
```

`src/style.css:1-5` — add the lime token next to the existing teal one:

```css
:root {
  --color-green-dark: #084734;
  --color-teal: #08e7c7;
  /* Cor do gradiente do grid na coluna central (COLOR_START em grid.js).
     .hero-media assume o lugar do dot central, então precisa da MESMA cor. */
  --color-lime: #c2fa75;
  --dot-size: 16px;
}
```

`src/style.css:73-85` — match the dot exactly:

```css
.hero-media {
  position: fixed;
  top: 50%;
  left: 50%;
  width: var(--dot-size);
  height: var(--dot-size);
  transform: translate(-50%, -50%);
  overflow: hidden;
  z-index: 10;
  background: var(--color-lime);
  border-radius: 3px;
  opacity: 0;
  will-change: width, height, opacity;
}
```

`src/main.js:79-90` — replace the now-pointless 0.4s fade with an instant set:

```js
  // 3. A célula central é um dot normal do grid (revelada no stagger junto com
  //    as vizinhas). Aqui o hero-media só assume o lugar dela: mesma posição,
  //    tamanho, cor e raio, então a troca é invisível — por isso um set() e não
  //    um fade (um crossfade entre dois elementos idênticos não agrega nada e
  //    pode expor blend nas bordas).
  const centerDotStart = gridRevealEnd
  tl.set(heroMediaEl, { opacity: 1 }, centerDotStart)
```

`src/main.js:110-119` — add `borderRadius: 0` to the **existing** growth tween (do not change its other values):

```js
  tl.to(
    heroMediaEl,
    {
      width: '100vw',
      height: '100vh',
      borderRadius: 0,
      duration: growthDuration,
      ease: 'power3.inOut',
    },
    growthStart,
  )
```

## Repo conventions to follow

- Colour tokens live in `:root` in `src/style.css:1-5` (`--color-green-dark`, `--color-teal`, `--dot-size`). Add `--color-lime` there; do not hardcode `#c2fa75` at the use site.
- The grid's colours are computed in JS from `COLOR_START`/`COLOR_END` in `src/grid.js:15-17`. `--color-lime` must stay equal to `COLOR_START` (`#c2fa75`) — the comment in the Target block above records that coupling.
- Timeline positions are always explicit computed variables (`centerDotStart`, `crossfadeStart`, `growthStart` — `src/main.js:81,93,108`), never GSAP's relative `"+="` syntax. Keep that.
- `CENTER_COL` / `CENTER_ROW` (`src/grid.js:12-13`) stay exported and stay used — the new `data-center` tag is what keeps them meaningful and makes the result verifiable in DevTools.

## Steps

1. In `src/grid.js`, delete line 52 (`if (col === CENTER_COL && row === CENTER_ROW) continue`) and restructure the loop body to add the `isCenter` / `el.dataset.center` lines exactly as shown in Target. Change nothing about `isNotched`, the notch constants, the colour function, or `PITCH`/`DOT_SIZE`.
2. In `src/grid.js`, replace the docblock at lines 42-45 with the corrected one from Target.
3. In `src/style.css`, add `--color-lime: #c2fa75;` (with the comment) to the `:root` block.
4. In `src/style.css`, change `.hero-media`'s `background: var(--color-teal);` to `background: var(--color-lime);` and add `border-radius: 3px;` directly beneath it.
5. In `src/main.js`, replace lines 79-90 (the comment plus the `tl.to(heroMediaEl, { opacity: 1, ... })` call) with the comment plus `tl.set(...)` from Target.
6. In `src/main.js`, add `borderRadius: 0,` to the growth tween's vars object (after `height: '100vh',`).

## Boundaries

- Do NOT remove or shrink the bottom-left notch. It is correct: the Figma asset has exactly 99 of 105 cells for this same reason, and the 72px percentage counter sits in that space.
- Do NOT change `colStaggerStep`, `dotFadeDuration`, or any timing value — slowing the loader is plan 007's job.
- Do NOT change the growth tween's `width`, `height`, `duration`, `ease`, or start position; only add `borderRadius: 0`.
- Do NOT add a tween that hides the underlying center dot. It needs no cleanup: `.hero-media` is `z-index: 10` and opaque while the loader grid sits at `z-index: 5`, so the dot is fully covered from the handoff onward, and `loaderEl.remove()` (`src/main.js:38`) disposes of it at the end.
- Do NOT touch `.hero-media__img` — the parallax is plan 006's job.
- If any cited line does not match what is quoted above, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts clean. In the browser console during stage 1:
  - `document.querySelectorAll('.loader-dot').length` → **99** (was 98; matches the Figma asset's 99 paths).
  - `document.querySelectorAll('[data-center]').length` → **1**.
  - `getComputedStyle(document.querySelector('[data-center]')).backgroundColor` → `rgb(194, 250, 117)`.
  - `getComputedStyle(document.getElementById('hero-media')).backgroundColor` → `rgb(194, 250, 117)` (identical to the line above — this equality is the whole point).
- **Feel check**: reload and watch the middle of the grid.
  - There must be **no hole** in the grid at any point during the reveal — the center cell fills in with its row, in lime, like its neighbours.
  - There must be **no colour pop and no corner pop** in the middle when stage 1 ends. Freeze around the end of the reveal (DevTools Animations panel at 10% playback) and step through: the center square should look unchanged until the photo starts crossfading into it.
  - At full-bleed, inspect the four viewport corners at 400% zoom: no white slivers from a leftover radius.
  - Toggle `prefers-reduced-motion` (Rendering panel) and reload: hero goes straight to the final state, no loader, no stuck dots.
- **Done when**: 99 dots render, the center dot and `.hero-media` report the identical computed `background-color`, the handoff is visually undetectable frame-by-frame, and the full-bleed background has square corners.
