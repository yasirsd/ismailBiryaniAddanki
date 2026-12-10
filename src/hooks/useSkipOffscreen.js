import { useEffect } from 'react'

/**
 * Lets the browser skip rendering of long blocks that are far from the
 * screen (`content-visibility: auto`), on the phone and tablet layout only.
 *
 * Why (2B-0C-fix D4, measured on a 390px phone profile at 4x CPU): every
 * frame that repaints anything also re-layerizes the whole painted page,
 * and Chrome paints about 4000px above and below the screen. With six story
 * chapters and the sections below them all painted, one layerize took about
 * 20ms. Skipping the blocks that are off screen cut it by two thirds. No
 * effect is removed: whatever is on or near the screen renders as before.
 *
 * Content is never hidden and nothing jumps:
 *  - A block is only skipped when it is more than about two screens away
 *    and after it has been laid out once, and its
 *    measured content height is kept as its placeholder size
 *    (`contain-intrinsic-block-size: auto <h>px`, which
 *    the browser also updates whenever the block renders), so the page
 *    height and every anchor position stay exact.
 *  - When the width changes (rotation, fold, resize) every block renders
 *    again and stays rendered until resizing has settled, then is
 *    re-measured before it can be skipped.
 *  - A jump (find in page, anchors, the chapter dock) renders the blocks
 *    near the new position in the scroll event, before the frame paints.
 *  - Without JavaScript, without support, or on the desktop cinema nothing
 *    changes. The cinema pins measure the page; they are not given skipped
 *    blocks.
 *
 * `selector` is matched inside `ref` (for example ':scope > *').
 */
export function useSkipOffscreen(ref, selector, enabled = true) {
  useEffect(() => {
    const root = ref.current
    if (!enabled || !root) return
    if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return
    if (!window.CSS?.supports?.('content-visibility', 'auto')) return

    const tracked = new Set()
    // Blocks within about two screens stay fully rendered, so a fast fling
    // never reaches a block the browser has yet to paint (Chrome's own
    // margin for content-visibility is only half a screen).
    const near = new Set()
    const measured = new Set()
    // True while the layout is settling after a width change (see onResize).
    let settling = false
    const apply = (node) => {
      const skip = !settling && measured.has(node) && !near.has(node)
      const want = skip ? 'auto' : ''
      if (node.style.contentVisibility !== want) node.style.contentVisibility = want
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) near.add(entry.target)
          else near.delete(entry.target)
          apply(entry.target)
        }
      },
      { rootMargin: '200% 0px 200% 0px' }
    )
    // Styles are written in the next frame, not inside the observer
    // callback: changing an observed box there re-triggers the observer
    // and the browser reports a ResizeObserver loop error.
    const pending = new Map()
    let frame = 0
    const flush = () => {
      frame = 0
      for (const [node, h] of pending) {
        if (!node.isConnected || !tracked.has(node)) continue
        node.style.containIntrinsicBlockSize = `auto ${h}px`
        measured.add(node)
        apply(node)
      }
      pending.clear()
    }
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const node = entry.target
        if (!node.isConnected) continue
        // The placeholder sizes the content box (padding is added to it),
        // so it must be the content height. Measuring the border box here
        // grew padded sections on every pass while they were skipped.
        const box = entry.contentBoxSize?.[0]
        const h = box ? box.blockSize : entry.contentRect.height
        if (!(h > 0)) continue
        pending.set(node, Math.round(h))
      }
      if (pending.size && !frame) frame = requestAnimationFrame(flush)
    })
    const release = (node) => {
      measured.delete(node)
      pending.delete(node)
      node.style.contentVisibility = ''
      node.style.containIntrinsicBlockSize = ''
    }
    const scan = () => {
      for (const node of tracked) {
        if (!node.isConnected) {
          ro.unobserve(node)
          io.unobserve(node)
          tracked.delete(node)
          near.delete(node)
          measured.delete(node)
        }
      }
      for (const node of root.querySelectorAll(selector)) {
        if (tracked.has(node) || !(node instanceof HTMLElement)) continue
        // A load-failure notice is an alert: it always stays rendered.
        if (node.getAttribute('role') === 'alert') continue
        tracked.add(node)
        io.observe(node)
        ro.observe(node)
      }
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(root, { childList: true })

    // A new width reflows every block, and components that follow the
    // breakpoint re-render a moment later. Keep every block rendered until
    // resizing has been quiet for a while, then re-measure (a fresh observe
    // always reports the current size), so no block is skipped with a
    // size from before the layout settled. Height-only changes under
    // ~120px are the mobile toolbar and change nothing.
    let w = window.innerWidth
    let h = window.innerHeight
    let settleTimer = 0
    const onResize = () => {
      const dw = window.innerWidth !== w
      const dh = Math.abs(window.innerHeight - h) > 120
      if (!dw && !dh) return
      w = window.innerWidth
      h = window.innerHeight
      settling = true
      for (const node of tracked) release(node)
      clearTimeout(settleTimer)
      settleTimer = setTimeout(() => {
        settling = false
        for (const node of tracked) {
          ro.unobserve(node)
          ro.observe(node)
        }
      }, 800)
    }
    window.addEventListener('resize', onResize)

    // A jump (find in page, an anchor, the chapter dock) lands before the
    // observer reports, so blocks near the new position are rendered here,
    // in the scroll event, before the frame is painted. Normal scrolling
    // moves less than half a screen per event and is left to the observer.
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      const jump = Math.abs(y - lastY) > window.innerHeight * 0.5
      lastY = y
      if (!jump) return
      const vh = window.innerHeight
      const wake = []
      for (const node of tracked) {
        if (node.style.contentVisibility !== 'auto') continue
        const r = node.getBoundingClientRect()
        if (r.bottom > -2 * vh && r.top < 3 * vh) wake.push(node)
      }
      for (const node of wake) {
        near.add(node)
        apply(node)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      clearTimeout(settleTimer)
      cancelAnimationFrame(frame)
      mo.disconnect()
      io.disconnect()
      ro.disconnect()
      for (const node of tracked) release(node)
      tracked.clear()
    }
  }, [ref, selector, enabled])
}
