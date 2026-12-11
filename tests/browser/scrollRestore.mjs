/**
 * Cross-page scroll restoration (hotfix after release 0fe1fe4).
 *
 * The reader leaves the home page for /menu/ (the gateway's book link, its
 * "full menu" link, the bottom bar or header Menu) and comes back with Back.
 * The home page must come back where the reader left it, within 10px, in a
 * single move, with nothing blank on screen. Measured with the browser's
 * back-forward cache switched off (the page is rebuilt: the case that
 * failed in production) and on (the page is kept in memory).
 *
 * Also: the first Back from the book closes the book, Forward works,
 * repeated round trips, cold and warm loads, phone, foldable, tablet and
 * desktop layouts, and an existing hash link still aligns its section.
 *
 * Bounded: every wait has a limit and the whole run stops after 12 minutes.
 * Usage: npm run build && npm run test:scroll-restore
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, rm } from 'node:fs/promises'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const LIMIT_MS = 12 * 60 * 1000
const TOLERANCE = 10

const watchdog = setTimeout(() => {
  console.log(`FAIL run exceeded ${LIMIT_MS / 60000} minutes`)
  process.exit(2)
}, LIMIT_MS)

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer()
  srv.once('error', reject)
  srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)) })
})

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

async function assertServesLocalBuild(url) {
  const local = await readFile(path.join(ROOT, 'dist', 'index.html'), 'utf8').catch(() => null)
  if (!local) throw new Error('dist/index.html is missing. Run npm run build first.')
  const ids = (html) => [...html.matchAll(/index-[\w-]+\.(?:js|css)/g)].map((m) => m[0]).sort().join(' ')
  const served = await fetch(url).then((r) => r.text())
  if (ids(served) !== ids(local)) throw new Error(`Wrong build at ${url}. Rebuild, or point PREVIEW_URL at this build.`)
  console.log('build under test:', ids(local), 'at', url)
}

let passes = 0
const failures = []
const check = (name, ok, detail = '') => {
  if (ok) passes++
  else failures.push(name)
  console.log(ok ? 'pass' : 'FAIL', name, typeof detail === 'string' ? detail : JSON.stringify(detail))
}

// Records scroll moves on every document, so a restore can be counted.
const RECORDER = `window.__errs=[]; addEventListener('error',(e)=>window.__errs.push(String(e.message||e.error))); addEventListener('unhandledrejection',(e)=>window.__errs.push(String((e.reason&&e.reason.message)||e.reason)));
window.__moves=[]; (()=>{ let last=0; addEventListener('scroll',()=>{ const y=Math.round(scrollY); if (Math.abs(y-last)>200) window.__moves.push([Math.round(performance.now()), last, y]); last=y },{passive:true}) })();
addEventListener('pageshow',(e)=>{ window.__persisted=e.persisted; window.__moves=[] });`

const SETTLE = `new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; const y = Math.round(scrollY); if (y === last) n++; else { n = 0; last = y } if (n >= 5 || k > 80) { clearInterval(t); res(y) } }, 100) })`

// Nothing on screen may be blank: every heading in view is readable and
// the centre of the screen shows page content.
const ONSCREEN = `(() => {
  const eff = (el) => { let o = 1; for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; o *= parseFloat(cs.opacity) } return o }
  const dim = []
  for (const h of document.querySelectorAll('main h2, main h3')) {
    const r = h.getBoundingClientRect()
    // In view both ways (as regression.mjs SAMPLE counts it): the desktop
    // story runs sideways, and chapters off to the right wait faded by design.
    const visH = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
    const visW = Math.min(r.right, innerWidth) - Math.max(r.left, 0)
    if (visH < 8 || visW < 8) continue
    if (eff(h) < 0.5) dim.push(h.textContent.trim().slice(0, 30))
  }
  const c = document.elementFromPoint(innerWidth / 2, innerHeight / 2)
  return { dim, centre: !!c && c !== document.documentElement && c !== document.body }
})()`

async function runMode({ chromeBin, URL, bfcache, viewports }) {
  const cdp = await freePort()
  const profile = path.join(tmpdir(), `ismail-biryani-restore-${process.pid}-${bfcache ? 'bf' : 'nobf'}`)
  await rm(profile, { recursive: true, force: true })
  const chrome = spawn(chromeBin, ['--headless=new', `--remote-debugging-port=${cdp}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--hide-scrollbars', ...(bfcache ? [] : ['--disable-features=BackForwardCache']), 'about:blank'], { stdio: 'ignore' })
  let ws
  try {
    let version
    for (let i = 0; i < 80 && !version; i++) {
      try { version = await fetch(`http://127.0.0.1:${cdp}/json/version`).then((r) => r.json()) } catch { await delay(250) }
    }
    if (!version) throw new Error('Chrome did not start')
    ws = new WebSocket(version.webSocketDebuggerUrl)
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
      return Promise.race([
        new Promise((res, rej) => pending.set(id, { res, rej })),
        delay(20000).then(() => { throw new Error(`CDP ${method} timed out`) }),
      ])
    }
    const { targetId } = await raw('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await raw('Target.attachToTarget', { targetId, flatten: true })
    const send = (m, p) => raw(m, p, sessionId)
    await send('Page.enable'); await send('Runtime.enable')
    await send('Page.addScriptToEvaluateOnNewDocument', { source: RECORDER })
    const ev = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
      return r?.result?.value
    }
    const until = async (expr, ms = 8000) => {
      for (let t = 0; t < ms; t += 150) { try { if (await ev(expr)) return true } catch { /* navigating */ } await delay(150) }
      return false
    }
    const view = async (w, h, mobile) => {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile })
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 })
    }
    const home = async (tag) => {
      await send('Page.navigate', { url: `${URL}?${tag}` })
      await until(`document.readyState === 'complete' && !!document.getElementById('main')`)
      await delay(1500)
    }
    // Brings `selector` (or a page position) to the screen and settles.
    const placeAt = async (selector, y) => {
      if (selector) {
        await until(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (e) return true; scrollBy(0, 900); return false })()`, 15000)
        await ev(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: 'center' }); ${SETTLE}`)
        await delay(800)
        await ev(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: 'center' }); ${SETTLE}`)
      } else {
        await ev(`scrollTo(0, ${y}); ${SETTLE}`)
        await delay(800)
        await ev(`scrollTo(0, ${y}); ${SETTLE}`)
      }
      return ev('Math.round(scrollY)')
    }
    const backHome = async () => {
      await ev('history.back()')
      await until(`location.pathname === '/' && !!document.getElementById('main')`, 10000)
      const y = await ev(SETTLE)
      await delay(400)
      const screen = await ev(ONSCREEN)
      const info = await ev(`({ persisted: window.__persisted, moves: window.__moves, nav: performance.getEntriesByType('navigation')[0]?.type, errs: window.__errs.length })`)
      return { y, screen, ...info }
    }
    const restored = (name, from, back) => {
      const ok = Math.abs(back.y - from) <= TOLERANCE &&
        (back.moves?.length ?? 0) <= 2 &&
        back.screen?.centre && !(back.screen?.dim?.length) && back.errs === 0
      check(name, ok, { from, to: back.y, moves: back.moves?.length, persisted: back.persisted, nav: back.nav, dim: back.screen?.dim, errs: back.errs })
    }

    let first = true
    for (const [w, h, mobile, label] of viewports) {
      await view(w, h, mobile)
      const tag = `${bfcache ? 'bf' : 'nobf'} ${label} ${w}x${h}${first ? ' cold' : ''}`
      first = false
      // A. gateway book link: Back closes the book, Back restores, Forward, Back again
      await home(`a=${w}`)
      const fromA = await placeAt('#menu [data-testid=open-menu-book]')
      await ev(`document.querySelector('#menu [data-testid=open-menu-book]').click(); true`)
      const opened = await until(`location.pathname === '/menu/' && !!document.querySelector('.mb-overlay')`, 10000)
      await delay(600)
      await ev('history.back()')
      await delay(900)
      const firstBack = await ev(`({ url: location.pathname, overlay: !!document.querySelector('.mb-overlay') })`)
      check(`${tag}: gateway book opens the book; first Back closes it`, opened && firstBack?.url === '/menu/' && !firstBack.overlay, { opened, firstBack })
      restored(`${tag}: second Back restores the gateway position`, fromA, await backHome())
      await ev('history.forward()')
      const fwd = await until(`location.pathname === '/menu/' && document.readyState === 'complete'`, 10000)
      await delay(800)
      check(`${tag}: Forward returns to /menu/`, fwd && (await ev('window.__errs.length')) === 0)
      restored(`${tag}: Back after Forward restores again`, fromA, await backHome())

      // B. gateway "full menu" link, a repeated round trip
      const fromB = await placeAt('#menu a[href="/menu/"]:not([data-testid])')
      for (let round = 1; round <= 2; round++) {
        await ev(`document.querySelector('#menu a[href="/menu/"]:not([data-testid])').click(); true`)
        await until(`location.pathname === '/menu/' && document.readyState === 'complete'`, 10000)
        await delay(700)
        restored(`${tag}: gateway full-menu link, Back restores (round ${round})`, fromB, await backHome())
      }

      // C. the site Menu link (bottom bar on touch layouts, header on the cinema) from several positions
      const navLink = mobile ? 'nav[aria-label="Primary mobile actions"] a[href="/menu/"]' : 'header a[href="/menu/"]'
      const H = await ev('document.documentElement.scrollHeight')
      for (const [where, y] of [['story', Math.round(h * 2.2)], ['lower page', Math.round(H * 0.72)]]) {
        const from = await placeAt(null, y)
        await ev(`document.querySelector(${JSON.stringify(navLink)}).click(); true`)
        await until(`location.pathname === '/menu/' && document.readyState === 'complete'`, 10000)
        await delay(700)
        restored(`${tag}: Menu link from the ${where}, Back restores`, from, await backHome())
      }

      // D. an existing hash link still aligns its section
      await send('Page.navigate', { url: `${URL}?d=${w}#contact` })
      await until(`!!document.getElementById('contact')`, 10000)
      // The hash jump waits for the page to settle (up to 2.5s) and then
      // glides (0.7s on the cinema), so poll for the aligned state.
      const aligned = `(() => { const t = document.getElementById('contact').getBoundingClientRect().top; return t > -40 && t < 180 })()`
      await until(aligned, 6000)
      const hash = await ev(`(() => { const r = document.getElementById('contact').getBoundingClientRect(); return { top: Math.round(r.top) } })()`)
      check(`${tag}: #contact hash link aligns its section`, hash && hash.top > -40 && hash.top < 180, hash)
    }
  } finally {
    try { ws?.close() } catch { /* closed */ }
    chrome.kill()
  }
}

async function main() {
  const chromeBin = chromePath()
  if (!chromeBin) throw new Error('Set CHROME_PATH to a Chrome or Chromium binary')
  let URL = process.env.PREVIEW_URL || ''
  let preview
  try {
    if (!URL) {
      const port = await freePort()
      URL = `http://127.0.0.1:${port}/`
      preview = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
      let up = false
      for (let i = 0; i < 40 && !up; i++) { try { up = (await fetch(URL)).ok } catch { await delay(250) } }
      if (!up) throw new Error('Preview did not start. Run npm run build first.')
    }
    await assertServesLocalBuild(URL)
    const all = [
      [375, 812, true, 'phone'],
      [390, 844, true, 'phone'],
      [344, 882, true, 'foldable cover'],
      [884, 1104, true, 'foldable open'],
      [768, 1024, true, 'tablet'],
      [1440, 900, false, 'desktop'],
    ]
    console.log('-- back-forward cache off (page rebuilt)')
    await runMode({ chromeBin, URL, bfcache: false, viewports: all })
    console.log('-- back-forward cache on')
    await runMode({ chromeBin, URL, bfcache: true, viewports: [all[1], all[5]] })
  } finally {
    preview?.kill()
  }
  console.log(`\n${passes} passed, ${failures.length} failed`)
  clearTimeout(watchdog)
  if (failures.length) { console.log('failed:', failures.join('; ')); process.exit(1) }
  setTimeout(() => process.exit(0), 200)
}

main().catch((e) => { console.log('FAIL', e.message); process.exit(1) })
