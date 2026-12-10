import { useEffect, useRef } from 'react'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { motion, useScroll, useTransform } from 'framer-motion'
import { MapPin } from 'lucide-react'
import { SpiceParticles } from '@/components/effects/SpiceParticles'
import { Steam } from '@/components/effects/Steam'
import { OpenNowCard } from '@/components/sections/hero/OpenNowCard'
import { OPTICAL_GLASS } from '@/config/glass'
import { branchPic, branchSrcSet, founderAvatar, proprietorPic } from '@/assets/images'
import branchAmbient from '@/assets/images/opt/branch-960.webp'

export function Hero() {
  const ref = useRef(null)
  const compact = useIsMobile()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })

  // Follow the scroll directly. A spring kept repainting the blurred
  // photograph after the user had already stopped.
  const yFar = useTransform(scrollYProgress, [0, 1], ['0%', '-18%'])
  const scaleHero = useTransform(scrollYProgress, [0, 1], [1, 1.14])
  const textOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])
  const textY = useTransform(scrollYProgress, [0, 1], [0, 120])

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      ([entry]) => {
        node.toggleAttribute('data-effects-paused', !entry.isIntersecting)
      },
      { rootMargin: '80px' }
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  return (
    <section
      ref={ref}
      aria-label="Ismail Biryani - the art of authentic Hyderabadi Dum"
      className="min-h-hero relative isolate overflow-hidden bg-luxury-black text-cream"
    >
      {/* Soft extension of the same photograph. It fills whatever the
          storefront photo does not, so a taller or wider screen never
          has to crop the picture. The existing parallax stays on this
          layer, where a little movement cannot clip the sharp photo. */}
      <motion.div
        style={{ y: yFar, scale: scaleHero }}
        className="hero-ambient absolute -inset-[12%]"
        aria-hidden
      >
        <img
          src={branchAmbient}
          alt=""
          width={960}
          height={540}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover blur-2xl brightness-[0.42] contrast-[1.04] saturate-[1.08]"
        />
      </motion.div>

      {/* The storefront itself, shown whole and centered at every size. */}
      <div className="absolute inset-0" aria-hidden>
        <img
          src={branchPic}
          srcSet={branchSrcSet}
          sizes="(max-aspect-ratio: 16/9) 100vw, 120vh"
          alt=""
          width={1672}
          height={941}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="hero-storefront h-full w-full object-contain object-center"
          style={{
            filter: 'brightness(0.52) saturate(1.08) contrast(1.04)',
          }}
        />
      </div>

      {/* Warm color grade */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background: `
            radial-gradient(80% 60% at 18% 40%, rgba(155,17,30,0.16) 0%, transparent 60%),
            radial-gradient(70% 60% at 82% 30%, rgba(229,154,46,0.14) 0%, transparent 55%),
            linear-gradient(180deg, rgba(9,4,2,0.55) 0%, rgba(9,4,2,0.20) 30%, rgba(9,4,2,0.85) 92%)
          `,
        }}
      />
      {/* Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(120% 100% at 50% 50%, transparent 40%, rgba(0,0,0,0.7) 100%)',
        }}
      />
      {/* Left-to-center gradient for text legibility */}
      <div
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-luxury-black/70 via-luxury-black/25 to-transparent"
        aria-hidden
      />

      {/* Subtle steam near lower center */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3">
        <Steam count={compact ? 2 : 3} className="opacity-40" />
      </div>

      {/* Few floating spice grains */}
      <SpiceParticles count={compact ? 4 : 12} />

      {/* Grain */}
      <div className="pointer-events-none absolute inset-0 noise opacity-40" aria-hidden />

      {/* Content grid. The scroll fade is applied to the text column and to
          each business card separately, not to this grid: an opacity
          animation here would make the grid the cards' backdrop root and
          their glass blur would see none of the hero image. */}
      <motion.div
        style={{ y: textY }}
        className="min-h-hero container-luxury relative z-10 grid grid-cols-1 items-center gap-10 pb-16 pt-24 sm:pt-28 md:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)] md:gap-14 md:pb-32 md:pt-40 lg:pb-[clamp(5rem,12vh,8rem)] lg:pt-[calc(var(--header-h)+clamp(2rem,6vh,4.5rem))]"
      >
        {/* LEFT - invitation */}
        <div className="max-w-3xl">
          {/* The scroll fade is applied to each child of this column, never
              to a wrapper: a faded wrapper becomes the location chip's
              backdrop root, and its glass then sees none of the photograph
              while the text fades (LG1 finding). The chip fades itself. */}
          {/* Location chip */}
          <motion.div
            style={{ '--enter-delay': '0.1s', opacity: textOpacity }}
            className={
              OPTICAL_GLASS
                ? 'glass-chip enter-rise mb-8 inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-[10px] uppercase tracking-[0.32em]'
                : 'enter-rise mb-8 inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-[10px] uppercase tracking-[0.32em] backdrop-blur-md'
            }
          >
            <span className="relative flex h-1.5 w-1.5" aria-hidden>
              <span className="absolute inset-0 rounded-full bg-saffron opacity-60 motion-safe:animate-ping" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-saffron" />
            </span>
            <MapPin size={11} className="text-cream/60" />
            <span>Ismail Biryani · Addanki · India</span>
          </motion.div>

          {/* Kinetic headline */}
          <motion.h1
            className="hero-title text-cream text-balance"
            style={{
              opacity: textOpacity,
              lineHeight: 0.98,
              letterSpacing: '-0.04em',
              fontWeight: 800,
              fontFamily: 'var(--font-display, "Playfair Display", serif)',
            }}
          >
            <KineticWord text="Addanki's" delay={0.15} />{' '}
            <KineticWord text="favourite" delay={0.27} />{' '}
            {/* The space keeps "favourite biryani" two words in the text
                (search engines and screen readers join adjacent spans). */}
            <span className="mt-1 block overflow-hidden pb-[0.08em]">
              <span
                className="enter-word gradient-text-fire"
                style={{ '--enter-delay': '0.4s' }}
              >
                biryani.
              </span>
            </span>
          </motion.h1>

          {/* Sub-line */}
          <motion.p
            style={{ '--enter-delay': '0.6s', opacity: textOpacity }}
            className="hero-legible enter-rise mt-8 flex max-w-xl items-center gap-4 font-serif text-[1.35rem] italic leading-snug text-cream/85 md:text-[1.6rem]"
          >
            <span aria-hidden className="h-px w-10 shrink-0 bg-linear-to-r from-saffron to-gold/30" />
            Twenty years of Hyderabadi dum, one plate at a time.
          </motion.p>

          {/* Family credential strip, in the space the hero actions used */}
          <motion.div
            style={{ '--enter-delay': '0.72s', opacity: textOpacity }}
            className="hero-legible enter-rise mt-10 border-t border-white/10 pt-6 md:pt-8"
          >
            <div className="mb-4 text-[10px] uppercase tracking-[0.32em] text-cream/65 md:mb-5">
              A family kitchen · Two generations
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:gap-6">
              <FamilyBadge
                avatar={proprietorPic}
                name="Syed Vaseem Akram"
                role="Proprietor · Addanki"
                alt="AI-generated portrait of Syed Vaseem Akram"
              />
              <FamilyBadge
                avatar={founderAvatar}
                name="Syed Ismail Basha"
                role="Founder · Ongole, 2005"
                alt="AI-generated illustration of the early Hotel Ismail shopfront"
                sepia
              />
            </div>
          </motion.div>

          {/* MOBILE - Compact live status card. Slots into the left column on
              phones (right column is hidden below md) so the most critical
              business info - open / closed, hours, Call / WhatsApp /
              Directions - is visible without hunting. */}
          <div className="enter-rise mt-8 md:hidden" style={{ '--enter-delay': '0.45s' }}>
            <OpenNowCard variant="compact" fade={textOpacity} />
          </div>
        </div>

        {/* RIGHT - Full OpenNowCard on desktop only */}
        <div className="enter-rise hidden justify-self-end md:block" style={{ '--enter-delay': '0.5s' }}>
          <OpenNowCard fade={textOpacity} />
        </div>
      </motion.div>

      {/* Scroll cue (desktop only - mobile has the compact status card in
          this space so the cue would just add noise) */}
      <motion.div
        style={{ opacity: textOpacity }}
        className="hero-scroll-cue pointer-events-none absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-3 text-[10px] uppercase tracking-[0.32em] text-cream/50 md:flex"
        aria-hidden
      >
        <span>Scroll</span>
        <span className="relative block h-10 w-[1px] overflow-hidden bg-white/10">
          <span className="absolute inset-x-0 top-0 block h-1/3 animate-[float-slow_2.6s_ease-in-out_infinite] bg-saffron" />
        </span>
      </motion.div>

      {/* Bottom fade into next section */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-40 bg-linear-to-b from-transparent to-luxury-black"
      />

      <div className="sr-only">
        <a href="#story">Skip hero and start the story</a>
      </div>
    </section>
  )
}

// Each word rises inside its own clip. CSS, so the headline starts
// with the first style pass instead of waiting for the JS bundle's
// animation loop, and it can never be left stuck below the clip.
function KineticWord({ text, delay = 0, accent = false }) {
  return (
    <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
      <span
        className={accent ? 'enter-word gradient-text-fire' : 'enter-word'}
        style={{ '--enter-delay': `${delay}s` }}
      >
        {text}
      </span>
    </span>
  )
}

function FamilyBadge({ avatar, name, role, alt, sepia = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-1 ring-saffron/40 ring-offset-2 ring-offset-luxury-black">
        <img
          src={avatar}
          alt={alt ?? name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          style={sepia ? { filter: 'sepia(0.55) saturate(0.9) contrast(1.05)' } : undefined}
        />
      </div>
      <div className="leading-tight">
        <div className="text-[15px] font-bold text-cream">{name}</div>
        <div className="mt-0.5 text-[10px] uppercase tracking-[0.28em] text-cream/55">
          {role}
        </div>
      </div>
    </div>
  )
}
