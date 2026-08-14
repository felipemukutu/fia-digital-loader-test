// Peças compartilhadas pelas duas variações do intro (main.js e main-v2.js).
// O que muda entre as versões é só o miolo — COMO o dot central vira o hero.
// Reveal do grid, contador e a cascata de entrada do hero são idênticos, então
// moram aqui: qualquer ajuste neles vale para as duas páginas ao mesmo tempo.
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { SplitText } from 'gsap/SplitText'
import './style.css'
import { buildGrid, COLS, GRID_WIDTH, GRID_HEIGHT } from './grid.js'

gsap.registerPlugin(CustomEase, SplitText)
CustomEase.create('easeOutStrong', '0.23, 1, 0.32, 1')

export const els = {
  loader: document.getElementById('loader'),
  grid: document.getElementById('loader-grid'),
  percent: document.getElementById('loader-percent'),
  media: document.getElementById('hero-media'),
  mediaImg: document.getElementById('hero-media-img'),
  overlay: document.getElementById('hero-overlay'),
  headline: document.getElementById('hero-headline'),
}

els.grid.style.setProperty('--grid-width', `${GRID_WIDTH}px`)
els.grid.style.width = `${GRID_WIDTH}px`
els.grid.style.height = `${GRID_HEIGHT}px`

export const dots = buildGrid(els.grid)

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Ponto de entrada das duas variações. `buildTimeline(tl)` monta o miolo
 * específico da versão; o resto (guarda de reduced-motion, limpeza do loader)
 * é igual nos dois casos.
 */
export function startIntro(buildTimeline) {
  if (prefersReducedMotion) {
    document.body.classList.add('no-anim')
    document.body.classList.remove('is-loading')
    els.percent.textContent = '100%'
    return
  }

  document.body.classList.add('is-animating')

  const tl = gsap.timeline({
    onComplete: () => {
      els.loader.remove()
      document.body.classList.remove('is-animating', 'is-loading')
    },
  })

  buildTimeline(tl)

  // Em dev, expõe a timeline pra dar scrub manual no console e comparar os
  // mesmos instantes nas duas versões (ex.: `__intro.pause().time(3.0)`).
  if (import.meta.env.DEV) {
    window.gsap = gsap
    window.__intro = tl
  }
}

/**
 * Stage 1 — reveal do grid: varredura da direita pra esquerda, sincronizada por
 * coluna, com borda suave (colunas adjacentes se sobrepõem no fade). power2.out
 * dá um assentamento mais "premium" a cada dot do que uma curva quase linear.
 * Retorna o instante em que o último dot termina de aparecer.
 */
export function revealGrid(tl) {
  const maxCol = COLS - 1
  const colStaggerStep = 0.1
  const dotFadeDuration = 0.7

  dots.forEach(({ el, col }) => {
    tl.to(
      el,
      {
        opacity: 1,
        duration: dotFadeDuration,
        ease: 'power2.out',
      },
      (maxCol - col) * colStaggerStep,
    )
  })

  return maxCol * colStaggerStep + dotFadeDuration
}

/**
 * Contador de porcentagem, 0 -> 100, terminando junto com o reveal do grid.
 * power3.out: assentamento mais firme e deliberado em 100% do que power2.
 */
export function runCounter(tl, duration) {
  const counter = { value: 0 }
  tl.to(
    counter,
    {
      value: 100,
      duration,
      ease: 'power3.out',
      onUpdate: () => {
        els.percent.textContent = `${Math.round(counter.value)}%`
      },
    },
    0,
  )
}

/**
 * Stage 2 — overlay escuro + elementos do hero aparecem suavemente, em cascata,
 * com uma leve sobreposição na cauda do crescimento pra não parecer um corte.
 * `growthEnd` é o instante em que a foto chega em full-bleed.
 */
export function enterHero(tl, growthEnd) {
  tl.to(els.overlay, { opacity: 1, duration: 0.5, ease: 'power2.out' }, growthEnd - 0.35)

  // Nav em 2 blocos (logo | menu com links+cta), com um pequeno stagger entre eles.
  const navStart = growthEnd - 0.2
  const navStaggerStep = 0.08
  ;['.nav__logo', '.nav__menu'].forEach((selector, i) => {
    const start = navStart + i * navStaggerStep
    tl.to(selector, { opacity: 1, duration: 0.35, ease: 'power1.out' }, start)
    tl.to(selector, { y: 0, duration: 0.55, ease: 'easeOutStrong' }, start)
  })

  // Headline: split por palavras, cada uma sobe e assenta com um pequeno stagger,
  // em vez do bloco inteiro entrando de uma vez.
  const headlineStart = growthEnd - 0.05
  const split = SplitText.create(els.headline, { type: 'words', wordsClass: 'word' })
  gsap.set(split.words, { opacity: 0, y: 20 })
  gsap.set(els.headline, { opacity: 1 })
  tl.to(
    split.words,
    {
      opacity: 1,
      y: 0,
      duration: 0.7,
      stagger: 0.05,
      ease: 'easeOutStrong',
    },
    headlineStart,
  )

  tl.to('.hero__subtext', { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' }, growthEnd + 0.1)
  tl.to('.hero__dots-decorative', { opacity: 1, duration: 0.6, ease: 'power2.out' }, growthEnd + 0.25)
}
