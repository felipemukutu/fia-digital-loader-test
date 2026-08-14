# 003 — Nav should reveal logo → links → CTA instead of fading in as one rigid bar

- **Status**: SUPERSEDED — the user asked for a 2-block stagger instead of 3
  (2026-08-07), matching the nav's actual Figma structure (logo, then a
  single wrapper containing links+CTA together). The nav markup now has
  `.nav__logo` and `.nav__menu` (the latter wrapping `.nav__links` +
  `.nav__cta`) as the two staggered blocks, animated in `src/main.js` with an
  0.08s offset between them. Do not execute this plan's 3-way split as
  written; the DOM structure it describes no longer matches the codebase.
- **Commit**: N/A (repositório sem git inicializado no momento da auditoria)
- **Severity**: LOW
- **Category**: Cohesion & tokens (missed stagger) / Easing & Duration / Physicality & origin

## Problem

`.nav` currently animates as a single element: the logo, the "Quem Somos"/"Cursos" links, and the "Entre em Contato" button all fade and slide in together, at the exact same instant, as one rigid block. Per the audit playbook's cohesion category: "Everything-at-once group entrances where a 30–80ms stagger belongs." A structural bar with three visually distinct groups is exactly this case — a small internal stagger will read as more orchestrated instead of one flat panel appearing.

Separately, the nav shares the same single-ease-for-opacity-and-position pattern flagged in plans 001/002, and its 16px offset is the same generic value used everywhere else, even though the nav is the most subtle/structural element in the cascade (chrome, not content) and should move the least.

`src/main.js:119` — current:

```js
tl.to('.nav', { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, growthEnd - 0.2)
```

`src/style.css:114-126` — current:

```css
.nav {
  position: absolute;
  z-index: 12;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 56px;
  padding: 20px 82px;
  opacity: 0;
  transform: translateY(-16px);
}
```

`src/style.css:234-242` — current reduced-motion fallback (includes `.nav` in the list that gets forced to `opacity:1; transform:none`):

```css
body.no-anim .hero-media__img,
body.no-anim .hero-media__overlay,
body.no-anim .nav,
body.no-anim .hero__headline,
body.no-anim .hero__subtext,
body.no-anim .hero__dots-decorative {
  opacity: 1;
  transform: none;
}
```

## Target

Move the `opacity`/`transform` starting state off `.nav` itself and onto its three direct children (`.nav__logo`, `.nav__links`, `.nav__cta`), so each can animate independently. `.nav` becomes a plain, always-visible layout container. Animate the three children with a 50ms stagger between them, each split into an opacity tween (`power1.out`, quick) and a `y` tween (the `easeOutStrong` custom ease from plan 001, same family as the headline/subtext but with a smaller, snappier offset appropriate to a thin UI bar).

`src/style.css:114-126` — remove `opacity`/`transform` from `.nav`, add them to the three children:

```css
.nav {
  position: absolute;
  z-index: 12;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: 56px;
  padding: 20px 82px;
}

.nav__logo {
  opacity: 0;
  transform: translateY(-10px);
}

.nav__links {
  display: flex;
  gap: 40px;
  align-items: center;
  opacity: 0;
  transform: translateY(-10px);
}

.nav__cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
  padding: 10px 18px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  opacity: 0;
  transform: translateY(-10px);
}
```

(`.nav__links` and `.nav__cta` keep every property they already had — only `opacity` and `transform` are added to each. `.nav__logo` currently has no dedicated CSS rule of its own; add one with just these two properties.)

`src/style.css:234-242` — update the reduced-motion selector list to target the new elements instead of `.nav`:

```css
body.no-anim .hero-media__img,
body.no-anim .hero-media__overlay,
body.no-anim .nav__logo,
body.no-anim .nav__links,
body.no-anim .nav__cta,
body.no-anim .hero__headline,
body.no-anim .hero__subtext,
body.no-anim .hero__dots-decorative {
  opacity: 1;
  transform: none;
}
```

`src/main.js` — replace the single nav tween at line 119:

```js
const navStart = growthEnd - 0.2
const navStaggerStep = 0.05
const navChildren = ['.nav__logo', '.nav__links', '.nav__cta']
navChildren.forEach((selector, i) => {
  const start = navStart + i * navStaggerStep
  tl.to(selector, { opacity: 1, duration: 0.3, ease: 'power1.out' }, start)
  tl.to(selector, { y: 0, duration: 0.5, ease: 'easeOutStrong' }, start)
})
```

## Repo conventions to follow

- This plan depends on the `easeOutStrong` custom ease from plan 001. If `src/main.js` does not yet contain this block under `import gsap from 'gsap'`, add it — otherwise it's already there, don't duplicate:

  ```js
  import { CustomEase } from 'gsap/CustomEase'
  // ...
  gsap.registerPlugin(CustomEase)
  CustomEase.create('easeOutStrong', '0.23, 1, 0.32, 1')
  ```

- 50ms (`0.05`) sits inside the audit playbook's recommended 30–80ms stagger range for group entrances — don't drift outside that band.
- Keep using explicit absolute timeline positions (`navStart + i * navStaggerStep`), matching every other position in this file (see `growthEnd - 0.05`, `growthEnd + 0.1`, etc.) — do not switch to GSAP's relative `"+=""` position syntax.

## Steps

1. If the `CustomEase` import + `easeOutStrong` registration is not already in `src/main.js`, add it under `import gsap from 'gsap'` (skip if already present from another plan).
2. In `src/style.css`, remove `opacity: 0;` and `transform: translateY(-16px);` from the `.nav` rule (lines ~124-125).
3. Add a new `.nav__logo { opacity: 0; transform: translateY(-10px); }` rule (there is currently only a `.nav__logo img { ... }` rule sizing the image inside it — add the new `.nav__logo` rule as a sibling, don't merge it into the `img` rule).
4. Add `opacity: 0;` and `transform: translateY(-10px);` to the existing `.nav__links` rule.
5. Add `opacity: 0;` and `transform: translateY(-10px);` to the existing `.nav__cta` rule.
6. In the `body.no-anim` selector list (currently `src/style.css:234-239`), replace `body.no-anim .nav,` with `body.no-anim .nav__logo,\nbody.no-anim .nav__links,\nbody.no-anim .nav__cta,`.
7. In `src/main.js`, replace the single nav tween at line 119 with the `navChildren.forEach(...)` block shown in Target.

## Boundaries

- Do NOT change the nav's overall start time relative to `growthEnd` (`growthEnd - 0.2`) — only the internal 50ms spread across its three children is new.
- Do NOT change `.nav`'s layout properties (`display`, `gap`, `padding`, positioning) — this plan only touches the animation-related `opacity`/`transform` properties.
- Do NOT touch `.hero__headline`, `.hero__subtext`, `.hero-media__overlay`, or `.hero__dots-decorative` — covered by plans 001, 002, and 004.
- Do NOT touch anything before the `// 6. Overlay escuro...` section of `src/main.js`.
- If the current code at any cited location does not match what's quoted above, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run dev` starts without errors; no console warnings about missing selectors or unrecognized eases.
- **Feel check**: reload and watch the nav appear as the hero image finishes growing.
  - The logo should visibly lead, followed a beat later by "Quem Somos"/"Cursos", followed a beat after that by the "Entre em Contato" button — a clear left-to-right reveal order, not a single flash.
  - The stagger should read as quick and organized, never slow enough to feel like the nav is "assembling" piece by piece — 50ms between starts should be subtle.
  - In DevTools Animations panel, filter to the three nav child tweens and confirm their start times are offset by exactly 50ms each.
  - Toggle `prefers-reduced-motion` and reload: logo, links, and CTA should all appear immediately and fully in place (verify the updated `body.no-anim` selector list is catching all three — nothing should be stuck at `opacity: 0`).
- **Done when**: `.nav` itself has no `opacity`/`transform` styling left, its three children each animate independently with a 50ms stagger and the shared `easeOutStrong` ease on `y`, and the reduced-motion fallback still shows a fully visible nav with no stuck-invisible children.
