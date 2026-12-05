import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * One scroll animation for the page. A newer call cancels the previous
 * one. A wheel, touch, or key cancels it and leaves the scroll where
 * the reader moved it. Reduced motion jumps immediately.
 *
 * While the desktop cinema owns scrolling, SmoothScroll registers
 * itself here so a chapter jump does not also run this animation.
 */
let activeScroll = null
let scrollOwner = null

export function setScrollOwner(fn) {
  activeScroll?.cancel()
  scrollOwner = fn
}

export function scrollToY(targetY) {
  activeScroll?.cancel()
  if (scrollOwner) {
    scrollOwner(targetY)
    return
  }
  const top = Math.max(0, Math.round(targetY))
  const start = window.scrollY
  const delta = top - start
  const reduced = prefersReducedMotion()
  const duration = reduced || Math.abs(delta) < 2
    ? 0
    : Math.min(680, Math.max(280, Math.abs(delta) * 0.45))

  if (duration === 0) {
    window.scrollTo(0, top)
    activeScroll = null
    return
  }

  let frame = 0
  const cancel = () => {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    window.removeEventListener('wheel', cancel)
    window.removeEventListener('touchstart', cancel)
    window.removeEventListener('keydown', cancel)
    if (activeScroll?.cancel === cancel) activeScroll = null
  }
  const t0 = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - t0) / duration)
    const eased = 1 - (1 - t) ** 3
    window.scrollTo(0, start + delta * eased)
    if (t < 1) frame = requestAnimationFrame(step)
    else cancel()
  }
  window.addEventListener('wheel', cancel, { passive: true })
  window.addEventListener('touchstart', cancel, { passive: true })
  window.addEventListener('keydown', cancel)
  activeScroll = { cancel }
  frame = requestAnimationFrame(step)
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function lerp(start, end, alpha) {
  return start * (1 - alpha) + end * alpha
}

export function formatPhone(raw) {
  return raw.replace(/(\d{5})(\d{5})/, '$1 $2')
}
