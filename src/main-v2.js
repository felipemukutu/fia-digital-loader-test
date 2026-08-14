// v2 — a foto já está no tamanho final o tempo todo; o dot central é só uma
// JANELA (clip-path) que se abre sobre ela. Além disso o grid tem uma saída
// radial: apaga de fora pra dentro e "entrega" o movimento pro dot central.
// As peças compartilhadas com a v1 vêm de intro.js.
import { CustomEase } from 'gsap/CustomEase'
import { els, dots, revealGrid, runCounter, enterHero, startIntro } from './intro.js'
import { CENTER_COL, CENTER_ROW, DOT_SIZE } from './grid.js'

// Abertura da janela: quase parada no começo e ganhando velocidade até o fim
// (P1 em y=0 zera a velocidade inicial; P2 em (0.8, 0.45) deixa a inclinação
// final ~2.7x a média). O oposto da v1, que é inOut simétrico.
CustomEase.create('easeRevealIn', '0.55, 0, 0.8, 0.45')

const DOT_RADIUS = 3 // px, mesmo raio de .loader-dot

// Saída radial do grid: EXIT_SPAN é o intervalo entre a borda externa e o miolo
// COMEÇAREM a sumir; EXIT_FADE é quanto cada dot leva pra apagar.
const EXIT_SPAN = 0.6
const EXIT_FADE = 0.4

// Mais curta que o crescimento da v1 (1.6s) de propósito: com a curva slow-in a
// janela cobre ~54% da distância só nos últimos 25% do tempo, então a mesma
// duração leria como mais arrastada no começo do que a v1.
const REVEAL_DURATION = 1.35

// A cascata do hero é idêntica à v1, mas a v1 podia sobrepô-la à cauda do
// crescimento porque power3.inOut já está 99% aberto a 87% do tempo. Aqui a
// curva slow-in só chega em 69% nesse mesmo ponto — sobrepor deixaria o nav
// entrando sobre a faixa branca ainda visível acima da janela. Este atraso
// coloca a cascata logo depois da janela encostar nas bordas, preservando os
// tweens originais em vez de reescrevê-los.
const HERO_LAG = 0.25

startIntro((tl) => {
  // 1 + 2. Reveal do grid e contador — idênticos à v1.
  const gridRevealEnd = revealGrid(tl)
  runCounter(tl, gridRevealEnd + 0.1)

  // 3. hero-media assume o lugar do dot central. Aqui ele já é um elemento do
  //    tamanho da viewport com a foto no enquadramento final; o clip-path
  //    inicial (em style.css) recorta exatamente os 16px do dot central, então
  //    visualmente a troca continua invisível, como na v1.
  const centerDotStart = gridRevealEnd
  tl.set(els.media, { opacity: 1 }, centerDotStart)

  // 4. O dot troca de cor sólida pra foto (crossfade suave), ainda com 16px.
  const crossfadeStart = centerDotStart + 0.3
  tl.to(els.mediaImg, { opacity: 1, duration: 0.45, ease: 'sine.inOut' }, crossfadeStart)

  // 5. Saída do grid: onda radial de fora pra dentro, começando logo depois do
  //    contador cravar 100%.
  const exitStart = centerDotStart + 0.35
  exitGridRadially(tl, exitStart)

  // 6. A janela abre quando a onda chega no miolo — os dots centrais estão
  //    apagando exatamente enquanto o dot da imagem começa a crescer, então uma
  //    coisa emenda na outra em vez de acontecerem em sequência.
  const revealStart = exitStart + EXIT_SPAN * 0.9
  const revealEnd = revealStart + REVEAL_DURATION
  openClipWindow(tl, revealStart, REVEAL_DURATION)

  // 7. Overlay + nav + headline + subtexto + dots decorativos — mesmos tweens,
  //    durações e curvas da v1; só a âncora muda (ver HERO_LAG).
  enterHero(tl, revealEnd + HERO_LAG)
})

/**
 * Abre a janela de clip do dot central (16px, raio 3px) até a viewport inteira.
 *
 * Um proxy tweenado + clip-path escrito no onUpdate, em vez de tweenar a string
 * direto: dá controle exato sobre os 4 lados e o raio ao mesmo tempo, e ler
 * innerWidth/innerHeight a cada frame mantém o recorte correto se a janela for
 * redimensionada no meio da animação.
 */
function openClipWindow(tl, start, duration) {
  const state = { t: 0 }

  tl.to(
    state,
    {
      t: 1,
      duration,
      ease: 'easeRevealIn',
      onUpdate: () => {
        const remaining = 1 - state.t
        const insetX = ((window.innerWidth - DOT_SIZE) / 2) * remaining
        const insetY = ((window.innerHeight - DOT_SIZE) / 2) * remaining
        const radius = DOT_RADIUS * remaining
        els.media.style.clipPath = `inset(${insetY}px ${insetX}px ${insetY}px ${insetX}px round ${radius}px)`
      },
    },
    start,
  )
}

/**
 * Apaga o grid de fora pra dentro. O atraso de cada dot é proporcional à sua
 * distância até a célula central (o pitch é uniforme, então distância em
 * unidades de grid já é proporcional à distância real em px) — o que produz uma
 * frente de onda circular convergindo no centro, e não um sweep retangular.
 *
 * O dot central fica de fora: ele é o que vira a foto.
 */
function exitGridRadially(tl, start) {
  const outer = dots
    .filter(({ col, row }) => !(col === CENTER_COL && row === CENTER_ROW))
    .map((dot) => ({ el: dot.el, dist: Math.hypot(dot.col - CENTER_COL, dot.row - CENTER_ROW) }))

  const maxDist = outer.reduce((max, { dist }) => Math.max(max, dist), 0)
  const startFor = (dist) => start + (1 - dist / maxDist) * EXIT_SPAN

  // power2.in: cada dot segura o brilho e cai rápido no fim, o que deixa a
  // frente da onda mais nítida do que um fade linear.
  outer.forEach(({ el, dist }) => {
    tl.to(el, { opacity: 0, duration: EXIT_FADE, ease: 'power2.in' }, startFor(dist))
  })

  // O contador sai junto com os dots da região dele — o recorte reservado pra
  // ele ocupa cols 0-2 / rows 5-6, então o centro de massa é (1, 5.5).
  tl.to(
    els.percent,
    { opacity: 0, duration: EXIT_FADE, ease: 'power2.in' },
    startFor(Math.hypot(1 - CENTER_COL, 5.5 - CENTER_ROW)),
  )
}
