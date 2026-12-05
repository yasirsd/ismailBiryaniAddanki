import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { storyChapters } from '@/data/story'
import { MobileStory } from './story/MobileStory'
import { ReelFounding } from './story/reels/ReelFounding'
import { ReelGrowth } from './story/reels/ReelGrowth'
import { ReelAddanki } from './story/reels/ReelAddanki'
import { ReelCraft } from './story/reels/ReelCraft'
import { ReelToday } from './story/reels/ReelToday'
import { ReelTomorrow } from './story/reels/ReelTomorrow'
import { useIsMobile } from '@/hooks/useMediaQuery'

const CINEMA_QUERY = '(min-width: 768px) and (min-height: 700px)'
if (typeof window !== 'undefined' && window.matchMedia(CINEMA_QUERY).matches) {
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

  useEffect(() => {
    if (skipRestore.current) {
      skipRestore.current = false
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
