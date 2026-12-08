import { useState } from 'react'
import { photoCredits } from '@/data/credits'
import { Mail, MapPin, Phone } from 'lucide-react'
import { motion } from 'framer-motion'
import { Logo } from './Logo'
import { FacebookIcon, InstagramIcon, YoutubeIcon } from '@/components/ui/BrandIcons'
import { site } from '@/data/site'

const columns = [
  {
    title: 'Explore',
    links: [
      { label: 'Our story', href: '#story' },
      { label: 'The craft', href: '#craft' },
      { label: 'Menu', href: '#menu' },
      { label: 'Gallery', href: '#gallery' },
    ],
  },
  {
    title: 'Visit Addanki',
    links: [
      { label: 'Directions', href: site.branch.mapLink, external: true },
      { label: `Call ${site.branch.phoneDisplay}`, href: `tel:${site.branch.phone.replace(/\s/g, '')}` },
      { label: 'WhatsApp us', href: `https://wa.me/${site.branch.whatsapp.replace(/\D/g, '')}`, external: true },
      { label: 'Reserve a table', href: '#contact' },
    ],
  },
  {
    title: 'Family',
    links: [
      { label: 'Instagram', href: site.socials.instagram, external: true },
      { label: 'Facebook', href: site.socials.facebook, external: true },
      { label: 'YouTube', href: site.socials.youtube, external: true },
      { label: 'Careers', href: '#contact' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-luxury-black text-cream">
      <div className="pointer-events-none absolute inset-0 opacity-30">
        <div className="absolute -left-40 top-1/3 h-[500px] w-[500px] rounded-full bg-deep-red/40 blur-[140px]" />
        <div className="absolute -right-40 top-10 h-[500px] w-[500px] rounded-full bg-saffron/25 blur-[160px]" />
      </div>

      <div className="container-luxury relative py-24">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="grid gap-16 border-b border-white/10 pb-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]"
        >
          <div className="max-w-md">
            <Logo invert />
            <p className="mt-8 text-lg leading-relaxed text-cream/70">
              Since 2005, Ismail Biryani has been serving Hyderabadi Dum Biryani
              made with premium basmati, traditional masalas and the patience of
              a family kitchen.
            </p>

            <div className="mt-8 space-y-3 text-sm text-cream/70">
              <a
                href={site.branch.mapLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 hover:text-cream"
              >
                <MapPin size={16} className="mt-0.5 shrink-0 text-saffron" />
                <span className="min-w-0">{site.branch.address}</span>
              </a>
              <a
                href={`tel:${site.branch.phone.replace(/\s/g, '')}`}
                className="flex items-center gap-3 hover:text-cream"
              >
                <Phone size={16} className="text-saffron" />
                {site.branch.phoneDisplay}
              </a>
              <a
                href={`mailto:${site.branch.email}`}
                className="flex items-start gap-3 hover:text-cream"
              >
                <Mail size={16} className="mt-0.5 shrink-0 text-saffron" />
                <span className="min-w-0 break-all">{site.branch.email}</span>
              </a>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="eyebrow text-cream/50">{col.title}</h4>
              <ul className="mt-6 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noreferrer' : undefined}
                      className="group inline-flex items-center gap-1 text-[15px] text-cream/80 transition-colors hover:text-cream"
                    >
                      <span className="border-b border-transparent transition-colors duration-500 group-hover:border-saffron">
                        {link.label}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </motion.div>

        <div className="mt-10 flex flex-col items-start justify-between gap-6 text-sm text-cream/60 md:flex-row md:items-center">
          <p className="max-w-lg">
            © {new Date().getFullYear()} Ismail Biryani - Addanki. A proprietor
            firm by {site.proprietor}. Recipe by {site.founder}.
            <span className="mt-1 block">GSTIN {site.gstin}</span>
          </p>

          <div className="flex items-center gap-2">
            <a
              href={site.socials.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Ismail Biryani on Instagram"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-saffron hover:text-saffron"
            >
              <InstagramIcon size={16} aria-hidden />
            </a>
            <a
              href={site.socials.facebook}
              target="_blank"
              rel="noreferrer"
              aria-label="Ismail Biryani on Facebook"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-saffron hover:text-saffron"
            >
              <FacebookIcon size={16} aria-hidden />
            </a>
            <a
              href={site.socials.youtube}
              target="_blank"
              rel="noreferrer"
              aria-label="Ismail Biryani on YouTube"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-saffron hover:text-saffron"
            >
              <YoutubeIcon size={16} aria-hidden />
            </a>
          </div>
        </div>

        <PhotoCredits />

        <div
          aria-hidden
          className="pointer-events-none mt-16 w-full select-none pb-24 md:pb-0"
          style={{ containerType: 'inline-size' }}
        >
          <p
            className="max-w-full whitespace-nowrap text-left font-extrabold leading-none tracking-tighter"
            style={{
              fontSize: 'clamp(1.35rem, 10.4cqi, 9.25rem)',
              color: 'rgba(244, 236, 220, 0.92)',
            }}
          >
            ISMAIL BIRYANI
          </p>
        </div>
      </div>
    </footer>
  )
}

/**
 * Photo credits (R7). Licensed third-party photographs used to illustrate
 * dishes, with author, source, license and changes, as CC BY-SA 4.0
 * requires. A native disclosure keeps the footer quiet until it is opened.
 * The menu book's photographs (M3) are listed here too, not in the book:
 * their register is fetched when the panel opens, so it costs nothing before.
 */
function PhotoCredits() {
  const [book, setBook] = useState(null)
  const onToggle = (e) => {
    if (!e.currentTarget.open || book) return
    Promise.all([import('@/data/menuPhotos'), import('@/data/menu')])
      .then(([p, m]) => setBook(p.photoCreditsForBook(m.allDishes)))
      .catch(() => {})
  }
  const link = 'underline decoration-white/20 underline-offset-2 hover:text-saffron'
  return (
    <details className="footer-credits group mt-10 border-t border-white/10 pt-6 text-sm text-cream/55" onToggle={onToggle}>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-cream/75 transition-colors hover:text-saffron [&::-webkit-details-marker]:hidden">
        Photo credits
        <span aria-hidden className="text-cream/40 transition-transform duration-300 group-open:rotate-45">+</span>
      </summary>
      <p className="mt-3 max-w-2xl leading-relaxed">
        Dish photographs are representative, and scenes marked &ldquo;recreated&rdquo;
        are digitally generated. Third-party photographs are used under the
        licenses below:
      </p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {photoCredits.map((c) => (
          <li key={c.source} className="leading-relaxed">
            <span className="text-cream/80">{c.subject}:</span>{' '}
            <a href={c.source} target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:text-saffron">
              {c.title}
            </a>{' '}
            by {c.author},{' '}
            <a href={c.licenseUrl} target="_blank" rel="noreferrer license" className="underline decoration-white/20 underline-offset-2 hover:text-saffron">
              {c.license}
            </a>
            . {c.changes}.
          </li>
        ))}
      </ul>
      <h3 className="mt-8 font-semibold text-cream/75">Menu book photographs</h3>
      <p className="mt-2 max-w-2xl leading-relaxed">
        Photographs in the menu book show each dish as it is commonly prepared;
        they are not of our own plates unless marked as ours.
      </p>
      {book ? (
        <ul className="mt-4 grid gap-3 md:grid-cols-2" data-testid="menu-book-credits">
          {book.map((c) => (
            <li key={c.id} className="leading-relaxed">
              <span className="text-cream/80">{c.subject}:</span>{' '}
              {c.kind === 'owner' ? (
                <>our own photograph, Ismail Biryani. Changes: {c.changes}.</>
              ) : (
                <>
                  <a href={c.source} target="_blank" rel="noreferrer" className={link}>{c.file}</a>{' '}
                  by {c.author}, Wikimedia Commons,{' '}
                  <a href={c.licenseUrl} target="_blank" rel="noreferrer license" className={link}>{c.license}</a>
                  . Changes: {c.changes}.
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4">Loading…</p>
      )}
    </details>
  )
}
