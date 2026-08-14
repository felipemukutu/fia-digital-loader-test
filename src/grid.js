// Geometria e cor extraídas do asset original do Figma (node 1839:1257, page "Anim").
export const COLS = 15
export const ROWS = 7
export const PITCH = 93 // px, distância entre dots (~93px no Figma)
export const DOT_SIZE = 16 // px

// Recorte reservado para o contador de porcentagem: 3 colunas x 2 linhas no canto inferior-esquerdo.
const NOTCH_COLS = 3
const NOTCH_ROWS = 2

// Coluna central (0-indexada): col 7 de 15 = centro exato do grid.
export const CENTER_COL = Math.floor(COLS / 2)
export const CENTER_ROW = Math.floor(ROWS / 2)

const COLOR_START = [0xc2, 0xfa, 0x75] // #C2FA75
const COLOR_END = [0x08, 0xe7, 0xc7] // #08E7C7
const COLOR_THRESHOLD = 0.567336 // ponto onde o gradiente começa a migrar pro teal

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t)
}

function colorForColumn(col) {
  const t = col / (COLS - 1)
  if (t <= COLOR_THRESHOLD) {
    return `rgb(${COLOR_START.join(',')})`
  }
  const localT = (t - COLOR_THRESHOLD) / (1 - COLOR_THRESHOLD)
  const r = lerp(COLOR_START[0], COLOR_END[0], localT)
  const g = lerp(COLOR_START[1], COLOR_END[1], localT)
  const b = lerp(COLOR_START[2], COLOR_END[2], localT)
  return `rgb(${r},${g},${b})`
}

function isNotched(col, row) {
  return row >= ROWS - NOTCH_ROWS && col < NOTCH_COLS
}

export const GRID_WIDTH = (COLS - 1) * PITCH + DOT_SIZE
export const GRID_HEIGHT = (ROWS - 1) * PITCH + DOT_SIZE

/**
 * Monta o grid de dots dentro de `container` e retorna a lista de dots.
 * A célula central é um dot normal (mesma cor do gradiente, mesmo raio) e
 * recebe data-center="true": o "hero-media" é sobreposto exatamente sobre
 * ela no fim do stage 1 pra assumir o lugar dela sem transição visível.
 */
export function buildGrid(container) {
  const dots = []

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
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
    }
  }

  return dots
}
