/**
 * Desktop cinematic pacing regression (src/lib/cinemaPacing.js).
 *
 *   npm run build
 *   npm run test:scroll-pacing
 *
 * Replays the owner's recorded precision-touchpad swipe
 * (tests/fixtures/touchpad-swipe.json: 120 wheel events, 3,177px, 3.2s)
 * through Chrome's real input pipeline at the owner's viewport. At pace 1
 * that swipe crossed 2.07 story chapters and all three Ceremony
 * transitions; these checks fail there and pass at the chosen pacing.
 * Also guards: the Ceremony pin engages whichever cinema chunk mounts
 * first, normal sections stay 1:1, reverse and rapid scrolling,
 * chapter and Ceremony dot navigation, and phones and portrait tablets
 * never load the desktop cinema at all.
 *
 * PREVIEW_URL tests a running preview; it must serve this checkout's
 * dist/ unless SCROLL_PACING_ANY_BUILD=1 (used only to show the checks
 * fail on an older build).
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const ROOT = process.cwd()
const CDP = 9530
const SWIPE = JSON.parse(readFileSync(path.join(ROOT, 'tests', 'fixtures', 'touchpad-swipe.json'), 'utf8'))
const { width: W, height: H } = SWIPE.viewport

const failures = []
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? '  ' + detail : ''}`)
  if (!ok) failures.push({ name, detail })
}

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer(); srv.once('error', reject)
  srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)) })
})
const chromePath = () => [process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p) => p && existsSync(p))

async function main() {
  let url = process.env.PREVIEW_URL || ''
  let preview
  if (!url) {
    const port = await freePort()
    url = `http://127.0.0.1:${port}/`
    preview = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
    for (let i = 0; i < 40; i++) { try { if ((await fetch(url)).ok) break } catch { /* starting */ } await delay(250) }
  }
  const ids = (html) => [...html.matchAll(/assets\/(index-[\w-]+\.(?:js|css))/g)].map((m) => m[1]).sort().join(' ')
  const served = ids(await fetch(url).then((r) => r.text()))
  if (process.env.SCROLL_PACING_ANY_BUILD !== '1') {
    const local = ids(readFileSync(path.join(ROOT, 'dist', 'index.html'), 'utf8'))
    if (served !== local) throw new Error(`Wrong build at ${url}: serves [${served}], dist has [${local}]`)
  }
  console.log(`build under test: ${served} at ${url}`)

  const chrome = spawn(chromePath(), ['--headless=new', `--remote-debugging-port=${CDP}`, `--user-data-dir=${path.join(tmpdir(), 'ismail-biryani-pacing')}`, '--no-first-run', '--disable-extensions', 'about:blank'], { stdio: 'ignore' })
  let version
  for (let i = 0; i < 80 && !version; i++) { try { version = await fetch(`http://127.0.0.1:${CDP}/json/version`).then((r) => r.json()) } catch { await delay(250) } }
  const ws = new WebSocket(version.webSocketDebuggerUrl)
  let id = 0; const pending = new Map()
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } }
  await new Promise((r) => (ws.onopen = r))
  const raw = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })) })
  const { result: { targetId } } = await raw('Target.createTarget', { url: 'about:blank' })
  const { result: { sessionId } } = await raw('Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => raw(m, p, sessionId)
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value

  async function open(width, height, { mobile = false, touch = false, scale = 1 } = {}) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile })
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 0 })
    await send('Emulation.setEmitTouchEventsForMouse', { enabled: touch })
    await send('Page.navigate', { url: url + '?pacing=' + width + 'x' + height + Date.now() })
    await delay(4500)
  }
  const wheel = (dy) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: W / 2, y: H / 2, deltaX: 0, deltaY: dy })
  async function playSwipe(sign = 1, speed = 1) {
    const start = Date.now()
    for (const [t, dy] of SWIPE.events) { const wait = t / speed - (Date.now() - start); if (wait > 0) await delay(wait); await wheel(dy * sign) }
  }
  async function settle() {
    let last = -1, still = 0
    for (let i = 0; i < 60 && still < 4; i++) { await delay(120); const y = await ev('scrollY'); still = Math.abs(y - last) < 0.5 ? still + 1 : 0; last = y }
  }
  async function goTo(y) { await ev(`scrollTo(0, ${y})`); await delay(250); await ev(`scrollTo(0, ${y})`); await settle() }
  const progress = (pinExpr, units) => `(() => { const s = ${pinExpr}; if (!s) return null; const top = s.getBoundingClientRect().top + scrollY; const range = s.getBoundingClientRect().height - s.firstElementChild.getBoundingClientRect().height; return Math.max(0, Math.min(1, (scrollY - top) / range)) * ${units} })()`
  const STORY_PIN = `document.querySelector('#story .pin-spacer')`
  const CER_PIN = `document.querySelector('[data-dum-stage]')?.closest('.pin-spacer')`
  const chapters = progress(STORY_PIN, 5)
  const r2 = (n) => Math.round(n * 100) / 100

  // Desktop cinema at the owner's viewport.
  // CSS-pixel viewport at scale 1: CDP wheel deltas are divided by the
  // device scale factor, and the fixture holds the deltas the page saw.
  await open(W, H)
  const cinema = await ev(`({ lenis: document.documentElement.classList.contains('lenis'), story: !!${STORY_PIN} })`)
  check('desktop cinema with Lenis at the recorded viewport', cinema?.lenis === true && cinema?.story === true, JSON.stringify(cinema))

  const storyTop = await ev(`Math.round(${STORY_PIN}.getBoundingClientRect().top + scrollY)`)
  const storyRange = await ev(`Math.round(${STORY_PIN}.getBoundingClientRect().height - ${STORY_PIN}.firstElementChild.getBoundingClientRect().height)`)
  check('story spends 1.5 viewport widths of scroll per chapter', Math.abs(storyRange / 5 / W - 1.5) < 0.03, `${Math.round(storyRange / 5)}px per chapter`)

  await goTo(storyTop + 2)
  let a = await ev(chapters); await playSwipe(); await settle(); let b = await ev(chapters)
  const swipeChapters = r2(b - a)
  check('recorded touchpad swipe advances at most 1.5 chapters', swipeChapters >= 0.7 && swipeChapters <= 1.5, `${swipeChapters} chapters (pace 1: 2.07)`)
  await playSwipe(-1); await settle(); const back = await ev(chapters)
  check('the same swipe reversed returns to the start', Math.abs(back - a) <= 0.1, `${r2(a)} -> ${r2(b)} -> ${r2(back)}`)

  await goTo(storyTop + 2)
  a = await ev('scrollY'); const ca = await ev(chapters)
  for (let i = 0; i < 5; i++) { await wheel(100); await delay(110) }
  await settle(); b = await ev('scrollY'); const cb = await ev(chapters)
  check('slow scrolling: five mouse notches move 500px inside the story', Math.abs(b - a - 500) <= 25 && cb > ca, `${Math.round(b - a)}px, ${r2(cb - ca)} chapters`)

  await goTo(storyTop + 2)
  for (let i = 0; i < 6; i++) await playSwipe(1, 2)
  await settle()
  const rapid = await ev(`({ ch: ${chapters}, past: scrollY > ${storyTop + storyRange} })`)
  check('rapid scrolling still runs through the whole story', rapid?.ch >= 4.99, JSON.stringify(rapid))

  // Chapter navigation (the dock): lands on the chapter at any pacing.
  await goTo(storyTop + 2)
  await ev(`document.querySelector('#story button[aria-label^="Chapter 4:"]').click()`)
  await delay(500); await settle()
  const ch4 = await ev(chapters)
  check('chapter navigation lands on chapter 4', Math.abs(ch4 - 3) <= 0.05, String(r2(ch4)))

  // The Ceremony.
  await goTo(await ev('document.documentElement.scrollHeight * 0.5')); await delay(1500)
  const cer = await ev(`(() => { const s = ${CER_PIN}; return s && { top: Math.round(s.getBoundingClientRect().top + scrollY), range: Math.round(s.getBoundingClientRect().height - s.firstElementChild.getBoundingClientRect().height), stages: document.querySelectorAll('[data-dum-stage]').length } })()`)
  check('Ceremony pin present', !!cer && cer.stages === 4, JSON.stringify(cer))
  if (cer) {
    const stage = progress(CER_PIN, cer.stages - 1)
    check('Ceremony spends 3 viewport heights per stage', Math.abs(cer.range / (cer.stages - 1) / H - 3) < 0.05, `${Math.round(cer.range / (cer.stages - 1))}px per stage`)
    // Load-order guard: the Ceremony chunk can mount before the story's.
    // Its pin must still engage where the section is, starting on stage 1.
    await goTo(cer.top + 600)
    const pinned = await ev(`(() => { const p = ${CER_PIN}.firstElementChild; return { position: getComputedStyle(p).position, top: Math.round(p.getBoundingClientRect().top), stage1: +getComputedStyle(document.querySelector('[data-dum-stage]')).opacity } })()`)
    check('Ceremony pins on arrival and starts at stage 1', pinned?.position === 'fixed' && pinned.top === 0 && pinned.stage1 > 0.5, JSON.stringify(pinned))
    await goTo(cer.top + 2)
    a = await ev(stage); await playSwipe(); await settle(); b = await ev(stage)
    const swipeStages = r2(b - a)
    check('recorded touchpad swipe advances at most 1.5 Ceremony stages', swipeStages >= 0.7 && swipeStages <= 1.5, `${swipeStages} stages (pace 1: all 3)`)
    await playSwipe(-1); await settle(); const cback = await ev(stage)
    check('Ceremony: the swipe reversed returns to the start', Math.abs(cback - a) <= 0.1, `${r2(a)} -> ${r2(b)} -> ${r2(cback)}`)
    await goTo(cer.top + 2)
    const yBefore = await ev("scrollY")
    await ev(`document.querySelector('button[aria-label^="Jump to stage 3:"]').click()`)
    await delay(500); await settle()
    const s3 = await ev(stage)
    const dot = await ev(`document.querySelector('button[aria-current][aria-label^="Jump to stage"]')?.getAttribute('aria-label')`)
    check('Ceremony dot navigation lands on stage 3', Math.abs(s3 - 2) <= 0.05 && /stage 3:/.test(dot || ''), `${r2(s3)} ${dot} y ${Math.round(yBefore)} -> ${Math.round(await ev("scrollY"))}`)
  }

  // Normal sections keep 1:1 scrolling.
  for (const [name, target] of [['hero', '0'], ['menu', `document.getElementById('menu').getBoundingClientRect().top + scrollY`]]) {
    await goTo(await ev(`Math.round(${target})`)); await delay(400)
    a = await ev('scrollY'); await wheel(100); await settle(); b = await ev('scrollY')
    for (let i = 0; i < 10; i++) { await wheel(4); await delay(16) }
    await settle(); const c = await ev('scrollY')
    check(`${name}: one notch scrolls 100px, a fine touchpad stream 40px`, Math.abs(b - a - 100) <= 3 && Math.abs(c - b - 40) <= 3, `${Math.round(b - a)}px, ${Math.round(c - b)}px`)
  }

  // Phones and portrait tablets never load the desktop cinema.
  for (const [w, h] of [[390, 844], [844, 390], [820, 1180]]) {
    await open(w, h, { mobile: true, touch: true, scale: 2 })
    const m = await ev(`({ pins: document.querySelectorAll('.pin-spacer').length, reels: document.querySelectorAll('[data-mobile-reel]').length, lenis: document.documentElement.classList.contains('lenis'), cinema: performance.getEntriesByType('resource').filter((r) => /StoryDesktop|DumRevealDesktop|desktop-scroll/.test(r.name)).length })`)
    check(`${w}x${h} touch: native story, no pins, no cinema code loaded`, m?.pins === 0 && m?.reels === 6 && m?.lenis === false && m?.cinema === 0, JSON.stringify(m))
  }

  ws.close(); chrome.kill(); preview?.kill()
  if (failures.length) { console.log(`${failures.length} failed`); process.exit(1) }
  console.log('scroll pacing regression passed')
  setTimeout(() => process.exit(0), 200)
}

main().catch((err) => { console.error(err); process.exit(1) })
