import { motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useState } from 'react'
import { ArrowUp, MessageCircle } from 'lucide-react'
import { site } from '@/data/site'
import { cn, scrollToY } from '@/lib/utils'
import { OPTICAL_GLASS } from '@/config/glass'

export function FloatingActions() {
  const { scrollY } = useScroll()
  const [showTop, setShowTop] = useState(false)

  useMotionValueEvent(scrollY, 'change', (v) => setShowTop(v > 600))

  const waLink = `https://wa.me/${site.branch.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Hello Ismail Biryani, I would like to place an order.')}`

  return (
    <div
      className="pointer-events-none fixed right-4 z-[70] hidden flex-col items-end gap-3 sm:right-6 [@media(min-width:768px)_and_(min-height:500px)]:flex"
      style={{ bottom: 'calc(1.5rem + var(--safe-bottom, 0px))' }}
    >
      <motion.a
        href={waLink}
        target="_blank"
        rel="noreferrer"
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Chat with us on WhatsApp"
        className={cn('enter-pop pointer-events-auto relative grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_20px_50px_-15px_rgba(37,211,102,0.6)]', OPTICAL_GLASS && 'glass-rim [--lg-rim-o:.7]')}
      >
        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-40" />
        {/* The white glyph is the control's only visible label: brand
            #25D366 gives it 1.98:1. A deeper green of the same hue sits
            behind the glyph only (3.4:1 or more at its edge) and fades to
            the brand green at the rim; the ping above stays brand green. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: 'radial-gradient(circle, #178A43 0%, #1A9E4C 46%, rgb(37 211 102 / 0) 78%)' }}
        />
        <MessageCircle size={22} className="relative" aria-hidden />
      </motion.a>

      <motion.button
        type="button"
        onClick={() => scrollToY(0)}
        initial={false}
        animate={{
          opacity: showTop ? 1 : 0,
          y: showTop ? 0 : 20,
          pointerEvents: showTop ? 'auto' : 'none',
        }}
        transition={{ duration: 0.4 }}
        aria-label="Back to top"
        aria-hidden={!showTop}
        className="glass-control glass-press grid h-12 w-12 place-items-center rounded-full text-cream"
      >
        <ArrowUp size={16} aria-hidden />
      </motion.button>
    </div>
  )
}
