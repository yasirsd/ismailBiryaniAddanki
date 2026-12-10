import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { storyChapters } from '@/data/story'
import { ChapterDock } from './ChapterDock'
import { prefersReducedMotion, scrollToY } from '@/lib/utils'
import { useLenis } from '@/providers/lenisContext'
import { STORY_PACE } from '@/lib/cinemaPacing'
import { refreshAfterResize } from '@/components/sections/cinemaResize'

gsap.registerPlugin(ScrollTrigger)

const TOTAL = storyChapters.length
const JUMP_DURATION_S = 0.7

export function StoryDesktop({ restoreTo = null, onActive, renderReel }) {
  const sectionRef = useRef(null)
  const pinRef = useRef(null)
  const trackRef = useRef(null)
  const scrollTriggerRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
  // True while the track rests between two chapters. The rail then drops
  // its panel and labels so it cannot sit on the incoming chapter's copy
  // (RC corrections: 28 of 60 slow-wheel rests had text under the rail).
  const [between, setBetween] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const progress = TOTAL <= 1 ? 0 : activeIndex / (TOTAL - 1)

  const getLenis = useLenis()

  useEffect(() => {
    setReducedMotion(prefersReducedMotion())
  }, [])

  // Dock jumps only. Wheel and touch are left to the browser (and Lenis
  // on a mouse) so a flick can never be swallowed for a cooldown.
  const animateToChapter = useCallback(
    (idx, duration = JUMP_DURATION_S) => {
      const st = scrollTriggerRef.current
      if (!st) return
      const clamped = Math.max(0, Math.min(TOTAL - 1, idx))
      const targetProgress = TOTAL <= 1 ? 0 : clamped / (TOTAL - 1)
      const targetY = st.start + (st.end - st.start) * targetProgress

      const lenis = getLenis()
      if (lenis && typeof lenis.scrollTo === 'function') {
        // The scroll limit is cached. A pin spacer can grow the page
        // without a resize event, and the jump then stops early.
        lenis.resize?.()
        lenis.scrollTo(targetY, {
          duration,
          lock: false,
          force: true,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        })
      } else {
        scrollToY(targetY)
      }
    },
    [getLenis]
  )

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return
    if (reducedMotion) return
    if (!pinRef.current || !trackRef.current) return

    const ctx = gsap.context(() => {
      const track = trackRef.current
      const pin = pinRef.current

      const getScrollDistance = () =>
        Math.max(0, track.scrollWidth - window.innerWidth)

      const tween = gsap.to(track, {
        x: () => -getScrollDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          // Scroll spent per pixel of horizontal travel; see cinemaPacing.
          end: () => `+=${Math.round(getScrollDistance() * STORY_PACE)}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: true,
          fastScrollEnd: true,
          invalidateOnRefresh: true,
          // The Ceremony below is lazy-loaded and can create its pin first.
          // Any refreshPriority makes GSAP refresh in page order, highest
          // priority first, so the Ceremony's start always includes this
          // pin's scroll length. Without it, when the Ceremony won the
          // load race, it never pinned and its dots jumped to the wrong place.
          refreshPriority: 1,
          onUpdate: (self) => {
            const raw = self.progress * (TOTAL - 1)
            const next = Math.min(TOTAL - 1, Math.round(raw))
            setActiveIndex((prev) => (prev === next ? prev : next))
            // More than 12px off a chapter: the reel's reserved rail column
            // (1.5rem of air) no longer lines up with the rail.
            const off = Math.abs(raw - Math.round(raw)) * window.innerWidth > 12
            setBetween((prev) => (prev === off ? prev : off))
          },
        },
      })

      scrollTriggerRef.current = tween.scrollTrigger

      // Once background images finish loading, GSAP needs to recompute
      // the pin spacer + horizontal distance so the section ends exactly
      // when the last chapter finishes panning (no stuck-transform bug).
      const imgs = Array.from(track.querySelectorAll('img'))
      let pending = imgs.length
      if (pending === 0) {
        ScrollTrigger.refresh()
      } else {
        const onImgSettled = () => {
          pending -= 1
          if (pending <= 0) ScrollTrigger.refresh()
        }
        imgs.forEach((img) => {
          if (img.complete) {
            onImgSettled()
          } else {
            img.addEventListener('load', onImgSettled, { once: true })
            img.addEventListener('error', onImgSettled, { once: true })
          }
        })
      }

      // One refresh after a resize settles, shared with the Ceremony.
      return refreshAfterResize()
    }, sectionRef)

    return () => {
      ctx.revert()
    }
  }, [reducedMotion])

  useEffect(() => {
    onActive?.(activeIndex)
  }, [activeIndex, onActive])

  useEffect(() => {
    if (restoreTo == null) return
    let cancelled = false
    let frame = 0
    const jump = () => {
      if (cancelled) return
      const root = document.documentElement
      const previous = root.style.scrollBehavior
      const release = () => {
        root.style.scrollBehavior = previous
      }
      if (restoreTo.after != null) {
        // The reader was past the story: keep them the same distance past
        // it, once the pin spacer has given the section its full height.
        if (!reducedMotion && !scrollTriggerRef.current) {
          frame = requestAnimationFrame(jump)
          return
        }
        const section = sectionRef.current
        if (!section) return
        const top = window.scrollY + section.getBoundingClientRect().bottom + restoreTo.after
        root.style.scrollBehavior = 'auto'
        const lenis = getLenis()
        if (lenis && typeof lenis.scrollTo === 'function') {
          lenis.resize?.()
          lenis.scrollTo(top, { duration: 0, lock: false, force: true })
        } else {
          window.scrollTo({ top, behavior: 'auto' })
        }
        release()
        return
      }
      if (reducedMotion) {
        const node = sectionRef.current?.querySelector(
          `[data-restore-chapter="${restoreTo.index}"]`
        )
        if (!node) return
        root.style.scrollBehavior = 'auto'
        node.scrollIntoView({ block: 'start' })
        release()
        return
      }
      const st = scrollTriggerRef.current
      if (!st) {
        frame = requestAnimationFrame(jump)
        return
      }
      const clamped = Math.max(0, Math.min(TOTAL - 1, restoreTo.index))
      const targetProgress = TOTAL <= 1 ? 0 : clamped / (TOTAL - 1)
      const targetY = st.start + (st.end - st.start) * targetProgress
      root.style.scrollBehavior = 'auto'
      const lenis = getLenis()
      if (lenis && typeof lenis.scrollTo === 'function') {
        lenis.resize?.()
        lenis.scrollTo(targetY, { duration: 0, lock: false, force: true })
      } else {
        window.scrollTo({ top: targetY, behavior: 'auto' })
      }
      release()
    }
    frame = requestAnimationFrame(jump)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [restoreTo, reducedMotion, getLenis])

  const jumpTo = useCallback(
    (i) => animateToChapter(i, JUMP_DURATION_S),
    [animateToChapter]
  )

  if (reducedMotion) {
    return (
      <section
        id="story"
        ref={sectionRef}
        aria-label="Our story, chapter by chapter"
        className="relative bg-luxury-black text-cream"
      >
        <div className="flex flex-col">
          {storyChapters.map((chapter, i) => {
            return (
              <div key={chapter.id} data-restore-chapter={i} className="min-h-svh relative">
                {renderReel({ chapter, active: true, index: i, mobile: false })}
              </div>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <section
      id="story"
      ref={sectionRef}
      aria-label="Our story, chapter by chapter"
      className="relative bg-luxury-black text-cream"
    >
      <div
        ref={pinRef}
        className="h-svh relative w-full overflow-hidden"
      >
        <div
          ref={trackRef}
          className="flex h-full"
          style={{ width: `${TOTAL * 100}vw` }}
        >
          {storyChapters.map((chapter, i) => {
            const active = i === activeIndex
            return (
              <div key={chapter.id} className="h-full w-screen shrink-0">
                {renderReel({ chapter, active, index: i, mobile: false })}
              </div>
            )
          })}
        </div>

        <ChapterDock
          chapters={storyChapters}
          activeIndex={activeIndex}
          onJump={jumpTo}
          progress={progress}
          between={between}
        />

        <div
          aria-hidden
          className="pointer-events-none absolute bottom-5 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-2 text-[10px] uppercase tracking-[0.35em] text-cream/50 md:flex"
        >
          <span>Scroll</span>
          <span className="relative block h-[1px] w-16 overflow-hidden bg-white/15">
            <span
              className="absolute inset-y-0 left-0 block w-1/3 bg-saffron"
              style={{ animation: 'shimmer 2.4s var(--ease-out-luxury) infinite' }}
            />
          </span>
          <span className="tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(TOTAL).padStart(2, '0')}
          </span>
        </div>
      </div>

      <div aria-hidden className="h-[10vh] bg-luxury-black" />
    </section>
  )
}
