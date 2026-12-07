import { motion } from 'framer-motion'
import { diningPic, lassiPic, premiumPic } from '@/assets/images'
import { Heart, Users } from 'lucide-react'
import { remoteImage } from '@/lib/remoteImage'
import { reelFlowClass, reelFlowStyle, reveal } from '../reelFlow'
import { ReelShell, ReelCopy } from '../ReelShell'
import { KineticYear } from '../KineticYear'

/**
 * Reel 5 - Today (2026). Magazine-cover layout: left column is a text spread
 * (kinetic 2026 + copy + accent tile); right column is a 5-tile bento
 * collage. Both columns fill the reel top-to-bottom - no empty bands.
 */

const tiles = [
  {
    src: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1400&q=85',
    label: 'Chicken Dum Biryani',
    span: 'col-span-8 row-span-3',
    delay: 0.15,
  },
  {
    src: diningPic,
    label: 'Family table',
    span: 'col-span-4 row-span-2',
    delay: 0.22,
  },
  {
    src: lassiPic,
    objectPosition: '50% 68%',
    label: 'Lassi (Sweet / Salt)',
    span: 'col-span-4 row-span-3',
    delay: 0.32,
  },
  {
    src: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=1200&q=85',
    label: 'Butter Chicken',
    span: 'col-span-4 row-span-2',
    delay: 0.4,
  },
  {
    src: premiumPic,
    objectPosition: '50% 62%',
    label: 'Veg. Biryani',
    span: 'col-span-4 row-span-2',
    delay: 0.48,
  },
]

export function ReelToday({ chapter, active, index, total, mobile = false }) {
  if (mobile) {
    return (
      <MobileReelToday
        chapter={chapter}
        active={active}
        index={index}
        total={total}
      />
    )
  }

  return (
    <ReelShell tone={chapter.tone} index={index} total={total}>
      <div
        className="relative z-10 grid h-full w-full grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-8 lg:gap-10"
        style={{
          paddingTop: 'var(--reel-safe-top)',
          paddingBottom: 'var(--reel-safe-bottom)',
          paddingLeft: 'var(--reel-safe-left)',
          paddingRight: 'var(--reel-safe-right)',
        }}
      >
        {/* LEFT - kinetic year + copy + live stats tile */}
        <div className="relative flex min-h-0 flex-col justify-between gap-4 [@media(min-height:860px)]:gap-6">
          {/* Kinetic 2026 */}
          <div className="shrink-0">
            <KineticYear
              label="2026"
              active={active}
              outlineIndices={[1, 3]}
              fontSize="clamp(3.5rem, min(9vw, 11svh), 8rem)"
              color="var(--reel-ink)"
            />
          </div>

          {/* Copy */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0"
          >
            <ReelCopy
              chapter={chapter.chapter}
              kicker={chapter.kicker}
              title={chapter.title}
              body={chapter.body}
              accent={chapter.accent}
            />
          </motion.div>

          {/* Live stats card fills the remaining space */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-0 flex-1"
          >
            <div className="flex h-full min-h-[100px] flex-col justify-between rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur-md [@media(min-height:860px)]:p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[color:var(--reel-accent)]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-[color:var(--reel-accent)]" />
                    <span className="relative rounded-full bg-[color:var(--reel-accent)]" />
                  </span>
                  On any given evening
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-4 [@media(min-height:860px)]:mt-4">
                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tracking-tight text-[color:var(--reel-ink)] [@media(min-height:860px)]:text-4xl">
                      400+
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[color:var(--reel-ink-muted)]">
                    <Users size={12} className="text-[color:var(--reel-accent)]" />
                    Guests seated
                  </div>
                </div>
                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tracking-tight text-[color:var(--reel-ink)] [@media(min-height:860px)]:text-4xl">
                      92<span className="text-2xl text-[color:var(--reel-accent)]">%</span>
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[color:var(--reel-ink-muted)]">
                    <Heart size={12} className="text-[color:var(--reel-accent)]" />
                    Return within a month
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* RIGHT - bento collage that fills the reel top-to-bottom */}
        <div className="relative grid min-h-0 grid-cols-12 grid-rows-5 gap-3 md:gap-4">
          {tiles.map((t, i) => (
            <motion.figure
              key={t.src}
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={
                active
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 40, scale: 0.96 }
              }
              transition={{
                duration: 0.9,
                delay: t.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`group relative min-h-0 overflow-hidden rounded-[1.3rem] border border-white/10 bg-black/40 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] ${t.span}`}
            >
              <img
                {...remoteImage(t.src, {
                  widths: [480, 800, 1200],
                  sizes: '(min-width: 768px) 28vw, 70vw',
                })}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
                style={{
                  filter: 'var(--reel-img-filter)',
                  objectPosition: t.objectPosition,
                }}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-black/80 via-black/10 to-transparent p-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-cream">
                <span className="tile-caption truncate">{t.label}</span>
                <span className="ml-2 shrink-0 text-[color:var(--reel-accent)]">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
            </motion.figure>
          ))}
        </div>
      </div>
    </ReelShell>
  )
}

/* ------------------------------------------------------------------
 * Mobile composition - Reel 5 (Today, 2026)
 *
 * Vertical: kinetic "2026" → title/body → 2×2 image bento (top-left is
 * the "hero" tile) → live-stats card. The desktop 12×5 grid is scaled
 * down to a clean 2×2 so each image is legible on a portrait phone.
 * ------------------------------------------------------------------ */
function MobileReelToday({ chapter, active, index, total }) {
  const bentoTiles = tiles.slice(0, 4)
  const extraTile = tiles[4]
  return (
    <ReelShell tone={chapter.tone} index={index} total={total} flow>
      <div className={reelFlowClass} style={reelFlowStyle('0.75rem')}>
        {/* Kinetic year */}
        <div className="flex justify-center">
          <KineticYear
            label="2026"
            active={active} cssReveal
            outlineIndices={[1, 3]}
            fontSize="clamp(3rem, 16vw, 5rem)"
            color="var(--reel-ink)"
          />
        </div>

        {/* Copy */}
        <motion.div
          {...reveal(0.12)}
          className="flex flex-col gap-2 text-center"
        >
          {chapter.kicker ? (
            <div className="text-sm font-medium text-[color:var(--reel-ink-muted)]">
              {chapter.kicker}
            </div>
          ) : null}
          <h2
            className="text-xl font-extrabold leading-[1.05] tracking-tight text-balance"
            style={{ color: 'var(--reel-ink)' }}
          >
            {chapter.title}
          </h2>
          {chapter.body ? (
            <p className="mx-auto max-w-md text-[13px] leading-relaxed text-[color:var(--reel-ink-muted)]">
              {chapter.body}
            </p>
          ) : null}
        </motion.div>

        {/* 2×2 bento */}
        <div className="reel-media grid grid-cols-2 gap-2" data-media-grid="">
          {bentoTiles.map((t, ti) => (
            <motion.figure
              key={t.src}
              data-reveal=""
              style={{ '--rv-delay': `${0.06 * ti}s`, '--rv-y': '1.5rem', '--rv-scale': 0.96 }}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-black/40"
            >
              <img
                {...remoteImage(t.src, {
                  widths: [480, 800, 1200],
                  sizes: '(min-width: 768px) 28vw, 70vw',
                })}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  filter: 'var(--reel-img-filter)',
                  objectPosition: t.objectPosition,
                }}
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-black/80 via-black/10 to-transparent p-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-cream">
                <span className="tile-caption truncate">{t.label}</span>
              </div>
            </motion.figure>
          ))}
        </div>

        <motion.figure
          {...reveal(0.08, '1.5rem')}
          className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black/40"
        >
          <img
            {...remoteImage(extraTile.src, {
              widths: [480, 800, 1200],
              sizes: '(min-width: 768px) 28vw, 70vw',
            })}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
            style={{
              filter: 'var(--reel-img-filter)',
              objectPosition: extraTile.objectPosition,
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/10 to-transparent p-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-cream">
            <span className="tile-caption">{extraTile.label}</span>
          </div>
        </motion.figure>

        {/* Live stats - inline row */}
        <motion.div
          {...reveal(0.12)}
          className="rounded-xl border border-white/10 bg-black/40 p-3 backdrop-blur-md"
        >
          <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.28em] text-[color:var(--reel-accent)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-[color:var(--reel-accent)]" />
              <span className="relative rounded-full bg-[color:var(--reel-accent)]" />
            </span>
            On any given evening
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-3">
            <div>
              <span className="text-2xl font-extrabold tracking-tight text-[color:var(--reel-ink)]">
                400+
              </span>
              <div className="flex items-center gap-1 text-[10px] text-[color:var(--reel-ink-muted)]">
                <Users size={10} className="text-[color:var(--reel-accent)]" />
                Guests
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl font-extrabold tracking-tight text-[color:var(--reel-ink)]">
                92
                <span className="text-lg text-[color:var(--reel-accent)]">
                  %
                </span>
              </span>
              <div className="flex items-center justify-end gap-1 text-[10px] text-[color:var(--reel-ink-muted)]">
                <Heart size={10} className="text-[color:var(--reel-accent)]" />
                Return within a month
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </ReelShell>
  )
}
