import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

/**
 * Lenis plus the GSAP ticker. Loaded only when the cinema query, a fine
 * pointer, and motion are all allowed. Phones never import this module.
 */
export function createDesktopScroll({ setScrollOwner, prefersReducedMotion }) {
  const lenis = new Lenis({
    lerp: 0.18,
    smoothWheel: true,
    syncTouch: false,
    wheelMultiplier: 1,
  })
  const rafHandler = (time) => {
    lenis.raf(time * 1000)
  }
  gsap.ticker.add(rafHandler)
  gsap.ticker.lagSmoothing(0)
  lenis.on('scroll', ScrollTrigger.update)
  const refreshLimit = () => lenis.resize()
  ScrollTrigger.addEventListener('refresh', refreshLimit)
  setScrollOwner((y) => {
    lenis.resize()
    lenis.scrollTo(y, {
      lock: false,
      force: true,
      duration: prefersReducedMotion() ? 0 : 0.7,
      easing: (t) => 1 - (1 - t) ** 3,
    })
  })

  const onAnchor = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    const link = event.target.closest?.('a[href^="#"]')
    if (!link) return
    const hash = link.getAttribute('href')
    if (!hash || hash === '#') return
    const node = document.querySelector(hash)
    if (!node) return
    event.preventDefault()
    if (location.hash !== hash) history.pushState(null, '', hash)
    lenis.scrollTo(node, {
      lock: false,
      force: true,
      immediate: prefersReducedMotion(),
      duration: prefersReducedMotion() ? 0 : 0.7,
    })
  }
  const onPop = (event) => {
    // Back or Forward across the menu book's history entry: the book
    // opens and closes over the page, which never moved. Leave it there.
    if (event?.state?.menuBook || document.documentElement.hasAttribute('data-menu-book')) return
    const hash = location.hash
    const node = hash ? document.querySelector(hash) : null
    lenis.scrollTo(node ?? 0, { immediate: true, force: true, lock: false })
  }
  // While the menu book covers the page, the page holds still and Lenis is
  // stopped: its frame handler comes off the ticker, so GSAP's own auto-sleep
  // can stop the frame loop until the book closes.
  let asleep = false
  const bookObserver = new MutationObserver(() => {
    const open = document.documentElement.getAttribute('data-menu-book') === 'open'
    if (open && !asleep) gsap.ticker.remove(rafHandler)
    else if (!open && asleep) gsap.ticker.add(rafHandler)
    asleep = open
  })
  bookObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-menu-book'] })
  document.addEventListener('click', onAnchor)
  window.addEventListener('popstate', onPop)

  return {
    lenis,
    destroy() {
      bookObserver.disconnect()
      document.removeEventListener('click', onAnchor)
      window.removeEventListener('popstate', onPop)
      ScrollTrigger.removeEventListener('refresh', refreshLimit)
      gsap.ticker.remove(rafHandler)
      lenis.destroy()
      setScrollOwner(null)
    },
  }
}
