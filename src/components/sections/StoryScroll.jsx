import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { storyChapters } from '@/data/story'
import { MobileStory } from './story/MobileStory'
import { ReelFounding } from './story/reels/ReelFounding'
import { ReelGrowth } from './story/reels/ReelGrowth'
import { ReelAddanki } from './story/reels/ReelAddanki'
import { ReelCraft } from './story/reels/ReelCraft'
import { ReelToday } from './story/reels/ReelToday'
import { ReelTomorrow } from './story/reels/ReelTomorrow'
import { STORY_CINEMA_QUERY, useIsMobile } from '@/hooks/useMediaQuery'

if (typeof window !== 'undefined' && window.matchMedia(STORY_CINEMA_QUERY).matches) {
  void import('./story/StoryDesktop')
  void import('@/providers/desktopScroll')
}

function profileReel(Component, name) {
  function Profiled(props) {
    if (typeof window !== 'undefined' && window.__PROFILE_REELS) {
      const bag = (window.__reelRenders = window.__reelRenders || {})
      bag[name] = (bag[name] || 0) + 1
    }
    return <Component {...props} />
  }
  return memo(Profiled)
}

const reelByTone = {
  founding: profileReel(ReelFounding, 'founding'),
  growth: profileReel(ReelGrowth, 'growth'),
  addanki: profileReel(ReelAddanki, 'addanki'),
  craft: profileReel(ReelCraft, 'craft'),
  today: profileReel(ReelToday, 'today'),
  tomorrow: profileReel(ReelTomorrow, 'tomorrow'),
}

const TOTAL = storyChapters.length

function renderReel({ chapter, active, index, mobile }) {
  const Reel = reelByTone[chapter.tone] ?? reelByTone.founding
  return (
    <Reel chapter={chapter} active={active} index={index} total={TOTAL} mobile={mobile} />
  )
}

const StoryDesktop = lazy(() =>
  import('./story/StoryDesktop').then((m) => ({ default: m.StoryDesktop }))
)

/**
 * StoryScroll - thin dispatcher.
 *
 * Desktop mounts the horizontal-pinned cinema. Mobile mounts a vertical
 * stack that uses the browser's own scroll. The cinema module, and the
 * GSAP it owns, is imported only when the cinema query matches, so a
 * phone visit does not download it.
 */
export function StoryScroll() {
  const isMobile = useIsMobile()
  const chapterRef = useRef(0)
  const [restoreTo, setRestoreTo] = useState(null)
  const skipRestore = useRef(true)
  const remember = useCallback((index) => {
    chapterRef.current = index
  }, [])

  // Where the reader is, taken while the outgoing layout is still mounted.
  // The cinema and the vertical stack have very different heights (8190px
  // against 4396px at 1440 wide), so after the swap the same scroll offset
  // can sit below the new story, in The Ceremony, and the incoming story
  // has already reported chapter 1. Both must be read before React swaps
  // the trees. React commits the swap inside the media query `change`
  // listener, so this reads on `resize`, which the browser dispatches
  // before it evaluates media queries (window resize, zoom, rotation).
  // A reader already past the story keeps their distance past its end, so
  // the longer layout cannot pull them back into it.
  const placeRef = useRef(null)
  useEffect(() => {
    const take = () => {
      const story = document.getElementById('story')
      const rect = story?.getBoundingClientRect()
      placeRef.current = {
        index: chapterRef.current,
        onScreen: !!rect && rect.top < window.innerHeight && rect.bottom > 0,
        after: rect && rect.bottom <= 0 ? -rect.bottom : null,
      }
    }
    window.addEventListener('resize', take, { capture: true, passive: true })
    return () => window.removeEventListener('resize', take, { capture: true })
  }, [])

  useEffect(() => {
    if (skipRestore.current) {
      skipRestore.current = false
      return
    }
    const place = placeRef.current
    placeRef.current = null
    if (place) {
      if (place.onScreen) setRestoreTo({ index: place.index, at: performance.now() })
      else if (place.after != null) setRestoreTo({ after: place.after, at: performance.now() })
      return
    }
    const story = document.getElementById('story')
    if (!story) return
    const rect = story.getBoundingClientRect()
    const onScreen = rect.top < window.innerHeight && rect.bottom > 0
    if (!onScreen) return
    setRestoreTo({ index: chapterRef.current, at: performance.now() })
  }, [isMobile])

  if (isMobile) {
    return <StoryMobile restoreTo={restoreTo} onActive={remember} />
  }

  return (
    <Suspense fallback={<CinemaPending />}>
      <StoryDesktop restoreTo={restoreTo} onActive={remember} renderReel={renderReel} />
    </Suspense>
  )
}

function CinemaPending() {
  const first = storyChapters[0]
  return (
    <section
      data-story-loading=""
      aria-label="Our story, chapter by chapter"
      className="relative min-h-svh bg-luxury-black px-6 py-24 text-cream"
    >
      <div className="mx-auto max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-saffron">
          {first.chapter}
        </p>
        <h2 className="mt-4 text-4xl font-extrabold tracking-tight">{first.title}</h2>
        <p className="mt-4 text-lg leading-relaxed text-cream/75">{first.body}</p>
      </div>
    </section>
  )
}

function StoryMobile({ restoreTo, onActive }) {
  return (
    <MobileStory
      chapters={storyChapters}
      restoreTo={restoreTo}
      onActive={onActive}
      renderReel={renderReel}
    />
  )
}
