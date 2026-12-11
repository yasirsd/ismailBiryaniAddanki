/**
 * Menu book integration suite (M3): the book inside the real site.
 *
 * Starts `vite preview` of this checkout's dist on a free port (or uses
 * PREVIEW_URL), checks it serves this build, then drives headless Chrome:
 * lazy loading, opening from the Menu section, closing (button, Escape,
 * Back) with exact scroll and focus restore, Lenis and ScrollTrigger state,
 * scrolling after close, layouts, rapid navigation, contents, orientation,
 * no prices, photograph-to-dish mapping, engine and chunk failure fallbacks,
 * timing-record cleanup, repeated open/close, and the gallery, quick menu
 * and contact controls afterwards.
 *
 * Usage: npm run build && npm run test:menu-book
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
let URL = process.env.PREVIEW_URL || ''

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer()
  srv.once('error', reject)
  srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)) })
})

async function assertServesLocalBuild(url) {
  const local = await readFile(path.join(ROOT, 'dist', 'index.html'), 'utf8').catch(() => null)
  if (!local) throw new Error('dist/index.html is missing. Run npm run build first.')
  const ids = (html) => [...html.matchAll(/index-[\w-]+\.(?:js|css)/g)].map((m) => m[0]).sort().join(' ')
  const served = await fetch(url).then((r) => r.text())
  if (ids(served) !== ids(local)) throw new Error(`Wrong build at ${url}. Rebuild, or point PREVIEW_URL at this build.`)
}

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  return [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((c) => existsSync(c))
}

// The catalogue's photo for each published dish, read from the source
// (menu.js imports images through the '@' alias; those are stubbed).
async function expectedPhotos() {
  const src = readFileSync(path.join(ROOT, 'src', 'data', 'menu.js'), 'utf8').replace(
    /^import \{([^}]+)\} from '@\/assets\/images'$/m,
    (_, names) => `const {${names}} = new Proxy({}, { get: () => 'asset' })`
  )
  const menu = await import('data:text/javascript,' + encodeURIComponent(src))
  return Object.fromEntries(menu.allDishes.filter((d) => d.photo).map((d) => [d.id, d.photo]))
}

async function main() {
  const chromeBin = chromePath()
  if (!chromeBin) throw new Error('Set CHROME_PATH to a Chrome or Chromium binary')
  let preview
  if (!URL) {
    const port = await freePort()
    URL = `http://127.0.0.1:${port}/`
    preview = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
    let up = false
    for (let i = 0; i < 40 && !up; i++) {
      try { up = (await fetch(URL)).ok } catch { await delay(250) }
    }
    if (!up) throw new Error('Preview did not start. Run npm run build first.')
  }
  await assertServesLocalBuild(URL)
  const photoOf = await expectedPhotos()

  const cdp = await freePort()
  const chrome = spawn(chromeBin, ['--headless=new', `--remote-debugging-port=${cdp}`, `--user-data-dir=${path.join(tmpdir(), 'ismail-biryani-menubook')}`, '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
  let version
  for (let i = 0; i < 80 && !version; i++) {
    try { version = await fetch(`http://127.0.0.1:${cdp}/json/version`).then((r) => r.json()) } catch { await delay(250) }
  }
  if (!version) throw new Error('Chrome did not start')

  const ws = new WebSocket(version.webSocketDebuggerUrl)
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('websocket failed')) })
  let seq = 0
  const pending = new Map()
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id)
      if (m.error) p.rej(new Error(JSON.stringify(m.error).slice(0, 240)))
      else p.res(m.result)
    }
  }
  const raw = (method, params = {}, sessionId) => {
    const id = ++seq
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
    return new Promise((res, rej) => pending.set(id, { res, rej }))
  }
  const { targetId } = await raw('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await raw('Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => raw(m, p, sessionId)
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__errs=[]; addEventListener('error',(e)=>window.__errs.push(String(e.message||e.error))); addEventListener('unhandledrejection',(e)=>window.__errs.push(String((e.reason&&e.reason.message)||e.reason)));`,
  })
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result?.value
  }
  const failures = []
  let passes = 0
  const check = (name, ok, detail = '') => {
    const d = typeof detail === 'string' ? detail : JSON.stringify(detail)
    console.log(ok ? 'pass' : 'FAIL', name, d.slice(0, 600))
    if (ok) passes++
    else failures.push(name)
  }

  let vp = { w: 390, h: 844, mobile: true }
  async function view(w, h, mobile) {
    vp = { w, h, mobile }
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile, screenOrientation: w > h ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } })
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 })
  }
  async function load(url, { reduced = false, block = [] } = {}) {
    await send('Emulation.setEmulatedMedia', { features: reduced ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [] })
    await send('Network.setBlockedURLs', { urls: block })
    await send('Page.navigate', { url })
    await delay(1500)
  }
  // reach the menu the way the header link does (/menu/), and let it settle
  async function toMenu(query = '') {
    await load(`${URL}menu/${query}`)
    for (let i = 0; i < 60 && !(await ev(`!!document.querySelector('[data-testid=open-menu-book]')`)); i++) await delay(200)
    await delay(900)
    await ev(`document.querySelector('[data-testid=open-menu-book]').scrollIntoView({ block: 'center' }); new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(true) } }, 100) })`)
    await delay(300)
  }
  // a real tap (touch) or click (mouse) at the element's centre
  async function press(selector) {
    const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
    if (vp.mobile) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] })
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y })
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 })
    }
  }
  async function key(k) {
    const codes = { Escape: 27, ArrowRight: 39, ArrowLeft: 37, End: 35, Home: 36 }
    const base = { key: k, code: k, windowsVirtualKeyCode: codes[k], nativeVirtualKeyCode: codes[k] }
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
  }
  const waitBook = async () => {
    for (let i = 0; i < 60; i++) {
      if (await ev(`!!(window.__book && window.__book.state().pages)`)) return true
      await delay(100)
    }
    return false
  }
  const STATE = `({ y: Math.round(scrollY), focus: document.activeElement?.dataset?.testid || document.activeElement?.className || document.activeElement?.tagName,
    overlay: !!document.querySelector('.mb-overlay'), overflow: document.documentElement.style.overflow, attr: document.documentElement.getAttribute('data-menu-book'),
    lenis: document.documentElement.classList.contains('lenis'), lenisStopped: document.documentElement.classList.contains('lenis-stopped'),
    restoration: history.scrollRestoration, url: location.href, pins: document.querySelectorAll('.pin-spacer').length, height: document.documentElement.scrollHeight, errs: window.__errs })`
  const resources = `performance.getEntriesByType('resource').map((e) => e.name.split('/').pop())`

  try {
    // ---- 1. Lazy dependencies: nothing of the book in the first download ----
    for (const [w, h, m] of [[390, 844, true], [1440, 900, false]]) {
      await view(w, h, m)
      await load(`${URL}?lazy=${Date.now()}`)
      await delay(2500)
      const res = await ev(resources)
      const html = await fetch(URL).then((r) => r.text())
      const book = res.filter((n) => /MenuBook-|menu-book|^(mutton-dum|chicken-dum|dum-handi|omelette|badam-milk)-\d+-/.test(n))
      check(`book stays out of the first download ${w}x${h}`, !book.length && !/MenuBook|menu-book/.test(html), book)
      await load(`${URL}menu/?lazy=${Date.now()}`)
      await delay(2500)
      const menuRes = (await ev(resources)).filter((n) => /MenuBook-/.test(n))
      const menuHtml = await fetch(URL + 'menu/').then((r) => r.text())
      check(`book stays out of the menu page's first download ${w}x${h}`, !menuRes.length && !/MenuBook-/.test(menuHtml), menuRes)
    }

    // ---- 2. Open from the real menu, then close three ways (phone and desktop) ----
    for (const [w, h, m] of [[390, 844, true], [1440, 900, false]]) {
      await view(w, h, m)
      await toMenu(`?open=${w}`)
      const before = await ev(STATE)
      await press('[data-testid=open-menu-book]')
      const opened = await waitBook()
      await delay(500)
      const inside = await ev(`({ ...${STATE}, dialog: document.querySelector('.mb-overlay')?.getAttribute('role'), modal: document.querySelector('.mb-overlay')?.getAttribute('aria-modal'), focusIn: document.querySelector('.mb-overlay')?.contains(document.activeElement), state: history.state, mode: window.__book.state().mode })`)
      check(`opens from the menu page ${w}x${h}`, opened && inside.dialog === 'dialog' && inside.modal === 'true' && inside.focusIn && inside.overflow === 'hidden' && inside.state?.menuBook === true && inside.url === before.url && inside.mode === (m ? 'single' : 'spread'), { opened, ...inside, errs: undefined })
      check(`page held still while open ${w}x${h}`, (!before.lenis || inside.lenisStopped), { lenis: before.lenis, stopped: inside.lenisStopped })
      await ev('window.__book.press(1)'); await delay(900)
      await press('.mb-close'); await delay(900)
      let after = await ev(STATE)
      check(`close button restores scroll and focus ${w}x${h}`, after.y === before.y && after.focus === 'open-menu-book' && !after.overlay && after.overflow === '' && after.attr === null && !after.lenisStopped && after.restoration === 'auto', { before: before.y, ...after, errs: undefined })
      check(`layout and story pins untouched ${w}x${h}`, after.pins === before.pins && Math.abs(after.height - before.height) <= 2, { pins: [before.pins, after.pins], height: [before.height, after.height] })

      // A tap in iOS Safari opens without focusing the button: focus must still
      // come back to it (it once failed while the page behind was hidden; the
      // button's 500 ms transitions must be over, so the book stays open a while).
      await ev(`document.activeElement?.blur(); document.querySelector('[data-testid=open-menu-book]').click(); true`)
      await waitBook(); await delay(1200)
      await ev(`document.querySelector('.mb-close').click(); true`); await delay(900)
      after = await ev(STATE)
      check(`opened without focus, closing still focuses the opener ${w}x${h}`, after.focus === 'open-menu-book' && after.y === before.y && !after.overlay, { focus: after.focus, y: [before.y, after.y] })

      await press('[data-testid=open-menu-book]'); await waitBook(); await delay(400)
      await key('ArrowRight'); await delay(900)
      const kpos = await ev('window.__book.state().pos')
      await key('Escape'); await delay(900)
      after = await ev(STATE)
      check(`arrow key turns, Escape closes ${w}x${h}`, kpos === 1 && after.y === before.y && after.focus === 'open-menu-book' && !after.overlay, { kpos, y: [before.y, after.y], focus: after.focus })

      await press('[data-testid=open-menu-book]'); await waitBook(); await delay(400)
      await ev('history.back(); true'); await delay(1000)
      after = await ev(STATE)
      check(`browser Back closes the book in place ${w}x${h}`, after.y === before.y && after.focus === 'open-menu-book' && !after.overlay && after.url === before.url && after.overflow === '', { y: [before.y, after.y], focus: after.focus, url: after.url })

      // the page scrolls normally again
      if (m) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: w / 2, y: h * 0.75 }] })
        for (let i = 1; i <= 10; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: w / 2, y: h * 0.75 - i * 30 }] }); await delay(16) }
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } else {
        for (let i = 0; i < 8; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: w / 2, y: h / 2, deltaX: 0, deltaY: 60 }); await delay(16) }
      }
      await delay(1200)
      const moved = await ev('Math.round(scrollY)')
      check(`page scrolls after close ${w}x${h}`, moved > before.y + 50, { from: before.y, to: moved, lenis: before.lenis })
      check(`no page errors ${w}x${h}`, !(await ev('window.__errs.length')), await ev('window.__errs'))
    }

    // ---- 3. Every page: names, photographs, prices, layout ----
    for (const [w, h, m] of [[360, 780, true], [844, 390, true], [1024, 768, true], [1440, 900, false]]) {
      await view(w, h, m)
      await toMenu(`?walk=${w}`)
      await press('[data-testid=open-menu-book]'); await waitBook(); await delay(600)
      const max = await ev('window.__book.state().max')
      const seen = {}
      const problems = []
      const nodesc = new Set()
      let text = ''
      for (let pos = 0; pos <= max; pos++) {
        await ev(`window.__book.jump(${pos})`); await delay(260)
        const r = await ev(`(() => {
          const ov = document.querySelector('.mb-overlay')
          const out = { pairs: [], problems: [] }
          for (const d of ov.querySelectorAll('.mb-static [data-dish]')) {
            const img = d.querySelector('img[data-photo]') || d.closest('[data-composition]')?.querySelector('img[data-photo]')
            out.pairs.push([d.dataset.dish, img ? img.dataset.photo : null])
          }
          for (const b of ov.querySelectorAll('.mb-static .bk-body')) if (b.scrollHeight > b.clientHeight + 2) out.problems.push('overflow ' + (b.textContent || '').slice(0, 30))
          for (const n of ov.querySelectorAll('.mb-static .bk-name, .mb-static .bk-dishname')) if (parseFloat(getComputedStyle(n).fontSize) < 16) out.problems.push('small name ' + n.textContent)
          if (document.documentElement.scrollWidth > innerWidth + 1) out.problems.push('horizontal overflow')
          if (ov.querySelector('.mb-static [data-pending]')) out.problems.push('pending tile in the customer book')
          // each dish carries its short description, readable and inside its page
          out.nodesc = [...ov.querySelectorAll('.mb-static [data-dish]')].filter((d) => {
            const p = d.querySelector('.bk-desc')
            return !p || p.textContent.trim().split(/\\s+/).length < 6 || parseFloat(getComputedStyle(p).fontSize) < 14
          }).map((d) => d.dataset.dish)
          out.text = ov.innerText
          return out
        })()`)
        for (const [dish, photo] of r.pairs) seen[dish] = photo
        for (const d of r.nodesc) nodesc.add(d)
        problems.push(...r.problems.map((p) => `${pos}: ${p}`))
        text += '\n' + r.text
      }
      const wrong = Object.entries(seen).filter(([d, p]) => photoOf[d] !== p)
      const missing = Object.keys(photoOf).filter((d) => !(d in seen) && d !== 'chicken-dum-3') // 3 Pcs. is a portion of the chicken-dum-2 entry
      check(`each dish shows its own photograph ${w}x${h}`, !wrong.length && !missing.length, { wrong, missing, dishes: Object.keys(seen).length })
      check(`no prices, pending tiles or prototype text ${w}x${h}`, !/₹|\bRs\.?\s?\d|\d+\s*\/-|\bprice|Private prototype|Photograph pending/i.test(text), text.match(/₹|\bRs\.?\s?\d|\d+\s*\/-|\bprice|Private prototype|Photograph pending/i)?.[0] || '')
      check(`every page fits ${w}x${h}`, !problems.length, problems.slice(0, 6))
      check(`every dish shows its description ${w}x${h}`, !nodesc.size, [...nodesc])
      // provenance lives in the site's photo credits, not on the book's pages
      const label = /Representative photograph|Provenance|Photograph credits|Wikimedia|CC BY|Creative Commons/i
      check(`no photograph labels or credit pages ${w}x${h}`, !label.test(text), text.match(label)?.[0] || '')
      await press('.mb-close'); await delay(800)
    }

    // ---- 4a. Contents always in view: placed by the space available, never over the book ----
    // placement: a sidebar where the pages keep their size beside it, a rail
    // under the header where there is height to spare, else a rail in the header
    const CATS = 12 // published categories
    for (const [w, h, m, want] of [[320, 568, true, 'top'], [390, 844, true, 'row'], [844, 390, true, 'top'], [1024, 768, true, 'top'], [768, 1024, true, 'side'], [1440, 900, false, 'side']]) {
      await view(w, h, m)
      await toMenu(`?cats=${w}`)
      await press('[data-testid=open-menu-book]'); await waitBook(); await delay(700)
      const shown = await ev(`(() => {
        const nav = document.querySelector('.mb-cats'), r = nav?.getBoundingClientRect()
        return { nav: window.__book.state().nav, visible: !!nav && nav.offsetParent !== null && r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
          n: document.querySelectorAll('.mb-cats .mb-cat').length, sheet: !!document.querySelector('.mb-sheet'),
          top: [...document.querySelectorAll('.mb-top-r button')].map((b) => b.textContent), wide: document.documentElement.scrollWidth - innerWidth }
      })()`)
      check(`contents in view on opening, no Contents button ${w}x${h}`, shown.nav === want && shown.visible && shown.n === CATS && !shown.sheet && shown.top.join() === 'List' && shown.wide <= 0, shown)

      const max = await ev('window.__book.state().max')
      await ev(`window.__book.jump(${Math.floor(max / 2)})`); await delay(900)
      const marked = await ev(`(() => {
        const s = window.__book.state(), on = document.querySelector('.mb-cat.is-on')
        const l = document.querySelector('.mb-cats-list').getBoundingClientRect(), b = on?.getBoundingClientRect()
        return { active: s.active, shown: s.shownSections, marked: on?.dataset.section, current: on?.getAttribute('aria-current'),
          inView: !!b && b.left >= l.left - 1 && b.right <= l.right + 1 && b.top >= l.top - 1 && b.bottom <= l.bottom + 1 }
      })()`)
      check(`the category in view is marked and kept visible ${w}x${h}`, !!marked.active && marked.marked === marked.active && marked.current === 'true' && marked.shown.includes(marked.active) && marked.inView, marked)

      await ev(`document.querySelector('.mb-cat[data-section=fried-rice]').scrollIntoView({ block: 'nearest', inline: 'center' }); true`); await delay(500)
      await press('.mb-cat[data-section=fried-rice]'); await delay(1200)
      const went = await ev(`({ ...window.__book.state(), titles: [...document.querySelectorAll('.mb-static .bk-title')].map((n) => n.textContent) })`)
      check(`a category in the contents opens its first page ${w}x${h}`, went.active === 'fried-rice' && went.titles.includes('Fried Rice') && !went.turning, { active: went.active, titles: went.titles })

      // scrolling the contents by touch moves the contents, never the book
      if (m) {
        const before = await ev(`(() => { const l = document.querySelector('.mb-cats-list'), b = l.getBoundingClientRect(); return { pos: window.__book.state().pos, x: b.x + b.width / 2, y: b.y + b.height / 2, at: l.scrollLeft + l.scrollTop, room: l.scrollWidth - l.clientWidth } })()`)
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: before.x, y: before.y }] })
        for (let i = 1; i <= 12; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: before.x + i * 14, y: before.y + (i % 2) }] }); await delay(16) }
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await delay(900)
        const after = await ev(`(() => { const l = document.querySelector('.mb-cats-list'); return { ...window.__book.state(), at: l.scrollLeft + l.scrollTop } })()`)
        const scrolled = want === 'side' || before.room <= 0 || after.at !== before.at
        check(`swiping the contents scrolls it and turns no page ${w}x${h}`, after.pos === before.pos && !after.turning && scrolled, { pos: [before.pos, after.pos], at: [before.at, after.at], room: before.room })
      }
      await press('.mb-close'); await delay(800)
    }

    // ---- 4. Contents, rapid navigation, orientation, reduced motion ----
    await view(390, 844, true)
    await toMenu('?nav=1')
    await press('[data-testid=open-menu-book]'); await waitBook(); await delay(500)
    // (the Contents button and its panel gave way to the contents always in view)
    await ev(`document.querySelector('.mb-cat[data-section=indian-bread]').scrollIntoView({ block: 'nearest', inline: 'center' }); true`); await delay(500)
    await press('.mb-cat[data-section=indian-bread]'); await delay(1000)
    // a short category may begin part-way down a page: the jump lands on the
    // page where its heading is, the page number the contents gives
    const jumpTo = await ev(`({ ind: document.querySelector('.mb-heading-t').textContent, names: [...document.querySelectorAll('.mb-static .bk-title')].map((n) => n.textContent), listed: document.querySelector('.bk-toc-row[data-section=indian-bread] .bk-pno')?.textContent })`)
    check('contents jumps to a category', jumpTo.names.includes('Indian Bread') && /p\. (\d+)/.test(jumpTo.ind), jumpTo)

    await ev('window.__book.jump(0)'); await delay(400)
    for (let i = 0; i < 12; i++) { await press('.mb-next'); await delay(40) }
    await delay(4500)
    const rapid = await ev('window.__book.state()')
    check('rapid presses all count and settle', rapid.pos === 12 && !rapid.turning && rapid.queued === 0, rapid)

    await ev('window.__book.jump(8)'); await delay(500)
    const anchor = await ev('window.__book.state().anchor')
    await view(844, 390, true); await delay(1200)
    const turned = await ev(`({ ...window.__book.state(), wide: document.documentElement.scrollWidth - innerWidth })`)
    await view(390, 844, true); await delay(1200)
    const back = await ev('window.__book.state()')
    check('rotation keeps the reading position', turned.anchor === anchor && back.anchor === anchor && turned.wide <= 0, { anchor, landscape: turned.anchor, portrait: back.anchor })
    await press('.mb-close'); await delay(800)

    await load(`${URL}menu/?reduced=1`, { reduced: true })
    for (let i = 0; i < 60 && !(await ev(`!!document.querySelector('[data-testid=open-menu-book]')`)); i++) await delay(200)
    await delay(900)
    await ev(`document.querySelector('[data-testid=open-menu-book]').click(); true`); await waitBook(); await delay(400)
    await ev('window.__book.press(1)'); await delay(60)
    const rm = await ev(`({ ...window.__book.state(), leaf: !!document.querySelector('.mb-leaf') })`)
    check('reduced motion: no page-turn animation', rm.pos === 1 && !rm.turning && !rm.leaf, rm)
    await ev(`document.querySelector('.mb-close').click(); true`); await delay(600)

    // ---- 5. Failures: engine error -> list; chunk failure -> message, quick menu intact ----
    await view(390, 844, true)
    await toMenu('?mbcrash')
    await press('[data-testid=open-menu-book]'); await delay(1500)
    const crash = await ev(`({ list: !!document.querySelector('.mb-overlay .mb-list'), dishes: document.querySelectorAll('.mb-overlay .mb-list [data-dish]').length, descs: document.querySelectorAll('.mb-overlay .mb-list [data-dish] .mb-list-desc').length, note: /photographs are illustrative/i.test(document.querySelector('.foot-note')?.textContent || '') && !!document.querySelector('.foot-note a[href="/photo-credits/"]'), text: document.querySelector('.mb-overlay .mb-list')?.innerText || '', close: !!document.querySelector('.mb-close') })`)
    check('engine failure falls back to the list', crash.list && crash.dishes >= 29 && crash.close, { ...crash, text: undefined })
    // the photograph notice is the page's footer line (owner direction), not a note in the book
    check('the list shows descriptions and a photograph notice, no credits', crash.descs === crash.dishes && crash.note && !/Wikimedia|CC BY|Creative Commons|Representative photograph/i.test(crash.text) && !/₹|\bRs\.?\s?\d|\bprice/i.test(crash.text), { dishes: crash.dishes, descs: crash.descs, note: crash.note })
    await press('.mb-close'); await delay(700)

    await load(`${URL}menu/?block=1`, { block: ['*MenuBook-*'] })
    for (let i = 0; i < 60 && !(await ev(`!!document.querySelector('[data-testid=open-menu-book]')`)); i++) await delay(200)
    await delay(900)
    await ev(`document.querySelector('[data-testid=open-menu-book]').scrollIntoView({ block: 'center' }); new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(true) } }, 100) })`); await delay(300)
    await press('[data-testid=open-menu-book]'); await delay(2500)
    const failed = await ev(`({ msg: !!document.querySelector('[data-testid=menu-book-failed]'), focus: document.activeElement?.textContent })`)
    await ev(`document.querySelector('[data-testid=menu-book-failed] button').click(); true`); await delay(500)
    await ev(`document.querySelector('.cats a[href="#cat-veg-curries"]').click(); new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(true) } }, 100) })`); await delay(300)
    const quick = await ev(`({ gone: !document.querySelector('[data-testid=menu-book-failed]'), top: Math.round(document.getElementById('cat-veg-curries').getBoundingClientRect().top), veg: [...document.querySelectorAll('#cat-veg-curries .dish-name')].map((n) => n.textContent.trim()).join('|') })`)
    check('chunk failure: message, close, the menu page still works', failed.msg && quick.gone && quick.top >= -2 && quick.top < 400 && quick.veg === 'Aloo Gobi Masala|Cashew Nut Curry|Kadai Paneer|Palak Paneer|Paneer Butter Masala', { failed, quick })
    await send('Network.setBlockedURLs', { urls: [] })

    // ---- 6. Repeated open/close and timing records ----
    await view(1440, 900, false)
    await toMenu('?cycles=1')
    const y0 = await ev('Math.round(scrollY)')
    for (let i = 0; i < 12; i++) {
      await ev(`document.querySelector('[data-testid=open-menu-book]').click(); true`)
      await waitBook(); await delay(150)
      await ev('window.__book.press(1)'); await delay(250)
      await ev(`document.querySelector('.mb-close').click(); true`); await delay(250)
    }
    await delay(800)
    const cyc = await ev(`({ ...${STATE}, measures: performance.getEntriesByType('measure').filter((m) => m.name.startsWith('mb-')).length, marks: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('mb-')).length, ready: window.__bookStats.ready.length, opens: window.__bookStats.opens })`)
    check('repeated open/close leaves the page as it was', cyc.y === y0 && !cyc.overlay && cyc.overflow === '' && cyc.attr === null && !cyc.lenisStopped && cyc.focus === 'open-menu-book' && !cyc.errs.length, { y: [y0, cyc.y], ...cyc, errs: cyc.errs })
    check('timing records are cleared after each open', cyc.measures === 0 && cyc.marks === 0 && cyc.ready === cyc.opens && cyc.opens === 12, { measures: cyc.measures, marks: cyc.marks, ready: cyc.ready, opens: cyc.opens })
    await toMenu('?mbnostats')
    await ev(`document.querySelector('[data-testid=open-menu-book]').click(); true`); await waitBook(); await delay(500)
    const off = await ev(`({ ready: window.__bookStats.ready.length, off: window.__bookStats.off, measures: performance.getEntriesByType('measure').length })`)
    check('stats switched off keep no timing samples', off.ready === 0 && off.off === true && off.measures === 0, off)
    await ev(`document.querySelector('.mb-close').click(); true`); await delay(600)

    // ---- 7. The rest of the site after the book ----
    await view(390, 844, true)
    await toMenu('?after=1')
    await press('[data-testid=open-menu-book]'); await waitBook(); await delay(400)
    await press('.mb-close'); await delay(700)
    await ev(`document.querySelector('.cats a[href="#cat-fried-rice"]').click(); new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(true) } }, 100) })`); await delay(300)
    const rice = await ev(`({ top: Math.round(document.getElementById('cat-fried-rice').getBoundingClientRect().top), names: [...document.querySelectorAll('#cat-fried-rice .dish-name')].map((n) => n.textContent.trim()) })`)
    check('menu categories still work after the book', rice.top >= -2 && rice.top < 400 && rice.names.includes('Veg. Fried Rice') && rice.names.includes('Egg Fried Rice'), rice)
    // back to the home page through the header, then its gallery viewer
    await ev(`document.querySelector('a.brand, header a[href="/"]').click(); true`); await delay(2500)
    const home = await ev('location.pathname')
    for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('#gallery button[aria-label^="View larger"]')`)); i++) { await ev(`scrollBy(0, innerHeight); true`); await delay(250) }
    await ev(`document.getElementById('gallery')?.scrollIntoView(); true`); await delay(2500)
    await ev(`document.querySelector('#gallery button[aria-label^="View larger"]')?.click(); true`); await delay(700)
    const lb = await ev(`({ open: !!document.querySelector('.gallery-lightbox'), overflow: document.documentElement.style.overflow })`)
    await key('Escape'); await delay(500)
    const lbAfter = await ev(`({ open: !!document.querySelector('.gallery-lightbox'), overflow: document.documentElement.style.overflow })`)
    check('gallery viewer opens and closes after the book', home === '/' && lb.open && lb.overflow === 'hidden' && !lbAfter.open && lbAfter.overflow === '', { lb, lbAfter })
    // the book's photograph credits sit on /photo-credits/, linked from every footer
    const footLink = await ev(`!!document.querySelector('footer a[href="/photo-credits/"]')`)
    const creditsHtml = await fetch(URL + 'photo-credits/').then((r) => r.text())
    const menuUl = creditsHtml.match(/<ul data-testid="menu-book-credits">([\s\S]*?)<\/ul>/)?.[1] || ''
    const items = menuUl.split('<li>').slice(1)
    const credits = {
      n: items.length,
      licensed: items.filter((li) => /href="https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(li) && /href="https:\/\/creativecommons\.org\//.test(li) && /\. [A-Z][^<]{3,}\.<\/li>|\. [A-Z][^<]{3,}\.$/.test(li.trim())).length,
      own: items.filter((li) => /Photograph by Ismail Biryani/.test(li)).length,
      older: creditsHtml.includes('Bhaskaranaidu'),
      footLink,
    }
    const menuPhotosSrc = readFileSync(path.join(ROOT, 'src', 'data', 'menuPhotos.js'), 'utf8')
    const cc0 = new Set([...menuPhotosSrc.matchAll(/'([\w-]+)': lic\('[^']*', '[^']*', 'CC0'/g)].map((m) => m[1]))
    const usedPhotos = new Set(Object.values(photoOf)).size
    const usedCc0 = [...new Set(Object.values(photoOf))].filter((p) => cc0.has(p)).length
    check('menu-book photograph credits are in the site credits', credits.n >= usedPhotos - usedCc0 && credits.licensed + credits.own === credits.n && credits.older && credits.footLink, { ...credits, usedPhotos, usedCc0 })
    const contact = await ev(`({ tel: document.querySelectorAll('a[href^="tel:"]').length, wa: document.querySelectorAll('a[href^="https://wa.me/"]').length, map: document.querySelectorAll('a[href*="maps.app.goo.gl"]').length })`)
    check('call, WhatsApp and directions links present', contact.tel > 0 && contact.wa > 0 && contact.map > 0, contact)
    await load(`${URL}menu/`)
    const menuContact = await ev(`({ tel: document.querySelectorAll('a[href^="tel:"]').length, wa: document.querySelectorAll('a[href^="https://wa.me/"]').length, map: document.querySelectorAll('a[href*="maps.app.goo.gl"]').length })`)
    check('menu page carries call, WhatsApp and directions', menuContact.tel > 0 && menuContact.wa > 0 && menuContact.map > 0, menuContact)

    // ---- 8. Deep link, history, list opener and the home page gateway ----
    for (const [w, h, m] of [[390, 844, true], [1440, 900, false]]) {
      await view(w, h, m)
      await load(`${URL}menu/?deep=${w}#book`)
      const deepOpened = await waitBook(); await delay(500)
      const deep = await ev(`({ url: location.pathname + location.search + location.hash, overlay: !!document.querySelector('.mb-overlay'), state: history.state, focusIn: !!document.querySelector('.mb-overlay')?.contains(document.activeElement) })`)
      await ev('history.back()'); await delay(1000)
      const deepBack = await ev(`({ url: location.pathname, overlay: !!document.querySelector('.mb-overlay'), overflow: document.documentElement.style.overflow, attr: document.documentElement.getAttribute('data-menu-book') })`)
      check(`/menu/#book opens the book, drops the hash, Back closes it ${w}x${h}`, deepOpened && deep.overlay && deep.focusIn && !/#book/.test(deep.url) && deep.state?.menuBook === true && deepBack.url === '/menu/' && !deepBack.overlay && deepBack.overflow === '' && deepBack.attr === null, { deep, deepBack })
      await ev('history.forward()'); await delay(1000)
      const fwd = await ev(`({ url: location.pathname + location.hash, overlay: !!document.querySelector('.mb-overlay'), errs: window.__errs.length })`)
      check(`Forward after closing does not leave a broken page ${w}x${h}`, fwd.url.startsWith('/menu/') && fwd.errs === 0, fwd)
      if (fwd.overlay) { await ev(`document.querySelector('.mb-close')?.click(); true`); await delay(700) }
      // the plain list opener opens the same engine in list mode
      await toMenu(`?list=${w}`)
      await ev(`document.querySelector('[data-testid=open-menu-list]').scrollIntoView({ block: 'center' }); new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(true) } }, 100) })`); await delay(300)
      await press('[data-testid=open-menu-list]'); await delay(1800)
      const list = await ev(`({ list: !!document.querySelector('.mb-overlay .mb-list'), dishes: document.querySelectorAll('.mb-overlay .mb-list [data-dish]').length })`)
      check(`the list opener opens the book as a list ${w}x${h}`, list.list && list.dishes >= 29, list)
      await press('.mb-close'); await delay(800)
      const listClosed = await ev(`({ overlay: !!document.querySelector('.mb-overlay'), focus: document.activeElement?.dataset?.testid })`)
      check(`closing the list returns focus to its opener ${w}x${h}`, !listClosed.overlay && listClosed.focus === 'open-menu-list', listClosed)
      // the home page gateway's book link lands on the open book; Back returns home
      await load(`${URL}?gw=${w}#menu`)
      for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('#menu [data-testid=open-menu-book]')`)); i++) await delay(200)
      await delay(1500)
      const gw = await ev(`({ book: document.querySelector('#menu [data-testid=open-menu-book]')?.getAttribute('href'), explore: [...document.querySelectorAll('#menu a')].some((a) => a.getAttribute('href') === '/menu/') })`)
      const settleY = `new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(Math.round(scrollY)) } }, 100) })`
      await ev(`document.querySelector('#menu [data-testid=open-menu-book]').scrollIntoView({ block: 'center' }); ${settleY}`); await delay(300)
      const gwFrom = await ev('Math.round(scrollY)')
      await press('#menu [data-testid=open-menu-book]')
      for (let i = 0; i < 40 && !(await ev(`location.pathname === '/menu/'`)); i++) await delay(150)
      const gwOpened = await waitBook(); await delay(500)
      await ev('history.back()'); await delay(1000)
      const gwFirstBack = await ev(`({ url: location.pathname, overlay: !!document.querySelector('.mb-overlay') })`)
      if (gwFirstBack.url === '/menu/') { await ev('history.back()'); await delay(2500) }
      const gwBack = await ev('location.pathname')
      // The reader comes back where they left, not merely to the home page.
      const gwBackY = gwBack === '/' ? await ev(settleY) : -1
      check(`gateway book link opens the book on /menu/; Back returns home ${w}x${h}`, gw.book === '/menu/#book' && gw.explore && gwOpened && gwFirstBack.url === '/menu/' && !gwFirstBack.overlay && gwBack === '/', { gw, gwOpened, gwFirstBack, gwBack })
      check(`Back restores the home position left from the gateway ${w}x${h}`, Math.abs(gwBackY - gwFrom) <= 10, { gwFrom, gwBackY })
    }
  } finally {
    ws.close()
    chrome.kill()
    preview?.kill()
  }
  console.log(`\n${passes} passed, ${failures.length} failed`)
  if (failures.length) { console.log('failed:', failures.join('; ')); process.exit(1) }
  console.log('menu book integration passed')
}

main().catch((e) => { console.error(e); process.exit(1) })
