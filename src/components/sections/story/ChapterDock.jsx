import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * Chapter navigation for the Story section.
 *
 * Two independent surfaces:
 *
 *  1. Desktop dock - vertical rail on the right edge of the pinned
 *     horizontal cinema. Shows all chapters, highlights the active
 *     one, hover reveals the label. Fixed position inside the pinned
 *     container.
 *
 *  2. Mobile dock - thumb-reachable bottom bar (fixed to viewport).
 *     Each chapter control is 44px tall. Only rendered
 *     when the mobile story is on-screen (controlled by the parent),
 *     using the `variant="mobile-fixed"` prop.
 */
export function ChapterDock({
  chapters,
  activeIndex,
  onJump,
  progress = 0,
  variant = 'desktop',
  visible = true,
  between = false,
}) {
  if (variant === 'mobile-fixed') {
    return (
      <MobileFixedDock
        chapters={chapters}
        activeIndex={activeIndex}
        onJump={onJump}
        progress={progress}
        visible={visible}
      />
    )
  }

  return (
    <>
      {/* Desktop dock - vertical stack, hugs the right edge tightly */}
      {/* Between chapters the rail is reduced to its dots (no panel, no
          labels) so the incoming chapter reads through it. Hover and
          keyboard focus restore the full rail at once; nothing scrolls,
          snaps or takes focus. Styles: [data-rail] in index.css. */}
      <div
        data-rail=""
        data-between={between ? '' : undefined}
        className="pointer-events-none absolute right-2 top-24 bottom-20 z-40 hidden items-center md:flex lg:right-3"
      >
        <div className="rail-panel pointer-events-auto flex flex-col gap-0.5 rounded-3xl border border-white/10 bg-black/40 px-2 py-4 backdrop-blur-xl">
          {chapters.map((c, i) => {
            const active = i === activeIndex
            const label = c.kicker ?? c.title
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onJump(i)}
                className={cn(
                  'rail-btn group flex items-center rounded-full py-2 pl-2 pr-3 text-left transition-colors',
                  active
                    ? 'text-cream'
                    : 'text-cream/60 hover:text-cream/85'
                )}
                aria-current={active ? 'step' : undefined}
                aria-label={`Chapter ${i + 1}: ${c.title}`}
              >
                <span
                  className={cn(
                    'relative grid h-2 shrink-0 place-items-center rounded-full transition-all duration-500',
                    active
                      ? 'w-6 bg-saffron'
                      : 'w-2 bg-cream/25 group-hover:bg-cream/60'
                  )}
                />
                <span
                  className={cn(
                    'rail-label ml-3 block overflow-hidden truncate text-[10px] font-semibold uppercase tracking-[0.22em] transition-all duration-500',
                    active
                      ? 'max-w-[136px] opacity-100'
                      : 'max-w-0 opacity-0 group-hover:max-w-[136px] group-hover:opacity-80'
                  )}
                >
                  <span className="tabular-nums text-saffron/90">
                    {String(i + 1).padStart(2, '0')}
                  </span>{' '}
                  {label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Mobile progress pill - legacy top-anchored version used by the
          horizontal cinema on `md` tablets. On phones (< md) the story
          uses `variant="mobile-fixed"` and this pill isn't rendered. */}
      <div className="pointer-events-none absolute inset-x-0 top-24 z-40 flex justify-center md:hidden">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/10 bg-black/50 px-4 py-2 backdrop-blur-xl">
          <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cream/70 tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(chapters.length).padStart(2, '0')}
          </span>
          <div className="relative h-[3px] w-24 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="absolute inset-y-0 left-0 origin-left rounded-full bg-linear-to-r from-saffron via-gold to-deep-red"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * Mobile Story dock - a thumb-reachable bar fixed to the bottom of the
 * viewport that follows the user while they're inside the Story
 * section. Tap any dot to smooth-scroll to that chapter.
 *
 * Rendered as a portal-friendly `fixed` bar rather than an absolutely
 * positioned child so it stays glued to the viewport as reels snap by.
 */
function MobileFixedDock({ chapters, activeIndex, onJump, progress, visible }) {
  const [pressed, setPressed] = useState(null)
  const armed = useRef(false)
  useEffect(() => {
    if (!armed.current) return
    setPressed(null)
    armed.current = false
  }, [activeIndex])

  // The pill must not rest on top of chapter copy. R2 tucked it while
  // scrolling down on short screens and brought it back after 900ms
  // wherever it stopped, which parked it on captions, cards and stats.
  //
  //  - Scrolling down tucks it (every screen size): the reader is reading.
  //  - Scrolling up shows it: that is the gesture of someone navigating.
  //  - When scrolling stops it returns only if the strip it occupies
  //    holds no story text (measured once at rest, never per frame).
  //  - After a chapter tap it stays for 2.5s so a reader can step
  //    through chapters, then follows the same rule.
  //  - Keyboard focus inside the pill always shows it.
  const navRef = useRef(null)
  const jumpedAt = useRef(0)
  const [tucked, setTucked] = useState(false)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!visible) return
    let last = window.scrollY
    let frame = 0
    let idle = 0
    const covering = () => {
      const pill = navRef.current?.firstElementChild
      const story = navRef.current?.closest('#story')
      if (!pill || !story) return false
      const r = pill.getBoundingClientRect()
      // Undo the tuck offset so the test uses the resting position.
      const m = new DOMMatrixReadOnly(getComputedStyle(navRef.current).transform)
      const top = r.top - m.m42
      const bottom = top + r.height
      const left = r.left
      const right = r.right
      // Text runs of the chapters under the pill. Caption overlays are
      // pointer-events: none, so hit testing would miss them; measure
      // the runs instead. Only reels that reach the pill are walked.
      const range = document.createRange()
      for (const reel of story.querySelectorAll('[data-mobile-reel]')) {
        const box = reel.getBoundingClientRect()
        if (box.bottom < top || box.top > bottom) continue
        const walk = document.createTreeWalker(reel, NodeFilter.SHOW_TEXT)
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim()) continue
          if (n.parentElement.closest('[aria-hidden="true"]')) continue
          range.selectNodeContents(n)
          for (const q of range.getClientRects()) {
            if (q.bottom > top + 2 && q.top < bottom - 2 && q.right > left && q.left < right) {
              return true
            }
          }
        }
      }
      return false
    }
    const settle = () => {
      const hold = jumpedAt.current + 2500 - performance.now()
      if (hold > 0) {
        setTucked(false)
        idle = window.setTimeout(settle, hold)
        return
      }
      setTucked(covering())
    }
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const y = window.scrollY
        const dy = y - last
        last = y
        const navigating = performance.now() - jumpedAt.current < 2500
        if (dy > 6 && !navigating) setTucked(true)
        else if (dy < -6) setTucked(false)
        window.clearTimeout(idle)
        idle = window.setTimeout(settle, 450)
      })
    }
    idle = window.setTimeout(settle, 450)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.cancelAnimationFrame(frame)
      window.clearTimeout(idle)
    }
  }, [visible])
  const shown = visible && (!tucked || focused)

  return (
    <motion.nav
      ref={navRef}
      aria-label="Story chapters"
      data-tucked={visible && !shown ? '' : undefined}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
      }}
      initial={false}
      animate={{
        y: shown ? 0 : 60,
        opacity: shown ? 1 : 0,
        pointerEvents: shown ? 'auto' : 'none',
      }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-x-0 z-[65] flex justify-center"
      style={{
        // Portrait phones set this token above the 76px bottom nav.
        // Landscape phones set it just above the safe area, because
        // the bottom nav is not mounted there.
        bottom:
          'var(--story-dock-bottom, calc(0.5rem + var(--safe-bottom, 0px) + 76px + 0.75rem))',
      }}
    >
      {/* The pill used to be a bare outline over the chapter, so copy and
          photographs read straight through it. A soft dark glass keeps it
          legible as a control. Its pointer events follow `shown`: a hidden
          pill must not keep catching taps meant for the chapter below. */}
      <div
        className={cn(
          'flex h-[var(--story-dock-size,2.75rem)] max-w-[calc(100%-1rem)] items-center gap-1 rounded-full border border-white/15 bg-[rgba(10,7,4,0.78)] px-1.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)]',
          shown ? 'pointer-events-auto' : 'pointer-events-none'
        )}
      >
        {/* Chapter counter */}
        <span className="pl-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream/70 tabular-nums">
          {String(activeIndex + 1).padStart(2, '0')}
          <span className="text-cream/30">
            /{String(chapters.length).padStart(2, '0')}
          </span>
        </span>

        {/* Tap dots */}
        <div className="flex items-center">
          {chapters.map((c, i) => {
            const active = i === activeIndex
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  armed.current = true
                  jumpedAt.current = performance.now()
                  setTucked(false)
                  setPressed(i)
                  onJump(i)
                }}
                data-jump-target={pressed === i && !active ? 'pending' : undefined}
                aria-current={active ? 'step' : undefined}
                aria-label={`Chapter ${i + 1}: ${c.title}`}
                className={cn(
                  'group relative grid h-11 w-7 place-items-center rounded-full transition-colors min-[380px]:w-9 min-[420px]:w-11',
                  active || pressed === i ? 'text-saffron' : 'text-cream/60 active:text-cream',
                  pressed === i && !active && 'ring-2 ring-saffron/80'
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'block rounded-full transition-all duration-500',
                    active
                      ? 'h-1.5 w-4 bg-saffron'
                      : pressed === i
                        ? 'h-1.5 w-3 bg-saffron'
                        : 'h-1.5 w-1.5 bg-cream/50'
                  )}
                />
              </button>
            )
          })}
        </div>

        {/* Live progress bar */}
        <div className="relative mr-1 h-[2px] w-6 shrink-0 overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="absolute inset-y-0 left-0 origin-left rounded-full bg-linear-to-r from-saffron via-gold to-deep-red"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
    </motion.nav>
  )
}
