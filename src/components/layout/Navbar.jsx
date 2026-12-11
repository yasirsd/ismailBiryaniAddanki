import { OPTICAL_GLASS } from '@/config/glass'
import { useEffect, useId, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CalendarDays,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react'
import { Logo } from './Logo'
import { Button } from '@/components/ui/Button'
import { site } from '@/data/site'

// Drawer quick actions: clear glass tiles inside the sheet (optical), or the
// previous frosted panels (classic).
const DRAWER_TILE = OPTICAL_GLASS
  ? 'glass-btn glass-press flex flex-col items-center justify-center gap-1 rounded-2xl border py-4 text-cream [--lg-r:28px]'
  : 'glass-panel glass-press flex flex-col items-center justify-center gap-1 rounded-2xl py-4 text-cream'

// Move focus to a section after an in-page link. The lower sections mount
// on the hash change, so the target may appear a moment after the click.
function focusSectionById(id, tries = 30) {
  const node = id ? document.getElementById(id) : null
  if (!node) {
    if (id && tries > 0) window.setTimeout(() => focusSectionById(id, tries - 1), 100)
    return
  }
  if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1')
  window.requestAnimationFrame(() => node.focus({ preventScroll: true }))
}

const links = [
  { label: 'Story', href: '#story' },
  { label: 'Menu', href: '/menu/' },
  { label: 'Craft', href: '#craft' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Visit', href: '#contact' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef(null)
  const headerRef = useRef(null)
  const drawerId = useId()

  useEffect(() => {
    // Tighten the top inset after the hero. Hysteresis keeps Lenis from
    // flipping the padding while it eases across a single line.
    let frame = 0
    let active = false
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const y = window.scrollY
        const next = active ? y > 12 : y > 72
        if (next === active) return
        active = next
        setScrolled(next)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // Escape and the backdrop return focus to the hamburger. A section
  // link focuses that section instead, so the trigger does not take
  // focus back.
  const closeDrawer = (restoreFocus = true) => {
    setOpen(false)
    if (!restoreFocus) return
    window.requestAnimationFrame(() => {
      triggerRef.current?.focus?.()
    })
  }

  return (
    <>
      <header
        ref={headerRef}
        className="enter-drop fixed inset-x-0 top-0 z-[70] transition-[padding-top] duration-500"
        style={{
          // Respect the iOS status-bar / notch inset so the nav pill isn't
          // clipped under the punch-hole camera on modern devices.
          paddingTop: `calc(env(safe-area-inset-top, 0px) + ${scrolled ? '0.75rem' : '1.5rem'})`,
        }}
      >
        {/* Header surface. Transparent over the hero; once the page
            moves it gives the logo and menu a ground. It covers the
            header's own box and feathers out over its last 0.75rem; it
            never reaches below the header. The R2 scrim extended 2.5rem
            past it and dimmed chapter labels, signage and the kinetic
            years. Content clears it through --header-h instead. It is
            opaque over the row itself: at 86-95% the previous section's
            cream text still read through behind the logo after an anchor
            jump (R4 evidence capture). Final refinement: .glass-nav, a
            warm smoked glass with an amber hairline. Near-opaque on phones
            (no blur over scrolling text); translucent and blurred on
            desktop, where the blur hides anything behind the logo. Only
            its opacity changes between the hero and scrolled states. */}
        <div
          aria-hidden
          className="glass-nav pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500"
          style={{ opacity: scrolled ? 1 : 0 }}
        />
        <div className="container-luxury">
          <div className="flex items-center justify-between bg-transparent px-4 py-[var(--hdr-row-py)] pr-2.5">
            <Logo markClassName="h-[var(--logo-h)]" />

            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 cinema:flex"
            >
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="group relative rounded-full px-4 py-2 text-sm font-medium text-luxury-black/80 transition-colors hover:text-luxury-black active:text-saffron dark:text-cream/80 dark:hover:text-cream"
                >
                  <span>{link.label}</span>
                  <span className="pointer-events-none absolute inset-x-4 -bottom-0.5 h-px origin-left scale-x-0 bg-linear-to-r from-saffron to-gold transition-transform duration-500 group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                asChild
                className="hidden cinema:inline-flex"
              >
                {/* Desktop only (RC corrections): this was a tel: link,
                    which most desktop computers cannot dial. It now opens
                    the enquiry form, which says a table is confirmed only
                    when the restaurant replies. Call, WhatsApp and
                    Directions stay in the hero card and the visit section. */}
                <a
                  href="#reserve"
                  onClick={() => focusSectionById('reserve')}
                >
                  <CalendarDays size={14} />
                  Request a table
                </a>
              </Button>
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="glass-control glass-press grid h-11 w-11 place-items-center rounded-full text-cream cinema:hidden"
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls={drawerId}
                aria-haspopup="dialog"
              >
                {open ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <MobileDrawer
            id={drawerId}
            links={links}
            headerRef={headerRef}
            onClose={() => closeDrawer(false)}
            onDismiss={() => closeDrawer(true)}
          />
        ) : null}
      </AnimatePresence>
    </>
  )
}

/* ------------------------------------------------------------------
 * MobileDrawer - full-viewport nav sheet.
 *
 * Slides in from the top (matches the hamburger position) and fills
 * the entire viewport below the navbar. This gives us room for:
 *   - Large, thumb-reachable navigation typography
 *   - A "quick actions" tile row (Call / WhatsApp / Directions) that
 *     mirrors the BottomNav but with richer context/labels
 *   - The primary "Reserve" CTA in the sticky footer
 *
 * A tinted backdrop below the sheet closes on tap.
 * The sheet respects env(safe-area-inset-bottom) so the sticky footer
 * doesn't sit under the iOS home indicator.
 * ------------------------------------------------------------------ */
function MobileDrawer({ id, links, headerRef, onClose, onDismiss }) {
  const waLink = `https://wa.me/${site.branch.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Hello Ismail Biryani, I would like to place an order.'
  )}`
  const telLink = `tel:${site.branch.phone.replace(/\s/g, '')}`
  const focusSection = (href) => {
    onClose()
    focusSectionById(href.startsWith('#') ? href.slice(1) : '')
  }

  const dialogRef = useRef(null)
  const titleId = `${id}-title`
  const top = useDrawerTop(headerRef)

  /**
   * Focus management + focus trap.
   *
   * On mount: move focus into the drawer (the first focusable link)
   * so keyboard users don't have to Tab through the closed navbar to
   * reach the menu contents.
   *
   * While open: Tab / Shift+Tab cycles focus inside the drawer only.
   * Escape closes.
   *
   * The Navbar's `closeDrawer` handles returning focus to the
   * hamburger trigger, so we don't need to duplicate that here.
   */
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea'
        )
      ).filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0)

    // Initial focus - first focusable inside the sheet.
    const focusables = getFocusable()
    focusables[0]?.focus?.()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onDismiss()
        return
      }
      if (e.key !== 'Tab') return
      const items = getFocusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault()
          last.focus()
        }
      } else {
        if (active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose, onDismiss])

  return (
    <motion.div
      key="mobile-drawer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[60] cinema:hidden"
    >
      <button
        type="button"
        aria-label="Close menu"
        onClick={onDismiss}
        tabIndex={-1}
        className="absolute inset-0 bg-[rgb(6_4_3/0.62)]"
      />

      <motion.aside
        id={id}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -20, opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="glass-modal absolute inset-x-3 top-[calc(env(safe-area-inset-top,0px)+5rem)] flex flex-col overflow-hidden rounded-[2rem] text-cream"
        style={
          top == null
            ? {
                maxHeight:
                  'calc(100svh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 6rem)',
              }
            : {
                top: `max(calc(env(safe-area-inset-top,0px) + 5rem), ${top}px)`,
                maxHeight: `calc(100svh - max(calc(env(safe-area-inset-top,0px) + 5rem), ${top}px) - env(safe-area-inset-bottom,0px) - 1rem)`,
              }
        }
      >
        <h2 id={titleId} className="sr-only">
          Site navigation
        </h2>
        <div className="flex-1 overflow-y-auto px-5 pb-5 pt-6">
          <div className="eyebrow text-saffron">Explore</div>
          <ul className="mt-4 flex flex-col gap-1">
            {links.map((link, i) => (
              <motion.li
                key={link.href}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.05 * i + 0.05, duration: 0.5 }}
              >
                <a
                  href={link.href}
                  onClick={() => focusSection(link.href)}
                  className="group flex items-center justify-between rounded-2xl px-3 py-3 text-2xl font-extrabold tracking-tight text-cream transition-colors hover:bg-white/[0.04] active:bg-[rgb(229_154_46/0.1)]"
                >
                  <span>{link.label}</span>
                  <span aria-hidden className="text-base text-cream/45 transition-colors group-hover:text-saffron group-active:text-saffron">
                    ↗
                  </span>
                </a>
              </motion.li>
            ))}
          </ul>

          <div className="mt-8">
            <div className="eyebrow text-cream/50">Right now</div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <a
                href={telLink}
                onClick={onDismiss}
                className={DRAWER_TILE}
                aria-label={`Call ${site.branch.phoneDisplay}`}
              >
                <Phone size={18} className="text-saffron" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Call
                </span>
              </a>
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                onClick={onDismiss}
                className={DRAWER_TILE}
                aria-label="WhatsApp Ismail Biryani"
              >
                <MessageCircle size={18} className="text-[#25D366]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Chat
                </span>
              </a>
              <a
                href={site.branch.mapLink}
                target="_blank"
                rel="noreferrer"
                onClick={onDismiss}
                className={DRAWER_TILE}
                aria-label="Open in Google Maps"
              >
                <MapPin size={18} className="text-saffron" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Map
                </span>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[color:var(--glass-edge)] bg-black/25 px-5 py-4">
          <Button asChild variant="gold" size="md" className="w-full">
            <a href="#reserve" onClick={() => focusSection('#reserve')}>
              <CalendarDays size={14} /> Reserve a table
            </a>
          </Button>
        </div>
      </motion.aside>
    </motion.div>
  )
}

/* The sheet starts below what the header actually shows (the logo with
 * its subtitle and the menu button), never under it: the header sits above
 * the sheet, and from 640px its taller logo reached past the former fixed
 * 5rem top (LG3 review, 768px). Measured, not hardcoded, so the scrolled
 * and resting header, rotation and enlarged text all fit. The 5rem top
 * stays as the minimum and as the fallback before the first measurement. */
function useDrawerTop(headerRef) {
  const [top, setTop] = useState(null)
  useEffect(() => {
    const header = headerRef?.current
    if (!header) return
    const measure = () => {
      const row = header.querySelector('.container-luxury > div')
      if (!row) return
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      // Relative to the header box, so the header's entrance transform
      // (enter-drop) cannot shorten the result; the header is fixed at top 0.
      const origin = header.getBoundingClientRect().top
      let bottom = 0
      for (const el of row.children) {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) bottom = Math.max(bottom, r.bottom - origin)
      }
      if (!bottom) return
      const next = Math.round(bottom + 0.5 * rem)
      setTop((prev) => (prev === next ? prev : next))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(header)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [headerRef])
  return top
}
