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
 * 1100px is the measured width floor (December 2026 restoration).
 * At 768×1024, 834×1194 and 1024×768 the six desktop chapters were
 * composed for a landscape screen and collided: chapter 1 copy ran
 * under the polaroid, chapter 3 crowded the header, chapter 4 and 5
 * copy was cut off by the bottom edge. Those tablets now get the
 * vertical story, which has its own tablet composition in index.css.
 *
 * Size alone was not enough (R3, December 2026). A touch-first tablet
 * in landscape (1112×834, 1194×834) passes the size floor, but the
 * cinema is a pinned horizontal scrub driven by wheel and hover: on a
 * coarse pointer it is a long blind swipe with hover-only labels. The
 * gate therefore also asks for a hovering fine primary pointer. This is
 * an input-capability query, not user-agent sniffing; a touch laptop
 * still reports its trackpad as the primary pointer and keeps the
 * cinema, and an iPad with a coarse primary pointer gets the vertical
 * story with its tablet composition.
 *
 * Keep this query in sync with the matching blocks in `src/index.css`.
 */
export const STORY_CINEMA_QUERY =
  '(min-width: 1100px) and (min-height: 700px) and (hover: hover) and (pointer: fine)'

/**
 * True when the vertical story should mount: portrait phones, landscape
 * phones, and any window too short or too narrow for the cinema.
 * False on desktop and on tablets that have both dimensions.
 */
export function useIsMobile() {
  return !useMediaQuery(STORY_CINEMA_QUERY)
}
