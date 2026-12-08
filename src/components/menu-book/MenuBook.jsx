import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { site } from '@/data/site'
import { useLenis } from '@/providers/lenisContext'
import { sections } from './sections'
import { allMeasureBlocks, paginate, contentsPages, buildSequence, sectionStarts, pageAnchor, findAnchor, pageTitle } from './paginate'
import { Leaf, stats, turnDuration } from './engine'
import { Page, Block, pageImageUrls } from './Pages'
import CategoryNav from './CategoryNav'
import './book.css'

// Contact details: the site's single source (src/data/site.js).
const SITE = {
  phone: site.branch.phoneDisplay,
  hours: site.branch.hours[0].time,
  map: site.branch.mapLink,
  address: site.branch.address,
}

// Test and measurement switches (query string, all prefixed mb):
// mbreduce, mbstrips=n, mbcrash (engine failure -> list), mbpage=n, mbanchor=key, mbnostats.
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')
const FORCE_REDUCE = params.has('mbreduce')
// strips per flexible leaf: 3 on phones (single page), 4 on spreads; measured trade-off of
// leaf mount time against bend smoothness.
const STRIPS_PARAM = Number(params.get('mbstrips')) || 0
const stripsFor = (mode) => Math.max(1, Math.min(6, STRIPS_PARAM || (mode === 'spread' ? 4 : 3)))
const CRASH = params.has('mbcrash')
const FULL_MS = { spread: 620, single: 520 }
const QUEUED_MS = 300
const READY_KEEP = 400
if (params.has('mbnostats')) stats.off = true // memory runs without diagnostic buffers
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function useReducedMotion() {
  const q = '(prefers-reduced-motion: reduce)'
  const [r, setR] = useState(() => FORCE_REDUCE || matchMedia(q).matches)
  useEffect(() => {
    if (FORCE_REDUCE) return
    const m = matchMedia(q)
    const f = () => setR(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return r
}

function pageSize(mode, short, w, h) {
  let pageW
  let pageH
  if (mode === 'spread') {
    pageH = Math.min(h - 28, 780)
    pageW = Math.min((w - 72) / 2, pageH * 0.72)
    pageH = Math.min(pageH, pageW / 0.6)
  } else if (short) {
    pageH = h - 12
    pageW = Math.min(w - 20, 620)
  } else {
    pageW = Math.min(w - 28, 520)
    pageH = Math.min(h - 20, pageW / 0.6)
  }
  return { pageW: Math.floor(pageW), pageH: Math.floor(pageH) }
}

// Where the always-visible contents go, decided from the space the book
// actually has: a sidebar where the window is wide enough that the pages keep
// their size, else a rail under the header where there is height to spare,
// else a rail inside the header itself (it then takes the place of the page
// heading), so the book never shrinks for it. Chrome sizes match book.css.
const RAIL_H = 52
const NAV_KEEP = 0.98
function navFor(vp, mode, short) {
  const topH = short ? 48 : 60
  const w = vp.w - (short ? 152 : 0)
  const h = vp.h - topH - (short ? 0 : 80)
  const base = pageSize(mode, short, w, h)
  if (base.pageW <= 0 || base.pageH <= 0) return { nav: 'top', sideW: 0 }
  const kept = (p) => Math.min(p.pageW / base.pageW, p.pageH / base.pageH) >= NAV_KEEP
  const sideW = vp.w >= 1200 ? 240 : 212
  if (!short && vp.h >= 560 && kept(pageSize(mode, short, w - sideW, h))) return { nav: 'side', sideW }
  if (kept(pageSize(mode, short, w, h - RAIL_H))) return { nav: 'row', sideW: 0 }
  return { nav: 'top', sideW: 0 }
}

function layoutFor(vp, stage) {
  const mode = vp.w >= 860 && vp.h >= 560 && vp.w / vp.h >= 1.15 ? 'spread' : 'single'
  const short = mode === 'single' && vp.h < 520
  const { nav, sideW } = navFor(vp, mode, short)
  if (!stage) return { mode, short, nav, sideW, pageW: 0, pageH: 0, fs: 16, cols: 1, thumbPx: 64 }
  const { pageW, pageH } = pageSize(mode, short, stage.w, stage.h)
  const fs = +clamp(pageW / 24, 16, 18).toFixed(2)
  const bodyW = pageW - 3.1 * fs
  // two dishes a row only where names and descriptions still sit on one or two
  // lines; a short landscape page keeps one, so a row with its description
  // never outgrows the page
  const cols = !short && bodyW >= 600 ? 2 : 1
  // a short landscape page has height for few rows, so its thumbnails are smaller
  // dish photographs in a collection: 4:3, about two fifths of the page wide,
  // so every published dish is shown by its photograph, not a token thumbnail
  const thumbPx = Math.round(short ? clamp(pageH * 0.36, 90, 140) : clamp(pageW * 0.4, 120, 200))
  return { mode, short, nav, sideW, pageW, pageH, fs, cols, thumbPx }
}

const posForIndex = (i, mode) => (mode === 'spread' ? Math.floor((i + 1) / 2) : i)
const maxPosFor = (seq, mode) => (mode === 'spread' ? seq.length / 2 : seq.length - 1)

function visibleIndexes(pos, mode) {
  return mode === 'spread' ? [2 * pos - 1, 2 * pos] : [pos]
}

function anchorFor(seq, mode, pos) {
  const pages = visibleIndexes(pos, mode).map((i) => seq[i]).filter(Boolean)
  const menu = pages.find((p) => p.keys?.length)
  if (menu) return pageAnchor(menu)
  if (pages.some((p) => p.kind === 'contents')) return 'kind:contents'
  if (pages.some((p) => p.kind === 'back' || p.kind === 'blank' || (p.kind === 'endpaper' && p.side === 'back'))) return 'kind:back'
  return 'kind:cover'
}

/** Which pages lie still, and which pages ride on the turning leaf. */
function arrangement(seq, mode, view) {
  const t = view.turn
  const p = view.pos
  if (mode === 'spread') {
    if (!t) return { left: seq[2 * p - 1], right: seq[2 * p] }
    if (t.dir > 0) return { left: seq[2 * p - 1], right: seq[2 * p + 2], front: seq[2 * p], back: seq[2 * p + 1] }
    return { left: seq[2 * p - 3], right: seq[2 * p], front: seq[2 * p - 2], back: seq[2 * p - 1] }
  }
  const backOf = (pg) => (pg?.kind === 'cover' ? { kind: 'endpaper', side: 'front' } : { kind: 'paperback' })
  if (!t) return { single: seq[p] }
  if (t.dir > 0) return { single: seq[p + 1], front: seq[p], back: backOf(seq[p]) }
  return { single: seq[p], front: seq[p - 1], back: backOf(seq[p - 1]) }
}

const NUMBERED = new Set(['menu', 'contents', 'blank', 'opener', 'signature', 'pair'])
const isBoard = (pg) => pg && (pg.kind === 'cover' || pg.kind === 'back' || pg.kind === 'endpaper')

class Boundary extends Component {
  constructor(props) { super(props); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err) { stats.errors?.push(String(err?.message || err)) }
  render() { return this.state.err ? this.props.fallback : this.props.children }
}

function Crash() { throw new Error('Deliberate test failure (?crash)') }

function ListView({ onBook }) {
  return (
    <div className="mb-list" tabIndex={-1}>
      <div className="mb-list-inner">
        <p className="mb-list-lead">The Table Menu · a photographic selection, as a list. The full menu is available at the restaurant.</p>
        {sections.map((s) => (
          <section key={s.id} className="mb-list-sec" aria-labelledby={`ls-${s.id}`} data-section={s.id}>
            <h2 id={`ls-${s.id}`}>{s.title}</h2>
            <ul>
              {s.items.map((it) => (
                <li key={it.id} data-dish={it.id}>
                  <span className="mb-list-name">{it.name}{it.portions ? ` (${it.portions.join(' · ')})` : ''}</span>
                  {it.blurb && <span className="mb-list-desc">{it.blurb}</span>}
                </li>
              ))}
            </ul>
            {s.note && <p className="mb-list-note">{s.note}</p>}
          </section>
        ))}
        <p className="mb-list-note">Photographs in the book are representative of each dish, not of our own plates. Credits are under Photo credits at the foot of the website.</p>
        {onBook && <button type="button" className="mb-glass mb-list-back" onClick={onBook}>Back to the book</button>}
      </div>
    </div>
  )
}

function LeafView({ front, back, n, pageW, pageH, left, ctx, frontSide, backSide, leafRef }) {
  const w = pageW / n
  const build = (i) => {
    if (i >= n) return null
    const last = i === n - 1
    return (
      <div className="mb-strip" style={{ left: i === 0 ? 0 : w, width: w }}>
        <div className={last ? 'mb-face is-front is-edge' : 'mb-face is-front'}>
          <div className="mb-facecontent" style={{ left: -i * w, width: pageW, height: pageH }}>
            <Page page={front} side={frontSide} ctx={ctx} />
          </div>
          <div className="mb-gloss" />
          <div className="mb-shade" />
        </div>
        <div className={last ? 'mb-face is-back is-edge' : 'mb-face is-back'}>
          <div className="mb-facecontent" style={{ left: -(pageW - (i + 1) * w), width: pageW, height: pageH }}>
            <Page page={back} side={backSide} ctx={ctx} />
          </div>
          <div className="mb-shade" />
        </div>
        {build(i + 1)}
      </div>
    )
  }
  return (
    <div className="mb-leafwrap" inert aria-hidden="true">
      <div className="mb-leaf" ref={leafRef} style={{ left, width: w, height: pageH }}>{build(0)}</div>
    </div>
  )
}

function Measurer({ pageW, pageH, fs, cols, thumbPx, mref }) {
  const blocks = useMemo(() => allMeasureBlocks(cols), [cols])
  // measure: the hidden page sizes rows only, so it must not fetch photographs
  const ctx = useMemo(() => ({ thumbPx, measure: true }), [thumbPx])
  return (
    <div className="mb-measure" ref={mref} inert aria-hidden="true" style={{ '--fs': `${fs}px`, '--ph': `${pageH}px`, '--pw': `${pageW}px`, '--thumb': `${thumbPx}px`, width: pageW, height: pageH }}>
      <div className="bk-page is-paper is-right">
        <div className="bk-inner">
          <header className="bk-runhead"><span>Ismail Biryani</span><span>Measure</span></header>
          <div className="bk-body">
            <div className="bk-measure-col">
              {blocks.map((b) => <Block key={b.key} b={b} ctx={ctx} />)}
            </div>
          </div>
          <footer className="bk-folio is-right"><span className="bk-num">00</span><span className="bk-orn">◆</span></footer>
        </div>
      </div>
    </div>
  )
}

export default function MenuBook({ onClose, initialView = 'book' }) {
  const reduced = useReducedMotion()
  const [vp, setVp] = useState(() => ({ w: innerWidth, h: innerHeight }))
  const [stage, setStage] = useState(null)
  const [fontsTick, setFontsTick] = useState(0)
  const [paged, setPaged] = useState(null)
  const [view, setView] = useState({ pos: 0, turn: null, fade: 0 })
  const [panel, setPanel] = useState(initialView === 'list' ? 'list' : null)
  const [announce, setAnnounce] = useState('')

  const overlayRef = useRef(null)
  const stageRef = useRef(null)
  const bookRef = useRef(null)
  const measureRef = useRef(null)
  const leafElRef = useRef(null)
  const shUnderRef = useRef(null)
  const shLeftRef = useRef(null)
  const leafRef = useRef(null)
  const viewRef = useRef(view)
  const pagedRef = useRef(paged)
  const anchorRef = useRef(params.get('mbanchor') || null)
  const getLenis = useLenis()
  // only the reader's own navigation moves the anchor; re-layout never does
  const noteAnchor = (pos) => {
    const pg = pagedRef.current
    if (pg) anchorRef.current = anchorFor(pg.seq, pg.mode, pos)
  }
  const queue = useRef({ dir: 0, n: 0 })
  const turnId = useRef(0)
  const gest = useRef(null)
  const suppressClick = useRef(false)
  const pressAt = useRef(0)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  viewRef.current = view
  pagedRef.current = paged

  const L = layoutFor(vp, stage)
  const { mode, short, nav, sideW, pageW, pageH, fs } = L
  const navRef = useRef(nav)
  navRef.current = nav
  const activeRef = useRef(null)
  // a category chosen from the contents stays marked while its start is in view
  const [picked, setPicked] = useState(null)
  const sizeKey = `${mode}|${pageW}|${pageH}|${fs}|${fontsTick}`
  const seq = paged?.seq
  const maxPos = seq ? maxPosFor(seq, paged.mode) : 0

  // ---- lifecycle: scroll lock, history entry, focus, resize ----
  // The page is held still the way the gallery viewer holds it: Lenis stops
  // (desktop) and the root stops scrolling. The page is never moved, so
  // ScrollTrigger, the story and the header keep their state, and closing
  // needs no scroll jump. Back closes the book: the history entry keeps the
  // URL unchanged (no hashchange), and data-menu-book tells the desktop
  // scroller's popstate handler that this Back belongs to the book.
  useEffect(() => {
    stats.opens = (stats.opens || 0) + 1
    const root = document.documentElement
    const y = window.scrollY
    const lenis = getLenis?.()
    const wasRunning = !!lenis && !lenis.isStopped
    if (wasRunning) lenis.stop()
    const prevOverflow = root.style.overflow
    root.style.overflow = 'hidden'
    root.setAttribute('data-menu-book', 'open')
    if (!history.state?.menuBook) history.pushState({ menuBook: true }, '')
    const onPop = () => onCloseRef.current(true)
    let raf = 0
    const onResize = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setVp({ w: innerWidth, h: innerHeight }))
    }
    addEventListener('popstate', onPop)
    addEventListener('resize', onResize)
    addEventListener('orientationchange', onResize)
    overlayRef.current?.focus({ preventScroll: true })
    let alive = true
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => { if (alive) setFontsTick((n) => n + 1) })
    }
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      removeEventListener('popstate', onPop)
      removeEventListener('resize', onResize)
      removeEventListener('orientationchange', onResize)
      leafRef.current?.stop()
      root.style.overflow = prevOverflow
      if (root.getAttribute('data-menu-book') === 'open') root.removeAttribute('data-menu-book')
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, left: 0, behavior: 'instant' })
      if (wasRunning) lenis.start()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // stage size follows the CSS grid (safe areas, short-landscape layout);
  // runs after every render by design and sets state only when the size changed
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const w = Math.floor(r.width)
    const h = Math.floor(r.height)
    if (!stage || stage.w !== w || stage.h !== h) setStage({ w, h })
  })

  // ---- measure and paginate (keeps the first visible dish across re-layout) ----
  useLayoutEffect(() => {
    if (!pageW || paged?.key === sizeKey) return
    const root = measureRef.current
    if (!root) return
    const t0 = performance.now()
    const body = root.querySelector('.bk-body')
    const bodyH = body.clientHeight
    const heights = {}
    for (const el of root.querySelectorAll('[data-key]')) heights[el.dataset.key] = el.getBoundingClientRect().height
    const measure = (k) => heights[k] ?? 0
    const pages = paginate(measure, bodyH - 2, L.cols)
    const nextSeq = buildSequence(pages, mode, contentsPages(measure, bodyH - 2))
    leafRef.current?.stop()
    queue.current.n = 0
    const fromParam = params.get('mbpage')
    let pos
    if (!paged && fromParam != null && !anchorRef.current) pos = clamp(Number(fromParam) || 0, 0, maxPosFor(nextSeq, mode))
    else pos = posForIndex(findAnchor(nextSeq, anchorRef.current), mode)
    const first = !paged
    setPaged({ key: sizeKey, seq: nextSeq, mode, starts: sectionStarts(nextSeq), paginateMs: +(performance.now() - t0).toFixed(2), bodyH })
    setView((v) => ({ pos, turn: null, fade: v.fade }))
    if (first) {
      requestAnimationFrame(() => {
        let ms = -1
        try {
          performance.mark('mb-ready')
          ms = +performance.measure('mb-open', 'mb-click', 'mb-ready').duration.toFixed(1)
        } catch { /* no mb-click mark: opened without the host */ }
        // keep no timing records: one measure per open would otherwise accumulate
        performance.clearMeasures('mb-open')
        performance.clearMarks('mb-ready')
        performance.clearMarks('mb-click')
        if (!stats.off && stats.ready) {
          stats.ready.push(ms)
          if (stats.ready.length > READY_KEEP) stats.ready.shift()
        }
      })
    }
  }, [sizeKey, pageW, paged, mode, L.cols])

  // reading anchor + live announcement, only when settled
  useEffect(() => {
    if (!seq || view.turn) return
    setAnnounce(describe(seq, paged.mode, view.pos))
  }, [seq, paged, view])

  const shiftFor = useCallback((pos) => {
    if (mode !== 'spread' || !seq) return 0
    if (pos === 0) return -pageW / 2
    if (pos === maxPosFor(seq, mode)) return pageW / 2
    return 0
  }, [mode, seq, pageW])

  // ---- turning ----
  const finishTurn = useCallback((q) => {
    const v = viewRef.current
    const t = v.turn
    if (!t) return
    if (q >= 1) stats.turnsCompleted++
    else stats.turnsCancelled++
    flushSync(() => setView({ pos: q >= 1 ? t.to : t.from, turn: null, fade: v.fade }))
    if (q >= 1) noteAnchor(t.to)
    const qd = queue.current
    if (qd.n > 0) {
      qd.n--
      // eslint-disable-next-line no-use-before-define
      startTurnRef.current(qd.dir, { ms: qd.n >= 2 ? 220 : QUEUED_MS })
    }
  }, [])

  const startTurn = useCallback((dir, opt = {}) => {
    const v = viewRef.current
    const pg = pagedRef.current
    if (!pg || v.turn) return false
    const to = v.pos + dir
    if (to < 0 || to > maxPosFor(pg.seq, pg.mode)) { queue.current.n = 0; return false }
    pressAt.current = performance.now()
    flushSync(() => setView({ pos: v.pos, turn: { id: ++turnId.current, dir, from: v.pos, to, drag: !!opt.drag, ms: opt.ms }, fade: v.fade }))
    return true
  }, [])
  const startTurnRef = useRef(startTurn)
  startTurnRef.current = startTurn

  const jump = useCallback((to) => {
    const v = viewRef.current
    const pg = pagedRef.current
    if (!pg) return
    to = clamp(to, 0, maxPosFor(pg.seq, pg.mode))
    leafRef.current?.stop()
    queue.current.n = 0
    if (to === v.pos && !v.turn) return
    flushSync(() => setView({ pos: to, turn: null, fade: v.fade + 1 }))
    noteAnchor(to)
  }, [])

  const press = useCallback((dir) => {
    const v = viewRef.current
    const pg = pagedRef.current
    if (!pg) return
    if (reduced) { jump(v.pos + dir); return }
    if (v.turn) {
      if (v.turn.drag) return
      // Every press counts: an opposite press cancels one queued turn; a press
      // the book still has room for is queued; a press past either end is
      // ignored (no overshoot). No fixed cap.
      const qd = queue.current
      if (qd.n > 0 && qd.dir !== dir) qd.n--
      else {
        if (qd.n === 0) qd.dir = dir
        const landing = v.turn.to + qd.dir * qd.n
        const room = dir > 0 ? maxPosFor(pg.seq, pg.mode) - landing : landing
        if (room > 0) qd.n++
      }
      leafRef.current?.hurry(120)
      return
    }
    startTurn(dir)
  }, [reduced, jump, startTurn])

  // build the engine for a freshly mounted leaf
  useLayoutEffect(() => {
    const t = view.turn
    if (!t) return
    const root = leafElRef.current
    if (!root) return
    if (!stats.off) {
      stats.turnMount ||= []
      stats.turnMount.push(+(performance.now() - pressAt.current).toFixed(2))
      if (stats.turnMount.length > 400) stats.turnMount.shift()
    }
    const stripEls = [...root.querySelectorAll('.mb-strip')]
    const ar = arrangement(seq, mode, view)
    const stiff = isBoard(ar.front) || isBoard(ar.back) || stripEls.length === 1
    const leaf = new Leaf({
      root,
      strips: stripEls,
      frontShades: stripEls.map((s) => s.querySelector(':scope > .is-front > .mb-shade')),
      backShades: stripEls.map((s) => s.querySelector(':scope > .is-back > .mb-shade')),
      gloss: [...root.querySelectorAll('.mb-gloss')],
      shadowUnder: shUnderRef.current,
      shadowLeft: shLeftRef.current,
      book: bookRef.current,
    }, {
      pageW, dir: t.dir, stiff, bend: mode === 'spread' ? 5 : 6, dragging: t.drag,
      shiftFrom: shiftFor(t.from), shiftTo: shiftFor(t.to), spread: mode === 'spread',
    })
    leaf.onDone = finishTurn
    leafRef.current = leaf
    leaf.set(0)
    if (!t.drag) leaf.animateTo(1, t.ms ?? FULL_MS[mode], finishTurn)
    const shadows = [shUnderRef.current, shLeftRef.current]
    return () => {
      leaf.stop()
      if (leafRef.current === leaf) leafRef.current = null
      for (const el of shadows) if (el) { el.style.opacity = '0' }
    }
  }, [view.turn?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- gestures (touch, pen, mouse) ----
  const span = mode === 'spread' ? pageW : pageW * 0.9
  const onPointerDown = (e) => {
    suppressClick.current = false
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (!e.isPrimary) {
      // a second finger means pinch: hand the gesture back
      const s = gest.current
      if (s?.mode === 'drag') leafRef.current?.animateTo(0, 180, finishTurn)
      gest.current = null
      return
    }
    if (e.pointerType !== 'mouse') {
      if (window.visualViewport && window.visualViewport.scale > 1.01) return
      if (e.clientX < 18 || e.clientX > innerWidth - 18) return
    }
    gest.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, mode: null, dir: 0, samples: [[e.timeStamp, e.clientX]] }
  }
  const onPointerMove = (e) => {
    const s = gest.current
    if (!s || e.pointerId !== s.id) return
    const dx = e.clientX - s.x0
    const dy = e.clientY - s.y0
    if (!s.mode) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
      if (Math.abs(dx) < 1.2 * Math.abs(dy)) { gest.current = null; return } // vertical: the browser's
      s.dir = dx < 0 ? 1 : -1
      suppressClick.current = true
      try { stageRef.current.setPointerCapture(e.pointerId) } catch { /* ignore */ }
      const v = viewRef.current
      if (reduced) s.mode = 'flick'
      else if (v.turn) { s.mode = 'queued'; press(s.dir) }
      else if (startTurn(s.dir, { drag: true })) { s.mode = 'drag'; s.x0 = e.clientX - 10 * Math.sign(dx) }
      else s.mode = 'edge'
    }
    if (s.mode === 'drag') {
      s.samples.push([e.timeStamp, e.clientX])
      while (s.samples.length > 2 && e.timeStamp - s.samples[0][0] > 100) s.samples.shift()
      const q = Math.max(0, -(e.clientX - s.x0) * s.dir) / span
      leafRef.current?.set(q)
    } else if (s.mode === 'flick') s.samples.push([e.timeStamp, e.clientX])
  }
  const velocity = (s) => {
    const a = s.samples[0]
    const b = s.samples[s.samples.length - 1]
    const dt = b[0] - a[0]
    return dt > 0 ? (b[1] - a[1]) / dt : 0
  }
  const onPointerUp = (e) => {
    const s = gest.current
    if (!s || e.pointerId !== s.id) return
    gest.current = null
    if (s.mode === 'drag') {
      const leaf = leafRef.current
      if (!leaf) return
      const toward = -velocity(s) * s.dir // px/ms in the turning direction
      const q = leaf.q
      const commit = toward > 0.45 || (q > 0.35 && toward > -0.3)
      leaf.g.dragging = false
      leaf.animateTo(commit ? 1 : 0, turnDuration(commit ? 1 - q : q, FULL_MS[mode]), finishTurn)
    } else if (s.mode === 'flick') {
      const dx = e.clientX - s.x0
      if (Math.abs(dx) > 48 || Math.abs(velocity(s)) > 0.45) jump(viewRef.current.pos + s.dir)
    }
  }
  const onPointerCancel = (e) => {
    const s = gest.current
    if (!s || e.pointerId !== s.id) return
    gest.current = null
    if (s.mode === 'drag') {
      const leaf = leafRef.current
      if (leaf) { leaf.g.dragging = false; leaf.animateTo(0, turnDuration(leaf.q, FULL_MS[mode]), finishTurn) }
    }
  }
  const onClickCapture = (e) => {
    if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false }
  }

  const close = useCallback(() => onCloseRef.current(false), [])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (panel === 'list') setPanel(null)
      else close()
      return
    }
    if (e.key === 'Tab') {
      const nodes = [...overlayRef.current.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')]
        .filter((n) => !n.closest('[inert]') && n.offsetParent !== null)
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === overlayRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      return
    }
    if (panel) return
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); press(1) }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); press(-1) }
    else if (e.key === 'Home') { e.preventDefault(); jump(0) }
    else if (e.key === 'End') { e.preventDefault(); jump(maxPos) }
  }

  const goToSection = useCallback((id) => {
    const pg = pagedRef.current
    if (!pg) return
    const idx = pg.starts[id]
    if (idx == null) return
    setPanel(null)
    const to = posForIndex(idx, pg.mode)
    setPicked({ id, pos: to })
    const v = viewRef.current
    if (Math.abs(to - v.pos) === 1 && !v.turn && !reduced) startTurn(to - v.pos)
    else jump(to)
  }, [jump, startTurn, reduced])

  const numberOf = useCallback((i) => {
    if (!seq || i == null) return null
    const c = seq.findIndex((p) => p.kind === 'contents')
    const p = seq[i]
    if (!p || !NUMBERED.has(p.kind)) return null
    return i - c + 1
  }, [seq])

  const ctx = useMemo(() => ({ site: SITE, goToSection, numberOf, starts: paged?.starts || {}, pageW, thumbPx: L.thumbPx }), [goToSection, numberOf, paged, pageW, L.thumbPx])

  // photographs: the visible pages load with the page; the neighbours in both
  // directions are fetched and decoded once the book is at rest. Nothing else.
  const warmed = useRef(new Set())
  useEffect(() => {
    if (!seq || view.turn) return
    const mode2 = paged.mode
    const idx = mode2 === 'spread' ? [2 * view.pos - 3, 2 * view.pos - 2, 2 * view.pos + 1, 2 * view.pos + 2] : [view.pos - 1, view.pos + 1]
    const id = requestIdleCallbackSafe(() => {
      for (const i of idx) {
        for (const url of pageImageUrls(seq[i], ctx)) {
          if (warmed.current.has(url)) continue
          warmed.current.add(url)
          const im = new Image()
          im.decoding = 'async'
          im.src = url
          im.decode().catch(() => {})
          stats.prefetched = (stats.prefetched || 0) + 1
        }
      }
    })
    return () => cancelIdleSafe(id)
  }, [seq, paged, view, ctx])

  // test hooks for the browser suite and measurement harness (read-only state, page moves)
  useEffect(() => {
    window.__book = {
      press, jump, goToSection,
      state: () => {
        const v = viewRef.current
        const pg = pagedRef.current
        return {
          pos: v.pos, turning: !!v.turn, queued: queue.current.n, mode: pg?.mode, nav: navRef.current, active: activeRef.current,
          shownSections: pg ? [...new Set(visibleIndexes(v.pos, pg.mode).flatMap((i) => [pg.seq[i]?.section?.id, ...(pg.seq[i]?.blocks || []).map((b) => b.section?.id)]).filter(Boolean))] : [],
          max: pg ? maxPosFor(pg.seq, pg.mode) : 0,
          anchor: pg ? anchorFor(pg.seq, pg.mode, v.pos) : null, kept: anchorRef.current, pages: pg?.seq.length, paginateMs: pg?.paginateMs, bodyH: pg?.bodyH,
        }
      },
    }
    return () => { delete window.__book }
  }, [press, jump, goToSection])

  // ---- render ----
  const ar = seq ? arrangement(seq, paged.mode, view) : null
  const spread = mode === 'spread'
  const bookW = spread ? pageW * 2 : pageW
  const restShift = shiftFor(view.pos)
  const doneFrac = seq ? view.pos / Math.max(1, maxPos) : 0
  const edgeL = 1 + Math.round(6 * doneFrac)
  const edgeR = 1 + Math.round(6 * (1 - doneFrac))
  // a board turning away leaves the table bare on that side
  const t = view.turn
  const closedFront = spread && ((view.pos === 0 && !t) || (t && Math.min(t.from, t.to) === 0))
  const closedBack = spread && seq && ((view.pos === maxPos && !t) || (t && Math.max(t.from, t.to) === maxPos))
  const pinStatic = view.turn ? 'is-turning' : ''

  const vis = seq ? visibleIndexes(view.pos, paged.mode).filter((i) => seq[i]) : []
  const nums = vis.map(numberOf).filter((n) => n != null)
  const firstMenu = vis.map((i) => seq[i]).find((p) => p.section || p.kind === 'contents')
  const indicator = !seq ? '' : (seq[vis[0]]?.kind === 'cover' && vis.length === 1) ? 'Cover'
    : (seq[vis[vis.length - 1]]?.kind === 'back' && vis.length === 1) || (spread && view.pos === maxPos) ? 'Back cover'
      : [firstMenu ? pageTitle(firstMenu) : '', nums.length ? (nums.length > 1 ? `pp. ${nums[0]}–${nums[nums.length - 1]}` : `p. ${nums[0]}`) : ''].filter(Boolean).join(' · ')

  // the category being read: in reading order, the first page in view that
  // begins a category, else the first page's category; a category just chosen
  // keeps the mark while its first page is in view (it may start part-way down
  // a page)
  let activeId = null
  if (seq) {
    const shown = vis.map((i) => [i, seq[i]]).filter(([, p]) => p.section)
    const begins = shown.find(([i, p]) => paged.starts[p.section.id] === i)
    if (shown.length) activeId = (begins || shown[0])[1].section.id
    if (picked && picked.pos === view.pos && vis.includes(paged.starts[picked.id])) activeId = picked.id
  }
  activeRef.current = activeId

  // while a leaf is in flight either button may reverse or queue a turn
  const canPrev = seq && (view.pos > 0 || !!view.turn)
  const canNext = seq && (view.pos < maxPos || !!view.turn)

  return (
    <div
      ref={overlayRef}
      className={`mb-overlay is-${mode} nav-${nav}${short ? ' is-short' : ''}${reduced ? ' is-reduced' : ''}`}
      style={sideW ? { '--side-w': `${sideW}px` } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Ismail Biryani menu book"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      data-pos={view.pos}
      data-mode={mode}
      data-lenis-prevent
    >
      <div className="mb-top">
        <button type="button" className="mb-glass mb-close" onClick={close} aria-label="Close menu book">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        {nav === 'top' ? <CategoryNav placement={nav} activeId={activeId} starts={paged?.starts} numberOf={numberOf} onPick={goToSection} reduced={reduced} hidden={panel === 'list' && nav !== 'top'} /> : (
          <div className="mb-heading">
            <span className="mb-heading-k">The Table Menu</span>
            <span className="mb-heading-t">{indicator}</span>
          </div>
        )}
        <div className="mb-top-r">
          <button type="button" className={`mb-glass mb-pill${panel === 'list' ? ' is-on' : ''}`} onClick={() => setPanel(panel === 'list' ? null : 'list')} aria-pressed={panel === 'list'}>List</button>
        </div>
      </div>

      {nav !== 'top' && <CategoryNav placement={nav} activeId={activeId} starts={paged?.starts} numberOf={numberOf} onPick={goToSection} reduced={reduced} hidden={panel === 'list' && nav !== 'top'} />}

      <div
        className="mb-stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={onClickCapture}
        style={{ '--persp': `${Math.round((spread ? 4.2 : 3.4) * pageW)}px` }}
        aria-hidden={panel === 'list' ? 'true' : undefined}
      >
        <Boundary fallback={<ListView starts={paged?.starts} />}>
          {CRASH && seq && <Crash />}
          {seq && pageW > 0 && (
            <div
              className={`mb-book ${pinStatic}`}
              ref={bookRef}
              style={{ width: bookW, height: pageH, transform: `translateX(${restShift}px)`, '--pw': `${pageW}px`, '--ph': `${pageH}px`, '--fs': `${fs}px`, '--thumb': `${L.thumbPx}px` }}
            >
              {spread ? (
                <>
                  <div className={`mb-board${closedFront ? ' is-closed-front' : ''}${closedBack ? ' is-closed-back' : ''}`} aria-hidden="true" />
                  {!closedFront && ar.left && <div className="mb-edge is-left" style={{ width: edgeL }} aria-hidden="true" />}
                  {!closedBack && ar.right && <div className="mb-edge is-right" style={{ width: edgeR }} aria-hidden="true" />}
                </>
              ) : (
                <>
                  <div className="mb-board is-single" aria-hidden="true" />
                  <div className="mb-edge is-right" style={{ width: edgeR }} aria-hidden="true" />
                </>
              )}
              <div className={`mb-static${view.fade ? ' is-fade' : ''}`} key={view.fade}>
                {spread ? (
                  <>
                    <div className="mb-slot is-left">{ar.left && <Page page={ar.left} side="left" ctx={ctx} />}</div>
                    <div className="mb-slot is-right">{ar.right && <Page page={ar.right} side="right" ctx={ctx} />}</div>
                    {!view.turn && ar.left && ar.right && <div className="mb-gutter" aria-hidden="true" />}
                  </>
                ) : (
                  <div className="mb-slot is-single"><Page page={ar.single} side="single" ctx={ctx} /></div>
                )}
              </div>
              <div className="mb-shclip is-under" aria-hidden="true"><div className="mb-shadow-under" ref={shUnderRef} /></div>
              {spread && <div className="mb-shclip is-leftside" aria-hidden="true"><div className="mb-shadow-left" ref={shLeftRef} /></div>}
              {view.turn && (
                <LeafView
                  key={view.turn.id}
                  front={ar.front}
                  back={ar.back}
                  n={isBoard(ar.front) || isBoard(ar.back) ? 1 : stripsFor(mode)}
                  pageW={pageW}
                  pageH={pageH}
                  left={spread ? pageW : 0}
                  ctx={ctx}
                  frontSide={spread ? 'right' : 'single'}
                  backSide={spread ? 'left' : 'single'}
                  leafRef={leafElRef}
                />
              )}
            </div>
          )}
        </Boundary>
      </div>

      <button type="button" className="mb-glass mb-nav mb-prev" onClick={() => press(-1)} disabled={!canPrev} aria-label="Previous page">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        <span className="mb-nav-l">Previous</span>
      </button>
      <div className="mb-ind" aria-hidden="true">{nums.length ? `${nums.join('–')} / ${seq ? seq.filter((p, i) => numberOf(i) != null).length : ''}` : indicator}</div>
      <button type="button" className="mb-glass mb-nav mb-next" onClick={() => press(1)} disabled={!canNext} aria-label="Next page">
        <span className="mb-nav-l">Next</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>

      {panel === 'list' && <ListView starts={paged?.starts} onBook={() => setPanel(null)} />}

      <div className="mb-sr" aria-live="polite">{announce}</div>
      {pageW > 0 && paged?.key !== sizeKey && <Measurer pageW={pageW} pageH={pageH} fs={fs} cols={L.cols} thumbPx={L.thumbPx} mref={measureRef} />}
    </div>
  )
}

function describe(seq, mode, pos) {
  const idx = visibleIndexes(pos, mode).filter((i) => seq[i])
  const c = seq.findIndex((p) => p.kind === 'contents')
  const numbered = seq.filter((p) => NUMBERED.has(p.kind)).length
  const pages = idx.map((i) => seq[i])
  if (pages.length === 1 && pages[0].kind === 'cover') return 'Front cover'
  if (pages.some((p) => p.kind === 'back')) return 'Back cover, contact details'
  const n = idx.filter((i) => NUMBERED.has(seq[i].kind)).map((i) => i - c + 1)
  const title = pages.map(pageTitle).find(Boolean) || ''
  return `${n.length > 1 ? `Pages ${n[0]} and ${n[n.length - 1]}` : `Page ${n[0]}`} of ${numbered} · ${title}`
}

function requestIdleCallbackSafe(f) {
  return typeof requestIdleCallback === 'function' ? { i: requestIdleCallback(f, { timeout: 600 }) } : { t: setTimeout(f, 120) }
}
function cancelIdleSafe(h) {
  if (h?.i != null) cancelIdleCallback(h.i)
  else if (h?.t != null) clearTimeout(h.t)
}
