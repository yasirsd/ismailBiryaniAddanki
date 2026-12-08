/**
 * Hinged-leaf turn engine (custom, no dependencies).
 *
 * A leaf is a stiff, laminated menu page hinged at the spine. It is built from
 * N nested strips so it can flex slightly while it travels (a leading-edge bend
 * that is zero at rest and at most `bend` degrees mid-turn); covers use one
 * strip and never bend. Every visual is derived from one number, q (0 = start,
 * 1 = turned), and written straight to the DOM: no React render per frame.
 *
 * Work happens only while a turn is in progress. At rest there is no
 * requestAnimationFrame, timer or observer. `stats` counts the engine's own
 * frame callbacks so idle cost can be measured.
 */
export const stats = (typeof window !== 'undefined' && (window.__bookStats ||= {
  engineFrames: 0,
  turnsCompleted: 0,
  turnsCancelled: 0,
  turnGaps: [],
  opens: 0,
  ready: [],
  errors: [],
})) || {}

const DEG = Math.PI / 180
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const easeOut = (t) => 1 - (1 - t) ** 3
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export class Leaf {
  /**
   * nodes: { root, strips[], frontShades[], backShades[], gloss, shadowUnder, shadowLeft, book }
   * geo: { pageW, dir (+1 forward / -1 back), stiff, bend, shiftFrom, shiftTo, spread }
   */
  constructor(nodes, geo) {
    this.n = nodes
    this.g = geo
    this.q = 0
    this.frame = 0
    this.anim = null
  }

  set(q) {
    this.q = clamp(q, 0, 1)
    const { n, g } = this
    // forward: the leaf starts flat on the right (0deg) and ends on the left (-180deg)
    const t = g.dir > 0 ? this.q : 1 - this.q
    const theta = -180 * t
    const lift = Math.sin(Math.PI * t)
    const b = g.stiff ? 0 : -g.bend * lift * (g.dir > 0 ? 1 : -1) * (g.dragging ? 1 : 0.8)
    if (n.root) n.root.style.transform = `translateZ(${(lift * 2).toFixed(2)}px) rotateY(${theta.toFixed(3)}deg)`
    let abs = theta
    for (let i = 0; i < n.strips.length; i++) {
      const local = i === 0 ? 0 : b
      abs += local
      if (i > 0 && n.strips[i]) n.strips[i].style.transform = `rotateY(${local.toFixed(3)}deg)`
      const c = Math.cos(abs * DEG)
      // lit when facing the reader; darker as it turns edge-on
      if (n.frontShades[i]) n.frontShades[i].style.opacity = (0.55 * (1 - Math.max(0, c))).toFixed(3)
      if (n.backShades[i]) n.backShades[i].style.opacity = (0.55 * (1 - Math.max(0, -c))).toFixed(3)
    }
    if (n.gloss) {
      const o = (0.22 * lift).toFixed(3)
      for (const el of n.gloss) el.style.opacity = o
    }
    // shadow the turning leaf casts on the page it uncovers / is about to cover
    const cos = Math.cos(theta * DEG)
    if (n.shadowUnder) {
      const x = Math.max(0, g.pageW * cos)
      n.shadowUnder.style.transform = `translateX(${x.toFixed(1)}px)`
      n.shadowUnder.style.opacity = (cos > 0 ? 0.9 * lift : 0.5 * Math.max(0, 1 + cos) * lift).toFixed(3)
    }
    if (n.shadowLeft) {
      const w = Math.max(0, -cos)
      n.shadowLeft.style.transform = `translateX(${(-g.pageW * w).toFixed(1)}px)`
      n.shadowLeft.style.opacity = (cos < 0 ? 0.85 * lift : 0).toFixed(3)
    }
    if (n.book && g.shiftFrom !== g.shiftTo) {
      const s = g.shiftFrom + (g.shiftTo - g.shiftFrom) * easeInOut(this.q)
      n.book.style.transform = `translateX(${s.toFixed(1)}px)`
    }
  }

  /** Animate q to `to` over `ms`. Calls done(to) when finished. Frames only while moving. */
  animateTo(to, ms, done) {
    this.stop()
    const from = this.q
    const dist = Math.abs(to - from)
    if (dist < 0.001 || ms <= 0) { this.set(to); done?.(to); return }
    const t0 = performance.now()
    let last = t0
    const gaps = []
    const step = (now) => {
      stats.engineFrames++
      if (!stats.off) gaps.push(+(now - last).toFixed(2))
      last = now
      const k = clamp((now - t0) / ms, 0, 1)
      this.set(from + (to - from) * easeOut(k))
      if (k < 1) { this.frame = requestAnimationFrame(step); return }
      this.frame = 0
      this.anim = null
      if (!stats.off) {
        stats.turnGaps.push(gaps.slice(1))
        if (stats.turnGaps.length > 400) stats.turnGaps.shift()
      }
      done?.(to)
    }
    this.anim = { to, done, t0, ms, from }
    this.frame = requestAnimationFrame(step)
  }

  /** Finish the current animation within `ms` (rapid presses). */
  hurry(ms = 120) {
    if (!this.anim) return
    const { to, done } = this.anim
    this.animateTo(to, ms, done)
  }

  stop() {
    if (this.frame) cancelAnimationFrame(this.frame)
    this.frame = 0
    this.anim = null
  }

  get running() { return !!this.frame }
}

/** Duration for the remaining part of a turn: a full turn is `full` ms, never below 140. */
export function turnDuration(remaining, full = 560) {
  return Math.max(140, Math.round(full * remaining))
}
