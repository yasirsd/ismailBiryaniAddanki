import { useEffect } from 'react'

/**
 * Marks a section so decorative CSS animations inside `[data-effect]`
 * pause while it is off screen, and resume when it comes back.
 * The hero already does this. Grain overlays use the same attribute.
 */
export function usePauseOffscreen(ref) {
  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    let onScreen = true
    const apply = () => {
      node.toggleAttribute('data-effects-paused', document.hidden || !onScreen)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        apply()
      },
      { rootMargin: '160px' }
    )
    io.observe(node)
    document.addEventListener('visibilitychange', apply)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', apply)
    }
  }, [ref])
}
