import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { menuCategories, menuItems } from '@/data/menu'
import { useLenis } from '@/providers/lenisContext'
import { remoteImage } from '@/lib/remoteImage'
import { cn } from '@/lib/utils'
import { OPTICAL_GLASS } from '@/config/glass'

/**
 * The menu (R7 redesign).
 *
 * One editorial composition instead of a chip row over a sparse card grid:
 * - Desktop: a sticky category index (number, name, dish count) beside the
 *   dishes of the selected category. The biryani specials open with one
 *   wide feature plate. Every photograph is 4:3.
 * - Phone and tablet: a swipeable category rail that keeps the selected
 *   category in view inside the rail (the page never jumps), and compact
 *   dish rows so a whole category fits in about one screen.
 * Category buttons keep `aria-pressed` and the `Filter to <name>` label.
 * Data is the verified table-menu list: no prices, ratings or labels.
 */
const counts = Object.fromEntries(
  menuCategories.map((c) => [c.id, menuItems.filter((m) => m.category === c.id).length])
)
const EASE = [0.16, 1, 0.3, 1]

// The menu book: its engine, styles and photographs are a separate chunk,
// requested on intent (hover, focus, touch) or on click, never with the page.
const loadBook = () => import('@/components/menu-book/MenuBook')
const MenuBook = lazy(loadBook)

export function Menu() {
  const [active, setActive] = useState(menuCategories[0].id)
  const book = useMenuBook()
  const dishes = useMemo(() => menuItems.filter((m) => m.category === active), [active])
  const meta = menuCategories.find((c) => c.id === active)
  const index = menuCategories.findIndex((c) => c.id === active)

  return (
    <section
      id="menu"
      aria-label="The menu - Ismail Biryani signature offerings"
      className="menu-section section-py relative overflow-hidden bg-luxury-black text-cream"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-48 top-24 h-[28rem] w-[28rem] rounded-full bg-saffron/[0.07] blur-[140px]" />
        <div className="absolute -right-32 bottom-0 h-[24rem] w-[24rem] rounded-full bg-deep-red/[0.09] blur-[140px]" />
      </div>

      <div className="container-luxury relative">
        <div className="menu-layout">
          {/* Introduction and category index */}
          <div className="menu-aside">
            <div className="eyebrow inline-flex items-center gap-3 text-saffron/90">
              <span className="h-px w-8 bg-current opacity-50" />
              The Menu
            </div>
            <h2 className="display-3 mt-5 max-w-[16ch] text-balance">
              From the Addanki <span className="gradient-text-fire">table.</span>
            </h2>
            <p className="mt-5 max-w-[42ch] text-[0.97rem] leading-relaxed text-cream/65">
              Biryani, curries, breads and rice, as they appear on our table
              menu. Choose a chapter of the menu.
            </p>

            <BookEntry book={book} />

            <CategoryNav active={active} onSelect={setActive} />

            <div className="menu-aside-foot mt-10 hidden lg:block">
              <MenuNote />
              <Button asChild variant="primary" size="md" className="mt-6">
                <a href="#contact">
                  Reserve a table
                  <ArrowUpRight size={16} />
                </a>
              </Button>
            </div>
          </div>

          {/* Selected category */}
          <div className="menu-stage" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.38, ease: EASE }}
              >
                <header className="flex items-end justify-between gap-6 border-b border-white/10 pb-5">
                  <div>
                    <div className="eyebrow text-cream/65">
                      {String(index + 1).padStart(2, '0')} · {meta?.tagline}
                    </div>
                    <p className="menu-cat-title mt-2 font-serif italic text-cream">
                      {meta?.name}
                    </p>
                  </div>
                  <div className="eyebrow shrink-0 text-cream/65">
                    {dishes.length} {dishes.length === 1 ? 'dish' : 'dishes'}
                  </div>
                </header>

                <ul
                  className={cn('menu-dishes mt-6', active === 'biryani' && 'is-featured')}
                  data-count={dishes.length}
                >
                  {dishes.map((dish, i) => (
                    <li key={dish.id} className={cn('menu-dish', i === 0 && active === 'biryani' && 'is-lead')}>
                      <DishImage dish={dish} lead={(i === 0 && active === 'biryani') || dishes.length === 1} />
                      <div className="menu-dish-copy">
                        <h3 className="text-[1.05rem] font-semibold leading-snug tracking-tight text-cream md:text-lg">
                          {dish.name}
                        </h3>
                        <p className="mt-1.5 text-[0.9rem] leading-relaxed text-cream/60">
                          {dish.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>

            <div className="mt-10 lg:hidden">
              <MenuNote />
              <Button asChild variant="primary" size="md" className="mt-6">
                <a href="#contact">
                  Reserve a table
                  <ArrowUpRight size={16} />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
      {book.open && <BookLayer book={book} />}
    </section>
  )
}

function useMenuBook() {
  const [open, setOpen] = useState(null)
  const openerRef = useRef(null)
  const atRef = useRef({ y: 0, restoration: 'auto' })
  const getLenis = useLenis()
  const show = useCallback((view, opener) => {
    openerRef.current = opener || null
    // The browser's own history restoration (scroll to the URL's #fragment,
    // focus reset) must not run when Back leaves the book's entry.
    atRef.current = { y: window.scrollY, restoration: history.scrollRestoration }
    history.scrollRestoration = 'manual'
    performance.clearMarks('mb-click')
    performance.mark('mb-click')
    setOpen({ view, n: Date.now() })
  }, [])
  // Put the page back exactly where the visitor left it, focus on the opener.
  const settle = useCallback(() => {
    const { y, restoration } = atRef.current
    if (Math.abs(window.scrollY - y) > 1) {
      const lenis = getLenis()
      if (lenis && !lenis.isStopped) lenis.scrollTo(y, { immediate: true, force: true, lock: false })
      else window.scrollTo({ top: y, left: 0, behavior: 'instant' })
    }
    const opener = openerRef.current
    if (opener?.isConnected && document.activeElement !== opener) opener.focus({ preventScroll: true })
    history.scrollRestoration = restoration
  }, [getLenis])
  // fromPop: the visitor pressed Back, which already left the book's entry
  const close = useCallback((fromPop) => {
    flushSync(() => setOpen(null))
    const root = document.documentElement
    openerRef.current?.focus({ preventScroll: true })
    if (!fromPop && history.state?.menuBook) {
      // Leave the book's history entry; the page itself does not move.
      root.setAttribute('data-menu-book', 'closing')
      const done = () => {
        clearTimeout(t)
        removeEventListener('popstate', done)
        if (root.getAttribute('data-menu-book') === 'closing') root.removeAttribute('data-menu-book')
        requestAnimationFrame(settle)
      }
      const t = setTimeout(done, 1000)
      addEventListener('popstate', done)
      history.back()
    } else {
      requestAnimationFrame(settle)
    }
  }, [settle])
  return { open, show, close }
}

function BookEntry({ book }) {
  return (
    <div className="menu-book-entry mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
      <Button
        type="button"
        variant="gold"
        size="md"
        className="min-h-11"
        onClick={(e) => book.show('book', e.currentTarget)}
        onPointerEnter={loadBook}
        onFocus={loadBook}
        onTouchStart={loadBook}
        aria-haspopup="dialog"
        data-testid="open-menu-book"
      >
        <BookOpen size={17} aria-hidden />
        Open the menu book
      </Button>
      <button
        type="button"
        className="inline-flex min-h-11 items-center text-sm font-medium text-cream/70 underline decoration-cream/25 underline-offset-4 transition-colors hover:text-cream"
        onClick={(e) => book.show('list', e.currentTarget)}
        onFocus={loadBook}
        aria-haspopup="dialog"
        data-testid="open-menu-list"
      >
        View as a list
      </button>
    </div>
  )
}

const LAYER = {
  position: 'fixed', inset: 0, zIndex: 210, display: 'grid', placeItems: 'center',
  background: 'radial-gradient(120% 80% at 50% 45%, #2a1d13 0%, #160f0a 55%, #0a0705 100%)',
  color: '#e8d9bd', fontSize: 16,
}

function BookLayer({ book }) {
  return createPortal(
    <BookBoundary onClose={() => book.close(false)}>
      <Suspense fallback={<div style={LAYER} role="status">Opening the menu…</div>}>
        <MenuBook key={book.open.n} initialView={book.open.view} onClose={book.close} />
      </Suspense>
    </BookBoundary>,
    document.body
  )
}

// The book's chunk failed to load (offline, a deploy in between): say so and
// let the visitor close; the quick menu on the page keeps working.
class BookBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() {}
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div style={LAYER} role="alertdialog" aria-modal="true" aria-label="Menu book unavailable" data-testid="menu-book-failed">
        <div style={{ display: 'grid', gap: 16, justifyItems: 'center', padding: 24, textAlign: 'center' }}>
          <p style={{ margin: 0 }}>The menu book could not open. The menu on this page is still available.</p>
          <button
            type="button"
            autoFocus
            onClick={this.props.onClose}
            style={{ minHeight: 44, padding: '0 22px', borderRadius: 999, border: '1px solid rgb(255 244 226 / 0.3)', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
      </div>
    )
  }
}

function CategoryNav({ active, onSelect }) {
  const railRef = useRef(null)
  // Keep the selected chip visible inside the rail only. scrollIntoView
  // would also scroll the page, which is the jump this replaces. The
  // rail moves only when the chip is not already clear of the faded
  // edges, and never further than its own scroll range.
  useEffect(() => {
    const rail = railRef.current
    const chip = rail?.querySelector('[aria-pressed="true"]')
    if (!rail || !chip) return
    revealChip(rail, chip)
  }, [active])

  return (
    <nav aria-label="Menu categories" className="menu-cats mt-8 lg:mt-10">
      <div ref={railRef} className="menu-cats-rail no-scrollbar">
        {OPTICAL_GLASS && <SelectionCapsule railRef={railRef} active={active} />}
        {menuCategories.map((cat, i) => {
          const on = cat.id === active
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(cat.id)}
              onFocus={(e) => {
                // Keyboard: bring a focused chip out from under the edge fade.
                if (e.currentTarget.matches(':focus-visible')) revealChip(railRef.current, e.currentTarget)
              }}
              aria-pressed={on}
              aria-label={`Filter to ${cat.name}`}
              className={cn('menu-cat', on && 'is-active')}
            >
              <span className="menu-cat-num" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="menu-cat-name">{cat.name}</span>
              <span className="menu-cat-count" aria-hidden>
                {counts[cat.id]}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

// Optical glass selection capsule for the phone and tablet rail: one
// decorative element that glides to the selected chip (a CSS transition on
// translate and width, started only when the selection changes). It is
// placed again when the rail resizes, without animating. The desktop index
// hides it (CSS) and keeps its accent bar.
function SelectionCapsule({ railRef, active }) {
  const capRef = useRef(null)
  // Glides to a new selection; the first placement does not animate.
  useEffect(() => {
    placeCapsule(railRef.current, capRef.current, capRef.current?.hasAttribute('data-ready'))
  }, [railRef, active])
  // A resize (rotation, font load, breakpoint) moves it without a glide.
  // One observer for the life of the rail; its initial notification is
  // skipped so it never cancels a glide in progress.
  useEffect(() => {
    const rail = railRef.current
    if (!rail || typeof ResizeObserver === 'undefined') return
    let first = true
    const ro = new ResizeObserver(() => {
      if (first) { first = false; return }
      placeCapsule(rail, capRef.current, false)
    })
    ro.observe(rail)
    return () => ro.disconnect()
  }, [railRef])
  return <span ref={capRef} aria-hidden="true" className="glass-capsule" />
}

function placeCapsule(rail, cap, animate) {
  if (!rail || !cap) return
  const chip = rail.querySelector('[aria-pressed="true"]')
  if (!chip) return
  if (!animate) cap.style.transition = 'none'
  cap.style.setProperty('--cap-x', `${chip.offsetLeft}px`)
  cap.style.setProperty('--cap-y', `${chip.offsetTop}px`)
  cap.style.setProperty('--cap-w', `${chip.offsetWidth}px`)
  cap.style.setProperty('--cap-h', `${chip.offsetHeight}px`)
  if (!animate) {
    void cap.offsetWidth
    cap.style.transition = ''
  }
  cap.setAttribute('data-ready', '')
}

// Scrolls the category rail (only the rail) so a chip sits clear of the
// faded edges. Does nothing when the chip is already clear, when the rail
// does not scroll (the desktop index), or when the move would be tiny.
function revealChip(rail, chip) {
  if (!rail || !chip || rail.scrollWidth <= rail.clientWidth + 1) return
  const fade = 40 // matches the rail's edge mask, about 2.5rem
  const view0 = rail.scrollLeft + fade
  const view1 = rail.scrollLeft + rail.clientWidth - fade
  const c0 = chip.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft
  const c1 = c0 + chip.offsetWidth
  if (c0 >= view0 && c1 <= view1) return
  const max = rail.scrollWidth - rail.clientWidth
  const left = Math.min(max, Math.max(0, c0 - (rail.clientWidth - chip.offsetWidth) / 2))
  if (Math.abs(left - rail.scrollLeft) < 2) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  rail.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' })
}

function DishImage({ dish, lead }) {
  const [loaded, setLoaded] = useState(false)
  const third =
    typeof dish.image === 'string' &&
    (dish.image.includes('images.unsplash.com') || dish.image.includes('upload.wikimedia.org'))
  return (
    <div className={cn('menu-dish-media', loaded && 'is-loaded')}>
      <img
        {...remoteImage(dish.image, {
          srcSet: dish.srcSet,
          widths: [480, 800, 1200],
          sizes: lead
            ? '(min-width: 1024px) 60vw, 92vw'
            : '(min-width: 1024px) 30vw, (min-width: 640px) 30vw, 128px',
        })}
        alt={third || dish.srcSet ? `Photograph illustrating ${dish.name}` : dish.name}
        width={800}
        height={600}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        style={dish.objectPosition ? { objectPosition: dish.objectPosition } : undefined}
      />
    </div>
  )
}

function MenuNote() {
  return (
    <p className="max-w-[40ch] text-sm leading-relaxed text-cream/50">
      A selection from the table menu; photographs are representative. The full menu is at the restaurant.
    </p>
  )
}
