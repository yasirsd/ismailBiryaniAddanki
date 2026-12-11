import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { MotionConfig } from 'framer-motion'
import { STORY_CINEMA_QUERY, useIsMobile } from '@/hooks/useMediaQuery'
import { useSkipOffscreen } from '@/hooks/useSkipOffscreen'
import { prefersReducedMotion } from '@/lib/utils'
import {
  finishHomeRestore,
  homeLayoutPending,
  homeRestoreTarget,
  pendingHomeRestore,
  saveHomePosition,
} from '@/lib/homeRestore'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { useLenis } from '@/providers/lenisContext'
import { SmoothScroll } from '@/providers/SmoothScroll'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { ScrollProgress } from '@/components/layout/ScrollProgress'
import { FloatingActions } from '@/components/layout/FloatingActions'
import { BottomNav } from '@/components/layout/BottomNav'
import { StructuredData } from '@/components/layout/StructuredData'
import { Hero } from '@/components/sections/Hero'
import { StoryScroll } from '@/components/sections/StoryScroll'
import { testimonials, testimonialsVerified } from '@/data/testimonials'

const Marquee = lazy(() =>
  import('@/components/sections/Marquee').then((m) => ({ default: m.Marquee }))
)
const ChefPromise = lazy(() =>
  import('@/components/sections/ChefPromise').then((m) => ({
    default: m.ChefPromise,
  }))
)
const DumReveal = lazy(() =>
  import('@/components/sections/DumReveal').then((m) => ({
    default: m.DumReveal,
  }))
)
const Menu = lazy(() =>
  import('@/components/sections/Menu').then((m) => ({ default: m.Menu }))
)
const WhyUs = lazy(() =>
  import('@/components/sections/WhyUs').then((m) => ({ default: m.WhyUs }))
)
const Stats = lazy(() =>
  import('@/components/sections/Stats').then((m) => ({ default: m.Stats }))
)
const Gallery = lazy(() =>
  import('@/components/sections/Gallery').then((m) => ({ default: m.Gallery }))
)
// Verified entries come from data/testimonials.js. Until there are any,
// the QA path loads placeholder entries; they are a separate lazy chunk
// that production visitors never request.
const Testimonials = lazy(() =>
  Promise.all([
    import('@/components/sections/Testimonials'),
    testimonialsVerified ? null : import('@/data/testimonials.qa'),
  ]).then(([m, qa]) => ({
    default: () => <m.Testimonials items={qa ? qa.qaTestimonials : testimonials} />,
  }))
)
const FAQ = lazy(() =>
  import('@/components/sections/FAQ').then((m) => ({ default: m.FAQ }))
)
const Contact = lazy(() =>
  import('@/components/sections/Contact').then((m) => ({ default: m.Contact }))
)

function SectionFallback() {
  return <div data-section-pending="" className="h-32 w-full" aria-hidden />
}

function SectionMiss({ label }) {
  return (
    <div role="alert" className="px-6 py-12 text-center text-cream">
      <p className="text-sm text-cream/70">{label} did not finish loading.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-4 rounded-full bg-saffron px-5 py-3 text-sm font-semibold text-luxury-black"
      >
        Reload the page
      </button>
    </div>
  )
}

function OptionalSection({ children, label }) {
  return (
    <ErrorBoundary fallback={label ? <SectionMiss label={label} /> : <SectionFallback />}>
      <Suspense fallback={<SectionFallback />}>{children}</Suspense>
    </ErrorBoundary>
  )
}

function hashId() {
  const id = window.location.hash.slice(1)
  return /^[\w-]+$/.test(id) ? id : ''
}

// Set once the Back/Forward position (lib/homeRestore.js) has been restored
// or given up for the reader's own scrolling; survives StrictMode remounts.
let homeRestoreDone = false
const endHomeRestore = () => {
  if (homeRestoreDone || !pendingHomeRestore) return
  homeRestoreDone = true
  finishHomeRestore()
}

function BelowFold({ children }) {
  const ref = useRef(null)
  const getLenis = useLenis()
  // Back/Forward to a saved position needs the whole page, so the sections
  // mount at once, as they do for a hash link.
  const [show, setShow] = useState(() =>
    typeof window !== 'undefined' &&
    (window.location.hash.length > 1 || (!!pendingHomeRestore && !homeRestoreDone))
  )
  useEffect(() => {
    window.addEventListener('pagehide', saveHomePosition)
    return () => window.removeEventListener('pagehide', saveHomePosition)
  }, [])
  // Phones and tablets: sections far from the screen are not painted. The
  // desktop cinema is left alone; its pins measure the whole page.
  const touchLayout = useIsMobile()
  useSkipOffscreen(ref, ':scope > *', show && touchLayout)
  useEffect(() => {
    if (!show) {
      const open = () => {
        if (window.location.hash.length > 1) setShow(true)
      }
      window.addEventListener('hashchange', open)
      const el = ref.current
      if (!el) return () => window.removeEventListener('hashchange', open)
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) setShow(true)
        },
        // R7: the huge top margin also counts a placeholder the reader has
        // already passed (a jump to the page end, End key, a fling), which
        // the symmetric 800px margin never saw, so those sections stayed
        // unmounted until the reader scrolled back up.
        { rootMargin: '100000px 0px 800px 0px' }
      )
      observer.observe(el)
      return () => {
        observer.disconnect()
        window.removeEventListener('hashchange', open)
      }
    }

    let frame = 0
    let generation = 0
    const stopHash = () => {
      generation += 1
      cancelAnimationFrame(frame)
    }
    const scrollToHash = () => {
      const mine = ++generation
      cancelAnimationFrame(frame)
      const attemptStarted = performance.now()
      let lastDoc = null
      let stable = 0
      let phase = 'settle'
      let corrections = 0
      let scrolledAt = 0
      const tick = () => {
        if (mine !== generation) return
        const id = hashId()
        if (!id) return
        const node = document.getElementById(id)
        const elapsed = performance.now() - attemptStarted
        if (!node) {
          if (elapsed < 4500 && mine === generation) frame = requestAnimationFrame(tick)
          return
        }
        const lenis = getLenis()
        const wantsLenis =
          window.matchMedia(STORY_CINEMA_QUERY).matches &&
          window.matchMedia('(pointer: fine)').matches &&
          !prefersReducedMotion()
        if (wantsLenis && !lenis && elapsed < 2500) {
          frame = requestAnimationFrame(tick)
          return
        }
        const docTop = Math.round(node.getBoundingClientRect().top + window.scrollY)
        const viewTop = node.getBoundingClientRect().top
        const aligned = viewTop > -40 && viewTop < 180
        const go = (immediate) => {
          if (lenis) {
            lenis.scrollTo(node, {
              lock: false,
              force: true,
              immediate: immediate || prefersReducedMotion(),
              duration: immediate || prefersReducedMotion() ? 0 : 0.7,
            })
          } else {
            node.scrollIntoView({ block: 'start' })
          }
          corrections += 1
          scrolledAt = performance.now()
          lastDoc = docTop
        }
        if (phase === 'settle') {
          if (lastDoc != null && Math.abs(docTop - lastDoc) < 2) stable += 1
          else stable = 0
          lastDoc = docTop
          if (stable >= 3 || elapsed > 2500) {
            go(false)
            phase = 'confirm'
          }
        } else if (performance.now() - scrolledAt > 800) {
          if (aligned || corrections >= 3 || elapsed > 4200) return
          if (Math.abs(docTop - lastDoc) > 40 || viewTop > 180) go(true)
        }
        if (elapsed < 4500 && mine === generation) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    // Back/Forward without the back-forward cache: wait until the page is
    // complete (no section or story still loading, Lenis ready on the
    // cinema, target and page height unchanged for three frames), then
    // scroll there once. Only a later layout shift under the restored
    // position is corrected (at most twice).
    const restorePosition = () => {
      const mine = ++generation
      cancelAnimationFrame(frame)
      const started = performance.now()
      let last = ''
      let stable = 0
      let restoredTo = -1
      let restoredAt = 0
      let corrections = 0
      const go = (y) => {
        const lenis = getLenis()
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true, lock: false })
        else window.scrollTo(0, y)
        restoredTo = y
        restoredAt = performance.now()
      }
      const tick = () => {
        if (mine !== generation) return
        const now = performance.now()
        const y = homeRestoreTarget(pendingHomeRestore)
        if (restoredTo < 0) {
          const wantsLenis =
            window.matchMedia(STORY_CINEMA_QUERY).matches &&
            window.matchMedia('(pointer: fine)').matches &&
            !prefersReducedMotion()
          const waiting = homeLayoutPending() || (wantsLenis && !getLenis())
          const key = `${y}:${document.documentElement.scrollHeight}`
          stable = !waiting && key === last ? stable + 1 : 0
          last = key
          if (stable >= 3 || now - started > 4000) go(y)
        } else if (Math.abs(y - restoredTo) > 10 && corrections < 2) {
          corrections += 1
          go(y)
        } else if (now - restoredAt > 800) {
          endHomeRestore()
          return
        }
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    const onUserIntent = (event) => {
      if (event.type === 'wheel' || event.type === 'touchmove') {
        stopHash()
        endHomeRestore()
        return
      }
      const target = event.target
      if (target instanceof Element && target.closest('button[aria-label^="Chapter "]')) {
        stopHash()
        endHomeRestore()
      }
    }
    const onHashChange = () => {
      endHomeRestore()
      scrollToHash()
    }
    if (pendingHomeRestore && !homeRestoreDone) restorePosition()
    else scrollToHash()
    window.addEventListener('hashchange', onHashChange)
    document.addEventListener('click', onUserIntent, true)
    window.addEventListener('wheel', onUserIntent, { capture: true, passive: true })
    window.addEventListener('touchmove', onUserIntent, { capture: true, passive: true })
    return () => {
      stopHash()
      window.removeEventListener('hashchange', onHashChange)
      document.removeEventListener('click', onUserIntent, true)
      window.removeEventListener('wheel', onUserIntent, { capture: true })
      window.removeEventListener('touchmove', onUserIntent, { capture: true })
    }
  }, [show, getLenis])
  return (
    <div ref={ref} data-below-fold="">
      {show ? children : <div className="h-32" aria-hidden />}
    </div>
  )
}

// Unverified testimonials stay hidden (see data/testimonials.js). The
// ?qa=testimonials override exists for the local browser suite only: it is
// honoured on a loopback host (localhost, 127.0.0.1, ::1) and ignored on any
// other host, so the production site and LAN previews never show them.
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])
const showTestimonials =
  testimonialsVerified ||
  (typeof window !== 'undefined' &&
    LOOPBACK.has(window.location.hostname) &&
    new URLSearchParams(window.location.search).get('qa') === 'testimonials')

export default function App() {
  return (
    <ThemeProvider>
      {/* MotionConfig with reducedMotion="user" tells every Framer
          Motion animation across the tree to honour the operating
          system's "reduce motion" preference. This is a single global
          switch instead of a per-component check and covers the
          Navbar drawer, BottomNav slide-in, mobile Story dock,
          Contact success card-swap, testimonial fade-ins, hero
          reveals, and every other <motion.*> element. */}
      <MotionConfig reducedMotion="user">
        <SmoothScroll>
          <StructuredData />

        {/* Skip-to-content link - invisible until keyboard-focused, then
            appears as a chip in the top-left. Meets WCAG 2.4.1 by
            letting keyboard users bypass the fixed navbar. */}
        <a
          href="#main"
          className="skip-link"
        >
          Skip to content
        </a>

        <ScrollProgress />
        <Navbar />

        {/* `#top` anchor target for the BottomNav "Home" button and
            any programmatic scroll-to-top interactions. Rendered as a
            self-closing invisible anchor so it can't affect layout. */}
        <span id="top" aria-hidden className="sr-only" />

        <main id="main" tabIndex={-1} className="relative overflow-clip">
          <Hero />
          <StoryScroll />

          <BelowFold>
          <OptionalSection>
            <Marquee />
          </OptionalSection>
          <OptionalSection>
            <DumReveal />
          </OptionalSection>
          {/* The gateway follows the Ceremony: the seal is broken, the pot
              is ready, come and eat. */}
          <OptionalSection label="The menu">
            <Menu />
          </OptionalSection>
          <OptionalSection>
            <ChefPromise />
          </OptionalSection>
          <OptionalSection>
            <WhyUs />
          </OptionalSection>
          <OptionalSection>
            <Stats />
          </OptionalSection>
          <OptionalSection>
            <Gallery />
          </OptionalSection>
          {showTestimonials ? (
            <OptionalSection>
              <Testimonials />
            </OptionalSection>
          ) : null}
          <OptionalSection>
            <FAQ />
          </OptionalSection>
          <OptionalSection label="The visit section">
            <Contact />
          </OptionalSection>
          </BelowFold>
        </main>

        <Footer />

        {/* Desktop-only floating actions (WhatsApp + back-to-top) -
            mobile uses the persistent BottomNav below instead. */}
        <FloatingActions />

        {/* Mobile-only persistent action bar (Home / Menu / WhatsApp /
            Reserve). Owns primary CTAs; the top hamburger owns
            secondary navigation. */}
        <BottomNav />
        </SmoothScroll>
      </MotionConfig>
    </ThemeProvider>
  )
}
