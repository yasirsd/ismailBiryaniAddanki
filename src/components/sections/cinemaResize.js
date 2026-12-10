// Lives beside the cinema components, not in src/lib: src/lib is bundled
// into the shared chunk that phones load, and this module imports GSAP.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// The cinema's pins refresh once after a resize, not on every resize event.
//
// Before (2B-0C C4): StoryDesktop and DumRevealDesktop each called a forced
// ScrollTrigger.refresh() on every resize event: two full re-pins per event,
// 29 each during a 30-step window drag (1.67s of main thread, 22.6 fps).
//
// ScrollTrigger's own resize refresh is not used either. It runs from an
// internal timer that the components cannot cancel, so when a resize crosses
// the cinema gate it fired after the pins had been unmounted and put the
// page back at the scroll position recorded before React restored the
// reader's chapter (measured: 2 of 3 breakpoint round trips lost the
// chapter). This timer belongs to the mounted pins: the last one to unmount
// cancels it, so a refresh never lands on a layout it did not measure.
ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' })

const SETTLE_MS = 200
let users = 0
let timer = 0

const onResize = () => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    timer = 0
    // Lenis re-reads the page size from ScrollTrigger's refresh event
    // (desktopScroll.js).
    ScrollTrigger.refresh()
  }, SETTLE_MS)
}

/** Call from a pin's setup; call the returned function on teardown. */
export function refreshAfterResize() {
  users += 1
  if (users === 1) window.addEventListener('resize', onResize)
  return () => {
    users -= 1
    if (users > 0) return
    window.removeEventListener('resize', onResize)
    window.clearTimeout(timer)
    timer = 0
  }
}
