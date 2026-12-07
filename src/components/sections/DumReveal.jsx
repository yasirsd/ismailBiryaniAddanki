import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { dumStages } from '@/data/story'
import { Steam } from '@/components/effects/Steam'
import { usePauseOffscreen } from '@/hooks/usePauseOffscreen'
import { useIsMobile } from '@/hooks/useMediaQuery'
import { remoteImage } from '@/lib/remoteImage'

const DumRevealDesktop = lazy(() =>
  import('./DumRevealDesktop').then((m) => ({ default: m.DumRevealDesktop }))
)

/**
 * DumReveal - thin dispatcher.
 *
 * Short viewports use the Embla carousel. The pinned GSAP cinema is a
 * separate module and is imported only when the cinema query matches.
 */
export function DumReveal() {
  const isMobile = useIsMobile()
  if (isMobile) return <DumRevealMobile stages={dumStages} />
  return (
    <Suspense fallback={<DumPending />}>
      <DumRevealDesktop />
    </Suspense>
  )
}

function DumPending() {
  const first = dumStages[0]
  return (
    <section
      id="craft"
      aria-label="The biryani ceremony - served at your table"
      className="section-blend-t blend-t-cream relative bg-luxury-black px-6 py-24 text-cream"
    >
      <h2 className="text-3xl font-extrabold tracking-tight">{first?.title}</h2>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-cream/70">{first?.body}</p>
    </section>
  )
}

function DumRevealMobile({ stages }) {
  const sectionRef = useRef(null)
  usePauseOffscreen(sectionRef)
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: 'start',
    dragFree: false,
    containScroll: 'trimSnaps',
  })
  const [selected, setSelected] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelected(emblaApi.selectedScrollSnap())
    setCanPrev(emblaApi.canScrollPrev())
    setCanNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)
  }, [emblaApi, onSelect])

  return (
    <section
      id="craft"
      ref={sectionRef}
      aria-label="The biryani ceremony - served at your table"
      className="section-blend-t blend-t-cream section-py relative overflow-hidden bg-luxury-black text-cream"
    >
      <div className="container-luxury relative">
        {/* Section header */}
        <div className="mb-8 max-w-md">
          <div className="eyebrow flex items-center gap-2 text-saffron">
            <span className="h-px w-8 bg-saffron/60" />
            The Ceremony
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-cream text-balance">
            Every biryani is served{' '}
            <span className="gradient-text-fire">at your table.</span>
          </h2>
        </div>

        {/* Carousel */}
        <div className="-mx-4 overflow-hidden" ref={emblaRef}>
          <div className="flex touch-pan-y select-none">
            {stages.map((stage, i) => (
              <div
                key={stage.id}
                className="min-w-0 shrink-0 grow-0 basis-[88%] pl-4 first:pl-4 sm:basis-[75%]"
              >
                <DumStageCard stage={stage} index={i} total={stages.length} />
              </div>
            ))}
          </div>
        </div>

        {/* Controls: dots + arrows */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            {stages.map((s, i) => {
              const active = i === selected
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => emblaApi?.scrollTo(i)}
                  aria-label={`Go to stage ${i + 1}: ${s.title}`}
                  aria-current={active ? 'step' : undefined}
                  className="grid h-11 min-w-6 place-items-center px-1"
                >
                  <span
                    aria-hidden
                    className={
                      active
                        ? 'block h-1.5 w-8 rounded-full bg-saffron'
                        : 'block h-1.5 w-1.5 rounded-full bg-cream/25'
                    }
                  />
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              disabled={!canPrev}
              aria-label="Previous stage"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-cream/80 transition-colors active:bg-white/10 disabled:opacity-30"
            >
              <ArrowLeft size={16} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              disabled={!canNext}
              aria-label="Next stage"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-cream/80 transition-colors active:bg-white/10 disabled:opacity-30"
            >
              <ArrowRight size={16} aria-hidden />
            </button>
          </div>
        </div>

        <p className="mt-6 max-w-md text-sm leading-relaxed text-cream/55">
          Flick to walk through the ceremony - from the first grain of basmati
          to the plate set, steaming, at your table.
        </p>
      </div>
    </section>
  )
}

function DumStageCard({ stage, index, total }) {
  return (
    <article className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/40 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
      <div className="relative aspect-4/5">
        <img
          {...remoteImage(stage.image, {
            srcSet: stage.srcSet,
            widths: [480, 800, 1200],
            sizes: '88vw',
          })}
          alt={stage.title}
          loading="lazy"
          className="h-full w-full object-cover"
          style={
            stage.objectPosition
              ? { objectPosition: stage.objectPosition }
              : undefined
          }
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/25 to-transparent" />

        {/* Steam decoration inside the image */}
        <div className="pointer-events-none absolute inset-0">
          <Steam count={3} className="opacity-60" />
        </div>

        {/* Stage indicator top-left */}
        <div className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-cream backdrop-blur-md">
          Stage {String(index + 1).padStart(2, '0')} · {String(total).padStart(2, '0')}
        </div>

        {/* Copy at the bottom of the card. Each Embla slide is bound to
            a stable `stage` and never mutates - no AnimatePresence
            needed here (and it was actually a source of reconciliation
            bugs when combined with Embla's slide reordering). */}
        <div className="absolute inset-x-0 bottom-0 p-5">
          <h3 className="text-2xl font-extrabold leading-tight tracking-tight text-cream text-balance">
            {stage.title}
          </h3>
          <p className="mt-2 text-[13.5px] leading-relaxed text-cream/75">
            {stage.body}
          </p>
        </div>
      </div>
    </article>
  )
}
