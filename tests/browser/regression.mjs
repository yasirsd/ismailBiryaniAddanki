/**
 * Browser regression for the story, cinema, deferred navigation, and
 * dependency split. Requires a production build and a local Chrome.
 *
 *   npm run build
 *   npm run test:browser
 *
 * PREVIEW_URL overrides the preview; without it the suite starts its own on
 * a free port. Either way it first checks that the page serves the same
 * index-*.js/css as dist/index.html and stops if not. CHROME_PATH overrides
 * Chrome discovery.
 * Chunk hashes are not asserted. Desktop scroll is recognised by the stable
 * chunk name "desktop-scroll".
 */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const CDP = 9510
const ROOT = process.cwd()
let URL = process.env.PREVIEW_URL || ''

// A free port from the OS. The suite used a fixed 4191; when another
// preview (an archived build) already held it, the spawned preview failed
// on --strictPort and the suite silently tested that other build.
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.once('error', reject)
    srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)) })
  })
}

// The served page must be this checkout's build: same entry script and
// stylesheet as dist/index.html. Runs before any assertion.
async function assertServesLocalBuild(url) {
  const local = await readFile(path.join(ROOT, 'dist', 'index.html'), 'utf8').catch(() => null)
  if (!local) throw new Error('dist/index.html is missing. Run npm run build first.')
  const ids = (html) => [...html.matchAll(/assets\/(index-[\w-]+\.(?:js|css))/g)].map((m) => m[1]).sort().join(' ')
  const served = await fetch(url).then((r) => r.text())
  const want = ids(local)
  const got = ids(served)
  if (!want || want !== got) {
    throw new Error(`Wrong build at ${url}: serves [${got || 'no index assets'}], dist/index.html has [${want}]. Rebuild, or point PREVIEW_URL at this build.`)
  }
  console.log(`build under test: ${want} at ${url}`)
}

function chromePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ]
  return candidates.find((candidate) => existsSync(candidate))
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl)
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      const box = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) box.reject(new Error(JSON.stringify(msg.error).slice(0, 240)))
      else box.resolve(msg.result)
    }
  })
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', () => resolve({
      send(method, params = {}, sessionId) {
        const msgId = ++id
        const payload = { id: msgId, method, params }
        if (sessionId) payload.sessionId = sessionId
        ws.send(JSON.stringify(payload))
        return new Promise((res, rej) => pending.set(msgId, { resolve: res, reject: rej }))
      },
    }))
    ws.addEventListener('error', () => reject(new Error('websocket failed')))
  })
}

const SAMPLE = `(() => {
  const eff = (el) => {
    let o = 1
    let n = el
    while (n && n !== document.documentElement) {
      const cs = getComputedStyle(n)
      const op = parseFloat(cs.opacity)
      if (!Number.isNaN(op)) o *= op
      if (cs.visibility === 'hidden' || cs.display === 'none') return 0
      n = n.parentElement
    }
    return o
  }
  const issues = []
  for (const h of document.querySelectorAll('#story h2, #story h3')) {
    const r = h.getBoundingClientRect()
    const visH = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
    const visW = Math.min(r.right, innerWidth) - Math.max(r.left, 0)
    if (visH < 8 || visW < 8) continue
    const op = eff(h)
    if (op < 0.5) issues.push('title ' + h.textContent.trim().slice(0, 40) + ' ' + op)
  }
  for (const img of document.querySelectorAll('#story img')) {
    const r = img.getBoundingClientRect()
    const visH = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
    const visW = Math.min(r.right, innerWidth) - Math.max(r.left, 0)
    if (visH < 8 || visW < 8) continue
    // An on-screen image that has not loaded is reported, not skipped
    // (R5: skipping it is how R2 passed while its images were still loading).
    if (!img.complete || img.naturalWidth === 0) { issues.push('image unloaded'); continue }
    if (eff(img) < 0.5) issues.push('image')
  }
  const scripts = performance.getEntriesByType('resource').map((e) => e.name)
  const heading = [...document.querySelectorAll('#story h2, #story h3')].find((n) => {
    const r = n.getBoundingClientRect()
    return r.left > -20 && r.right > 40 && r.top < innerHeight && r.bottom > 0
  })
  const buttons = [...document.querySelectorAll('button[aria-label^="Chapter "]')]
  return {
    issues,
    reels: document.querySelectorAll('[data-mobile-reel]').length,
    pins: document.querySelectorAll('.pin-spacer').length,
    lenis: document.documentElement.classList.contains('lenis'),
    snap: getComputedStyle(document.documentElement).scrollSnapType,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    title: heading ? heading.textContent.trim() : '',
    snag: document.body.innerText.includes('hit a snag'),
    menuMiss: document.body.innerText.includes('did not finish loading'),
    skip: document.querySelectorAll('a[href="#main"]').length,
    desktopScroll: scripts.some((name) => name.includes('desktop-scroll')),
    embla: scripts.some((name) => name.includes('embla')),
    button: buttons[0] ? { width: Math.round(buttons[0].getBoundingClientRect().width), height: Math.round(buttons[0].getBoundingClientRect().height) } : null,
    buttonCount: buttons.length,
    menuButton: (() => {
      const b = document.querySelector('button[aria-label="Open menu"]')
      return b ? getComputedStyle(b).display : 'missing'
    })(),
    primary: (() => {
      const n = document.querySelector('nav[aria-label="Primary"]')
      return n ? getComputedStyle(n).display : 'missing'
    })(),
    errs: window.__errs || [],
  }
})()`

async function main() {
  const chromeBin = chromePath()
  if (!chromeBin) throw new Error('Set CHROME_PATH to a Chrome or Chromium binary')
  let preview
  if (!process.env.PREVIEW_URL) {
    const port = await freePort()
    URL = `http://127.0.0.1:${port}/`
    preview = spawn(process.execPath, [
      path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'),
      'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort',
    ], {
      cwd: ROOT,
      stdio: 'ignore',
    })
    let exited = false
    preview.once('exit', () => { exited = true })
    let up = false
    for (let i = 0; i < 40; i++) {
      if (exited) throw new Error(`Preview exited before serving on port ${port}.`)
      try {
        const res = await fetch(URL)
        if (res.ok) { up = true; break }
      } catch { /* preview still starting */ }
      await delay(250)
    }
    if (!up) throw new Error('Preview did not start. Run npm run build first.')
  }
  await assertServesLocalBuild(URL)

  const chrome = spawn(chromeBin, [
    '--headless=new', `--remote-debugging-port=${CDP}`,
    `--user-data-dir=${path.join(tmpdir(), 'ismail-biryani-regression')}`,
    '--no-first-run', '--disable-extensions', 'about:blank',
  ], { stdio: 'ignore' })
  let version
  for (let i = 0; i < 80; i++) {
    try { version = await fetch(`http://127.0.0.1:${CDP}/json/version`).then((r) => r.json()); break }
    catch { await delay(250) }
  }
  if (!version) throw new Error('Chrome did not start')
  // Story copy that sits on top of a photograph. Counts heading and
  // paragraph boxes that intersect a visible story image wider than
  // 120px by more than 6px each way.
  const COLLIDE = `(() => {
    const vis = (r) => r.right > 4 && r.left < innerWidth - 4 && r.bottom > 0 && r.top < innerHeight
    const texts = [...document.querySelectorAll('#story h2, #story h3, #story p')].filter((e) => vis(e.getBoundingClientRect()))
    const imgs = [...document.querySelectorAll('#story img')].filter((e) => { const r = e.getBoundingClientRect(); return vis(r) && r.width > 120 })
    const hits = []
    for (const t of texts) {
      const a = t.getBoundingClientRect()
      for (const m of imgs) {
        const c = m.getBoundingClientRect()
        const ix = Math.min(a.right, c.right) - Math.max(a.left, c.left)
        const iy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)
        if (ix > 6 && iy > 6) hits.push(t.textContent.trim().slice(0, 24))
      }
    }
    return hits
  })()`

  const browser = await connect(version.webSocketDebuggerUrl)
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => browser.send(method, params, sessionId)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__errs=[]; addEventListener('error',(e)=>window.__errs.push((e.error&&e.error.name?e.error.name+': ':'')+String(e.message||e.error))); addEventListener('unhandledrejection',(e)=>window.__errs.push(String((e.reason&&e.reason.message)||e.reason)));`,
  })
  const evalPage = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value
  const failures = []
  const check = (name, ok, detail = '') => {
    console.log(ok ? 'pass' : 'FAIL', name, detail)
    if (!ok) failures.push({ name, detail })
  }

  async function view(w, h, mobile) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile })
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 })
  }
  async function open(url, reduced = false, options = {}) {
    await send('Emulation.setEmulatedMedia', {
      features: reduced ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [],
    })
    if (!options.keepBlock) await send('Network.setBlockedURLs', { urls: [] })
    await send('Page.navigate', { url })
    for (let i = 0; i < 40; i++) {
      const ready = await evalPage(`document.querySelectorAll('[data-mobile-reel]').length === 6 || !!document.getElementById('story')`)
      if (ready) return
      await delay(200)
    }
  }

  await view(390, 844, true)
  const heroStart = Date.now()
  await open(URL + '?phone=' + Date.now())
  await delay(400)
  let snap = await evalPage(SAMPLE)
  // Business essentials in the hero must be readable within two seconds
  // of navigation. They used to fade in from 0.9s to about 2.5s on a
  // JavaScript timeline.
  await delay(Math.max(0, 2000 - (Date.now() - heroStart)))
  const heroOpacity = await evalPage(`(() => {
    const eff = (el) => { let o = 1; for (let n = el; n && n !== document.documentElement; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o }
    const card = document.querySelector('aside[aria-label="Restaurant open status and contact"]')
    const founder = [...document.querySelectorAll('section[aria-label^="Ismail Biryani"] div')].find((d) => d.textContent.trim() === 'Syed Ismail Basha')
    return { card: card ? +eff(card).toFixed(2) : -1, founder: founder ? +eff(founder).toFixed(2) : -1 }
  })()`)
  check('hero essentials readable by 2s', heroOpacity?.card >= 0.95 && heroOpacity?.founder >= 0.95, JSON.stringify(heroOpacity))
  const armed = await evalPage(`({ armed: !!document.querySelector('#story[data-reveal-armed]'), count: document.querySelectorAll('#story [data-reveal]').length })`)
  check('chapter reveals are armed', armed?.armed === true && armed?.count >= 30, JSON.stringify(armed))
  check('six chapters', snap?.reels === 6, String(snap?.reels))
  check('story chapters follow the page heading', (await evalPage(`!!document.querySelector('#story h2')`)) === true)
  check('no lenis on phone', snap?.lenis === false)
  check('no page snap', !snap?.snap || snap.snap === 'none', snap?.snap)
  check('no desktop scroll on phone', snap?.desktopScroll === false)
  check('no blackout at rest', (snap?.issues || []).length === 0, JSON.stringify(snap?.issues))
  check('one skip link after hydration', snap?.skip === 1, String(snap?.skip))
  for (const y of [800, 2200, 4000, 800, 0]) {
    await evalPage(`scrollTo(0, ${y})`)
    await delay(180)
    snap = await evalPage(SAMPLE)
    // Titles must be readable 180ms after a jump. A decorative image may
    // still be inside its 0.35s arrival fade then (R3 put the artifacts on
    // the reveal system; R2 passed only while its lazy images were still
    // loading and so skipped), so images get more samples: at 680ms, and
    // for a lazy image that is still loading, at 1180ms and 1680ms.
    // An image that is stuck hidden or never loads still fails.
    let issues = snap?.issues || []
    for (let k = 0; k < 3 && issues.length && issues.every((i) => i.startsWith('image')); k++) {
      await delay(500)
      issues = (await evalPage(SAMPLE))?.issues || []
    }
    check('scroll ' + y, issues.length === 0 && snap?.reels === 6, JSON.stringify(issues))
  }
  // Walk down through the story the way a thumb does, then back up.
  // Every reveal on screen must have settled to full opacity, and none
  // may lose its seen state on the way back (the original blackout).
  const storyTop = await evalPage(`Math.round(document.getElementById('story').getBoundingClientRect().top + scrollY)`)
  for (let y = storyTop; y < storyTop + 3600; y += 240) {
    await evalPage(`scrollTo(0, ${y})`)
    await delay(50)
  }
  await delay(1400)
  const settled = await evalPage(`(() => {
    const bad = []
    for (const el of document.querySelectorAll('#story [data-reveal]')) {
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) continue
      if (!el.hasAttribute('data-seen') || parseFloat(getComputedStyle(el).opacity) < 0.99) bad.push(el.className.slice(0, 30))
    }
    return bad
  })()`)
  check('reveals settle fully visible', Array.isArray(settled) && settled.length === 0, JSON.stringify(settled))
  for (let y = storyTop + 3600; y >= storyTop; y -= 480) {
    await evalPage(`scrollTo(0, ${y})`)
    await delay(40)
  }
  const rehidden = await evalPage(`(() => {
    const n = [...document.querySelectorAll('#story [data-reveal]')].filter((el) => el.getBoundingClientRect().top < innerHeight && !el.hasAttribute('data-seen')).length
    return n
  })()`)
  check('reveals never hide again on the way back', rehidden === 0, String(rehidden))
  await evalPage(`document.querySelector('button[aria-label^="Chapter 6:"]')?.click()`)
  await delay(120)
  await evalPage(`document.querySelector('button[aria-label^="Chapter 2:"]')?.click()`)
  let replaced = false
  for (let i = 0; i < 20; i++) {
    snap = await evalPage(SAMPLE)
    if (snap?.title.includes('Word travels')) { replaced = true; break }
    await delay(150)
  }
  check('second chapter jump replaces the first', replaced, snap?.title)
  await evalPage(`document.querySelector('button[aria-label^="Chapter 6:"]')?.click()`)
  await delay(40)
  const frozen = await evalPage(`(() => { const y = Math.max(0, scrollY - 80); scrollTo(0, y); window.dispatchEvent(new WheelEvent('wheel', { deltaY: 30, bubbles: true })); return y })()`)
  await delay(500)
  const later = await evalPage(`Math.round(scrollY)`)
  check('chapter jump can be interrupted', Math.abs(later - frozen) < 80, `${frozen} -> ${later}`)

  await open(URL + '?reduced=' + Date.now(), true)
  await evalPage(`document.querySelector('button[aria-label^="Chapter 4:"]')?.click()`)
  let reducedOk = false
  for (let i = 0; i < 16; i++) {
    snap = await evalPage(SAMPLE)
    if (snap?.title.includes('patience') && snap?.lenis === false) { reducedOk = true; break }
    await delay(120)
  }
  check('reduced motion reaches chapter 4 without lenis', reducedOk, snap?.title)
  check('reduced motion arms no reveals', (await evalPage(`!document.querySelector('[data-reveal-armed]')`)) === true)

  await view(844, 390, true)
  await open(URL + '?land=' + Date.now())
  await delay(300)
  snap = await evalPage(SAMPLE)
  check('landscape story', snap?.reels === 6 && snap?.lenis === false && snap?.pins === 0)
  check('landscape uses the compact menu', snap?.menuButton !== 'none' && snap?.primary === 'none', `${snap?.menuButton}/${snap?.primary}`)
  check('landscape overflow', snap?.overflowX <= 1, String(snap?.overflowX))

  await view(320, 568, true)
  await open(URL + '?small=' + Date.now())
  await delay(300)
  snap = await evalPage(SAMPLE)
  check('small phone overflow', snap?.overflowX <= 1, String(snap?.overflowX))
  check('chapter control height', snap?.button && snap.button.height >= 44 && snap.buttonCount === 6, JSON.stringify(snap?.button))

  // Tablets below 1100px use the vertical story. The horizontal cinema
  // put chapter 1 copy under the polaroid at 768×1024, 834×1194 and
  // 1024×768 (December 2026 restoration), so the old "tablet cinema pin"
  // expectation encoded a broken layout. These checks assert the
  // composition instead: no copy on a photograph, chapter by chapter.
  for (const [w, h] of [[768, 1024], [1024, 768]]) {
    await view(w, h, false)
    await open(URL + `?tablet${w}=` + Date.now())
    await delay(600)
    snap = await evalPage(SAMPLE)
    check(`tablet ${w}x${h} uses the vertical story`, snap?.reels === 6 && snap?.pins === 0, `reels ${snap?.reels} pins ${snap?.pins}`)
    const hits = []
    for (let i = 0; i < 6; i++) {
      await evalPage(`(() => { const n = document.querySelector('[data-mobile-reel][data-index="${i}"]'); if (n) scrollTo(0, n.getBoundingClientRect().top + scrollY) })()`)
      await delay(900)
      hits.push(...((await evalPage(COLLIDE)) || []))
    }
    check(`tablet ${w}x${h} copy clear of photographs`, hits.length === 0, JSON.stringify(hits))
    check(`tablet ${w}x${h} overflow`, (await evalPage(`document.documentElement.scrollWidth - document.documentElement.clientWidth`)) <= 1)
  }

  await view(1180, 820, false)
  await open(URL + '?cinema=' + Date.now())
  for (let i = 0; i < 20; i++) {
    snap = await evalPage(SAMPLE)
    if (snap?.pins >= 1) break
    await delay(200)
  }
  check('landscape tablet 1180x820 cinema pin', snap?.pins >= 1 && snap?.reels === 0, `pins ${snap?.pins}`)
  {
    const hits = []
    for (let i = 1; i <= 6; i++) {
      await evalPage(`document.querySelector('button[aria-label^="Chapter ${i}:"]')?.click()`)
      await delay(2200)
      hits.push(...((await evalPage(COLLIDE)) || []))
    }
    check('cinema 1180x820 copy clear of photographs', hits.length === 0, JSON.stringify(hits))
  }

  // R3 responsive refinement (December 2026). These are new permanent
  // checks; none of the earlier assertions was changed to make room.
  // HEADER: story text under the fixed header row at a chapter's resting
  // position. DOCK: story text under the chapter pill when it is shown
  // at rest. CLIP: story text cut by the bottom edge of a one-screen
  // cinema chapter. RAIL: boxes that run under the desktop chapter rail.
  const R3_TEXT = (test) => `(() => { const out = []; const w = document.createTreeWalker(document.getElementById('story'), NodeFilter.SHOW_TEXT); const rg = document.createRange()
    for (let n; (n = w.nextNode());) { if (n.textContent.trim().length < 2 || n.parentElement.closest('nav,[aria-hidden="true"],svg,.rounded-3xl button')) continue
      rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 2 && q.right > 0 && q.left < innerWidth && (${test})) out.push(n.textContent.trim().slice(0, 20)) }
    return [...new Set(out)] })()`
  const R3_HEADER = `(() => { const hb = document.querySelector('header .container-luxury > div').getBoundingClientRect().bottom; return ${R3_TEXT('q.top < hb - 2 && q.bottom > 2')} })()`
  const R3_DOCK = `(() => { const nav = document.querySelector('nav[aria-label="Story chapters"]'); if (!nav || nav.hasAttribute('data-tucked') || parseFloat(getComputedStyle(nav).opacity) < 0.5) return []
    const r = nav.firstElementChild.getBoundingClientRect(); return ${R3_TEXT('q.bottom > r.top + 2 && q.top < r.bottom - 2 && q.right > r.left && q.left < r.right')} })()`
  const R3_CLIP = R3_TEXT('q.bottom > innerHeight - 4 && q.top < innerHeight + 200')
  const R3_RAIL = `(() => { const b = document.querySelector('#story button[aria-label^="Chapter 1:"]'); const rail = b && b.closest('.rounded-3xl'); if (!rail) return ['no rail']; const k = rail.getBoundingClientRect(); const out = []
    for (const el of document.querySelectorAll('#story img, #story [class*="rounded-2xl"], #story [class*="polaroid"], #story [class*="shadow-"]')) { if (rail.contains(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 40 || r.width > innerWidth * 0.6) continue
      if (Math.min(r.right, k.right) - Math.max(r.left, k.left) > 0 && Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top) > 0) out.push(el.tagName) }
    return out })()`
  const jumpTo = (i) => evalPage(`[...document.querySelectorAll('button[aria-label^="Chapter ${i}:"]')].find((x) => x.offsetParent)?.click()`)
  for (const [w, h, mobile] of [[390, 844, true], [320, 568, true], [667, 375, true], [844, 390, true], [1024, 768, false]]) {
    await view(w, h, mobile)
    await open(URL + `?r3${w}=` + Date.now())
    await delay(700)
    await evalPage(`(() => { document.documentElement.style.scrollBehavior = 'auto'; const s = document.getElementById('story'); scrollTo(0, s.getBoundingClientRect().top + scrollY + 200) })()`)
    await delay(800)
    const header = []
    const dock = []
    let barAside = null
    for (let i = 1; i <= 6; i++) {
      await jumpTo(i)
      await delay(3300)
      header.push(...((await evalPage(R3_HEADER)) || []))
      dock.push(...((await evalPage(R3_DOCK)) || []))
      if (w === 667 && i === 3) barAside = await evalPage(`(() => { const n = document.querySelector('[aria-label="Primary mobile actions"]'); return !n || getComputedStyle(n).visibility === 'hidden' })()`)
    }
    check(`${w}x${h} header clears chapter copy`, header.length === 0, JSON.stringify(header))
    check(`${w}x${h} chapter pill never rests on copy`, dock.length === 0, JSON.stringify(dock))
    if (w === 667) check('667x375 action bar steps aside in the story', barAside === true, String(barAside))
  }
  await view(390, 844, true)
  await open(URL + '?r3anchor=' + Date.now())
  await delay(800)
  await evalPage(`(() => { const a = document.createElement('a'); a.href = '#menu'; document.body.appendChild(a); a.click(); a.remove() })()`)
  await delay(2800)
  const arrival = await evalPage(`({ top: Math.round(document.getElementById('menu').getBoundingClientRect().top), header: Math.round(document.querySelector('header .container-luxury > div').getBoundingClientRect().bottom) })`)
  // Refined Option B: anchors clear the floating pill by its 0.375rem
  // breathing gap (--header-h). Never under the pill, never a visible gap.
  check('menu link lands at the header edge', arrival && arrival.top >= arrival.header && arrival.top - arrival.header <= 8, JSON.stringify(arrival))
  // Input capability decides the story at large tablet sizes: a touch
  // 1194x834 tablet gets the vertical story, a mouse gets the cinema.
  await view(1194, 834, false)
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await open(URL + '?r3touch=' + Date.now())
  await delay(900)
  snap = await evalPage(SAMPLE)
  check('touch 1194x834 uses the vertical story', snap?.reels === 6 && snap?.pins === 0, `reels ${snap?.reels} pins ${snap?.pins}`)
  for (const [w, h] of [[1280, 720], [1100, 800]]) {
    await view(w, h, false)
    await open(URL + `?r3cinema${w}=` + Date.now())
    for (let i = 0; i < 25; i++) {
      snap = await evalPage(SAMPLE)
      if (snap?.pins >= 1) break
      await delay(200)
    }
    check(`mouse ${w}x${h} uses the cinema`, snap?.pins >= 1 && snap?.reels === 0, `pins ${snap?.pins}`)
    const header = []
    const clip = []
    const rail = []
    for (let i = 1; i <= 6; i++) {
      await jumpTo(i)
      await delay(2400)
      header.push(...((await evalPage(R3_HEADER)) || []))
      clip.push(...((await evalPage(R3_CLIP)) || []))
      rail.push(...((await evalPage(R3_RAIL)) || []))
    }
    check(`cinema ${w}x${h} header clears chapter copy`, header.length === 0, JSON.stringify(header))
    check(`cinema ${w}x${h} no chapter copy cut by the screen edge`, clip.length === 0, JSON.stringify(clip))
    check(`cinema ${w}x${h} nothing under the chapter rail`, rail.length === 0, JSON.stringify(rail))
  }
  // Without IntersectionObserver the page used to fall back to its error
  // screen. A stand-in now reports everything visible.
  {
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: 'delete window.IntersectionObserver' })
    await view(390, 844, true)
    await open(URL + '?r3noio=' + Date.now())
    await delay(1500)
    const noio = await evalPage(`({ story: document.querySelectorAll('[data-mobile-reel]').length, snag: /hit a snag/.test(document.body.innerText), hidden: document.querySelectorAll('[data-rv-wait]').length })`)
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
    check('no IntersectionObserver still shows the story', noio?.story === 6 && noio.snag === false && noio.hidden === 0, JSON.stringify(noio))
  }

  await view(1440, 900, false)
  await open(URL + '?desk=' + Date.now())
  for (let i = 0; i < 25; i++) {
    snap = await evalPage(SAMPLE)
    if (snap?.pins >= 1 && snap?.lenis) break
    await delay(200)
  }
  check('desktop lenis and story pin', snap?.lenis === true && snap?.pins >= 1 && snap?.desktopScroll === true)
  for (const [n, text] of [[1, 'A dream begins'], [6, 'The world, next']]) {
    await evalPage(`document.querySelector('button[aria-label^="Chapter ${n}:"]')?.click()`)
    let ok = false
    for (let i = 0; i < 20; i++) {
      snap = await evalPage(SAMPLE)
      if ((snap?.title || '').includes(text)) { ok = true; break }
      await delay(150)
    }
    check('desktop chapter ' + n, ok, snap?.title)
  }
  await evalPage(`document.querySelector('nav[aria-label="Primary"] a[href="#craft"]')?.click()`)
  let craftPins = 0
  for (let i = 0; i < 20; i++) {
    craftPins = await evalPage(`document.querySelectorAll('.pin-spacer').length`)
    const craft = await evalPage(`(() => { const n = document.getElementById('craft'); if (!n) return false; const r = n.getBoundingClientRect(); return r.top < innerHeight * 0.9 && r.bottom > 24 })()`)
    if (craftPins >= 2 && craft) break
    await delay(200)
  }
  check('dum pin after craft navigation', craftPins >= 2, String(craftPins))
  await evalPage(`document.querySelector('button[aria-label^="Chapter 1:"]')?.click()`)
  await delay(200)
  await evalPage(`document.querySelector('nav[aria-label="Primary"] a[href="#craft"]')?.click()`)
  await evalPage(`document.querySelector('button[aria-label^="Chapter 6:"]')?.click()`)
  let raceTitle = ''
  for (let i = 0; i < 12; i++) {
    await delay(500)
    raceTitle = (await evalPage(SAMPLE))?.title || ''
  }
  check('chapter click replaces a craft jump', raceTitle.includes('The world, next'), raceTitle)

  await view(390, 844, true)
  await delay(800)
  snap = await evalPage(SAMPLE)
  check('phone clears desktop pins', snap?.reels === 6 && snap?.pins === 0 && snap?.lenis === false, JSON.stringify({ reels: snap?.reels, pins: snap?.pins, lenis: snap?.lenis }))
  await view(1440, 900, false)
  await delay(1000)
  snap = await evalPage(SAMPLE)
  check('desktop returns', snap?.lenis === true && snap?.pins >= 1 && snap?.pins <= 2, String(snap?.pins))

  await view(390, 844, true)
  await open(URL + '#menu')
  let menu = false
  for (let i = 0; i < 20; i++) {
    menu = await evalPage(`(() => { const n = document.getElementById('menu'); if (!n) return false; const r = n.getBoundingClientRect(); return r.top < innerHeight * 0.9 && r.bottom > 24 })()`)
    if (menu) break
    await delay(200)
  }
  check('direct menu hash', menu === true)
  // The full menu moved to /menu/ (static HTML); its category link lands on
  // the category with its dishes.
  await open(URL + 'menu/#cat-veg-curries')
  await delay(1200)
  const vegItems = await evalPage(`[...document.querySelectorAll('#cat-veg-curries .dish-name')].map((n) => n.textContent.trim()).join('|')`)
  const vegAt = await evalPage(`Math.round(document.getElementById('cat-veg-curries').getBoundingClientRect().top)`)
  // The published Veg Curries (cleared photographs), as in the menu book.
  check('menu category shows its dishes', vegItems === 'Aloo Gobi Masala|Cashew Nut Curry|Kadai Paneer|Palak Paneer|Paneer Butter Masala' && vegAt >= 0 && vegAt < 400, `${vegItems} at ${vegAt}`)
  // Back to the home page for the page-end checks below.
  await open(URL + '#menu')
  for (let i = 0; i < 20; i++) { if (await evalPage(`!!document.getElementById('menu')`)) break; await delay(200) }
  await evalPage(`scrollTo(0, document.body.scrollHeight)`)
  await delay(1200)
  snap = await evalPage(SAMPLE)
  check('embla loads with carousels', snap?.embla === true)
  const stageWidths = await evalPage(`[...document.querySelectorAll('button[aria-label^="Go to stage"]')].map((b) => Math.round(b.getBoundingClientRect().width))`)
  check('stage controls meet the minimum target', Array.isArray(stageWidths) && stageWidths.length > 0 && stageWidths.every((width) => width >= 24), JSON.stringify(stageWidths))
  check('rapid scroll keeps the story', snap?.reels === 6 && snap?.snag === false)

  await view(1440, 900, false)
  await open(URL + '?keys=' + Date.now())
  for (let i = 0; i < 20; i++) {
    if ((await evalPage(`document.querySelectorAll('.pin-spacer').length`)) >= 1) break
    await delay(200)
  }
  await evalPage(`document.querySelector('nav[aria-label="Primary"] a[href="#gallery"]')?.focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 })
  let gallery = false
  for (let i = 0; i < 24; i++) {
    gallery = await evalPage(`(() => { const n = document.getElementById('gallery'); if (!n) return false; const r = n.getBoundingClientRect(); return r.top < 200 && r.bottom > 24 })()`)
    if (gallery) break
    await delay(200)
  }
  check('keyboard gallery', gallery === true)
  await send('Page.reload', { ignoreCache: true })
  gallery = false
  for (let i = 0; i < 40; i++) {
    gallery = await evalPage(`(() => { const n = document.getElementById('gallery'); if (!n) return false; const r = n.getBoundingClientRect(); return location.hash === '#gallery' && r.top < 200 && r.bottom > 24 })()`)
    if (gallery) break
    await delay(200)
  }
  check('refresh keeps the gallery target', gallery === true)

  await view(390, 844, true)
  await send('Network.setBlockedURLs', { urls: ['*Menu-*.js*'] })
  await open(URL + '?fail=1#menu', false, { keepBlock: true })
  await delay(2500)
  snap = await evalPage(SAMPLE)
  const storyText = await evalPage(`(document.querySelector('#story')||{}).innerText || ''`)
  check('menu failure stays local', snap?.menuMiss === true && snap?.snag === false && storyText.includes('dream'), storyText.slice(0, 80))
  const domEx = (snap?.errs || []).some((line) => /DOMException/.test(line))
  check('no DOMException in this run', domEx === false, (snap?.errs || []).slice(0, 2).join(' | '))

  await view(390, 844, true)
  await send('Network.setBlockedURLs', { urls: [] })
  // The reservation request form (#reserve inside #contact). Fields are
  // React-controlled, so values go in through the native setter and an
  // input event. window.open is recorded, never followed: no message is
  // sent to WhatsApp from a test.
  const FILL = (name, note) => `(() => {
    const form = document.getElementById('reserve')
    if (!form) return false
    window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null }
    const days = form.querySelectorAll('input[name=date]')
    days[1].click()
    form.querySelector('input[name=time]').click()
    const set = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }
    set(form.querySelector('[name="name"]'), ${JSON.stringify(name)})
    set(form.querySelector('[name="note"]'), ${JSON.stringify(note)})
    return true
  })()`
  const SENT = `(() => {
    const form = document.getElementById('reserve')
    const status = form ? form.querySelector('[role="status"].rounded-2xl') : null
    const link = status ? [...status.querySelectorAll('a')].find((a) => /wa\\.me/.test(a.href)) : null
    let text = ''
    try { text = decodeURIComponent((link || {}).href || '') } catch { text = (link || {}).href || '' }
    return { present: !!status, status: status ? status.textContent : '', opened: (window.__opened || []).length, text, errors: form ? [...form.querySelectorAll('.reserve-error')].map((e) => e.textContent) : [] }
  })()`
  await open(URL + '#reserve')
  let formReady = false
  for (let i = 0; i < 20; i++) {
    formReady = await evalPage(`!!document.querySelector('#contact form#reserve input[name=time]')`)
    if (formReady) break
    await delay(200)
  }
  await evalPage(FILL('Amina', 'A table for four'))
  await delay(200)
  await evalPage(`document.querySelector('#reserve button[type=submit]').click()`)
  await delay(300)
  const form = await evalPage(SENT)
  check('form does not claim success', form?.present === true && /confirmed only when the restaurant replies/.test(form.status) && !/Enquiry received|we'll call you|request sent|booking confirmed/i.test(form.status), form?.status)
  check('form whatsapp carries the note', form?.opened === 1 && /wa\.me\/919010111454/.test(form.text) && /Name: Amina/.test(form.text) && /Note: A table for four/.test(form.text), form?.text)
  await evalPage(FILL("O'Brien & Co", 'Line one\nLine two'))
  await delay(2300) // past the double-press guard
  await evalPage(`document.querySelector('#reserve button[type=submit]').click()`)
  await delay(300)
  const sent2 = await evalPage(SENT)
  const encoded = await evalPage(`(() => {
    const tel = [...document.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href'))
    const maps = document.querySelectorAll('a[href*="maps.app.goo.gl"]').length
    const blank = [...document.querySelectorAll('a')].some((a) => {
      const href = a.getAttribute('href') || ''
      return href === '' || href === '#' || href.startsWith('javascript:')
    })
    return { tel, maps, blank }
  })()`)
  check(
    'form encodes punctuation and stays honest',
    sent2?.present === true && /confirmed only when the restaurant replies/.test(sent2.status) && /Name: O'Brien & Co/.test(sent2.text || '') && /Line one/.test(sent2.text || '') && /Line two/.test(sent2.text || ''),
    sent2?.text
  )
  check(
    'phone and map links stay on the restaurant',
    Array.isArray(encoded?.tel) && encoded.tel.length > 0 && encoded.tel.every((href) => href === 'tel:+919010111454') && encoded.maps > 0 && encoded.blank === false,
    JSON.stringify({ tel: encoded?.tel, maps: encoded?.maps, blank: encoded?.blank })
  )

  await view(390, 844, true)
  // RC corrections: testimonials are hidden from customers until the owner
  // verifies them; the carousel is still exercised through its QA flag.
  await open(URL + '?qa=testimonials&motion=' + Date.now() + '#contact', true)
  let dotReady = false
  for (let i = 0; i < 30; i++) {
    dotReady = await evalPage(`!!document.querySelector('button[aria-label="Go to testimonial 1"]')`)
    if (dotReady) break
    await delay(200)
  }
  const beforeDot = await evalPage(`document.querySelector('button[aria-current="true"][aria-label^="Go to testimonial"]')?.getAttribute('aria-label') || ''`)
  await delay(7200)
  const afterDot = await evalPage(`document.querySelector('button[aria-current="true"][aria-label^="Go to testimonial"]')?.getAttribute('aria-label') || ''`)
  const reducedLenis = await evalPage(`document.documentElement.classList.contains('lenis')`)
  check('reduced motion keeps the testimonial still', dotReady === true && beforeDot === 'Go to testimonial 1' && afterDot === beforeDot && reducedLenis === false, afterDot || beforeDot)
  await send('Emulation.setEmulatedMedia', { features: [] })
  await delay(7200)
  const resumedDot = await evalPage(`document.querySelector('button[aria-current="true"][aria-label^="Go to testimonial"]')?.getAttribute('aria-label') || ''`)
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await delay(200)
  const pausedDot = await evalPage(`document.querySelector('button[aria-current="true"][aria-label^="Go to testimonial"]')?.getAttribute('aria-label') || ''`)
  await delay(7200)
  const heldDot = await evalPage(`document.querySelector('button[aria-current="true"][aria-label^="Go to testimonial"]')?.getAttribute('aria-label') || ''`)
  check('reduced motion can change while open', resumedDot !== 'Go to testimonial 1' && heldDot === pausedDot && heldDot !== '', `${resumedDot} -> ${heldDot}`)
  await send('Emulation.setEmulatedMedia', { features: [] })

  await view(390, 844, true)
  await open(URL + '?drawer-focus=' + Date.now())
  await evalPage(`document.querySelector('button[aria-label="Open menu"]')?.click()`)
  await delay(400)
  await evalPage(`document.querySelector('[role="dialog"] a[href="#story"]')?.click()`)
  await delay(800)
  const drawerFocus = await evalPage(`(() => { const el = document.activeElement; return { id: el && el.id, open: !!document.querySelector('[aria-modal="true"]') } })()`)
  check('drawer link moves focus to the section', drawerFocus?.id === 'story' && drawerFocus.open === false, drawerFocus?.id || '')

  await open(URL + '?blank=' + Date.now() + '#reserve')
  for (let i = 0; i < 20; i++) {
    if (await evalPage(`!!document.querySelector('#reserve input[name=time]')`)) break
    await delay(200)
  }
  await evalPage(FILL('   ', '   '))
  await delay(200)
  await evalPage(`document.querySelector('#reserve button[type=submit]').click()`)
  await delay(400)
  const blank = await evalPage(SENT)
  check('whitespace-only request is refused inline, nothing opened', blank?.present === false && blank.opened === 0 && blank.errors.includes('Enter your name.'), JSON.stringify(blank?.errors))

  // ---------------------------------------------------------------
  // R7: final premium experience. Chapter 1 alignment, sticky notes,
  // desktop proportions, the menu, the gallery, image availability,
  // the Stage 4 photograph and the jump to the page end.
  // ---------------------------------------------------------------
  // Story notes ([data-artifact]) must not cover a photograph or text
  // outside the notes by more than 2% of that element.
  const NOTES = (scope) => `(() => {
    const root = ${scope}; if (!root) return ['missing scope']
    const vw = innerWidth, vh = innerHeight
    const vis = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.35) return false } return true }
    const on = (r) => r.width > 2 && r.height > 2 && r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh
    const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
    const notes = [...root.querySelectorAll('[data-artifact]')].filter(vis).map((n) => { let c = n; while (c.children.length === 1) c = c.children[0]; return c.getBoundingClientRect() }).filter(on)
    const targets = [...root.querySelectorAll('img')].filter((i) => !i.closest('[data-artifact]') && vis(i)).map((i) => ({ r: i.getBoundingClientRect(), what: 'img ' + i.alt.slice(0, 24) }))
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (tw.nextNode()) {
      const t = tw.currentNode; if (!t.textContent.trim()) continue
      const el = t.parentElement; if (!el || el.closest('[data-artifact]') || el.closest('svg') || !vis(el)) continue
      const rg = document.createRange(); rg.selectNodeContents(t)
      for (const r of rg.getClientRects()) targets.push({ r, what: 'text ' + t.textContent.trim().slice(0, 24) })
    }
    const hits = []
    for (const n of notes) for (const x of targets) { if (!on(x.r)) continue; const a = inter(n, x.r), area = x.r.width * x.r.height; if (a > 30 && a / area > 0.02) hits.push(x.what) }
    return hits
  })()`
  const mountAll = async (h) => {
    for (let y = 0; y < (await evalPage('document.documentElement.scrollHeight')); y += Math.round(h * 0.8)) { await evalPage(`scrollTo(0, ${y})`); await delay(250) }
  }

  for (const [w, h] of [[390, 844], [360, 800], [430, 932]]) {
    await view(w, h, true)
    await open(URL + '?r7notes=' + w)
    await evalPage(`document.documentElement.style.scrollBehavior = 'auto'`)
    const noteHits = []
    let ch1 = null
    for (let i = 0; i < 6; i++) {
      const y = await evalPage(`Math.round(document.querySelector('[data-mobile-reel][data-index="${i}"]').getBoundingClientRect().top + scrollY - document.querySelector('header').getBoundingClientRect().height)`)
      for (let s = Math.max(0, y - h); s < y; s += 160) { await evalPage(`scrollTo(0, ${s})`); await delay(40) }
      await evalPage(`scrollTo(0, ${y})`)
      await delay(2000)
      const hits = await evalPage(NOTES(`document.querySelector('[data-mobile-reel][data-index="${i}"]')`))
      if (hits?.length) noteHits.push(`ch${i + 1}: ${hits.join(', ')}`)
      if (i === 0) ch1 = await evalPage(`(() => { const p = document.querySelector('[data-mobile-reel][data-index="0"] .reel-polaroid'); if (!p) return null; const r = p.getBoundingClientRect(); return { off: +((r.left + r.width / 2) - document.documentElement.clientWidth / 2).toFixed(1), left: Math.round(r.left), right: Math.round(document.documentElement.clientWidth - r.right) } })()`)
    }
    check(`chapter 1 photograph centred ${w}x${h}`, ch1 && Math.abs(ch1.off) <= 1, JSON.stringify(ch1))
    check(`story notes clear of photos and text ${w}x${h}`, noteHits.length === 0, noteHits.join(' | '))
  }

  for (const [w, h] of [[1440, 900], [1100, 700]]) {
    await view(w, h, false)
    await open(URL + '?r7desk=' + w)
    for (let i = 0; i < 20; i++) { if ((await evalPage(`document.querySelectorAll('.pin-spacer').length`)) >= 1) break; await delay(200) }
    const noteHits = []
    for (let i = 1; i <= 6; i++) {
      await evalPage(`[...document.querySelectorAll('button[aria-label^="Chapter ${i}:"]')].find((x) => x.offsetParent)?.click()`)
      await delay(2800)
      const hits = await evalPage(NOTES(`document.querySelector('#story')`))
      if (hits?.length) noteHits.push(`ch${i}: ${hits.join(', ')}`)
    }
    check(`desktop story notes clear ${w}x${h}`, noteHits.length === 0, noteHits.join(' | '))
  }

  // Desktop proportions follow the viewport; phones keep their sizes.
  const PROPS = `(() => {
    const px = (el, p) => el ? Math.round(parseFloat(getComputedStyle(el)[p])) : -1
    const h2 = [...document.querySelectorAll('section h2')].filter((e) => e.offsetParent).map((e) => px(e, 'fontSize'))
    return { header: Math.round(document.querySelector('header').getBoundingClientRect().height), h1: px(document.querySelector('h1'), 'fontSize'), h2: Math.max(...h2), pad: px(document.querySelector('#gallery'), 'paddingTop'), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })()`
  for (const [w, h, limits] of [[1366, 768, { h1: 84, h2: 60, pad: 90, header: 112 }], [1440, 900, { h1: 90, h2: 64, pad: 104, header: 112 }], [1920, 1080, { h1: 100, h2: 66, pad: 122, header: 120 }]]) {
    await view(w, h, false)
    await open(URL + '?r7props=' + w)
    await mountAll(h)
    await evalPage('scrollTo(0, 0)'); await delay(400)
    const pr = await evalPage(PROPS)
    check(`desktop proportions ${w}x${h}`, pr && pr.h1 <= limits.h1 && pr.h2 <= limits.h2 && pr.pad <= limits.pad && pr.header <= limits.header && pr.wide <= 1, JSON.stringify(pr))
  }
  await view(390, 844, true)
  await open(URL + '?r7phoneprops=1')
  await mountAll(844)
  await evalPage('scrollTo(0, 0)'); await delay(400)
  const phoneProps = await evalPage(PROPS)
  check('phone proportions unchanged', phoneProps && phoneProps.h1 === 44 && phoneProps.h2 === 36 && phoneProps.pad === 56, JSON.stringify(phoneProps))

  // ---------------------------------------------------------------
  // Static pages as served (no JavaScript): what crawlers and no-JS
  // browsers read. 30 published dishes, none of the 99 unpublished, no
  // prices, structured data, canonicals, sitemap, credits, 404 page.
  // ---------------------------------------------------------------
  {
    const menuSrc = await readFile(path.join(ROOT, 'src', 'data', 'menu.js'), 'utf8')
    const stubbed = menuSrc.replace(/^import \{([^}]+)\} from '@\/assets\/images'$/m, (_, names) => `const {${names}} = new Proxy({}, { get: (_t, k) => 'asset:' + String(k) })`)
    const { allDishes } = await import('data:text/javascript,' + encodeURIComponent(stubbed))
    const { menuPhotos } = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'menuPhotos.js')).href)
    const published = allDishes.filter((d) => d.photo && menuPhotos[d.photo])
    const unpublished = allDishes.filter((d) => !published.includes(d))
    const decode = (t) => t.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()
    const get = async (p) => { const r = await fetch(URL + p); return { status: r.status, html: await r.text() } }
    const ld = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    const flat = (x) => (Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? [x, ...Object.values(x).flatMap(flat)] : [])
    const types = (html) => flat(ld(html)).map((o) => o['@type']).filter(Boolean)
    const pages = { home: await get(''), menu: await get('menu/'), visit: await get('visit/'), credits: await get('photo-credits/'), notFound: await get('404.html') }
    const canon = (html) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || ''
    const title = (html) => html.match(/<title>([^<]*)<\/title>/)?.[1] || ''
    const desc = (html) => html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] || ''

    const m = pages.menu.html
    const names = [...m.matchAll(/class="dish-name"[^>]*>([^<]+)</g)].map((x) => decode(x[1]))
    const entries = (m.match(/\bdata-dish\b/g) || []).length
    const pubNames = new Set(published.map((d) => d.name))
    // An entry may carry two portions of one dish (Chicken Dum 2 / 3 Pcs.).
    // Some names are shared by a published and an unpublished variant
    // (bone-in and boneless); only names that are never published can leak.
    const leaked = unpublished.filter((d) => !pubNames.has(d.name) && names.some((n) => n === d.name))
    const missing = published.filter((d) => !names.some((n) => n === d.name || n.startsWith(d.name.replace(/\s*\(.*$/, ''))))
    check('menu page HTML lists the 30 published dishes and none of the 99 unpublished', pages.menu.status === 200 && published.length === 30 && unpublished.length === 99 && entries === 29 && names.length === 29 && !leaked.length && !missing.length && names.every((n) => [...pubNames].some((p) => n === p || p.startsWith(n.replace(/\s*\(.*$/, '')) || n.startsWith(p.replace(/\s*\(.*$/, '')))), JSON.stringify({ entries, names: names.length, leaked: leaked.map((d) => d.name), missing: missing.map((d) => d.name) }))
    const priceRe = /₹|\bRs\.?\s?\d|\d+\s*\/-|priceRange|"offers"|"price"|\bprices?\b(?! on request)/i
    const priced = Object.entries(pages).filter(([, p]) => priceRe.test(p.html.replace(/<script type="module"[\s\S]*?<\/script>/g, ''))).map(([k, p]) => `${k}: ${p.html.match(priceRe)[0]}`)
    check('no prices, price ranges or offers on any page or in structured data', !priced.length, JSON.stringify(priced))
    const noJs = { intro: /<h1[^>]*>Lift <span[^>]*>the lid\.<\/span><\/h1>/.test(m), carousel: /\bdata-dish\b/.test(m), book: /data-testid="open-menu-book"[^>]*href="#book"|href="#book"[^>]*data-testid="open-menu-book"/.test(m), img: (m.match(/<img [^>]*src="\/assets\//g) || []).length, hiddenText: /display:\s*none[^}]*dish|visibility:\s*hidden/.test(m) }
    check('menu page content is complete HTML without JavaScript', noJs.intro && noJs.carousel && noJs.book && noJs.img >= 29 && !noJs.hiddenText, JSON.stringify(noJs))

    const homeLd = flat(ld(pages.home.html))
    const rest = homeLd.find((o) => o['@type'] === 'Restaurant')
    const menuLd = flat(ld(m))
    const menuNode = menuLd.find((o) => o['@type'] === 'Menu')
    const items = menuLd.filter((o) => o['@type'] === 'MenuItem')
    check('structured data: Restaurant with postcode and menu; Menu with sections and items; FAQ on /visit/', rest && rest.address?.postalCode === '523201' && rest.hasMenu === 'https://ismailbiryani.in/menu/' && !('priceRange' in rest) && Array.isArray(rest.sameAs) && rest.sameAs.length >= 1 && menuNode && (menuNode.hasMenuSection || []).length === 12 && items.length >= 29 && items.every((i) => !('offers' in i)) && types(pages.visit.html).includes('FAQPage') && !homeLd.some((o) => /Review|AggregateRating/.test(o['@type'])), JSON.stringify({ postal: rest?.address?.postalCode, hasMenu: rest?.hasMenu, sameAs: rest?.sameAs, sections: menuNode?.hasMenuSection?.length, items: items.length }))

    const want = { home: 'https://ismailbiryani.in/', menu: 'https://ismailbiryani.in/menu/', visit: 'https://ismailbiryani.in/visit/', credits: 'https://ismailbiryani.in/photo-credits/' }
    const canons = Object.fromEntries(Object.keys(want).map((k) => [k, canon(pages[k].html)]))
    const titles = Object.keys(want).map((k) => title(pages[k].html))
    check('each page has its own canonical, title and description; the 404 page is noindex', Object.entries(want).every(([k, u]) => canons[k] === u && desc(pages[k].html).length > 50) && new Set(titles).size === 4 && /noindex/.test(pages.notFound.html) && /not on the menu/i.test(pages.notFound.html) && !canon(pages.notFound.html), JSON.stringify({ canons, titles }))
    const h1 = pages.home.html.match(/<h1[\s\S]*?<\/h1>/)?.[0] || ''
    check('home page head: no meta keywords, Apple touch icon, self-hosted fonts', !/name="keywords"/.test(pages.home.html) && /rel="apple-touch-icon" href="\/apple-touch-icon\.png"/.test(pages.home.html) && !/fonts\.googleapis|fonts\.gstatic/.test(pages.home.html) && (await fetch(URL + 'apple-touch-icon.png')).status === 200, '')
    void h1

    const sitemap = await fetch(URL + 'sitemap.xml').then((r) => r.text())
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1])
    const sitemapOk = locs.length === 4 && Object.values(want).every((u) => locs.includes(u))
    const statuses = await Promise.all(locs.map((u) => fetch(URL + u.replace('https://ismailbiryani.in/', '')).then((r) => r.status)))
    check('sitemap lists the four pages and each serves', sitemapOk && statuses.every((x) => x === 200), JSON.stringify({ locs, statuses }))

    const links = { home: [...pages.home.html.matchAll(/href="(\/[^"]*)"/g)].map((x) => x[1]), menu: [...m.matchAll(/href="(\/[^"#]*)"/g)].map((x) => x[1]) }
    check('menu page links back to home, visit and photo credits', ['/', '/visit/', '/photo-credits/'].every((h) => links.menu.includes(h)), JSON.stringify([...new Set(links.menu)]))
    const cr = pages.credits.html
    const crItems = (cr.match(/<li>/g) || []).length
    const crLicensed = [...cr.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => x[1]).filter((li) => !/Photograph by Ismail Biryani/.test(li))
    check('photo credits: author, source, licence and changes for every licensed photograph', crItems >= 10 && crLicensed.every((li) => /<a href="https:\/\/[^"]+"/.test(li) && / by [^,<]+,/.test(li) && /href="https:\/\/creativecommons\.org\/licenses\//.test(li) && /\. [A-Z][a-z]/.test(li)) && /digital illustrations/.test(cr), JSON.stringify({ crItems, bad: crLicensed.filter((li) => !/href="https:\/\/creativecommons\.org\/licenses\//.test(li)).slice(0, 2) }))
  }

  // Menu (/menu/): every category link reaches its section, every section
  // lists its dishes with loaded photographs, no overflow on the narrowest
  // phone. (Was the homepage quick menu's filter chips.)
  for (const [w, h, mobile] of [[320, 568, true], [390, 844, true], [1440, 900, false]]) {
    await view(w, h, mobile)
    await open(URL + 'menu/?r7menu=' + w)
    await delay(1000)
    const cats = await evalPage(`[...document.querySelectorAll('.cats a.cat-chip')].map((a) => a.getAttribute('href'))`)
    const problems = []
    for (const href of cats || []) {
      const state = await (async () => {
        await send('Runtime.evaluate', { awaitPromise: true, expression: `document.querySelector('.cats a[href="${href}"]').click(); new Promise((res) => { let last = -1, n = 0, k = 0; const t = setInterval(() => { k++; if (Math.round(scrollY) === last) n++; else { n = 0; last = Math.round(scrollY) } if (n >= 4 || k > 60) { clearInterval(t); res(true) } }, 100) })` })
        await delay(200)
        let st = null
        for (let i = 0; i < 20; i++) {
          st = await evalPage(`(() => {
            const sec = document.querySelector(${JSON.stringify(href)})
            const imgs = [...sec.querySelectorAll('img')]
            imgs.forEach((im) => { im.loading = 'eager' })
            const r = sec.getBoundingClientRect()
            const end = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2
            return { dishes: sec.querySelectorAll('[data-dish]').length, names: sec.querySelectorAll('.dish-name').length, loaded: imgs.length > 0 && imgs.every((im) => im.complete && im.naturalWidth > 0), top: Math.round(r.top), visible: r.top < innerHeight - 80 && r.bottom > 0, end, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }
          })()`)
          if (st.loaded) break
          await delay(300)
        }
        return st
      })()
      if (!state || state.dishes < 1 || state.names !== state.dishes || !state.loaded || state.wide > 1 || state.top < -2 || (state.top > 400 && !(state.end && state.visible))) problems.push(`${href}: ${JSON.stringify(state)}`)
    }
    const total = await evalPage(`document.querySelectorAll('[data-dish]').length`)
    check(`menu categories ${w}x${h}`, Array.isArray(cats) && cats.length === 12 && total === 29 && problems.length === 0, problems.join(' | ') || `${cats?.length} categories, ${total} entries`)
  }


  // Gallery: eight frames, each labelled, all loaded; the lightbox opens
  // from the keyboard, steps with the arrows, closes with Escape and
  // returns focus to the frame.
  await view(1440, 900, false)
  await open(URL + '?r7gallery=1#gallery')
  for (let i = 0; i < 30; i++) { if (await evalPage(`document.querySelectorAll('#gallery .gallery-tile').length === 8`)) break; await delay(200) }
  await delay(1500)
  // Final refinement: frames carry a plain caption of their subject and no
  // image-source badge or source wording in the caption (owner direction).
  // Alt text stays specific for screen readers.
  const tiles = await evalPage(`[...document.querySelectorAll('#gallery .gallery-tile')].map((t) => ({ caption: (t.querySelector('figcaption') || {}).textContent?.trim() || '', badge: !!t.querySelector('.gallery-kind, .ai-label'), alt: t.querySelector('img').alt, ok: t.querySelector('img').complete && t.querySelector('img').naturalWidth > 0 }))`)
  const artistic = (tiles || []).filter((t) => /^AI-generated/.test(t.alt))
  check('gallery frames are captioned, unbadged and load', tiles?.length === 8 && tiles.every((t) => t.caption.length > 3 && !t.badge && !/^(Illustration|AI-generated|Artwork)/i.test(t.caption) && t.ok) && artistic.length === 2 && tiles.every((t) => !/artistic|illustrat|AI-generated|rendering|interpretation/i.test(t.caption)), JSON.stringify(tiles?.map((t) => ({ c: t.caption, badge: t.badge, ok: t.ok }))))
  // Acceptance: no frame passes as something it is not. Captions carry no
  // tags (owner direction, final integration); AI scenes and stand-in dish
  // photographs say what they are in their alt text, and one footer note
  // (with /photo-credits/) covers the whole site.
  const provenanceOk = (tiles || []).every((t) => !/recreated|representative|illustrated/.test(t.caption)) &&
    (tiles || []).filter((t) => /^AI-generated/.test(t.alt)).length === 2 && (tiles || []).some((t) => /^Photograph illustrating/.test(t.alt))
  const siteNote = await evalPage(`(() => { const a = document.querySelector('footer a[href="/photo-credits/"]'); const p = a?.parentElement?.textContent || ''; return { link: !!a, note: /photographs are illustrative/i.test(p) && /digital illustrations/i.test(p) } })()`)
  check('gallery captions carry a quiet provenance note where needed', tiles?.length === 8 && provenanceOk && siteNote?.link && siteNote.note, JSON.stringify({ captions: tiles?.map((t) => t.caption), siteNote }))
  await evalPage(`document.querySelectorAll('#gallery .gallery-open')[1].focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 })
  await delay(600)
  const lb = await evalPage(`(() => { const d = document.querySelector('[role="dialog"][aria-modal="true"]'); return d ? { label: d.getAttribute('aria-label'), focusInside: d.contains(document.activeElement) } : null })()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 })
  await delay(300)
  const lbNext = await evalPage(`(document.querySelector('[role="dialog"]') || {}).getAttribute?.('aria-label') || ''`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 })
  await delay(400)
  const lbAfter = await evalPage(`({ open: !!document.querySelector('[role="dialog"][aria-modal="true"]'), focus: document.activeElement?.getAttribute('aria-label') || '', overflow: document.documentElement.style.overflow })`)
  check('gallery lightbox keyboard', lb?.focusInside === true && /2 of 8/.test(lb.label) && /3 of 8/.test(lbNext) && lbAfter?.open === false && /^View larger/.test(lbAfter.focus) && lbAfter.overflow === '', JSON.stringify({ lb, lbNext, lbAfter }))

  // The cherry-garnished platter is gone; Stage 4 shows the mutton biryani
  // (final refinement: the Hyderabad mutton biryani photograph, credited;
  // the earlier kachay gosht plate, whose tomatoes read as cherries, is gone).
  await view(390, 844, true)
  await open(URL + '?r7images=1')
  await mountAll(844)
  const imageAudit = await evalPage(`(() => {
    const html = document.documentElement.outerHTML
    const srcs = [...document.querySelectorAll('img')].map((i) => i.currentSrc || i.src)
    return { cherry: html.includes('1633945274405'), salad: html.includes('1543353071'), stage4: srcs.some((s) => /mutton-dum-/.test(s)), oldPlate: html.includes('kachay-gosht'), credits: !!document.querySelector('footer a[href="/photo-credits/"]') }
  })()`)
  // Attribution lives on /photo-credits/ (linked from the footer).
  const creditsPage = (await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `fetch('/photo-credits/').then((r) => r.text()).then((t) => ({ bhaskaranaidu: t.includes('Bhaskaranaidu'), licence: t.includes('creativecommons.org/licenses/by-sa/4.0/') }))` })).result?.value
  imageAudit.credits = imageAudit.credits && creditsPage?.bhaskaranaidu && creditsPage.licence
  check('stage 4 and image audit', imageAudit && !imageAudit.cherry && !imageAudit.salad && imageAudit.stage4 && !imageAudit.oldPlate && imageAudit.credits, JSON.stringify(imageAudit))

  // A jump straight to the page end mounts the lower sections.
  await open(URL + '?r7jump=' + Date.now())
  await evalPage(`document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.documentElement.scrollHeight)`)
  await delay(2200)
  await evalPage(`scrollTo(0, document.documentElement.scrollHeight)`)
  await delay(1200)
  const jumped = await evalPage(`({ menu: !!document.querySelector('#menu'), gallery: !!document.querySelector('#gallery'), contact: !!document.querySelector('#contact') })`)
  check('jump to the page end mounts every section', jumped?.menu && jumped.gallery && jumped.contact, JSON.stringify(jumped))

  // ---------------------------------------------------------------
  // RC corrections: AI labelling, testimonials hidden, phone map labels,
  // Chapter 5 caption backing, the desktop chapter rail between
  // chapters and the desktop enquiry link.
  // ---------------------------------------------------------------
  // Contrast of a text colour on a translucent backing, judged on a white
  // page behind the backing: the worst case for a dark backing.
  const CONTRAST = `(() => {
    const rgba = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1] }
    const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
    const over = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3]))
    return (el) => { const cs = getComputedStyle(el); const back = over(rgba(cs.backgroundColor), [255, 255, 255]); const ink = over(rgba(cs.color), back); const a = lum(ink), b = lum(back); return +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2) }
  })()`
  await view(390, 844, true)
  await open(URL + '?rcphone=' + Date.now())
  await mountAll(844)
  const rcPhone = await evalPage(`(() => {
    const contrast = ${CONTRAST}
    const shown = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false } return true }
    // Image-source labels are gone from the visible page (final refinement,
    // owner direction): no badge element, no visible text naming an image as
    // AI-generated, an illustration, artwork or an artistic interpretation,
    // rendering or representation, and no footer disclosure line.
    const badgeEls = document.querySelectorAll('.ai-label, .gallery-kind').length
    const badgeText = []
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (tw.nextNode()) { const s = tw.currentNode.textContent.trim(); if ((/^(Illustration|Artwork)$/i.test(s) || /AI-generated|artistic (interpretation|rendering|representation)|for illustrative purposes|photographs illustrate/i.test(s)) && shown(tw.currentNode.parentElement)) badgeText.push(s) }
    const aiImgs = [...document.querySelectorAll('img')].filter((i) => /(branch|founder|proprietor|hotel-ismail)/i.test(i.currentSrc || i.src) && i.alt !== '').map((i) => i.alt)
    const captions = [...document.querySelectorAll('[data-mobile-reel][data-index="4"] .tile-caption')].map((c) => ({ t: c.textContent.trim(), c: contrast(c) }))
    const ch1Caption = [...document.querySelectorAll('[data-mobile-reel][data-index="0"] .font-serif')].filter(shown).map((e) => e.textContent.trim()).join(' | ')
    const disclosure = !!document.querySelector('[data-image-disclosure]')
    return {
      badgeEls, badgeText, ch1Caption, disclosure, aiAltsOk: aiImgs.length > 0 && aiImgs.every((a) => /^AI-generated/.test(a)),
      captions,
      testimonials: { section: !!document.querySelector('section[aria-label="Guest testimonials"]'), dots: document.querySelectorAll('button[aria-label^="Go to testimonial"]').length, stars: document.querySelectorAll('[aria-label$="out of 5 stars"]').length },
    }
  })()`)
  // Final integration (owner direction): captions carry no tags; the AI
  // scene is named in its alt text and in the site-wide footer note.
  check('no image badges or disclosure line; Chapter 1 caption is clean; alt text kept', rcPhone && rcPhone.badgeEls === 0 && rcPhone.badgeText.length === 0 && /Ongole, 2005/.test(rcPhone.ch1Caption) && !/recreated|representative|illustrated/.test(rcPhone.ch1Caption) && !/artistic/i.test(rcPhone.ch1Caption) && rcPhone.aiAltsOk === true && rcPhone.disclosure === false, JSON.stringify(rcPhone && { badgeEls: rcPhone.badgeEls, badgeText: rcPhone.badgeText, ch1: rcPhone.ch1Caption, alts: rcPhone.aiAltsOk, disclosure: rcPhone.disclosure }))
  // The unverified reviews are not shipped: nothing a visitor downloads
  // on a full visit contains their names or quotes.
  const shipped = (await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
    const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.split('?')[0].endsWith('.js')))]
    const hits = []
    const names = ['Farheen', 'Aditya R.', 'Zoya K.', 'Ravi Teja', 'grandmother']
    for (const u of urls) { const t = await fetch(u).then((r) => r.text()); if (names.some((n) => t.includes(n))) hits.push(u.split('/').pop()) }
    return { scripts: urls.length, hits, qaChunk: urls.some((u) => u.includes('qa-fixture')) }
  })()` })).result?.value
  check('visitors receive no unverified testimonial data', shipped && shipped.scripts >= 5 && shipped.hits.length === 0 && shipped.qaChunk === false, JSON.stringify(shipped))
  check('chapter 5 tile captions have a readable backing', rcPhone?.captions?.length >= 4 && rcPhone.captions.some((c) => /Veg/.test(c.t)) && rcPhone.captions.every((c) => c.c >= 4.5), JSON.stringify(rcPhone?.captions))
  check('unverified testimonials stay hidden', rcPhone?.testimonials && !rcPhone.testimonials.section && rcPhone.testimonials.dots === 0 && rcPhone.testimonials.stars === 0, JSON.stringify(rcPhone?.testimonials))

  // Phone map labels: readable size, no overlaps, inside the map, and a
  // text alternative on the map itself.
  for (const [w, h] of [[320, 568], [390, 844]]) {
    await view(w, h, true)
    await open(URL + '?rcmaps=' + w)
    await evalPage(`document.documentElement.style.scrollBehavior = 'auto'`)
    const mapProblems = []
    for (const idx of [1, 5]) {
      await evalPage(`(() => { const r = document.querySelector('[data-mobile-reel][data-index="${idx}"]'); scrollTo(0, r.getBoundingClientRect().top + scrollY - 70) })()`)
      await delay(2400)
      const m = await evalPage(`(() => {
        const reel = document.querySelector('[data-mobile-reel][data-index="${idx}"]')
        const labels = [...reel.querySelectorAll('[data-map-label]')]
        if (!labels.length) return { n: 0 }
        const box = labels[0].parentElement.getBoundingClientRect()
        const rs = labels.map((l) => ({ t: l.textContent, px: parseFloat(getComputedStyle(l).fontSize), r: l.getBoundingClientRect() }))
        const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
        const overlaps = []
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (hit(rs[i].r, rs[j].r)) overlaps.push(rs[i].t + '/' + rs[j].t)
        const outside = rs.filter((x) => x.r.left < box.left - 0.5 || x.r.right > box.right + 0.5 || x.r.top < box.top - 0.5 || x.r.bottom > box.bottom + 0.5).map((x) => x.t)
        return { n: rs.length, minPx: Math.min(...rs.map((x) => x.px)), overlaps, outside, svgText: reel.querySelectorAll('svg text').length, alt: labels[0].closest('[role="img"]')?.getAttribute('aria-label') || '' }
      })()`)
      if (!m || m.n < 3 || m.minPx < 10 || m.overlaps.length || m.outside.length || m.svgText || !/Addanki/.test(m.alt)) mapProblems.push(`ch${idx + 1}: ${JSON.stringify(m)}`)
    }
    check(`phone map labels readable ${w}x${h}`, mapProblems.length === 0, mapProblems.join(' | '))
  }

  // Desktop chapter rail: between chapters it shrinks to its dots (no
  // glass panel, no labels over the story); at a chapter, on hover or with
  // keyboard focus it shows its labels again. No snapping: the page stays
  // where the wheel left it.
  await view(1440, 900, false)
  await open(URL + '?rcrail=' + Date.now())
  for (let i = 0; i < 20; i++) { if ((await evalPage(`document.querySelectorAll('.pin-spacer').length`)) >= 1) break; await delay(200) }
  await mountAll(900)
  const RAIL = `(() => {
    const rail = document.querySelector('[data-rail]'); if (!rail) return null
    const panel = rail.querySelector('.rail-panel'), label = rail.querySelector('button[aria-current="step"] .rail-label')
    if (!label) return { noActive: true }
    return { between: rail.hasAttribute('data-between'), panelBg: getComputedStyle(panel).backgroundColor, panelImg: getComputedStyle(panel).backgroundImage, labelOpacity: +getComputedStyle(label).opacity, labelWidth: Math.round(label.getBoundingClientRect().width), y: Math.round(scrollY) }
  })()`
  await evalPage(`document.querySelector('button[aria-label^="Chapter 2:"]').click()`)
  await delay(2800)
  const railAt = await evalPage(RAIL)
  for (let i = 0; i < 3; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 500, y: 450, deltaX: 0, deltaY: 120 })
    await delay(120)
  }
  await delay(1800)
  const railMid = await evalPage(RAIL)
  await delay(1200)
  const railHeld = await evalPage(RAIL)
  await evalPage(`document.querySelector('button[aria-label^="Chapter 3:"]').focus({ preventScroll: true })`)
  await delay(600)
  const railFocus = await evalPage(RAIL)
  // The panel may paint with a colour or (glass surfaces) a gradient image;
  // it counts as transparent only when both are empty.
  const clearColor = (c) => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c || '')
  const transparent = (c, img = 'none') => clearColor(c) && (!img || img === 'none')
  check('chapter rail shows its labels at a chapter', railAt && !railAt.between && railAt.labelOpacity > 0.9 && railAt.labelWidth > 20 && !transparent(railAt.panelBg, railAt.panelImg), JSON.stringify(railAt))
  check('chapter rail shrinks to dots between chapters', railMid?.between === true && transparent(railMid.panelBg, railMid.panelImg) && railMid.labelOpacity < 0.05 && railMid.labelWidth <= 1 && railHeld?.y === railMid.y, JSON.stringify({ railMid, heldY: railHeld?.y }))
  check('chapter rail labels return with keyboard focus', railFocus && railFocus.labelOpacity > 0.9 && railFocus.labelWidth > 20 && railFocus.y === railMid?.y, JSON.stringify(railFocus))

  // Desktop header: "Request a table" leads to the reservation form, which
  // says it is a request the restaurant confirms; call, WhatsApp and
  // directions stay available in the visit section around it.
  await view(1440, 900, false)
  await open(URL + '?rcenquiry=' + Date.now())
  await delay(600)
  const reqLink = await evalPage(`(() => { const a = [...document.querySelectorAll('header a')].find((x) => x.offsetParent && /Request a table/.test(x.textContent)); return a ? { href: a.getAttribute('href') } : null })()`)
  await evalPage(`[...document.querySelectorAll('header a')].find((x) => x.offsetParent && /Request a table/.test(x.textContent))?.click()`)
  let enquiry = null
  for (let i = 0; i < 20; i++) {
    await delay(300)
    enquiry = await evalPage(`(() => { const c = document.querySelector('#contact'); const f = document.getElementById('reserve'); if (!c || !f) return null; const r = f.getBoundingClientRect(); return { focus: document.activeElement?.id || '', top: Math.round(r.top), form: c.contains(f), note: /confirms every request personally/.test(f.textContent) && /Prefer to call\\?/.test(f.textContent) && !/booking confirmed|reservation successful/i.test(f.textContent), tel: c.querySelectorAll('a[href^="tel:"]').length, wa: c.querySelectorAll('a[href*="wa.me"]').length, maps: c.querySelectorAll('a[href*="maps.app.goo.gl"]').length } })()`)
    if (enquiry?.form && Math.abs(enquiry.top) < 140) break
  }
  check('desktop header leads to the reservation form', reqLink?.href === '#reserve' && enquiry?.form && enquiry.note && enquiry.focus === 'reserve' && Math.abs(enquiry.top) < 140 && enquiry.tel > 0 && enquiry.wa > 0 && enquiry.maps > 0, JSON.stringify({ reqLink, enquiry }))

  // Menu index text (category number, dish count, desktop chip numbers)
  // reads at 4.5:1 or better on the menu's own background.
  await view(1440, 900, false)
  // /menu/: category labels and category links read at 4.5:1 or better.
  await open(URL + 'menu/?rcmenuidx=' + Date.now())
  await delay(900)
  const menuIdx = await evalPage(`(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true })
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
    const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
    const bg = rgba(getComputedStyle(document.documentElement).backgroundColor)
    const ratio = (el) => { let a = 1; for (let e = el; e && e !== document.body; e = e.parentElement) a *= +getComputedStyle(e).opacity; const c = rgba(getComputedStyle(el).color); const k = c[3] * a; const ink = [0, 1, 2].map((i) => c[i] * k + bg[i] * (1 - k)); const x = lum(ink), y = lum(bg); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2) }
    const eyebrows = [...document.querySelectorAll('.eyebrow, .cat-intro')].map((e) => ({ t: e.textContent.trim().slice(0, 16), c: ratio(e) }))
    const nums = [...document.querySelectorAll('.cats .cat-chip:not(.on)')].map((e) => ({ t: e.textContent.trim().slice(0, 16), c: ratio(e) }))
    return { eyebrows, nums }
  })()`)
  check('menu index text meets 4.5:1', menuIdx?.eyebrows?.length >= 2 && menuIdx.nums.length >= 6 && [...menuIdx.eyebrows, ...menuIdx.nums].every((x) => x.c >= 4.5), JSON.stringify(menuIdx))

  // ---------------------------------------------------------------
  // Final refinement: phone menu rail scrolls freely (no snap-back) and
  // a selected chip is brought into view inside the rail only; glass
  // surfaces follow the shared system without nested or page-wide blur.
  // ---------------------------------------------------------------
  await view(390, 844, true)
  // /menu/'s sticky category rail (was the homepage quick menu's rail).
  await open(URL + 'menu/?finalrail=' + Date.now() + '#collection')
  await delay(1400)
  const railGeo = await evalPage(`(() => { const r = document.querySelector('.cats-track'); const q = r.getBoundingClientRect(); return { y: Math.round(q.top + q.height / 2), max: r.scrollWidth - r.clientWidth, snap: getComputedStyle(r).scrollSnapType } })()`)
  const railSteps = []
  for (let k = 0; k < 3; k++) {
    const x0 = 330
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: railGeo.y }] })
    for (let i = 1; i <= 8; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - i * 11, y: railGeo.y }] }); await delay(16) }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await delay(700)
    railSteps.push(await evalPage(`Math.round(document.querySelector('.cats-track').scrollLeft)`))
  }
  const advancing = railSteps.every((v, i) => v > (i ? railSteps[i - 1] : 0) + 40)
  const railTap = (await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
    const rail = document.querySelector('.cats-track')
    rail.scrollLeft = 0
    await new Promise((r) => setTimeout(r, 200))
    const chip = [...rail.querySelectorAll('.cat-chip')].pop()
    chip.click()
    await new Promise((r) => setTimeout(r, 1600))
    const c = chip.getBoundingClientRect(), q = rail.getBoundingClientRect()
    const target = document.querySelector(chip.getAttribute('href')).getBoundingClientRect()
    return { landed: target.top >= -2 && target.top < 400, top: Math.round(target.top), clear: c.left >= q.left - 1 && c.right <= q.right + 1, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })()` })).result?.value
  check('phone menu rail scrolls freely and reveals the selected chip', railGeo.snap === 'none' && advancing && railTap?.landed && railTap.clear && railTap.wide <= 1, JSON.stringify({ snap: railGeo.snap, railSteps, max: railGeo.max, railTap }))

  const GLASS = `(() => {
    const all = [...document.querySelectorAll('body *')]
    const filtered = all.filter((e) => { const cs = getComputedStyle(e); const f = cs.backdropFilter || cs.webkitBackdropFilter; return f && f !== 'none' && e.getBoundingClientRect().width > 0 })
    const nested = filtered.filter((e) => filtered.some((o) => o !== e && o.contains(e))).length
    const big = filtered.filter((e) => { const r = e.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.25 }).length
    const nav = document.querySelector('header .glass-nav'); const ncs = nav && getComputedStyle(nav)
    return { filtered: filtered.length, nested, big, navBlur: ncs ? (ncs.backdropFilter || ncs.webkitBackdropFilter || 'none') : 'missing', navOpacity: ncs ? +ncs.opacity : -1, cards: document.querySelectorAll('.glass-card').length, bottomGlass: !!document.querySelector('nav[aria-label="Primary mobile actions"] .glass-control') }
  })()`
  await view(390, 844, true)
  await open(URL + '?finalglass=' + Date.now())
  await mountAll(844)
  await evalPage(`scrollTo(0, document.querySelector('[data-mobile-reel][data-index="3"]').getBoundingClientRect().top + scrollY - 80)`)
  await delay(1500)
  const glassPhone = await evalPage(GLASS)
  check('phone glass: no nested or page-sized blur, opaque header', glassPhone && glassPhone.nested === 0 && glassPhone.big === 0 && glassPhone.filtered <= 14 && glassPhone.navBlur === 'none' && glassPhone.navOpacity === 1 && glassPhone.cards >= 1 && glassPhone.bottomGlass, JSON.stringify(glassPhone))
  await view(1440, 900, false)
  await open(URL + '?finalglassdesk=' + Date.now())
  await evalPage('scrollTo(0, 1200)')
  await delay(1200)
  const glassDesk = await evalPage(GLASS)
  check('desktop glass: blurred header, no nested or page-sized blur', glassDesk && glassDesk.nested === 0 && glassDesk.big === 0 && /blur/.test(glassDesk.navBlur) && glassDesk.navOpacity === 1, JSON.stringify(glassDesk))

  // ---------------------------------------------------------------
  // Liquid Glass (LG3): optical glass material. One switch
  // (src/config/glass.js -> html[data-glass]), a pre-rendered rim on every
  // glass surface whose nine-slice width matches the corner radius, no
  // nested blur, decorative layers out of the way, the book's 3D intact.
  // ---------------------------------------------------------------
  const LG_SURF = '.glass-card,.glass-modal,.glass-control,.glass-chip,.glass-btn,.glass-rim,.glass-capsule'
  // Every visible surface: material present, rim width = corner radius,
  // rim layer decorative (no pointer events, empty content, behind the text).
  const LG_AUDIT = `(() => {
    const out = { n: 0, bad: [], kinds: {} }
    for (const e of document.querySelectorAll('${LG_SURF}')) {
      const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue
      const c = getComputedStyle(e), b = getComputedStyle(e, '::before')
      if (c.visibility === 'hidden' || c.display === 'none') continue
      out.n++
      const kind = [...e.classList].find((k) => k.startsWith('glass-') && k !== 'glass-press') || '?'
      out.kinds[kind] = (out.kinds[kind] || 0) + 1
      // layout units (offset sizes): the hero card may be scaled by a transform
      const ow = e.offsetWidth, oh = e.offsetHeight
      const eff = Math.min(parseFloat(c.borderTopLeftRadius) || 0, oh / 2, ow / 2)
      // the drawn rim width: border-image-width, scaled down by the browser
      // when opposite widths overlap (pills and circles use 999px)
      const iw = parseFloat(b.borderImageWidth), bw = parseFloat(b.width) || ow + 2, bh = parseFloat(b.height) || oh + 2
      const lg = +(iw * Math.min(1, bw / (2 * iw), bh / (2 * iw))).toFixed(1)
      const name = kind + ' ' + (e.getAttribute('aria-label') || e.textContent.trim().slice(0, 18))
      if (!/rim-(control|card)/.test(b.borderImageSource)) out.bad.push(name + ': no rim')
      if (Math.abs(eff - lg) > 1.01) out.bad.push(name + ': rim ' + lg + ' vs radius ' + eff.toFixed(1))
      if (b.pointerEvents !== 'none' || b.content !== '""' || b.zIndex !== '-1') out.bad.push(name + ': rim layer not decorative')
      if (c.isolation !== 'isolate') out.bad.push(name + ': no own stacking context')
    }
    return out
  })()`
  const lgAuditAt = async (label, w, h, mobile, prep) => {
    await view(w, h, mobile)
    await open(URL + '?lg=' + label + Date.now())
    await delay(1800)
    if (prep) { await evalPage(prep); await delay(1200) }
    return evalPage(LG_AUDIT)
  }
  const lgPhone = await lgAuditAt('p', 390, 844, true)
  check('LG material switch is optical', (await evalPage(`document.documentElement.dataset.glass`)) === 'optical')
  check('LG rims match corner radii (phone hero)', lgPhone?.n >= 6 && lgPhone.bad.length === 0, JSON.stringify(lgPhone))
  const lgDesk = await lgAuditAt('d', 1440, 900, false)
  check('LG rims match corner radii (desktop hero)', lgDesk?.n >= 4 && lgDesk.bad.length === 0, JSON.stringify(lgDesk))
  const lgTab = await lgAuditAt('t', 768, 1024, true)
  check('LG rims match corner radii (tablet hero)', lgTab?.n >= 4 && lgTab.bad.length === 0, JSON.stringify(lgTab))
  const lgSmall = await lgAuditAt('s', 320, 568, true)
  check('LG rims match corner radii (320 phone)', lgSmall?.n >= 4 && lgSmall.bad.length === 0, JSON.stringify(lgSmall))

  // Hero location chip: blurred glass whose ancestors never become its
  // backdrop root (no opacity < 1, filter, mask, clip-path or backdrop
  // filter up to the hero), at rest and while the hero text fades.
  const CHIP = `(() => {
    const chip = document.querySelector('section[aria-label^="Ismail Biryani"] .glass-chip'); if (!chip) return null
    const roots = []
    for (let n = chip.parentElement; n && n.tagName !== 'SECTION'; n = n.parentElement) {
      const s = getComputedStyle(n)
      if (+s.opacity < 1 || s.filter !== 'none' || (s.maskImage && s.maskImage !== 'none') || s.clipPath !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none') || s.mixBlendMode !== 'normal') roots.push(n.className.toString().slice(0, 30))
    }
    const cs = getComputedStyle(chip)
    return { roots, blur: cs.backdropFilter || cs.webkitBackdropFilter, opacity: +(+cs.opacity).toFixed(2), title: +(+getComputedStyle(document.querySelector('.hero-title')).opacity).toFixed(2) }
  })()`
  await view(390, 844, true)
  await open(URL + '?lgchip=' + Date.now())
  await delay(1800)
  const chipRest = await evalPage(CHIP)
  await evalPage(`scrollTo(0, innerHeight * 0.3)`)
  await delay(700)
  const chipFade = await evalPage(CHIP)
  check('LG hero chip keeps its backdrop while the hero fades', chipRest?.roots.length === 0 && chipFade?.roots.length === 0 && /blur/.test(chipRest.blur) && chipRest.opacity === 1 && chipFade.opacity < 1 && chipFade.opacity > 0 && Math.abs(chipFade.opacity - chipFade.title) < 0.02, JSON.stringify({ chipRest, chipFade }))
  for (const [w, h] of [[1440, 900], [768, 1024]]) {
    await view(w, h, w < 1024)
    await open(URL + '?lgchip' + w + '=' + Date.now())
    await delay(1600)
    await evalPage(`scrollTo(0, innerHeight * 0.3)`)
    await delay(700)
    const c = await evalPage(CHIP)
    check(`LG hero chip backdrop ${w}x${h}`, c?.roots.length === 0 && /blur/.test(c.blur) && c.opacity < 1, JSON.stringify(c))
  }

  // The quick menu and its gliding glass capsule were replaced by the
  // gateway and /menu/ (approved); the gateway's glass button carries the
  // focus check below.
  await view(390, 844, true)
  await open(URL + '?lgcap=' + Date.now() + '#menu')
  await delay(1200)

  // Keyboard focus is visible on glass controls (outline outside the glass).
  const focusCat = await evalPage(`(() => { const b = document.querySelector('#menu .gw-secondary'); b.focus({ focusVisible: true }); const s = getComputedStyle(document.activeElement); return { w: parseFloat(s.outlineWidth), st: s.outlineStyle } })()`)
  await view(390, 844, true)
  await open(URL + '?lgfocus=' + Date.now())
  await delay(1200)
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  const focusAny = []
  for (let i = 0; i < 6; i++) {
    const f = await evalPage(`(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); return { glass: !!a.closest('${LG_SURF}'), w: parseFloat(s.outlineWidth) || 0, st: s.outlineStyle, ring: s.boxShadow.includes('rgb') } })()`)
    if (f?.glass) focusAny.push(f)
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
    await delay(120)
  }
  const menuBtnFocus = await evalPage(`(() => { const b = document.querySelector('button[aria-controls][aria-haspopup=dialog]'); b.focus({ focusVisible: true }); const s = getComputedStyle(b); return { w: parseFloat(s.outlineWidth), st: s.outlineStyle } })()`)
  check('LG glass controls show a visible focus ring', focusCat?.w >= 2 && focusCat.st !== 'none' && menuBtnFocus?.w >= 2 && menuBtnFocus.st !== 'none', JSON.stringify({ focusCat, menuBtnFocus, focusAny }))

  // Drawer: optical sheet; its tiles are clear glass with no second blur.
  await evalPage(`document.querySelector('button[aria-controls][aria-haspopup=dialog]').click()`)
  await delay(900)
  const drawer = await evalPage(`(() => { const d = document.querySelector('[role=dialog].glass-modal'); if (!d) return null; const tiles = [...d.querySelectorAll('.glass-btn')]; const f = (e) => { const s = getComputedStyle(e); return s.backdropFilter || s.webkitBackdropFilter || 'none' }; return { blur: f(d), tiles: tiles.length, tileBlur: tiles.map(f).filter((x) => x !== 'none').length, audit: ${LG_AUDIT}.bad } })()`)
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await delay(900)
  const drawerClosed = await evalPage(`({ open: !!document.querySelector('[role=dialog].glass-modal'), focus: document.activeElement?.getAttribute('aria-controls') ? 'menu' : document.activeElement?.tagName })`)
  check('LG drawer: optical sheet, clear tiles without nested blur, closes to its button', drawer && /blur/.test(drawer.blur) && drawer.tiles === 3 && drawer.tileBlur === 0 && drawer.audit.length === 0 && drawerClosed.open === false && drawerClosed.focus === 'menu', JSON.stringify({ drawer, drawerClosed }))

  // Floating contact controls keep their meaning: WhatsApp stays brand
  // green; back to top is glass. Bottom bar labels stay legible even if
  // the page behind were pure white (worst case: tint over white).
  await view(1024, 768, true)
  await open(URL + '?lgfab=' + Date.now())
  await delay(1200)
  await evalPage('scrollTo(0, 1600)')
  await delay(1200)
  const fab = await evalPage(`(() => { const wa = document.querySelector('a[aria-label="Chat with us on WhatsApp"]'), top = document.querySelector('button[aria-label="Back to top"]'); if (!wa || !top) return null; return { wa: getComputedStyle(wa).backgroundColor, waRim: /rim-/.test(getComputedStyle(wa, '::before').borderImageSource), top: top.classList.contains('glass-control') && /rim-/.test(getComputedStyle(top, '::before').borderImageSource), size: Math.round(top.getBoundingClientRect().width) } })()`)
  check('LG floating controls: WhatsApp green, back to top glass', fab?.wa === 'rgb(37, 211, 102)' && fab.waRim && fab.top && fab.size >= 44, JSON.stringify(fab))

  // WhatsApp FAB glyph (its only visible label) keeps 3:1 or more against
  // the green directly behind it: the deep-green backing layer is read from
  // its computed radial gradient at the glyph's outer radius, composited over
  // the brand green, and must sit above the brand-green ping.
  const waGlyph = await evalPage(`(() => {
    const wa = document.querySelector('a[aria-label="Chat with us on WhatsApp"]'); if (!wa) return null
    const spans = [...wa.children].filter((e) => e.tagName === 'SPAN'), ping = spans.find((e) => /animate-ping/.test(e.className)), back = spans.find((e) => /radial-gradient/.test(getComputedStyle(e).backgroundImage))
    if (!back) return { back: false }
    const svg = wa.querySelector('svg'), a = wa.getBoundingClientRect(), g = svg.getBoundingClientRect()
    const rel = Math.hypot(g.width, g.height) / 2 / (Math.hypot(a.width, a.height) / 2) // farthest glyph point, as gradient-ray fraction (farthest-corner)
    const stops = [...getComputedStyle(back).backgroundImage.matchAll(/rgba?\\(([^)]+)\\)\\s*([\\d.]+)%/g)].map((m) => { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { c: v.slice(0, 3), a: v.length > 3 ? v[3] : 1, at: +m[2] / 100 } })
    let i = 0; while (i < stops.length - 2 && stops[i + 1].at < rel) i++
    const s0 = stops[i], s1 = stops[i + 1], t = Math.min(1, Math.max(0, (rel - s0.at) / (s1.at - s0.at)))
    const al = s0.a + (s1.a - s0.a) * t, c = s0.c.map((x, k) => (x + (s1.c[k] - x) * t) * al + [37, 211, 102][k] * (1 - al))
    const lum = ([r, gg, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b) }
    return { back: true, abovePing: !!ping && spans.indexOf(back) > spans.indexOf(ping), rel: +rel.toFixed(2), ratio: +((1.05) / (lum(c) + 0.05)).toFixed(2), glyph: getComputedStyle(svg).color }
  })()`)
  check('LG WhatsApp FAB glyph meets 3:1 against the green behind it', waGlyph?.back && waGlyph.abovePing && waGlyph.ratio >= 3 && waGlyph.glyph === 'rgb(255, 255, 255)', JSON.stringify(waGlyph))

  // Tablet drawer: the sheet starts below the header's visible content
  // (logo with subtitle, menu button), at rest and scrolled, and fits.
  const drawerGeo = []
  // the last case opens the menu during the header's entrance animation
  for (const [w, h, y, early] of [[768, 1024, 0], [768, 1024, 1400], [390, 844, 0], [1024, 768, 0], [768, 1024, 0, true]]) {
    await view(w, h, true)
    await open(URL + '?lgdtop=' + w + Date.now())
    await delay(early ? 150 : 1200)
    if (y) { await evalPage(`scrollTo(0, ${y})`); await delay(900) }
    await evalPage(`document.querySelector('button[aria-controls][aria-haspopup=dialog]').click()`)
    await delay(1000)
    drawerGeo.push(await evalPage(`(() => { const row = document.querySelector('header .container-luxury > div'), d = document.querySelector('[role=dialog]'); let hb = 0; for (const e of row.children) { const r = e.getBoundingClientRect(); if (r.width && r.height) hb = Math.max(hb, r.bottom) } const r = d.getBoundingClientRect(); return { w: innerWidth, y: Math.round(scrollY), header: Math.round(hb), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight } })()`))
  }
  check('LG drawer starts below the header content and fits the screen', drawerGeo.length === 5 && drawerGeo.every((g) => g.header <= g.top && g.bottom <= g.vh), JSON.stringify(drawerGeo))
  await view(390, 844, true)
  await open(URL + '?lgbar=' + Date.now())
  await delay(1200)
  await evalPage('scrollTo(0, 1400)')
  await delay(1400)
  const barInk = await evalPage(`(() => {
    const ul = document.querySelector('nav[aria-label="Primary mobile actions"] ul'); if (!ul) return null
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true })
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
    const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
    const cs = getComputedStyle(ul)
    // lighter end of the tint over white, after the backdrop brightness (0.92)
    const tint = rgba(cs.getPropertyValue('--lg-tint-a').trim()), white = [255 * 0.92, 255 * 0.92, 255 * 0.92]
    const bg = [0, 1, 2].map((i) => tint[i] * tint[3] + white[i] * (1 - tint[3]))
    const items = [...ul.querySelectorAll('a')].filter((a) => !/from-saffron/.test(a.className))
    return items.map((a) => { const c = rgba(getComputedStyle(a).color); const ink = [0, 1, 2].map((i) => c[i] * c[3] + bg[i] * (1 - c[3])); const x = lum(ink), y = lum(bg); return { t: a.getAttribute('aria-label'), c: +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2) } })
  })()`)
  check('LG bottom bar labels meet 4.5:1 even over white', Array.isArray(barInk) && barInk.length >= 3 && barInk.every((x) => x.c >= 4.5), JSON.stringify(barInk))

  // Reduced transparency: solid surfaces, no blur, rim kept; reduced
  // motion: the capsule moves without a glide and presses do not scale.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await send('Page.navigate', { url: URL + '?lgrt=' + Date.now() })
  await delay(2200)
  const rt = await evalPage(`(() => { const s = [...document.querySelectorAll('.glass-card,.glass-control,.glass-chip')].filter((e) => e.getBoundingClientRect().width > 0); return s.map((e) => { const c = getComputedStyle(e); return { blur: c.backdropFilter || c.webkitBackdropFilter || 'none', a: c.getPropertyValue('--lg-tint-a').trim(), rim: /rim-/.test(getComputedStyle(e, '::before').borderImageSource) } }) })()`)
  check('LG reduced transparency: solid surfaces without blur', Array.isArray(rt) && rt.length >= 3 && rt.every((x) => x.blur === 'none' && /^#[0-9a-f]{6}$|^rgb\(\d+ \d+ \d+\)$|^rgb\(\d+, \d+, \d+\)$/i.test(x.a) && x.rim), JSON.stringify(rt))
  await view(390, 844, true)
  await open(URL + '?lgrm=' + Date.now() + '#menu', true)
  await delay(1200)
  const rm = await evalPage(`(() => { const p = document.querySelector('#menu .glass-press'); return { press: p ? getComputedStyle(p).transitionDuration : 'none' } })()`)
  check('LG reduced motion: no press animation', rm && rm.press !== 'none' && parseFloat(rm.press) <= 1e-5, JSON.stringify(rm))

  // Unsupported backdrop-filter: the fallback rule exists and makes the
  // surfaces near-opaque (it cannot be forced on in Chromium, so the
  // stylesheet is inspected).
  const fallback = await evalPage(`(() => { const hits = []; const walk = (rules) => { for (const r of rules) { if (r.cssRules) { if (r.conditionText && /not/.test(r.conditionText) && /backdrop-filter/.test(r.conditionText)) for (const x of r.cssRules) if (/data-glass="optical"/.test(x.selectorText || '')) hits.push(x.style.getPropertyValue('--lg-tint-a').trim()); walk(r.cssRules) } } }; for (const s of document.styleSheets) { try { walk(s.cssRules) } catch {} } return hits })()`)
  check('LG unsupported backdrop-filter falls back to near-opaque glass', Array.isArray(fallback) && fallback.length >= 1 && fallback.every((a) => { const m = a.match(/\/\s*([\d.]+)\)/), h = a.match(/^#[0-9a-f]{6}([0-9a-f]{2})$/i); const al = m ? +m[1] : h ? parseInt(h[1], 16) / 255 : /^#[0-9a-f]{6}$/i.test(a) ? 1 : 0; return al >= 0.95 }), JSON.stringify(fallback))

  // Gallery viewer: glass controls, no blur over the opaque scrim, 44px+.
  await view(390, 844, true)
  await open(URL + '?lggal=' + Date.now())
  await mountAll(844)
  await evalPage(`document.querySelector('.gallery-open')?.click()`)
  await delay(1200)
  const gal = await evalPage(`(() => { const b = [...document.querySelectorAll('.gallery-lb-btn')]; return b.map((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return { blur: c.backdropFilter || c.webkitBackdropFilter || 'none', rim: /rim-/.test(getComputedStyle(e, '::before').borderImageSource), w: Math.round(r.width), match: Math.abs(Math.min(parseFloat(getComputedStyle(e, '::before').borderImageWidth), (e.offsetHeight + 2) / 2) - Math.min(parseFloat(c.borderTopLeftRadius), e.offsetHeight / 2)) <= 1.01 } }) })()`)
  check('LG gallery controls: glass rim, no blur, 44px or more', Array.isArray(gal) && gal.length === 3 && gal.every((g) => g.blur === 'none' && g.rim && g.w >= 44 && g.match), JSON.stringify(gal))
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })

  // Menu book: controls carry the rim; nothing on the stage or its
  // ancestors filters, blurs, masks or fades (the 3D context survives).
  for (const [w, h, m] of [[390, 844, true], [1440, 900, false]]) {
    await view(w, h, m)
    await open(URL + 'menu/?lgbook=' + w + Date.now())
    for (let i = 0; i < 30; i++) { if (await evalPage(`!!document.querySelector('[data-testid=open-menu-book]')`)) break; await delay(200) }
    await evalPage(`document.querySelector('[data-testid=open-menu-book]').click()`)
    for (let i = 0; i < 60; i++) { if (await evalPage('!!(window.__book && window.__book.state().pages)')) break; await delay(100) }
    await delay(900)
    const book = await evalPage(`(() => {
      const stage = document.querySelector('.mb-stage'), bk = document.querySelector('.mb-book'); if (!stage || !bk) return null
      const flat = []
      for (let n = bk; n && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n); if (s.filter !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none') || (s.maskImage && s.maskImage !== 'none') || +s.opacity < 1 || ((n === bk || n === stage) && s.isolation === 'isolate')) flat.push(n.className.toString().slice(0, 24)) }
      const ctrls = [...document.querySelectorAll('.mb-overlay .mb-glass')].filter((e) => e.getBoundingClientRect().width > 0)
      const ctrlInStage = ctrls.filter((e) => e.contains(bk) || bk.contains(e)).length
      const rims = ctrls.filter((e) => /rim-/.test(getComputedStyle(e, '::before').borderImageSource)).length
      const blur = ctrls.filter((e) => { const s = getComputedStyle(e); return (s.backdropFilter || s.webkitBackdropFilter || 'none') !== 'none' }).length
      return { flat, preserve: getComputedStyle(bk).transformStyle, ctrls: ctrls.length, rims, blur, ctrlInStage }
    })()`)
    check(`LG menu book ${w}: 3D context intact, controls glass outside the stage`, book && book.flat.length === 0 && book.ctrls >= 4 && book.rims === book.ctrls && book.blur === 0 && book.ctrlInStage === 0, JSON.stringify(book))
    await evalPage(`document.querySelector('.mb-close')?.click()`)
    await delay(700)
  }

  // Rollback: html[data-glass="classic"] restores the previous material
  // (the JSX classes follow the same switch at build time).
  await view(390, 844, true)
  await open(URL + '?lgroll=' + Date.now())
  await delay(1500)
  const roll = await evalPage(`(() => {
    const card = [...document.querySelectorAll('.glass-card')].find((e) => e.getBoundingClientRect().width > 0)
    const read = () => { const c = getComputedStyle(card); return { blur: c.backdropFilter || c.webkitBackdropFilter, rim: getComputedStyle(card, '::before').content, iso: c.isolation } }
    const optical = read()
    document.documentElement.dataset.glass = 'classic'
    const classic = read()
    document.documentElement.dataset.glass = 'optical'
    return { optical, classic }
  })()`)
  check('LG rollback switch restores the classic material', roll && /blur\(7px\)/.test(roll.optical.blur) && roll.optical.rim === '""' && /blur\(22px\)/.test(roll.classic.blur) && roll.classic.rim === 'none' && roll.classic.iso === 'auto', JSON.stringify(roll))

  // ---- Story continuity (P0, December 2026) ----
  // A reader in chapters 4-6 of the cinema was thrown to The Ceremony when
  // the viewport crossed the cinema breakpoint (window resize, zoom,
  // DevTools, rotation): the restore read the new, shorter layout and gave
  // up, and the incoming story had already reported chapter 1. These checks
  // drive real wheel and touch input and record every frame in the page,
  // so they catch a jump the input did not cause, not just a bad end state.
  const REC = `(() => {
    const L = (window.__sc = { f: [] })
    const tick = () => {
      const s = document.getElementById('story'), c = document.getElementById('craft')
      const chip = document.querySelector('#story [aria-current]')?.textContent.trim().slice(0, 2)
      const mob = document.querySelector('[data-mobile-reel][data-current]')?.getAttribute('data-index')
      const sr = s?.getBoundingClientRect()
      L.f.push({ y: Math.round(scrollY), ch: chip ? Number(chip) : mob != null ? Number(mob) + 1 : 0,
        sTop: sr ? Math.round(sr.top) : null, sBot: sr ? Math.round(sr.bottom) : null,
        cTop: c ? Math.round(c.getBoundingClientRect().top) : null })
      L.raf = requestAnimationFrame(tick)
    }
    L.raf = requestAnimationFrame(tick)
  })()`
  const wheelBy = async (dy, x = 600, y = 450) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy })
    await delay(45)
  }
  const swipeBy = async (dy, w, h) => {
    const x = Math.round(w / 2), y0 = Math.round(h * 0.75)
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] })
    for (let i = 1; i <= 10; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - (dy * i) / 10 }] }); await delay(16) }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await delay(260)
  }
  const frames = async () => (await evalPage('window.__sc ? window.__sc.f : []')) || []
  // Chapters seen, collapsed: [1,2,3,4,5,6] for a clean pass.
  const order = (f) => f.map((x) => x.ch).filter((c, i, a) => c > 0 && c !== a[i - 1])
  const maxStep = (f) => f.reduce((m, x, i) => (i ? Math.max(m, Math.abs(x.y - f[i - 1].y)) : m), 0)
  // The ceremony "on screen" while the story still fills the viewport.
  const ceremonyEarly = (f) => f.filter((x) => x.cTop != null && x.cTop < 450 && x.sBot != null && x.sBot > 450).length
  const storyAt = async () => evalPage(`(() => { const s = document.getElementById('story').getBoundingClientRect(); const chip = document.querySelector('#story [aria-current]')?.textContent.trim().slice(0, 2); const mob = document.querySelector('[data-mobile-reel][data-current]')?.getAttribute('data-index'); return { inStory: s.top < innerHeight / 2 && s.bottom > innerHeight / 2, ch: chip ? Number(chip) : mob != null ? Number(mob) + 1 : 0, mid: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('section')?.id || '' } })()`)
  const wheelToChapter = async (n) => {
    for (let i = 0; i < 160; i++) {
      const at = await storyAt()
      if (at.inStory && at.ch >= n) break
      await wheelBy(120)
    }
    await delay(700)
  }

  // Desktop cinema: continuous wheel down through all six chapters into
  // The Ceremony, then back up to chapter 1.
  await view(1440, 900, false)
  await open(URL + '?story=' + Date.now())
  await delay(1800)
  await evalPage(REC)
  for (let i = 0; i < 150; i++) {
    await wheelBy(120)
    if (i % 10 === 9 && (await evalPage(`(document.getElementById('craft')?.getBoundingClientRect().top ?? 1e9) <= 0`))) break
  }
  await delay(900)
  let f = await frames()
  const down = order(f)
  check('story wheel: chapters 1-6 in order on the way down', down.join() === '1,2,3,4,5,6', down.join())
  check('story wheel: no unsolicited jump on the way down', maxStep(f) < 900, 'max frame step ' + maxStep(f))
  check('story wheel: The Ceremony only after chapter 6', ceremonyEarly(f) === 0 && f.some((x) => x.cTop != null && x.cTop <= 0), 'early ' + ceremonyEarly(f))
  await evalPage('window.__sc.f = []')
  for (let i = 0; i < 160; i++) {
    await wheelBy(-120)
    if (i % 10 === 9 && (await evalPage(`document.getElementById('story').getBoundingClientRect().top >= 0`))) break
  }
  await delay(900)
  f = await frames()
  const up = order(f)
  check('story wheel: reverse runs 6 back to 1 without skipping', up.join() === '6,5,4,3,2,1', up.join())
  check('story wheel: no unsolicited jump on the way up', maxStep(f) < 900, 'max frame step ' + maxStep(f))

  // Crossing the cinema breakpoint mid-story keeps the reader on the same
  // chapter, both ways. Height (short window, zoom, DevTools) and width.
  const crossing = []
  for (const [label, w2, h2] of [['short window', 1440, 640], ['narrow window', 1000, 900]]) {
    for (const ch of [3, 5, 6]) {
      await view(1440, 900, false)
      await open(URL + '?cross=' + label.length + ch + Date.now())
      await delay(1800)
      await wheelToChapter(ch)
      const before = await storyAt()
      await view(w2, h2, false)
      await delay(1500)
      const small = await storyAt()
      await view(1440, 900, false)
      await delay(1800)
      const back = await storyAt()
      crossing.push({ label, ch, before: before.ch, small, back })
    }
  }
  check('story breakpoint crossing keeps the reader on their chapter (never The Ceremony)',
    crossing.length === 6 && crossing.every((c) => c.small.inStory && c.small.ch === c.before && c.back.inStory && c.back.ch === c.before),
    JSON.stringify(crossing))

  // After the menu book opens and closes, the wheel still runs the story
  // continuously, in both directions.
  await view(1440, 900, false)
  await open(URL + '?storybook=' + Date.now() + '#menu')
  for (let i = 0; i < 30; i++) { if (await evalPage(`!!document.querySelector('[data-testid=open-menu-book]')`)) break; await delay(200) }
  await delay(1200)
  // The gateway's book link opens the real book on /menu/ (#book).
  await evalPage(`document.querySelector('[data-testid=open-menu-book]').click()`)
  await delay(1500)
  for (let i = 0; i < 60; i++) { if (await evalPage(`location.pathname === '/menu/' && !!document.querySelector('[role=dialog][aria-label="Ismail Biryani menu book"]')`)) break; await delay(100) }
  const bookOpened = await evalPage(`location.pathname === '/menu/' && !!document.querySelector('[role=dialog][aria-label="Ismail Biryani menu book"]')`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await delay(900)
  await evalPage('history.back()')
  for (let i = 0; i < 40; i++) { if (await evalPage(`location.pathname === '/' && !!document.getElementById('story')`)) break; await delay(150) }
  await delay(1500)
  const bookClosed = bookOpened && (await evalPage(`location.pathname === '/' && !document.querySelector('[role=dialog][aria-label="Ismail Biryani menu book"]')`))
  await evalPage(REC)
  for (let i = 0; i < 260; i++) {
    await wheelBy(-240)
    if (i % 10 === 9 && (await evalPage(`document.getElementById('story').getBoundingClientRect().top >= 0`))) break
  }
  await delay(900)
  f = await frames()
  const afterBook = order(f)
  check('story wheel after the menu book: back up through 6..1 without a jump', bookClosed && afterBook.join() === '6,5,4,3,2,1' && maxStep(f) < 900, `closed ${bookClosed} order ${afterBook.join()} step ${maxStep(f)}`)

  // Phone: touch swipes through the vertical story, down and back.
  await view(390, 844, true)
  await open(URL + '?storytouch=' + Date.now())
  await delay(1800)
  await evalPage(REC)
  for (let i = 0; i < 40; i++) {
    await swipeBy(420, 390, 844)
    if (await evalPage(`(document.getElementById('craft')?.getBoundingClientRect().top ?? 1e9) <= 0`)) break
  }
  await delay(700)
  f = await frames()
  const touchDown = order(f)
  check('story touch: chapters 1-6 in order, The Ceremony only after 6', touchDown.join() === '1,2,3,4,5,6' && ceremonyEarly(f) === 0, touchDown.join() + ' early ' + ceremonyEarly(f))
  check('story touch: no unsolicited jump', maxStep(f) < 844 * 1.2, 'max frame step ' + maxStep(f))
  await evalPage('window.__sc.f = []')
  for (let i = 0; i < 40; i++) {
    await swipeBy(-420, 390, 844)
    if (await evalPage(`document.getElementById('story').getBoundingClientRect().top >= 0`)) break
  }
  await delay(700)
  f = await frames()
  const touchUp = order(f)
  check('story touch: reverse runs 6 back to 1', touchUp.join() === '6,5,4,3,2,1' && maxStep(f) < 844 * 1.2, touchUp.join() + ' step ' + maxStep(f))

  // REGRESSION_OUT chooses where the result goes. The default folder
  // holds the preserved Phase 6A failure record, so a run elsewhere
  // should set this instead of overwriting it.
  const outDir = process.env.REGRESSION_OUT
    ? path.resolve(process.env.REGRESSION_OUT)
    : path.join(ROOT, 'qa-evidence', 'phase-06-quality-reliability', 'test-results')
  await mkdir(outDir, { recursive: true })
  await writeFile(path.join(outDir, 'regression.json'), JSON.stringify({ browser: version.Browser, url: URL, failures }, null, 2))
  chrome.kill()
  preview?.kill()
  if (failures.length) {
    console.log(failures.length + ' failed')
    process.exit(1)
  }
  console.log('browser regression passed')
  setTimeout(() => process.exit(0), 200)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
