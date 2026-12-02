import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { storyChapters } from '@/data/story'
import { ChapterDock } from './story/ChapterDock'
import { MobileStory } from './story/MobileStory'
import { ReelFounding } from './story/reels/ReelFounding'
import { ReelGrowth } from './story/reels/ReelGrowth'
import { ReelAddanki } from './story/reels/ReelAddanki'
import { ReelCraft } from './story/reels/ReelCraft'
import { ReelToday } from './story/reels/ReelToday'
import { ReelTomorrow } from './story/reels/ReelTomorrow'
import { prefersReducedMotion } from '@/lib/utils'
import { useLenis } from '@/providers/SmoothScroll'
import { useIsMobile } from '@/hooks/useMediaQuery'

gsap.registerPlugin(ScrollTrigger)

const reelByTone = {
  founding: ReelFounding,
  growth: ReelGrowth,
  addanki: ReelAddanki,
  craft: ReelCraft,
  today: ReelToday,
  tomorrow: ReelTomorrow,
}

const TOTAL = storyChapters.length

// Dock clicks glide to a chapter. Free scrolling is never locked to this.
const JUMP_DURATION_S = 0.7

/**
 * StoryScroll - thin dispatcher.
 *
 * Desktop mounts the horizontal-pinned cinema (heavy GSAP DOM
 * manipulation); mobile mounts a completely different vertical stack
 * that relies on native scroll-snap. Keeping them as two independent
 * components (rather than branching inside one) guarantees React fully
 * unmounts one before mounting the other - without this, the desktop
 * variant's GSAP pin-spacer wrapper survives across the branch swap
 * and React throws `NotFoundError: Failed to execute 'removeChild'`.
 */
export function StoryScroll() {
  const isMobile = useIsMobile()
  return isMobile ? <StoryMobile /> : <StoryDesktop />
}

/**
 * StoryMobile - thin adapter that wires storyChapters into MobileStory
 * with the per-chapter reel picker. Lives here so it stays paired with
 * `reelByTone` (which is only defined in this file).
 */
function StoryMobile() {
  return (
    <MobileStory
      chapters={storyChapters}
      renderReel={({ chapter, active, index, mobile }) => {
        const Reel = reelByTone[chapter.tone] ?? ReelFounding
        return (
          <Reel
            chapter={chapter}
            active={active}
            index={index}
            total={TOTAL}
            mobile={mobile}
          />
        )
      }}
    />
  )
}

function StoryDesktop() {
  const sectionRef = useRef(null)
  const pinRef = useRef(null)
  const trackRef = useRef(null)
  const scrollTriggerRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)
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
        lenis.scrollTo(targetY, {
          duration,
          lock: false,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        })
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' })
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
          end: () => `+=${getScrollDistance()}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: true,
          fastScrollEnd: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const raw = self.progress * (TOTAL - 1)
            const next = Math.min(TOTAL - 1, Math.round(raw))
            setActiveIndex((prev) => (prev === next ? prev : next))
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

      const onResize = () => ScrollTrigger.refresh()
      window.addEventListener('resize', onResize)
      return () => window.removeEventListener('resize', onResize)
    }, sectionRef)

    return () => {
      ctx.revert()
    }
  }, [reducedMotion])

  const jumpTo = useCallback(
    (i) => animateToChapter(i, JUMP_DURATION_S),
    [animateToChapter]
  )

  if (reducedMotion) {
    return (
      <section
        id="story"
        aria-label="Our story, chapter by chapter"
        className="relative bg-luxury-black text-cream"
      >
        <div className="flex flex-col">
          {storyChapters.map((chapter, i) => {
            const Reel = reelByTone[chapter.tone] ?? ReelFounding
            return (
              <div key={chapter.id} className="min-h-svh relative">
                <Reel chapter={chapter} active index={i} total={TOTAL} />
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
            const Reel = reelByTone[chapter.tone] ?? ReelFounding
            const active = i === activeIndex
            return (
              <Reel
                key={chapter.id}
                chapter={chapter}
                active={active}
                index={i}
                total={TOTAL}
              />
            )
          })}
        </div>

        <ChapterDock
          chapters={storyChapters}
          activeIndex={activeIndex}
          onJump={jumpTo}
          progress={progress}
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
