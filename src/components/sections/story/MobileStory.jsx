import { useCallback, useEffect, useRef, useState } from 'react'
import { scrollToY } from '@/lib/utils'
import { useRevealOnce } from '@/hooks/useRevealOnce'
import { useSkipOffscreen } from '@/hooks/useSkipOffscreen'
import { ChapterDock } from './ChapterDock'

/**
 * Mobile-only Story renderer.
 *
 * Instead of the desktop's horizontal-pin cinema (600vw wide, GSAP-
 * driven horizontal panning), on phones we simply stack the reels
 * vertically. Each reel is at least one screen tall and grows with
 * its content. The page scroll is the browser's own. A chapter can
 * be taller than the screen and still be read without snapping back.
 *
 * We track the active reel with an IntersectionObserver so the dock
 * can reflect progress. Chapter copy and photographs do not wait on
 * that signal — they stay painted. `active` only drives ornaments.
 *
 * The dock itself is visible only while the story wrapper is in view;
 * scrolling into Hero above or Marquee below hides it so it doesn't
 * cover unrelated content.
 */
export function MobileStory({ chapters, renderReel, restoreTo = null, onActive }) {
  const wrapperRef = useRef(null)
  const requestedIndex = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [dockVisible, setDockVisible] = useState(false)
  const [progress, setProgress] = useState(0)

  // One-way entrances for chapter content. See useRevealOnce.
  useRevealOnce(wrapperRef)
  // Chapters far from the screen are not painted (see useSkipOffscreen).
  useSkipOffscreen(wrapperRef, '[data-mobile-reel]')

  // Score every reel, not just the entries in this callback. The
  // observer only delivers elements whose ratio changed, so picking
  // the best entry in the batch can leave the dock on a chapter that
  // has already left the screen.
  useEffect(() => {
    const nodes = wrapperRef.current
      ? [...wrapperRef.current.querySelectorAll('[data-mobile-reel]')]
      : []
    if (nodes.length === 0) return

    const ratios = new Map()
    const publish = () => {
      let bestIdx = null
      let bestRatio = 0
      for (const node of nodes) {
        const ratio = ratios.get(node) ?? 0
        if (ratio > bestRatio) {
          bestRatio = ratio
          bestIdx = Number(node.getAttribute('data-index'))
        }
      }
      if (bestIdx == null || Number.isNaN(bestIdx)) return
      setActiveIndex(bestIdx)
      const total = chapters.length
      setProgress(total <= 1 ? 0 : bestIdx / (total - 1))
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0)
        }
        publish()
      },
      {
        // Middle 40% of the viewport acts as the "active zone".
        rootMargin: '-30% 0px -30% 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      }
    )

    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [chapters.length])

  useEffect(() => {
    onActive?.(activeIndex)
    if (requestedIndex.current === activeIndex) requestedIndex.current = null
  }, [activeIndex, onActive])

  // Revisit cue. A chapter the reader has already left is marked
  // `data-visited`; coming back to it replays a small decorative lift
  // on the chapter year (index.css). Content is never hidden again.
  // Set directly on the DOM: one attribute per chapter change, no render.
  const lastActive = useRef(null)
  useEffect(() => {
    const prev = lastActive.current
    lastActive.current = activeIndex
    if (prev == null || prev === activeIndex) return
    wrapperRef.current
      ?.querySelector(`[data-mobile-reel][data-index="${prev}"]`)
      ?.setAttribute('data-visited', '')
  }, [activeIndex])

  useEffect(() => {
    const clear = () => {
      requestedIndex.current = null
    }
    window.addEventListener('wheel', clear, { passive: true })
    window.addEventListener('touchmove', clear, { passive: true })
    return () => {
      window.removeEventListener('wheel', clear)
      window.removeEventListener('touchmove', clear)
    }
  }, [])

  // After a portrait/landscape swap, land on the chapter the reader
  // was already in. The pin and the stack are different heights, so
  // the raw scroll offset would not survive the remount.
  useEffect(() => {
    if (restoreTo == null) return
    const root = document.documentElement
    if (restoreTo.after != null) {
      // The reader was past the story: keep them the same distance past it.
      const wrapper = wrapperRef.current
      if (!wrapper) return
      const top = window.scrollY + wrapper.getBoundingClientRect().bottom + restoreTo.after
      window.scrollTo({ top, left: 0, behavior: 'instant' })
      return
    }
    const node = wrapperRef.current?.querySelector(
      `[data-mobile-reel][data-index="${restoreTo.index}"]`
    )
    if (!node) return
    const previous = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    node.scrollIntoView({ block: 'start' })
    root.style.scrollBehavior = previous
  }, [restoreTo])

  // Portrait and landscape phones share this tree, so a rotation does
  // not remount it. Chapter heights change with the viewport, and the
  // old pixel offset can land between chapters. Put the chapter the
  // reader was on back at the top of the screen.
  useEffect(() => {
    const orient = window.screen?.orientation
    const onChange = () => {
      const story = wrapperRef.current
      if (!story) return
      const rect = story.getBoundingClientRect()
      const onScreen = rect.top < window.innerHeight && rect.bottom > 0
      if (!onScreen) return
      const index = requestedIndex.current ?? activeIndex
      const node = story.querySelector(`[data-mobile-reel][data-index="${index}"]`)
      if (!node) return
      requestAnimationFrame(() => {
        const top = window.scrollY + node.getBoundingClientRect().top
        scrollToY(top)
      })
    }
    orient?.addEventListener('change', onChange)
    window.addEventListener('orientationchange', onChange)
    return () => {
      orient?.removeEventListener('change', onChange)
      window.removeEventListener('orientationchange', onChange)
    }
  }, [activeIndex])

  // Show / hide the fixed dock based on whether the story wrapper is
  // meaningfully in the viewport. This keeps the dock out of the way
  // when the user is reading Hero, Marquee, Menu, etc.
  useEffect(() => {
    const node = wrapperRef.current
    if (!node) return

    const io = new IntersectionObserver(
      ([entry]) => setDockVisible(entry.isIntersecting),
      { rootMargin: '-15% 0px -15% 0px', threshold: 0.05 }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  // Short landscape phones cannot carry the bottom action bar and the
  // chapter pill together (they covered 39% of a 360px screen). While
  // the story is in view CSS swaps the bar for the pill; see index.css.
  useEffect(() => {
    const root = document.documentElement
    if (dockVisible) root.setAttribute('data-story-in-view', '')
    else root.removeAttribute('data-story-in-view')
    return () => root.removeAttribute('data-story-in-view')
  }, [dockVisible])

  // One cancellable jump. The dock updates from the observer as the
  // chapter actually enters the middle of the screen, including when
  // a second tap replaces the first.
  const jumpTo = useCallback((i) => {
    requestedIndex.current = i
    const node = wrapperRef.current?.querySelector(
      `[data-mobile-reel][data-index="${i}"]`
    )
    if (!node) return
    const top = window.scrollY + node.getBoundingClientRect().top
    scrollToY(top)
  }, [])

  return (
    <section
      id="story"
      aria-label="Our story, chapter by chapter"
      className="relative bg-luxury-black text-cream"
      ref={wrapperRef}
    >
      {/* Vertical stack of reels. Each wrapper is at least one screen
          and grows with the chapter. */}
      <div className="flex flex-col">
        {chapters.map((chapter, i) => {
          const active = i === activeIndex
          return (
            <div
              key={chapter.id}
              data-mobile-reel
              data-index={i}
              data-current={active ? '' : undefined}
              className="relative min-h-svh w-full"
            >
              {renderReel({ chapter, active, index: i, mobile: true })}
            </div>
          )
        })}
      </div>

      {/* Bottom-fixed dock (thumb-reachable). Rendered as a fixed nav
          so it stays glued to the viewport bottom as reels snap by. */}
      <ChapterDock
        variant="mobile-fixed"
        chapters={chapters}
        activeIndex={activeIndex}
        onJump={jumpTo}
        progress={progress}
        visible={dockVisible}
      />

      {/* Small breathing room before the next section starts so the
          last reel doesn't feel guillotined by Marquee. */}
      <div aria-hidden className="h-6 bg-luxury-black" />
    </section>
  )
}
