import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { galleryImages } from '@/data/gallery'
import { remoteImage } from '@/lib/remoteImage'
import { useLenis } from '@/providers/lenisContext'
import { cn } from '@/lib/utils'

// Acceptance: subtle provenance in the caption itself (see data/gallery.js).
const PROVENANCE = { ai: 'recreated', illustration: 'representative' }
const fullCaption = (img) => (PROVENANCE[img.kind] ? `${img.caption}, ${PROVENANCE[img.kind]}` : img.caption)
// On phone tiles the note takes its own line (a wrapped " ·" dangled at a
// line end); from md up, and in the lightbox, it follows the caption inline.
function Provenance({ kind, inline = false }) {
  const note = PROVENANCE[kind]
  if (!note) return null
  return (
    <span className={cn('font-normal text-cream/70', inline ? 'inline' : 'block text-[0.72rem] md:inline md:text-[0.95rem]')}>
      <span className={inline ? undefined : 'hidden md:inline'}> · </span>
      {note}
    </span>
  )
}

/**
 * The gallery (R7). A fixed, curated mosaic: every cell is filled at every
 * breakpoint (see .gallery-grid in index.css). Each frame carries a plain
 * caption of its subject. No source badges (final refinement), but no
 * frame passes as something it is not either: a quiet suffix from `kind`
 * follows the caption ("recreated" for AI-generated scenes, "representative"
 * for dish photographs not taken here), and alt text says the same. Frames
 * open in an accessible
 * lightbox (Esc, arrow keys, focus kept inside, focus returned on close).
 * Provenance stays in data/gallery.js (`kind`).
 */

export function Gallery() {
  const [open, setOpen] = useState(-1)
  const openers = useRef([])
  const close = useCallback(() => {
    setOpen((i) => {
      const el = openers.current[i]
      if (el) requestAnimationFrame(() => el.focus({ preventScroll: true }))
      return -1
    })
  }, [])

  return (
    <section
      id="gallery"
      aria-label="Gallery - the restaurant and its dishes"
      className="section-blend-t blend-t-dark section-py relative overflow-hidden bg-cream dark:bg-luxury-black"
    >
      <div className="container-luxury">
        <SectionHeader
          eyebrow="The Gallery"
          title={
            <>
              Aroma, colour,{' '}
              <span className="gradient-text-fire">ceremony.</span>
            </>
          }
          subtitle="Our dining room, takeaway counter and kitchen, with the Hyderabadi dishes we are known for."
          className="max-w-2xl"
        />

        <ul className="gallery-grid mt-12 md:mt-14">
          {galleryImages.map((img, i) => (
            <GalleryItem
              key={img.id}
              img={img}
              index={i}
              onOpen={() => setOpen(i)}
              buttonRef={(el) => (openers.current[i] = el)}
            />
          ))}
        </ul>
      </div>

      {open >= 0 && (
        <Lightbox index={open} onIndex={setOpen} onClose={close} />
      )}
    </section>
  )
}

function GalleryItem({ img, index, onOpen, buttonRef }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.85, delay: (index % 4) * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className={cn('gallery-tile group', `gallery-${img.area}`)}
    >
      <figure className="relative h-full w-full">
        <img
          {...remoteImage(img.src, {
            srcSet: img.srcSet,
            widths: [480, 800, 1200],
            sizes: '(min-width: 1024px) 40vw, (min-width: 768px) 50vw, 100vw',
          })}
          alt={img.alt}
          width={800}
          height={600}
          loading="lazy"
          decoding="async"
          className="gallery-img"
          style={img.objectPosition ? { objectPosition: img.objectPosition } : undefined}
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/15 to-transparent" />
        <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1.5 px-3.5 pb-3.5 md:px-5 md:pb-5">
          <span className="text-[0.8rem] font-semibold leading-snug tracking-tight text-cream md:text-[0.95rem]">
            {img.caption}
            <Provenance kind={img.kind} />
          </span>
        </figcaption>
        <button
          ref={buttonRef}
          type="button"
          onClick={onOpen}
          className="gallery-open"
          aria-label={`View larger: ${fullCaption(img)}`}
        >
          <span aria-hidden className="gallery-open-icon">
            <Maximize2 size={15} />
          </span>
        </button>
      </figure>
    </motion.li>
  )
}

function Lightbox({ index, onIndex, onClose }) {
  const img = galleryImages[index]
  const count = galleryImages.length
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const touch = useRef(null)
  const getLenis = useLenis()
  const go = useCallback((d) => onIndex((i) => (i + d + count) % count), [onIndex, count])

  // Hold the page still while the dialog is open, then restore it.
  useEffect(() => {
    const lenis = getLenis()
    const wasRunning = lenis && !lenis.isStopped
    if (wasRunning) lenis.stop()
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      root.style.overflow = prev
      if (wasRunning) lenis.start()
    }
  }, [getLenis])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
    else if (e.key === 'Tab') {
      const f = [...dialogRef.current.querySelectorAll('button')]
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
  }

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${fullCaption(img)}, image ${index + 1} of ${count}`}
      className="gallery-lightbox"
      onKeyDown={onKeyDown}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      onTouchStart={(e) => { touch.current = e.touches[0]?.clientX ?? null }}
      onTouchEnd={(e) => {
        const x0 = touch.current, x1 = e.changedTouches[0]?.clientX
        touch.current = null
        if (x0 != null && x1 != null && Math.abs(x1 - x0) > 48) go(x1 < x0 ? 1 : -1)
      }}
      data-lenis-prevent
    >
      <figure className="gallery-lightbox-figure">
        <img
          key={img.id}
          {...remoteImage(img.src, { srcSet: img.srcSet, widths: [800, 1200, 1600], sizes: '92vw' })}
          alt={img.alt}
          className="gallery-lightbox-img"
        />
        <figcaption className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-sm text-cream/80">
          <span className="font-semibold text-cream">{img.caption}<Provenance kind={img.kind} inline /></span>
          <span className="tabular-nums text-cream/45">{index + 1} / {count}</span>
        </figcaption>
      </figure>
      <button ref={closeRef} type="button" onClick={onClose} className="glass-control glass-press gallery-lb-btn right-4 top-4" aria-label="Close">
        <X size={20} />
      </button>
      <button type="button" onClick={() => go(-1)} className="glass-control glass-press gallery-lb-btn gallery-lb-prev" aria-label="Previous photograph">
        <ChevronLeft size={22} />
      </button>
      <button type="button" onClick={() => go(1)} className="glass-control glass-press gallery-lb-btn gallery-lb-next" aria-label="Next photograph">
        <ChevronRight size={22} />
      </button>
    </div>,
    document.body
  )
}
