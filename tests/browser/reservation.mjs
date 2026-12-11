/**
 * Reservation request form: browser regression.
 *
 * A controllable clock (Date replaced before the page's scripts run, so the
 * restaurant time can be set and moved on) and a controllable visitor time
 * zone. WhatsApp is never contacted: window.open is recorded, not followed.
 *
 * Covers: past days and times withheld, before opening, after the last
 * time, slot boundaries, a time going stale while the form is open,
 * midnight and year-end rollover, a visitor in another time zone, a date
 * change dropping a time, guests and large parties, missing and manipulated
 * input, repeated submission, the WhatsApp message and fallback, keyboard,
 * rotation, every Reserve entry point, and layout from 280 px to desktop.
 *
 * Bounded: every wait has a limit and the run stops after 10 minutes.
 * Usage: npm run build && npm run test:reservation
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
const LIMIT_MS = 10 * 60 * 1000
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

let passes = 0
const failures = []
const check = (name, ok, detail = '') => {
  if (ok) passes++
  else failures.push(name)
  console.log(ok ? 'pass' : 'FAIL', name, typeof detail === 'string' ? detail : JSON.stringify(detail))
}

// India time (UTC+5:30) to an instant.
const ist = (date, hhmm) => {
  const [y, m, d] = date.split('-').map(Number)
  const [h, mi] = hhmm.split(':').map(Number)
  return Date.UTC(y, m - 1, d, h, mi) - 330 * 60000
}

const clockScript = (instant) => `(() => {
  const R = Date; const OFF = ${instant} - R.now(); window.__shift = 0;
  const now = () => R.now() + OFF + window.__shift;
  class D extends R { constructor(...a) { if (a.length) super(...a); else super(now()) } static now() { return now() } }
  window.Date = D;
  window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null };
  window.__errs = []; addEventListener('error', (e) => window.__errs.push(String(e.message || e.error)));
  addEventListener('unhandledrejection', (e) => window.__errs.push(String((e.reason && e.reason.message) || e.reason)));
})()`

// Reads the form's state in one go.
const STATE = `(() => {
  const f = document.getElementById('reserve'); if (!f) return null
  const dates = [...f.querySelectorAll('input[name=date]')]
  const times = [...f.querySelectorAll('input[name=time]')]
  return {
    dates: dates.map((i) => i.value),
    date: (dates.find((i) => i.checked) || {}).value || (f.querySelector('input[type=date]') || {}).value || '',
    todayLabel: (f.querySelector('.reserve-day span') || {}).textContent || '',
    times: times.map((i) => i.value),
    time: (times.find((i) => i.checked) || {}).value || '',
    guests: Number((f.querySelector('output') || {}).textContent),
    notice: (f.querySelector('.reserve-notice') || {}).textContent || '',
    text: f.innerText,
    content: f.textContent,
    errors: [...f.querySelectorAll('.reserve-error')].map((e) => e.textContent),
    otherMin: (f.querySelector('input[type=date]') || {}).min || '',
    opened: window.__opened.slice(),
    errs: window.__errs.slice(),
  }
})()`

async function main() {
  const chromeBin = chromePath()
  if (!chromeBin) throw new Error('Chrome not found. Set CHROME_PATH.')
  let URL = process.env.PREVIEW_URL || ''
  let preview
  const cdp = await freePort()
  const profile = path.join(tmpdir(), `ismail-biryani-reserve-${process.pid}`)
  let chrome
  let ws
  try {
    if (!URL) {
      const port = await freePort()
      URL = `http://127.0.0.1:${port}/`
      preview = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
      let up = false
      for (let i = 0; i < 40 && !up; i++) { try { up = (await fetch(URL)).ok } catch { await delay(250) } }
      if (!up) throw new Error('Preview did not start. Run npm run build first.')
    }
    const local = await readFile(path.join(ROOT, 'dist', 'index.html'), 'utf8')
    const ids = (html) => [...html.matchAll(/index-[\w-]+\.(?:js|css)/g)].map((m) => m[0]).sort().join(' ')
    if (ids(await fetch(URL).then((r) => r.text())) !== ids(local)) throw new Error(`Wrong build at ${URL}`)
    console.log('build under test:', ids(local), 'at', URL)

    await rm(profile, { recursive: true, force: true })
    chrome = spawn(chromeBin, ['--headless=new', `--remote-debugging-port=${cdp}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
    let version
    for (let i = 0; i < 80 && !version; i++) {
      try { version = await fetch(`http://127.0.0.1:${cdp}/json/version`).then((r) => r.json()) } catch { await delay(250) }
    }
    if (!version) throw new Error('Chrome did not start')
    ws = new WebSocket(version.webSocketDebuggerUrl)
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('websocket failed')) })
    let seq = 0
    const pending = new Map()
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data)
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
    const ev = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true })
      return r?.result?.value
    }
    const until = async (expr, ms = 10000) => {
      for (let t = 0; t < ms; t += 150) { try { if (await ev(expr)) return true } catch { /* navigating */ } await delay(150) }
      return false
    }
    const view = async (w, h, mobile) => {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile })
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 })
    }
    let clockId = null
    // Loads `page` with the restaurant clock at `instant`, visitor zone `tz`.
    const open = async ({ instant, tz = 'Asia/Kolkata', page = '#reserve' }) => {
      if (clockId) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: clockId })
      clockId = (await send('Page.addScriptToEvaluateOnNewDocument', { source: clockScript(instant) })).identifier
      await send('Emulation.setTimezoneOverride', { timezoneId: tz })
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url: `${URL}${page}` })
      await until(`!!document.querySelector('#reserve input[name=time], #reserve fieldset')`, 15000)
      await delay(600)
      return ev(STATE)
    }
    const state = () => ev(STATE)
    const clickSel = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
    const typeName = (v) => ev(`(() => { const i = document.querySelector('#reserve input[name=name]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const advance = (minutes) => ev(`window.__shift += ${minutes * 60000}; dispatchEvent(new Event('focus')); true`)
    const submit = () => clickSel('#reserve button[type=submit]')

    await view(390, 844, true)

    // --- Days and times -------------------------------------------------
    let s = await open({ instant: ist('2026-12-12', '13:10') })
    check('today is the first day; earlier days are not offered', s.dates[0] === '2026-12-12' && !s.dates.includes('2026-12-11') && s.date === '2026-12-12', s.dates)
    check('today is labelled Today in the restaurant zone', s.todayLabel === 'Today', s.todayLabel)
    check('the other-date picker starts today', s.otherMin === '2026-12-12', s.otherMin)
    check("today's past times are not offered", s.times[0] === '13:30' && !s.times.includes('13:00') && !s.times.includes('11:00'), s.times.slice(0, 3))
    check('passed times are explained in one line', s.content.includes('Times before 1:30 PM have passed for today.'))
    check('times run to 10:30 PM', s.times.at(-1) === '22:30', s.times.at(-1))
    check('lunch and dinner groups', (await ev(`[...document.querySelectorAll('#reserve [role=group][aria-label]')].map((g) => g.getAttribute('aria-label')).join(',')`)) === 'Lunch,Dinner')
    check('no availability or confirmation claims', !/available tables|tables left|sold out|booking confirmed|reservation successful/i.test(s.text))

    await clickSel('#reserve input[name=date][value="2026-12-13"]')
    s = await state()
    check('a future day offers every time from 11:00 AM', s.times.length === 24 && s.times[0] === '11:00', s.times.length)

    s = await open({ instant: ist('2026-12-12', '08:00') })
    check('before opening: all of today is offered', s.date === '2026-12-12' && s.times.length === 24 && !s.text.includes('have passed'), s.times.length)

    s = await open({ instant: ist('2026-12-12', '13:30') })
    check('exactly on a slot: that slot is withdrawn', s.times[0] === '14:00', s.times[0])

    for (const hhmm of ['22:30', '23:30']) {
      s = await open({ instant: ist('2026-12-12', hhmm) })
      check(`no time left today (${hhmm}): tomorrow is first and explained`, s.dates[0] === '2026-12-13' && s.date === '2026-12-13' && s.text.includes('No more times today. The earliest is Sun 13 Dec.'), { first: s.dates[0], date: s.date })
    }

    // --- Stale selections ----------------------------------------------
    s = await open({ instant: ist('2026-12-12', '19:50') })
    await clickSel('#reserve input[name=time][value="20:00"]')
    check('a time can be chosen', (await state()).time === '20:00')
    await advance(15)
    await delay(400)
    s = await state()
    check('a time that passes while the form is open is withdrawn', s.time === '' && !s.times.includes('20:00') && /8:00 PM is no longer available/.test(s.notice), s.notice)

    s = await open({ instant: ist('2026-12-12', '19:50') })
    await clickSel('#reserve input[name=time][value="20:00"]')
    await typeName('Ravi Kumar')
    await ev("window.__shift += 15 * 60000; true") // no focus event: the submit check must catch it
    await submit()
    await delay(300)
    s = await state()
    check('the final submit check rejects a stale time', s.opened.length === 0 && s.errors.some((e) => /passed|Choose/.test(e)), s.errors)

    s = await open({ instant: ist('2026-12-31', '22:20') })
    await clickSel('#reserve input[name=time][value="22:30"]')
    await advance(20)
    await delay(400)
    s = await state()
    check('after the last time of 31 Dec the form moves to 1 Jan', s.date === '2027-01-01' && s.time === '' && s.todayLabel === 'Fri' && /no longer available/.test(s.notice), { date: s.date, label: s.todayLabel, notice: s.notice })
    await advance(81) // 00:01 on 1 January 2027
    await delay(400)
    s = await state()
    check('midnight and year-end rollover: 1 Jan becomes Today with every time', s.date === '2027-01-01' && s.dates[0] === '2027-01-01' && s.todayLabel === 'Today' && s.times.length === 24 && !s.dates.includes('2026-12-31'), { date: s.date, label: s.todayLabel, n: s.times.length })

    s = await open({ instant: ist('2026-12-12', '13:10') })
    await clickSel('#reserve input[name=date][value="2026-12-13"]')
    await clickSel('#reserve input[name=time][value="11:00"]')
    await clickSel('#reserve input[name=date][value="2026-12-12"]')
    s = await state()
    check('changing the day drops a time that day does not offer', s.time === '' && /11:00 AM is not available on Sat 12 Dec/.test(s.notice), s.notice)
    await clickSel('#reserve input[name=date][value="2026-12-13"]')
    await clickSel('#reserve input[name=time][value="20:00"]')
    await clickSel('#reserve input[name=date][value="2026-12-14"]')
    check('changing the day keeps a time that day offers', (await state()).time === '20:00')

    // --- Visitor time zones --------------------------------------------
    // 1:30 AM on 12 Dec in India is still 11 Dec in Los Angeles.
    s = await open({ instant: ist('2026-12-12', '01:30'), tz: 'America/Los_Angeles' })
    check('a visitor in Los Angeles sees the restaurant day', s.dates[0] === '2026-12-12' && s.todayLabel === 'Today' && s.times.length === 24, s.dates[0])
    s = await open({ instant: ist('2026-12-12', '21:00'), tz: 'Pacific/Kiritimati' })
    check('a visitor at UTC+14 sees the restaurant times', s.dates[0] === '2026-12-12' && s.times[0] === '21:30', s.times[0])
    s = await open({ instant: ist('2028-02-28', '23:00') })
    check('leap day offered after 28 February 2028', s.dates[0] === '2028-02-29', s.dates[0])

    // --- Guests ----------------------------------------------------------
    s = await open({ instant: ist('2026-12-12', '10:00') })
    check('two guests by default; fewer stops at one', s.guests === 2)
    await clickSel('#reserve button[aria-label="Fewer guests"]')
    await clickSel('#reserve button[aria-label="Fewer guests"]')
    s = await state()
    const minusOff = await ev(`document.querySelector('#reserve button[aria-label="Fewer guests"]').disabled`)
    check('guests never go below one', s.guests === 1 && minusOff, s.guests)
    for (let i = 0; i < 9; i++) await clickSel('#reserve button[aria-label="More guests"]')
    s = await state()
    check('a party of ten is pointed to a call', s.guests === 10 && /For 10 or more guests, a call helps/.test(s.text) && (await ev(`!!document.querySelector('#reserve a[href^="tel:+919010111454"]')`)), s.guests)
    for (let i = 0; i < 50; i++) await clickSel('#reserve button[aria-label="More guests"]')
    s = await state()
    check('guests stop at the form limit of 50', s.guests === 50 && (await ev(`document.querySelector('#reserve button[aria-label="More guests"]').disabled`)), s.guests)

    // --- Validation and submission -------------------------------------
    s = await open({ instant: ist('2026-12-12', '13:10') })
    await submit()
    await delay(300)
    s = await state()
    const focus1 = await ev(`document.activeElement.tagName + ':' + (document.activeElement.querySelector?.('legend')?.textContent || '')`)
    check('missing time and name are reported inline', s.errors.includes('Choose a preferred time.') && s.errors.includes('Enter your name.') && s.opened.length === 0, s.errors)
    check('focus moves to the first problem', focus1 === 'FIELDSET:Preferred time', focus1)
    await clickSel('#reserve input[name=time][value="19:00"]')
    await typeName('    ')
    await submit()
    await delay(300)
    s = await state()
    const focus2 = await ev(`document.activeElement.name`)
    check('a whitespace-only name is rejected and focused', s.errors.includes('Enter your name.') && focus2 === 'name' && s.opened.length === 0, s.errors)
    const invalidAttr = await ev(`document.querySelector('#reserve input[name=name]').getAttribute('aria-invalid') === 'true' && !!document.getElementById(document.querySelector('#reserve input[name=name]').getAttribute('aria-describedby'))`)
    check('the name error is tied to its field', invalidAttr)

    // A past date forced into the picker is refused.
    await ev(`(() => { const i = document.querySelector('#reserve input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '2026-12-01'); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
    s = await state()
    check('a past date typed into the picker is refused', s.date === '2026-12-12' && s.errors.some((e) => /passed/.test(e)), s.errors)
    await ev(`(() => { const i = document.querySelector('#reserve input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '2027-03-20'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    s = await state()
    check('a later date from the picker is accepted', s.date === '2027-03-20' && s.text.includes('Sat 20 Mar'), s.date)
    await clickSel('#reserve input[name=time][value="19:00"]')

    await typeName('  Ravi   & Co ')
    await typeName('Ravi Kumar')
    await ev(`(() => { const t = document.querySelector('#reserve textarea[name=note]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, 'Birthday #1 & cake'); t.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    await ev(`(() => { const b = document.querySelector('#reserve button[type=submit]'); b.click(); b.click(); b.click(); return true })()`)
    await delay(400)
    s = await state()
    const expected = 'Table reservation request\n\nName: Ravi Kumar\nDate: Saturday, 20 March 2027\nPreferred time: 7:00 PM\nGuests: 2\nNote: Birthday #1 & cake\n\nPlease confirm if a table is available.'
    check('repeated presses open WhatsApp once', s.opened.length === 1, s.opened.length)
    const url = s.opened[0] || ''
    check('WhatsApp number and encoding', url.startsWith('https://wa.me/919010111454?text=') && url.includes('%26') && url.includes('%23') && !url.includes(' '), url.slice(0, 60))
    check('WhatsApp message is exact', decodeURIComponent(url.split('?text=')[1] || '') === expected)
    check('the page claims no confirmation', /confirmed only when the restaurant replies/.test(s.text) && !/request sent|message sent|booking confirmed|reservation successful/i.test(s.text))
    const fallback = await ev(`(() => { const f = document.getElementById('reserve'); const a = [...f.querySelectorAll('a')].find((x) => x.textContent.trim() === 'Open WhatsApp'); const ta = f.querySelector('textarea[readonly]'); return { href: a && a.href, copy: ta && ta.value, tel: !!f.querySelector('a[href="tel:+919010111454"]'), copyBtn: [...f.querySelectorAll('button')].some((b) => /Copy request/.test(b.textContent)) } })()`)
    check('fallback: Open WhatsApp link, copyable text and phone', fallback.href === url && fallback.copy === expected && fallback.tel && fallback.copyBtn, { tel: fallback.tel, copyBtn: fallback.copyBtn })
    await clickSel('#reserve button[aria-label="More guests"]')
    s = await state()
    const back = await ev(`!!document.querySelector('#reserve button[type=submit]')`)
    check('editing after a request brings the button back for a fresh request', back && s.text.includes('3 guests'))
    await submit()
    await delay(300)
    check('a changed request can be sent again after the guard', (await state()).opened.length === 1, 'within 2 s guard')
    await delay(2100)
    await submit()
    await delay(300)
    s = await state()
    check('after the guard a second request opens once more', s.opened.length === 2 && /Guests: 3/.test(decodeURIComponent(s.opened[1].split('?text=')[1])), s.opened.length)
    check('no personal data left in storage', (await ev(`JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + JSON.stringify(history.state)`)).includes('Ravi') === false)

    // --- Keyboard --------------------------------------------------------
    s = await open({ instant: ist('2026-12-12', '10:00') })
    await ev(`document.querySelector('#reserve input[name=time][value="12:00"]').focus(); true`)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await delay(200)
    check('arrow keys move between times', (await state()).time === '12:30', (await state()).time)
    await ev(`document.querySelector('#reserve input[name=date]:checked').focus(); true`)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 })
    await delay(200)
    check('arrow keys move between days', (await state()).date === '2026-12-13', (await state()).date)
    const ring = await ev(`(() => { const i = document.querySelector('#reserve input[name=date]:checked'); i.focus(); const cs = getComputedStyle(i.nextElementSibling); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 })()`)
    check('the focused choice shows a focus ring', ring)

    // --- Rotation keeps the request -------------------------------------
    await clickSel('#reserve input[name=time][value="20:00"]')
    await view(844, 390, true)
    await delay(500)
    s = await state()
    check('rotation keeps the chosen day and time', s.date === '2026-12-13' && s.time === '20:00')
    await view(390, 844, true)
    await delay(300)

    // --- Layout ------------------------------------------------------------
    const LAYOUT = `(async () => {
      const f = document.getElementById('reserve')
      f.scrollIntoView({ block: 'start' }); await new Promise((r) => setTimeout(r, 300))
      const small = []
      for (const el of f.querySelectorAll('.reserve-day, .reserve-slot, .reserve-stepper button, button[type=submit], input[name=name], textarea[name=note]')) {
        const r = el.getBoundingClientRect(); if (r.width < 44 || r.height < 44) small.push(el.textContent.trim().slice(0, 12) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))
      }
      const chips = [...f.querySelectorAll('.reserve-day, .reserve-slot')].map((e) => e.getBoundingClientRect())
      let overlap = 0
      for (let i = 0; i < chips.length; i++) for (let j = i + 1; j < chips.length; j++) {
        const a = chips[i], b = chips[j]
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++
      }
      const clipped = [...f.querySelectorAll('.reserve-slot, .reserve-day, .reserve-label')].filter((e) => e.scrollWidth > e.clientWidth + 1).length
      const btn = f.querySelector('button[type=submit]')
      let hit = null, br = null
      for (let k = 0; k < 4 && !(hit && btn.contains(hit)); k++) {
        btn.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400))
        br = btn.getBoundingClientRect()
        hit = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2)
      }
      return { overflow: document.documentElement.scrollWidth - innerWidth, small, overlap, clipped, buttonReachable: !!hit && btn.contains(hit) }
    })()`
    const sizes = [
      [280, 653, true, 'foldable cover 280'], [320, 640, true, '320'], [344, 882, true, 'foldable cover 344'], [360, 780, true, '360'],
      [375, 812, true, '375'], [390, 844, true, '390'], [440, 956, true, '440'], [844, 390, true, 'phone landscape'],
      [884, 1104, true, 'foldable open'], [768, 1024, true, 'tablet 768'], [1024, 768, true, 'tablet 1024'],
      [1280, 800, false, 'desktop 1280'], [1440, 900, false, 'desktop 1440'],
    ]
    s = await open({ instant: ist('2026-12-12', '10:00') })
    for (const [w, h, mobile, label] of sizes) {
      await view(w, h, mobile)
      // The cinema layout is chosen at load (pointer type); load it as a
      // desktop visitor would rather than switching a touch page over.
      if (!mobile) await open({ instant: ist('2026-12-12', '10:00') })
      await delay(400)
      const r = await ev(LAYOUT)
      check(`layout ${label} (${w}x${h}): no overflow, clipping or overlap; 44 px targets; button reachable`, r.overflow <= 0 && !r.small.length && !r.overlap && !r.clipped && r.buttonReachable, r)
    }
    await view(320, 640, true)
    await ev(`document.documentElement.style.fontSize = '125%'; true`)
    await delay(400)
    const big = await ev(LAYOUT)
    check('125% text at 320 px stays usable', big.overflow <= 0 && !big.small.length && !big.overlap && big.buttonReachable, big)
    await ev(`document.documentElement.style.fontSize = ''; true`)

    // --- Entry points -------------------------------------------------------
    const landed = `(() => { const r = document.getElementById('reserve').getBoundingClientRect(); return r.top > -40 && r.top < 200 })()`
    const forms = `document.querySelectorAll('form#reserve').length`
    await view(390, 844, true)
    s = await open({ instant: ist('2026-12-12', '10:00'), page: '' })
    await ev(`scrollTo(0, innerHeight * 2.5); true`)
    await delay(1200)
    await until(`!!document.querySelector('nav a[href="#reserve"]')`, 8000)
    await clickSel('nav a[href="#reserve"]')
    check('phone bottom bar Reserve lands on the form', await until(landed, 8000))
    await ev(`scrollTo(0, 0); true`); await delay(800)
    await clickSel('button[aria-label="Open menu"]')
    await until(`!!document.querySelector('[role=dialog] a[href="#reserve"]')`, 5000)
    await clickSel('[role=dialog] a[href="#reserve"]')
    check('phone drawer Reserve a table lands on the form', await until(landed, 8000))
    check('drawer closes after Reserve', await until(`!document.querySelector('[role=dialog] a[href="#reserve"]')`, 4000))
    await ev(`scrollTo(0, 0); true`); await delay(800)
    await until(`!!document.querySelector('footer a[href="#reserve"]') || (scrollBy(0, 1500), false)`, 15000)
    await clickSel('footer a[href="#reserve"]')
    check('footer Reserve a table lands on the form', await until(landed, 8000))
    for (const page of ['menu/', 'visit/']) {
      await send('Page.navigate', { url: `${URL}${page}` })
      await until(`document.readyState === 'complete'`, 8000)
      const href = await ev(`(() => { const a = [...document.querySelectorAll('a')].filter((x) => /reserve/i.test(x.textContent)); return a.map((x) => x.getAttribute('href')) })()`)
      check(`/${page} Reserve goes to the one form`, href.length >= 1 && href.every((h) => h === '/#reserve'), href)
      await clickSel('a[href="/#reserve"]')
      check(`/${page} Reserve lands on the form`, await until(`!!document.getElementById('reserve') && ${landed}`, 15000))
    }
    check('one reservation form on the home page', (await ev(forms)) === 1)
    await view(1440, 900, false)
    s = await open({ instant: ist('2026-12-12', '10:00'), page: '' })
    await ev(`scrollTo(0, 3000); true`); await delay(1500)
    await clickSel('header a[href="#reserve"]')
    check('desktop header Request a table lands on the form', await until(landed, 10000))
    const noOtherPath = await ev(`[...document.querySelectorAll('a')].filter((a) => /reserv|table/i.test(a.textContent) && !/#reserve$/.test(a.getAttribute('href') || '')).map((a) => a.textContent.trim())`)
    check('every Reserve action on the home page uses the form', noOtherPath.length === 0, noOtherPath)
    s = await state()
    check('no script errors', s.errs.length === 0, s.errs)
  } finally {
    try { ws?.close() } catch { /* closed */ }
    chrome?.kill()
    preview?.kill()
    await delay(300)
    await rm(profile, { recursive: true, force: true }).catch(() => {})
  }
  console.log(`\n${passes} passed, ${failures.length} failed`)
  clearTimeout(watchdog)
  if (failures.length) { console.log('failed:', failures.join('; ')); process.exit(1) }
  setTimeout(() => process.exit(0), 200)
}

main().catch((e) => { console.log('FAIL', e.message); process.exit(1) })
