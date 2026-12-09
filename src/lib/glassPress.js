// Optical glass press light: records where a .glass-press surface was touched
// so its press highlight (::after in optical-glass.css) starts at the finger
// or pointer. One passive listener; it runs only on pointerdown, never per frame.
export function installGlassPress() {
  if (typeof document === 'undefined') return () => {}
  const onDown = (e) => {
    const el = e.target instanceof Element ? e.target.closest('.glass-press') : null
    if (!el) return
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    el.style.setProperty('--lg-px', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    el.style.setProperty('--lg-py', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }
  document.addEventListener('pointerdown', onDown, { passive: true, capture: true })
  return () => document.removeEventListener('pointerdown', onDown, { capture: true })
}
