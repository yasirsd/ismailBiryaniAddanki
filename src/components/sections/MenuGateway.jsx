// The homepage menu gateway, "The pot is ready".
//
// One scene that follows the Ceremony: the seal is broken, the pot is ready,
// come and eat. A lamplit table of signature plates (CSS 3D, no WebGL) that
// are set down and fan out as the reader scrolls in, and one clear way on:
// the full menu at /menu/, and the menu book there (/menu/#book).
//
// Motion rules (ismail-cinematic-motion): scroll-linked and reversible, no
// pin and no ScrollTrigger (nothing to reorder against the story pin or the
// Ceremony), transform/opacity only, one read then the writes per frame,
// work only while the scene is near the viewport, a static pose under
// reduced motion. Lenis moves the window itself on the desktop cinema, so
// the same scroll listener follows it there.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { ArrowUpRight, BookOpen } from 'lucide-react'
import { photos, photoUrl, sections } from '@/components/menu-book/sections'
import { cn } from '@/lib/utils'
import './menuGateway.css'

const EXPLORE_HREF = '/menu/'
const BOOK_HREF = '/menu/#book'

const ITEMS = sections.flatMap((s) => s.items)
const DISH_COUNT = ITEMS.reduce((n, it) => n + it.dishes.length, 0)
const itemForPhoto = (photo) => ITEMS.find((it) => it.photo === photo)

// Plates, front to back of the paint order. Poses are in units of the
// stage width (x, y from the stage centre; s = plate diameter), r = turn on
// the table (deg), t = tilt back from the viewer (deg), d = how late the
// plate starts moving (0-1 of the arrival), k = exit drift (depth), z = paint
// order (nearer plates on top).
const PLATES = [
  { photo: 'chicken-dum', three: { x: 0, y: 0.04, s: 0.6, r: -4, t: 50 }, five: { x: 0.01, y: 0.1, s: 0.42, r: -4, t: 52 }, d: 0, k: 0.05, z: 5 },
  { photo: 'mutton-dum', three: { x: -0.29, y: -0.15, s: 0.44, r: -9, t: 55 }, five: { x: -0.23, y: -0.11, s: 0.32, r: -8, t: 56 }, d: 0.1, k: 0.03, z: 3 },
  { photo: 'chicken-65', three: { x: 0.3, y: -0.12, s: 0.42, r: 8, t: 55 }, five: { x: 0.24, y: -0.12, s: 0.31, r: 8, t: 56 }, d: 0.16, k: 0.03, z: 3 },
  { photo: 'paneer-butter-masala', three: null, five: { x: -0.41, y: 0.08, s: 0.25, r: -14, t: 58 }, d: 0.24, k: 0.04, z: 4 },
  { photo: 'butter-naan', three: null, five: { x: 0.41, y: 0.09, s: 0.25, r: 12, t: 58 }, d: 0.28, k: 0.04, z: 4 },
].filter((p) => photos[p.photo] && itemForPhoto(p.photo))

// Dish names without the printed portion, e.g. "Mutton Dum (4 Pcs.) Biryani".
const NAMES = PLATES.map((p) => itemForPhoto(p.photo).name.replace(/\s*\([^)]*\)/g, ''))
const MORE = Math.max(0, DISH_COUNT - NAMES.length)
const FIVE_QUERY = '(min-width: 600px)'

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (v) => v * v * (3 - 2 * v)
const mix = (a, b, e) => a + (b - a) * e

/** The transform of one plate at arrival progress p and exit progress q. */
function plateTransform(plate, pose, p, q) {
  const e = smooth(clamp01((p - plate.d) / (1 - plate.d)))
  const x = mix(pose.x * 0.16, pose.x, e)
  const y = mix(pose.y * 0.3 + 0.2, pose.y, e) - q * plate.k
  const t = mix(72, pose.t, e) - q * 5
  const r = mix(pose.r * 0.25 + (pose.x < 0 ? -7 : 7), pose.r, e)
  const sc = mix(0.84, 1, e)
  // Percentages of the plate's own box: centre it, then place it.
  const tx = ((x / pose.s) * 100 - 50).toFixed(2)
  const ty = ((y / pose.s) * 100 - 50).toFixed(2)
  return `translate3d(${tx}%, ${ty}%, 0) rotateX(${t.toFixed(2)}deg) rotate(${r.toFixed(2)}deg) scale(${sc.toFixed(4)})`
}

function srcSetFor(id) {
  return photos[id].w.map((w) => `${photoUrl(id, w)} ${w}w`).join(', ')
}

function useTableMotion(stageRef) {
  const reduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // Place every plate before the first paint: the settled pose under reduced
  // motion, otherwise the pose for the current scroll position.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined
    const plates = [...stage.querySelectorAll('[data-plate]')]
    const light = stage.querySelector('[data-light]')
    const steam = stage.querySelector('[data-steam]')
    const five = window.matchMedia(FIVE_QUERY)
    let frame = 0
    let live = false

    const layout = () => {
      plates.forEach((el, i) => {
        const pose = five.matches ? PLATES[i].five : PLATES[i].three
        el.style.display = pose ? '' : 'none'
        if (pose) el.style.width = `${pose.s * 100}%`
      })
      // The steam sits over the lead plate's settled place.
      const lead = five.matches ? PLATES[0].five : PLATES[0].three
      if (steam && lead) {
        steam.style.width = `${lead.s * 100}%`
        steam.style.transform = `translate3d(${((lead.x / lead.s) * 100 - 50).toFixed(2)}%, ${((lead.y / lead.s) * 100 - 50).toFixed(2)}%, 0)`
      }
    }

    const draw = (p, q) => {
      plates.forEach((el, i) => {
        const pose = five.matches ? PLATES[i].five : PLATES[i].three
        if (pose) el.style.transform = plateTransform(PLATES[i], pose, p, q)
      })
      if (light) light.style.opacity = (0.3 + 0.7 * smooth(clamp01(p))).toFixed(3)
      if (steam) steam.style.opacity = smooth(clamp01((p - 0.75) / 0.25)).toFixed(3)
    }

    const update = () => {
      frame = 0
      // read
      const r = stage.getBoundingClientRect()
      const vh = window.innerHeight || 1
      const mid = r.top + r.height / 2
      // arrival: stage top at the viewport bottom -> stage centre at 55%
      const p = clamp01((vh - r.top) / (0.45 * vh + r.height / 2))
      // exit drift: stage centre at 55% -> stage bottom at the top
      const q = clamp01((0.55 * vh - mid) / (0.55 * vh + r.height / 2))
      // writes
      draw(p, q)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onLayout = () => {
      layout()
      if (reduced) draw(1, 0)
      else schedule()
    }

    layout()
    if (reduced) {
      draw(1, 0)
      five.addEventListener?.('change', onLayout)
      return () => five.removeEventListener?.('change', onLayout)
    }
    update()

    // Listen to scroll only while the table is near the viewport, and promote
    // the plates to their own layers only then.
    const setLive = (on) => {
      if (on === live) return
      live = on
      stage.toggleAttribute('data-live', on)
      if (on) {
        window.addEventListener('scroll', schedule, { passive: true })
        window.addEventListener('resize', schedule, { passive: true })
        schedule()
      } else {
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', schedule)
        cancelAnimationFrame(frame)
        frame = 0
        update() // leave the pose that matches where the page now is
      }
    }
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), {
            rootMargin: '35% 0px 35% 0px',
          })
    if (io) io.observe(stage)
    else setLive(true)
    five.addEventListener?.('change', onLayout)

    return () => {
      io?.disconnect()
      five.removeEventListener?.('change', onLayout)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [stageRef, reduced])
}

export function MenuGateway() {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  useTableMotion(stageRef)

  // Decorative steam pauses off screen and in a hidden tab (index.css).
  useEffect(() => {
    const node = sectionRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined
    let onScreen = false
    const apply = () => node.toggleAttribute('data-effects-paused', document.hidden || !onScreen)
    apply()
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      apply()
    })
    io.observe(node)
    document.addEventListener('visibilitychange', apply)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', apply)
    }
  }, [])


  return (
    <section
      id="menu"
      ref={sectionRef}
      aria-labelledby="menu-gateway-title"
      className="gw relative bg-luxury-black text-cream"
    >
      <div aria-hidden className="gw-haze" />
      <div className="container-luxury gw-grid">
        <div className="gw-head">
          <div className="eyebrow inline-flex items-center gap-3 text-saffron/90">
            <span className="h-px w-8 bg-current opacity-50" />
            The Menu
          </div>
          <h2 id="menu-gateway-title" className="gw-title mt-5 text-balance">
            Twenty years of recipes, <span className="gradient-text-fire">one table.</span>
          </h2>
          <p className="gw-tag mt-4 font-serif italic text-cream/75">
            The seal is broken and the pot is ready. Come and eat.
          </p>
        </div>

        <div className="gw-stage-wrap">
          <a
            ref={stageRef}
            href={EXPLORE_HREF}
            className="gw-stage"
            aria-label={`Explore the full menu: ${NAMES.join(', ')} and ${MORE} more dishes`}
          >
            <span aria-hidden className="gw-light" data-light="" />
            {PLATES.map((p, i) => (
              <span
                key={p.photo}
                aria-hidden
                data-plate=""
                className={cn('gw-plate', i === 0 && 'is-lead')}
                style={{ zIndex: p.z }}
              >
                <span className="gw-plate-shadow" />
                <span className="gw-plate-rim">
                  <img
                    src={photoUrl(p.photo, 640)}
                    srcSet={srcSetFor(p.photo)}
                    sizes={i === 0 ? '(min-width: 1024px) 26vw, (min-width: 600px) 40vw, 62vw' : '(min-width: 1024px) 18vw, (min-width: 600px) 30vw, 44vw'}
                    alt=""
                    width={640}
                    height={640}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    style={{ objectPosition: photos[p.photo].position }}
                  />
                </span>
              </span>
            ))}
            <span aria-hidden className="gw-steam" data-steam="" data-effect="">
              <i />
              <i />
              <i />
            </span>
          </a>
        </div>

        <div className="gw-body">
          <p className="gw-dishes text-cream/70">
            {NAMES.join(' · ')}
            {MORE > 0 && <span className="text-cream/50"> and {MORE} more</span>}
          </p>
          <div className="gw-actions">
            <a href={EXPLORE_HREF} className="gw-primary glass-rim" data-testid="explore-full-menu">
              Explore the full menu
              <ArrowUpRight size={18} aria-hidden />
            </a>
            <a href={BOOK_HREF} className="gw-secondary glass-btn glass-press" data-testid="open-menu-book">
              <BookOpen size={17} aria-hidden />
              Open the menu book
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
