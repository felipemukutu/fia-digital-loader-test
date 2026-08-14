// v1 — versão original: o dot central e a foto crescem JUNTOS até full-bleed.
// O miolo específico desta versão está aqui; as peças compartilhadas com a v2
// (reveal do grid, contador, entrada do hero) vêm de intro.js.
import { els, revealGrid, runCounter, enterHero, startIntro } from './intro.js'

startIntro((tl) => {
  // 1 + 2. Reveal do grid e contador de porcentagem, terminando juntos.
  const gridRevealEnd = revealGrid(tl)
  runCounter(tl, gridRevealEnd + 0.1)

  // 3. A célula central é um dot normal do grid (revelada no stagger junto com
  //    as vizinhas). Aqui o hero-media só assume o lugar dela: mesma posição,
  //    tamanho, cor e raio, então a troca é invisível — por isso um set() e não
  //    um fade (um crossfade entre dois elementos idênticos não agrega nada e
  //    pode expor blend nas bordas).
  const centerDotStart = gridRevealEnd
  tl.set(els.media, { opacity: 1 }, centerDotStart)

  // 4. O dot central troca de cor sólida pra foto (crossfade suave).
  const crossfadeStart = centerDotStart + 0.3
  tl.to(
    els.mediaImg,
    {
      opacity: 1,
      duration: 0.45,
      ease: 'sine.inOut',
    },
    crossfadeStart,
  )

  // 5. Crescimento: o dot central vira o background full-bleed do hero.
  //    power3.inOut, com duração maior, lê como um zoom cinematográfico contínuo
  //    em vez de um corte (curvas mais extremas como expo "somem" no meio do
  //    caminho e só "explodem" perto do fim quando a duração é curta).
  const growthStart = crossfadeStart + 0.25
  const growthDuration = 1.6
  tl.to(
    els.media,
    {
      width: '100vw',
      height: '100vh',
      borderRadius: 0,
      duration: growthDuration,
      ease: 'power3.inOut',
    },
    growthStart,
  )

  // Parallax: a foto tem a MESMA janela de tempo do frame, mas uma curva menos
  // extrema. Em curvas inOut, potências maiores correm mais no meio — então o
  // frame (power3) passa à frente da foto (power2) no miolo da animação e volta
  // a casar no fim. Esse atraso relativo é o parallax. Fim em scale(1) exato,
  // então o enquadramento em repouso continua sendo o do design.
  tl.to(
    els.mediaImg,
    {
      scale: 1,
      duration: growthDuration,
      ease: 'power1.inOut',
    },
    growthStart,
  )

  // 6. Overlay + nav + headline + subtexto + dots decorativos.
  enterHero(tl, growthStart + growthDuration)
})
