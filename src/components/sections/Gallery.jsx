import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { galleryImages } from '@/data/gallery'
import { remoteImage } from '@/lib/remoteImage'
import { useLenis } from '@/providers/lenisContext'
import { cn } from '@/lib/utils'

/**
 * The gallery (R7). A fixed, curated mosaic: every cell is filled at every
 * breakpoint (see .gallery-grid in index.css). Each frame says whether it
 * is a photograph of the restaurant or an illustration of a dish, and
 * opens in an accessible lightbox (Esc, arrow keys, focus kept inside,
 * focus returned to the frame on close).
 */
const KIND_LABEL = { restaurant: 'Ismail Biryani', illustration: 'Illustration', ai: 'AI-generated illustration' }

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
          subtitle="Our dining room, takeaway counter and kitchen, beside the dishes we cook. Frames marked Illustration show the dish, not a plate from our kitchen; frames marked AI-generated are artistic interpretations, not photographs."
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
          <span className={cn('gallery-kind', img.kind === 'restaurant' && 'is-house', img.kind === 'ai' && 'is-ai')}>
            {KIND_LABEL[img.kind]}
          </span>
          <span className="text-[0.8rem] font-semibold leading-snug tracking-tight text-cream md:text-[0.95rem]">
            {img.caption}
          </span>
        </figcaption>
        <button
          ref={buttonRef}
          type="button"
          onClick={onOpen}
          className="gallery-open"
          aria-label={`View larger: ${img.caption}`}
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
      aria-label={`${img.caption}, image ${index + 1} of ${count}`}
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
          <span className={cn('gallery-kind', img.kind === 'restaurant' && 'is-house', img.kind === 'ai' && 'is-ai')}>
            {KIND_LABEL[img.kind]}
          </span>
          <span className="font-semibold text-cream">{img.caption}</span>
          <span className="tabular-nums text-cream/45">{index + 1} / {count}</span>
        </figcaption>
      </figure>
      <button ref={closeRef} type="button" onClick={onClose} className="gallery-lb-btn right-4 top-4" aria-label="Close">
        <X size={20} />
      </button>
      <button type="button" onClick={() => go(-1)} className="gallery-lb-btn gallery-lb-prev" aria-label="Previous photograph">
        <ChevronLeft size={22} />
      </button>
      <button type="button" onClick={() => go(1)} className="gallery-lb-btn gallery-lb-next" aria-label="Next photograph">
        <ChevronRight size={22} />
      </button>
    </div>,
    document.body
  )
}
