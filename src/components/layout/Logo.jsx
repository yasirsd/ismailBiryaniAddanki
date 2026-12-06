import { cn } from '@/lib/utils'
import { brandLogo } from '@/assets/images'

/**
 * Brand mark + wordmark used in the navbar and footer.
 *
 * The source file is a 420×594 canvas with a large transparent margin.
 * The frame below shows only the crest and banner (203×230, with a small
 * guard) so the mark scales with the wordmark instead of the empty canvas.
 * Heights step up by breakpoint; the mark's own aspect ratio is unchanged.
 *
 * Passing `invert` switches the wordmark + tagline to a light palette for
 * dark surfaces (e.g. the Footer).
 */
export function Logo({ className, markClassName, invert = false }) {
  return (
    <a
      href="#top"
      aria-label="Ismail Biryani - Home"
      className={cn(
        'group inline-flex items-center gap-3 select-none sm:gap-3.5 lg:gap-4',
        className
      )}
    >
      <span
        className={cn(
          'relative block w-auto shrink-0 overflow-hidden',
          markClassName ??
            'h-[3.25rem] sm:h-14 cinema:h-[3.75rem] cinema:lg:h-[4.5rem] cinema:xl:h-20 cinema:2xl:h-[5.25rem]'
        )}
        style={{ aspectRatio: '203 / 230' }}
      >
        <img
          src={brandLogo}
          alt=""
          aria-hidden
          width={420}
          height={594}
          draggable={false}
          className="pointer-events-none absolute max-w-none"
          style={{
            height: '258.2609%',
            width: 'auto',
            top: '-60.4348%',
            left: '-53.6946%',
          }}
          loading="eager"
          decoding="async"
        />
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[1.15rem] font-bold uppercase tracking-tight md:text-xl',
            invert ? 'text-cream' : 'text-luxury-black dark:text-cream'
          )}
          style={{
            fontFamily:
              'var(--font-display, "Playfair Display", "Georgia", serif)',
          }}
        >
          Ismail <span className="text-saffron">Biryani</span>
        </span>
        <span
          className={cn(
            'mt-1.5 whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-[0.32em] max-[359px]:tracking-[0.2em] md:text-[10px]',
            invert
              ? 'text-cream/55'
              : 'text-luxury-black/55 dark:text-cream/55'
          )}
        >
          Addanki · Since 2005
        </span>
      </span>
    </a>
  )
}
