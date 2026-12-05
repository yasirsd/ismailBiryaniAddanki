import { useCallback, useEffect, useRef } from 'react'
import { STORY_CINEMA_QUERY } from '@/hooks/useMediaQuery'
import { prefersReducedMotion, setScrollOwner } from '@/lib/utils'
import { LenisContext } from '@/providers/lenisContext'

let desktopScrollPromise = null
function loadDesktopScroll() {
  if (!desktopScrollPromise) {
    desktopScrollPromise = import('./desktopScroll.js')
  }
  return desktopScrollPromise
}

export function SmoothScroll({ children }) {
  const lenisRef = useRef(null)
  const destroyRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const cinema = window.matchMedia(STORY_CINEMA_QUERY)
    const fine = window.matchMedia('(pointer: fine)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

    let ticket = 0

    const stop = () => {
      ticket += 1
      destroyRef.current?.()
      destroyRef.current = null
      lenisRef.current = null
      setScrollOwner(null)
    }

    const start = () => {
      if (lenisRef.current) return
      const mine = ticket
      loadDesktopScroll().then((mod) => {
        if (mine !== ticket || lenisRef.current) return
        const handle = mod.createDesktopScroll({ setScrollOwner, prefersReducedMotion })
        if (mine !== ticket) {
          handle.destroy()
          return
        }
        lenisRef.current = handle.lenis
        destroyRef.current = handle.destroy
      })
    }

    const sync = () => {
      const want = cinema.matches && fine.matches && !reduce.matches
      if (want) start()
      else stop()
    }

    // Media-query change events sometimes arrive before `matches` has
    // flipped, and a resize can update the viewport without a second
    // change event. Read the queries again on the next frame, and
    // whenever the window resizes.
    let follow = 0
    const syncSoon = () => {
      sync()
      cancelAnimationFrame(follow)
      follow = requestAnimationFrame(sync)
    }

    syncSoon()
    cinema.addEventListener('change', syncSoon)
    fine.addEventListener('change', syncSoon)
    reduce.addEventListener('change', syncSoon)
    window.addEventListener('resize', syncSoon)
    return () => {
      cancelAnimationFrame(follow)
      cinema.removeEventListener('change', syncSoon)
      fine.removeEventListener('change', syncSoon)
      reduce.removeEventListener('change', syncSoon)
      window.removeEventListener('resize', syncSoon)
      stop()
    }
  }, [])

  const getLenis = useCallback(() => lenisRef.current, [])

  return (
    <LenisContext.Provider value={getLenis}>{children}</LenisContext.Provider>
  )
}
