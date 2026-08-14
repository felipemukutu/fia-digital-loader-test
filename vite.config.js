import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))

const INCLUDE_RE = /^([ \t]*)<!--\s*@include\s+(\S+)\s*-->/gm

/**
 * Includes de HTML estático: `<!-- @include caminho/arquivo.html -->` é
 * substituído pelo conteúdo do arquivo (caminho relativo à raiz do projeto).
 * Existe pra que index.html e v2.html compartilhem exatamente o mesmo markup
 * de hero — se as duas páginas divergirem, a comparação entre as animações
 * deixa de ser válida.
 */
function htmlIncludes() {
  return {
    name: 'html-includes',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(INCLUDE_RE, (_match, indent, file) =>
          readFileSync(resolve(root, file), 'utf8')
            .trimEnd()
            .split('\n')
            .map((line) => (line ? indent + line : line))
            .join('\n'),
        )
      },
    },
    // transformIndexHtml não registra o partial como dependência, então o HMR
    // não o observa sozinho: forçamos reload quando ele muda.
    handleHotUpdate({ file, server }) {
      if (file.endsWith('.partial.html')) {
        server.ws.send({ type: 'full-reload' })
        return []
      }
    },
  }
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/fia-digital-loader-test/' : '/',
  plugins: [htmlIncludes()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        v2: resolve(root, 'v2.html'),
      },
    },
  },
}))
