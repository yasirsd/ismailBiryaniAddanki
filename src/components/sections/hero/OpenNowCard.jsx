import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, MapPin, MessageCircle, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import { site } from '@/data/site'
import { OPTICAL_GLASS } from '@/config/glass'

const IST = 'Asia/Kolkata'
// Hours come from site.branch (single source; see data/site.js).
const OPENS = site.branch.opensLabel
const CLOSES = site.branch.closesLabel
const toHour = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h + m / 60 }
const OPEN_AT = toHour(site.branch.opens)
const CLOSE_AT = toHour(site.branch.closes)

function istHour(now) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: IST,
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(now)
  const hour = Number(parts.find((part) => part.type === 'hour').value)
  const minute = Number(parts.find((part) => part.type === 'minute').value)
  return hour + minute / 60
}

function computeStatus(now) {
  const hour = istHour(now)
  if (hour >= OPEN_AT && hour < CLOSE_AT) return { state: 'open', closeAt: CLOSES }
  if (hour < OPEN_AT) return { state: 'preopen', openAt: OPENS }
  return { state: 'closed', tomorrowOpen: OPENS }
}

const STATE_COLOR = {
  open: 'bg-emerald-400',
  preopen: 'bg-amber-400',
  closed: 'bg-cream/40',
}

/**
 * Live restaurant status card used in the Hero.
 *
 * `variant="full"` (default) - desktop composition with big time, hours
 * detail rows, and stacked CTAs. Sits in the hero's right column.
 *
 * `variant="compact"` - mobile composition: horizontal status pill, tight
 * hours row, and a 3-icon action strip (Call · WhatsApp · Directions).
 * Designed to sit at the bottom of the hero on phones so the most
 * important business info (are they open, how to reach them, where they
 * are) is always visible without hiding behind desktop-only chrome.
 */
// `fade` (optional motion value) is the hero's scroll fade. It is applied to
// the card itself, never to an ancestor: an ancestor with an opacity
// animation becomes the card's backdrop root, and the glass blur then sees
// nothing of the hero image behind it (measured: blur had no effect).
export function OpenNowCard({ className, variant = 'full', fade }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const status = useMemo(() => computeStatus(now), [now])
  const dayLabel = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    timeZone: IST,
  })
  const dateLabel = now.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: IST,
  })
  const timeLabel = now.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST,
  })
  const todayRange = site.branch.hours[0].time

  const waNumber = site.branch.whatsapp.replace(/\D/g, '')
  const waMessage = encodeURIComponent(
    `Hello Ismail Biryani, I would like to make a reservation.`
  )
  const waLink = `https://wa.me/${waNumber}?text=${waMessage}`
  const telLink = `tel:${site.branch.phone.replace(/\s/g, '')}`

  const statusLabel =
    status.state === 'open'
      ? `Open · until ${status.closeAt}`
      : status.state === 'preopen'
        ? `Opens at ${status.openAt}`
        : `Closed · opens ${status.tomorrowOpen}`

  if (variant === 'compact') {
    return (
      <CompactStatus
        className={className}
        fade={fade}
        status={status}
        statusLabel={statusLabel}
        todayRange={todayRange}
        timeLabel={timeLabel}
        waLink={waLink}
        telLink={telLink}
      />
    )
  }

  return (
    <motion.aside
      aria-label="Restaurant open status and contact"
      // The CSS entrance (enter-rise) runs on the wrapper in Hero, so this
      // element's opacity belongs to the scroll fade alone.
      style={{ rotate: '-0.6deg', opacity: fade }}
      className={cn(
        'glass-card relative w-full max-w-[420px] overflow-hidden rounded-[28px] p-7 md:p-8',
        className
      )}
    >
      <span
        aria-hidden
        className="lg-hairline pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-saffron/60 to-transparent"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-saffron/10 blur-3xl"
      />

      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5" aria-hidden>
            <span
              className={cn(
                'absolute inset-0 rounded-full opacity-70 motion-safe:animate-ping',
                STATE_COLOR[status.state]
              )}
            />
            <span
              className={cn(
                'relative h-2.5 w-2.5 rounded-full',
                STATE_COLOR[status.state]
              )}
            />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.32em] text-cream">
            {statusLabel}
          </span>
        </div>
        <span className="text-[10px] uppercase tracking-[0.28em] text-cream/65">
        </span>
      </header>

      <div className="mt-6">
        <div className="text-[10px] uppercase tracking-[0.32em] text-cream/65">
          {dayLabel} · {dateLabel}
        </div>
        <div
          className="mt-2 font-serif text-cream"
          style={{
            fontSize: 'clamp(2.25rem, 3.6vw, 2.9rem)',
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          {timeLabel}
        </div>
      </div>

      <div className="my-6 h-px bg-linear-to-r from-transparent via-white/12 to-transparent" />

      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.32em] text-cream/65">
            Everyday
          </div>
          <div className="mt-1.5 text-sm font-semibold text-cream">
            {todayRange}
          </div>
        </div>
        <a
          href="#contact"
          className="text-[10px] font-semibold uppercase tracking-[0.28em] text-saffron/85 transition-colors hover:text-saffron"
        >
          Full hours ↗
        </a>
      </div>

      <div className="my-6 h-px bg-linear-to-r from-transparent via-white/12 to-transparent" />

      <ul className="space-y-4 text-sm">
        <li>
          <a
            href={telLink}
            className="group flex items-center gap-3 text-cream/85 transition-colors hover:text-cream"
          >
            <IconChip>
              <Phone size={13} />
            </IconChip>
            <span className="font-semibold tracking-wide">
              {site.branch.phoneDisplay}
            </span>
            <ArrowUpRight
              size={13}
              className="ml-auto text-cream/30 transition-all group-hover:translate-x-0.5 group-hover:text-saffron"
            />
          </a>
        </li>
        <li>
          <a
            href={site.branch.mapLink}
            target="_blank"
            rel="noreferrer"
            className="group flex items-start gap-3 text-cream/85 transition-colors hover:text-cream"
          >
            <IconChip>
              <MapPin size={13} />
            </IconChip>
            <span className="min-w-0 pt-0.5 text-[13px] leading-snug">
              {site.branch.address}
            </span>
            <ArrowUpRight
              size={13}
              className="ml-auto mt-1 text-cream/30 transition-all group-hover:translate-x-0.5 group-hover:text-saffron"
            />
          </a>
        </li>
      </ul>

      <div className="mt-7 flex flex-col gap-3">
        <a
          href={site.branch.mapLink}
          target="_blank"
          rel="noreferrer"
          className={cn(
            'group inline-flex items-center justify-between rounded-full bg-linear-to-r from-saffron via-gold to-saffron px-5 py-3 text-[11px] font-bold uppercase tracking-[0.28em] text-luxury-black shadow-[0_18px_50px_-20px_rgba(212,175,55,0.7)]',
            OPTICAL_GLASS ? 'glass-rim glass-press' : 'transition-transform hover:-translate-y-0.5'
          )}
        >
          Get directions
          <ArrowUpRight
            size={14}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </a>
        <a
          href={waLink}
          target="_blank"
          rel="noreferrer"
          className={
            OPTICAL_GLASS
              ? 'glass-btn glass-press inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-cream/90 hover:text-cream'
              : 'inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-cream/85 transition-colors hover:border-saffron/50 hover:text-cream'
          }
        >
          <MessageCircle size={13} />
          Chat on WhatsApp
        </a>
      </div>
    </motion.aside>
  )
}

// Compact card actions. Optical glass: clear champagne tiles inside the card
// (no second blur), Directions keeps its saffron emphasis under a glass rim.
const TILE = OPTICAL_GLASS
  ? 'glass-btn glass-press flex flex-col items-center justify-center gap-1.5 rounded-2xl border py-3 text-cream/90 hover:text-cream [--lg-r:28px]'
  : 'flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] py-3 text-cream/85 transition-colors hover:border-saffron/50 hover:text-cream active:bg-white/[0.06]'
const TILE_ACCENT = OPTICAL_GLASS
  ? 'glass-rim glass-press flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-saffron/40 bg-saffron/10 py-3 text-saffron hover:bg-saffron/15 [--lg-r:28px] [--lg-rim-o:.6] [--lg-press-a:.08]'
  : 'flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-saffron/40 bg-saffron/10 py-3 text-saffron transition-colors hover:bg-saffron/15 active:bg-saffron/20'

function IconChip({ children }) {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-saffron">
      {children}
    </span>
  )
}

/* -----------------------------------------------------------------
 * CompactStatus - mobile hero card.
 * Single row of essential info (status + time), a tight hours line,
 * and a 3-icon action strip. Designed to sit at the bottom of the
 * hero on phones so the most important info is always visible.
 * ----------------------------------------------------------------- */
function CompactStatus({
  className,
  fade,
  status,
  statusLabel,
  todayRange,
  timeLabel,
  waLink,
  telLink,
}) {
  return (
    <motion.aside
      aria-label="Restaurant open status and contact"
      style={{ opacity: fade }}
      className={cn(
        'glass-card relative w-full overflow-hidden rounded-3xl p-5',
        className
      )}
    >
      <span
        aria-hidden
        className="lg-hairline pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-saffron/60 to-transparent"
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden>
            <span
              className={cn(
                'absolute inset-0 rounded-full opacity-70 motion-safe:animate-ping',
                STATE_COLOR[status.state]
              )}
            />
            <span
              className={cn(
                'relative h-2 w-2 rounded-full',
                STATE_COLOR[status.state]
              )}
            />
          </span>
          <span className="truncate text-[11px] font-semibold uppercase tracking-[0.28em] text-cream">
            {statusLabel}
          </span>
        </div>
        <span className="shrink-0 font-serif text-lg text-cream tabular-nums">
          {timeLabel}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/8 pt-3 text-[11px]">
        <span className="uppercase tracking-[0.24em] text-cream/65">Everyday</span>
        <span className="font-semibold text-cream/85 tabular-nums">
          {todayRange}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <a
          href={telLink}
          aria-label="Call the restaurant"
          className={TILE}
        >
          <Phone size={16} className="text-saffron" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em]">
            Call
          </span>
        </a>
        <a
          href={waLink}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className={TILE}
        >
          <MessageCircle size={16} className="text-saffron" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em]">
            WhatsApp
          </span>
        </a>
        <a
          href={site.branch.mapLink}
          target="_blank"
          rel="noreferrer"
          aria-label="Get directions"
          className={TILE_ACCENT}
        >
          <MapPin size={16} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em]">
            Directions
          </span>
        </a>
      </div>
    </motion.aside>
  )
}
