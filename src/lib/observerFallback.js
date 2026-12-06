/**
 * Degraded-mode stand-in for IntersectionObserver.
 *
 * Every current browser has IntersectionObserver. Where it is missing
 * (very old engines, some embedded webviews) Framer's in-view hooks and
 * the page's own observers threw, and the whole page fell back to the
 * error screen (measured on 65a7471 and on the R2 restoration). This
 * stand-in reports every observed element as fully visible once, on
 * the next task: deferred sections mount, entrances run, reveals are
 * released, and nothing waits on a callback that would never come.
 * It is installed only when the real observer is absent.
 */
if (typeof window !== 'undefined' && typeof window.IntersectionObserver === 'undefined') {
  class EverythingVisible {
    constructor(callback) {
      this.callback = callback
      this.targets = new Set()
      this.root = null
      this.rootMargin = '0px'
      this.thresholds = [0]
    }
    observe(target) {
      if (this.targets.has(target)) return
      this.targets.add(target)
      setTimeout(() => {
        if (!this.targets.has(target)) return
        const rect = target.getBoundingClientRect()
        this.callback(
          [
            {
              target,
              isIntersecting: true,
              intersectionRatio: 1,
              boundingClientRect: rect,
              intersectionRect: rect,
              rootBounds: null,
              time: performance.now(),
            },
          ],
          this
        )
      }, 0)
    }
    unobserve(target) {
      this.targets.delete(target)
    }
    disconnect() {
      this.targets.clear()
    }
    takeRecords() {
      return []
    }
  }
  window.IntersectionObserver = EverythingVisible
}
