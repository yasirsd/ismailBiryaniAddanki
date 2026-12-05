import { useEffect, useState } from 'react'

/**
 * Reactive matchMedia hook.
 *
 * Returns the current match state and updates on viewport / device
 * changes.
 *
 * CRITICAL: the initial value MUST be resolved synchronously via a
 * lazy initializer that reads `window.matchMedia` on the first render.
 * If it defaulted to `false` and only flipped in a subsequent effect,
 * components that render entirely different DOM subtrees on the two
 * branches (e.g. DumReveal / StoryScroll - desktop pinned cinema vs
 * mobile vertical stack) would mount the wrong tree first, let GSAP
 * inject `pin-spacer` wrappers into the DOM, then swap the whole
 * subtree - and React would explode with `NotFoundError: Failed to
 * execute 'removeChild'` because the children it's trying to unmount
 * have been relocated by GSAP under the pin-spacer.
 *
 * Vite is client-only, so `window` is guaranteed on the first render.
 * The `typeof window` guard is kept for defensiveness only.
 *
 * @param {string} query CSS media query, e.g. `(max-width: 767px)`
 * @returns {boolean}
 */
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia(query).matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mql = window.matchMedia(query)
    // Sync in case the media state changed between the lazy init and
    // effect subscription (rare, but possible during fast reloads).
    setMatches(mql.matches)
    const onChange = () => setMatches(mql.matches)
    // Modern API (Safari 14+, all evergreens). Fall back to the
    // deprecated addListener for very old iOS Safari.
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    }
    mql.addListener(onChange)
    return () => mql.removeListener(onChange)
  }, [query])

  return matches
}

/**
 * The pinned horizontal story (and the pinned dum ceremony, which
 * shares this hook) only fits when the viewport is both wide enough
 * for a chapter column and tall enough that `h-svh` does not clip the
 * type. 700px is the measured floor: a 390px-tall landscape phone
 * clips the cinema, while a 1280×720 desktop still clears it.
 *
 * Width alone is wrong — a landscape phone is wider than 768px.
 * Pointer alone is wrong — a touch laptop is not a phone.
 *
 * Keep this query in sync with the matching blocks in `src/index.css`.
 */
export const STORY_CINEMA_QUERY = '(min-width: 768px) and (min-height: 700px)'

/**
 * True when the vertical story should mount: portrait phones, landscape
 * phones, and any window too short or too narrow for the cinema.
 * False on desktop and on tablets that have both dimensions.
 */
export function useIsMobile() {
  return !useMediaQuery(STORY_CINEMA_QUERY)
}
