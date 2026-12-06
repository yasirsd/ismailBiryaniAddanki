import { useLayoutEffect } from 'react'
import { prefersReducedMotion } from '@/lib/utils'

/**
 * One-way scroll reveals for a subtree (progressive enhancement).
 *
 * Content is visible by default. An element is hidden for its entrance
 * only while it carries `data-rv-wait`, which this hook sets on the
 * `[data-reveal]` elements it is actually watching, inside the layout
 * effect, before the first paint. The first time any of an element
 * enters the viewport `data-rv-wait` is removed and `data-seen` is set
 * and kept. Nothing ever puts `data-rv-wait` back, so a reveal can play
 * an entrance but can never take content away again (the failure
 * behind the original chapter blackouts, where copy was tied to a
 * single "active" chapter).
 *
 * Failure modes, and why each leaves the content readable:
 *  - No IntersectionObserver, reduced motion at mount, or an error
 *    before arming: nothing gets `data-rv-wait`.
 *  - A `[data-reveal]` element mounted after arming (a conditional
 *    branch, a remount): it was never registered, so it is not hidden.
 *  - A late or missing observer callback (a busy main thread, a
 *    backgrounded tab, an engine quirk): a watchdog runs when scrolling
 *    stops, every 250ms during a long scroll, and once shortly after
 *    arming, and releases anything that is on screen.
 *  - Reduced motion switched on mid-session: index.css shows every
 *    waiting element at once under `prefers-reduced-motion: reduce`.
 *  - Scrolling back up after a jump past unseen chapters: elements that
 *    enter across the top edge are released with no entrance at all.
 *
 * `data-seen` values: '' full entrance (came in across the bottom),
 * 'quick' short settle (first seen inside the screen: a jump, a restore),
 * 'now' no transition (came in across the top edge, or entered during a
 * fling faster than ~1200px/s).
 */
export function useRevealOnce(ref) {
  useLayoutEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    if (prefersReducedMotion()) return

    const nodes = [...root.querySelectorAll('[data-reveal]')]
    if (nodes.length === 0) return
    const waiting = new Set()

    const release = (node, mode) => {
      if (!waiting.delete(node)) return
      node.setAttribute('data-seen', mode)
      node.removeAttribute('data-rv-wait')
      io.unobserve(node)
    }
    // Scroll speed, from the scroll events this hook already listens to.
    // Content that enters while the page moves faster than ~1200px/s is
    // passing by too fast for an entrance to read, and starting dozens of
    // transitions at once during a fling is what cost the main thread
    // (R4: 4x CPU scripted fling, frames 107 -> 124, long-frame time
    // 900 -> 660ms with entrances off; shorter or opacity-only entrances
    // did not help). At reading and browsing speed nothing changes.
    let lastY = window.scrollY
    let lastT = performance.now()
    let speed = 0
    const flinging = () => speed > 1.2 && performance.now() - lastT < 200
    const modeFor = (top) =>
      top < 0 || flinging() ? 'now' : top < window.innerHeight - 56 ? 'quick' : ''

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) release(entry.target, modeFor(entry.boundingClientRect.top))
        }
      },
      // Fire on the first visible pixel. A later trigger would leave a
      // strip of hidden content along the bottom edge while scrolling.
      { rootMargin: '0px', threshold: 0 }
    )

    // Release anything on screen that is still waiting. Bounded work
    // (rect reads for the waiting set), run only at rest, never per frame.
    const sweep = () => {
      const h = window.innerHeight
      for (const node of [...waiting]) {
        const r = node.getBoundingClientRect()
        if (r.bottom > 0 && r.top < h && (r.width > 0 || r.height > 0)) release(node, r.top < 0 || flinging() ? 'now' : 'quick')
      }
    }
    // At rest: one sweep 300ms after the last scroll event. During a long
    // gesture: also at most one sweep every 250ms while anything still
    // waits, so a late observer cannot keep on-screen copy hidden for the
    // whole length of a fling (measured 1.3s with a 4s-late observer).
    let idle = 0
    let busy = 0
    const onScroll = () => {
      const y = window.scrollY
      const t = performance.now()
      const v = Math.abs(y - lastY) / Math.max(t - lastT, 1)
      speed = t - lastT > 200 ? v : speed * 0.5 + v * 0.5
      lastY = y
      lastT = t
      window.clearTimeout(idle)
      idle = window.setTimeout(sweep, 300)
      if (!busy && waiting.size) busy = window.setTimeout(() => { busy = 0; sweep() }, 250)
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') onScroll()
    }

    // Read every position first, then write. Interleaving the two made
    // each read after a write force a fresh style and layout pass, once
    // per node, before the first paint (R4: ~90ms later FCP unthrottled).
    const above = nodes.map(
      (node) => !node.hasAttribute('data-seen') && node.getBoundingClientRect().bottom <= 0
    )
    nodes.forEach((node, i) => {
      if (node.hasAttribute('data-seen')) return
      if (above[i]) {
        node.setAttribute('data-seen', 'now')
        return
      }
      waiting.add(node)
      node.setAttribute('data-rv-wait', '')
      io.observe(node)
    })
    root.setAttribute('data-reveal-armed', '')
    const first = window.setTimeout(sweep, 1500)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      io.disconnect()
      window.clearTimeout(idle)
      window.clearTimeout(busy)
      window.clearTimeout(first)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisible)
      // Leave nothing hidden behind if the tree stays mounted.
      for (const node of waiting) node.removeAttribute('data-rv-wait')
      root.removeAttribute('data-reveal-armed')
    }
  }, [ref])
}
