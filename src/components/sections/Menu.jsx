import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { menuCategories, menuItems } from '@/data/menu'
import { remoteImage } from '@/lib/remoteImage'
import { cn } from '@/lib/utils'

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

export function Menu() {
  const [active, setActive] = useState(menuCategories[0].id)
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
    </section>
  )
}

function CategoryNav({ active, onSelect }) {
  const railRef = useRef(null)
  // Keep the selected chip visible inside the rail only. scrollIntoView
  // would also scroll the page, which is the jump this replaces.
  useEffect(() => {
    const rail = railRef.current
    const chip = rail?.querySelector('[aria-pressed="true"]')
    if (!rail || !chip || rail.scrollWidth <= rail.clientWidth) return
    const left = chip.offsetLeft - (rail.clientWidth - chip.offsetWidth) / 2
    rail.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [active])

  return (
    <nav aria-label="Menu categories" className="menu-cats mt-8 lg:mt-10">
      <div ref={railRef} className="menu-cats-rail no-scrollbar">
        {menuCategories.map((cat, i) => {
          const on = cat.id === active
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(cat.id)}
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
      A selection from the table menu. The full menu is at the restaurant.
      Photographs illustrate each dish; not every one was taken in our kitchen.
    </p>
  )
}
