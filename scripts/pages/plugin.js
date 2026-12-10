// Vite plugin: renders the static pages' HTML into their entry files.
// An entry carries `<!--page:NAME-->` in its <head> and `<!--page-head-->` /
// `<!--page-body-->` markers; the markup comes from scripts/pages/render.js
// with the data from src/pages/data.js. In a build that data module is first
// compiled once for Node (same alias and asset hashes as the client build);
// the dev server loads it directly.
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { PAGES } from './render.js'

const DATA = 'src/pages/data.js'

export function staticPages({ root, alias }) {
  let server = null
  let built = null

  async function loadData() {
    if (server) return (await server.ssrLoadModule(`/${DATA}`)).data
    if (!built) {
      const tmp = path.join(os.tmpdir(), `ismail-pages-data-${process.pid}`)
      await build({
        configFile: false,
        root,
        logLevel: 'warn',
        resolve: { alias },
        build: { ssr: path.join(root, DATA), outDir: tmp, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'data.mjs' } } },
      })
      built = (await import(`${pathToFileURL(path.join(tmp, 'data.mjs')).href}?t=${Date.now()}`)).data
    }
    return built
  }

  return {
    name: 'ismail-static-pages',
    configureServer(s) {
      server = s
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const m = html.match(/<!--page:(\w+)-->/)
        if (!m) return html
        const render = PAGES[m[1]]
        if (!render) throw new Error(`unknown page ${m[1]}`)
        const { head, body } = render(await loadData())
        return html.replace(m[0], '').replace('<!--page-head-->', head).replace('<!--page-body-->', body)
      },
    },
  }
}
