import { motion } from 'framer-motion'
import {
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Button } from '@/components/ui/Button'
import {
  FacebookIcon,
  InstagramIcon,
  YoutubeIcon,
} from '@/components/ui/BrandIcons'
import { site } from '@/data/site'
import { ReservationForm } from './reservation/ReservationForm'

const socialLinks = [
  { label: 'Instagram', href: site.socials.instagram, Icon: InstagramIcon },
  { label: 'Facebook', href: site.socials.facebook, Icon: FacebookIcon },
  { label: 'YouTube', href: site.socials.youtube, Icon: YoutubeIcon },
]

export function Contact() {
  const waLink = `https://wa.me/${site.branch.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Hello Ismail Biryani, I would like to place an order.')}`
  const telLink = `tel:${site.branch.phone.replace(/\s/g, '')}`

  return (
    <section
      id="contact"
      aria-label="Visit our Addanki branch"
      className="section-blend-t blend-t-cream section-py relative overflow-hidden bg-luxury-black text-cream"
    >
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -right-32 top-1/3 h-[500px] w-[500px] rounded-full bg-deep-red/25 blur-[160px]" />
        <div className="absolute -left-32 bottom-0 h-[500px] w-[500px] rounded-full bg-saffron/20 blur-[160px]" />
      </div>

      <div className="container-luxury relative">
        <SectionHeader
          eyebrow="Visit us"
          title={
            <>
              Come, sit at our table{' '}
              <span className="gradient-text-fire">in Addanki.</span>
            </>
          }
          subtitle="Request a table ahead, or simply walk in. We would love to meet you."
          invert
          className="max-w-2xl"
        />

        {/* Mobile-only quick-action tiles - three thumb-sized shortcuts
            (Call / WhatsApp / Directions) placed above the two-column
            grid so a hungry visitor gets to action in one tap without
            scrolling past the whole contact card first. Hidden on md+
            because desktop has plenty of room to show the full card
            straight away. */}
        <div className="mt-10 grid grid-cols-3 gap-3 md:hidden">
          <a
            href={telLink}
            aria-label={`Call ${site.branch.phoneDisplay}`}
            className="glass-panel glass-press flex flex-col items-center justify-center gap-1 rounded-2xl py-4 text-cream"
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
            aria-label="WhatsApp Ismail Biryani"
            className="glass-panel glass-press flex flex-col items-center justify-center gap-1 rounded-2xl py-4 text-cream"
          >
            <MessageCircle size={18} className="text-[#25D366]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
              WhatsApp
            </span>
          </a>
          <a
            href={site.branch.mapLink}
            target="_blank"
            rel="noreferrer"
            aria-label="Open in Google Maps"
            className="glass-panel glass-press flex flex-col items-center justify-center gap-1 rounded-2xl py-4 text-cream"
          >
            <MapPin size={18} className="text-saffron" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
              Directions
            </span>
          </a>
        </div>

        <div className="mt-6 grid gap-6 md:mt-16 md:grid-cols-2 md:gap-8">
          {/* Left column - contact + map */}
          <div className="flex flex-col gap-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="glass-panel relative overflow-hidden rounded-[2rem] p-6 md:p-8"
            >
              <div className="flex flex-col gap-6">
                <div>
                  <div className="eyebrow text-saffron">The branch</div>
                  <h3 className="mt-3 text-3xl font-extrabold tracking-tight text-cream">
                    {site.branch.name}
                  </h3>
                  <p className="mt-3 text-cream/70 leading-relaxed">
                    A proprietor firm by {site.proprietor}. Recipe from{' '}
                    {site.founder}.
                  </p>
                </div>

                <div className="grid gap-4 text-sm">
                  <a
                    href={site.branch.mapLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start gap-3 text-cream/80 hover:text-cream"
                  >
                    <MapPin size={18} className="mt-0.5 shrink-0 text-saffron" />
                    <span className="min-w-0">{site.branch.address}</span>
                  </a>
                  <a
                    href={telLink}
                    className="flex items-center gap-3 text-cream/80 hover:text-cream"
                  >
                    <Phone size={18} className="text-saffron" />
                    {site.branch.phoneDisplay}
                  </a>
                  <a
                    href={`mailto:${site.branch.email}`}
                    className="flex items-start gap-3 text-cream/80 hover:text-cream"
                  >
                    <Mail size={18} className="mt-0.5 shrink-0 text-saffron" />
                    <span className="min-w-0 break-all">{site.branch.email}</span>
                  </a>
                </div>

                <div className="border-t border-white/10 pt-6">
                  <div className="eyebrow flex items-center gap-2 text-cream/50">
                    <Clock size={12} /> Hours
                  </div>
                  <ul className="mt-4 text-sm">
                    {site.branch.hours.map((h) => (
                      <li
                        key={h.day}
                        className="flex items-center justify-between gap-3 px-3 py-1 text-cream/70"
                      >
                        <span>{h.day}</span>
                        <span className="font-medium text-cream">{h.time}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA stack - stacks vertically on very narrow phones
                    so labels stay readable; goes back to a row from
                    460px+. */}
                <div className="flex flex-col gap-3 border-t border-white/10 pt-6 min-[460px]:flex-row min-[460px]:flex-wrap">
                  <Button asChild variant="gold" size="md" className="grow">
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={16} />
                      WhatsApp
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="md" className="grow text-luxury-black">
                    <a href={telLink}>
                      <Phone size={16} />
                      Call now
                    </a>
                  </Button>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  {socialLinks.map(({ Icon, ...s }) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={s.label}
                      className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-cream/70 transition-colors hover:border-saffron hover:text-saffron"
                    >
                      <Icon size={16} aria-hidden />
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden rounded-[2rem] border border-white/10"
            >
              <iframe
                title="Ismail Biryani Addanki location on Google Maps"
                src={site.branch.mapEmbed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-72 w-full grayscale-[30%] invert-[0.05]"
              />
            </motion.div>
          </div>

          {/* Right column: the reservation request form (one shared
              implementation; every Reserve action links to #reserve). */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.9, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <ReservationForm />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
