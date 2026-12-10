// Plain data for the static pages (/menu/, /visit/, /photo-credits/, 404),
// rendered into HTML at build time by scripts/pages/plugin.js. It reads the
// same sources as the menu book and the home page, so the published dish set,
// names, photographs and credits cannot drift between them.
import { sections, photos, photoUrl } from '@/components/menu-book/sections'
import { faqItems } from '@/data/faq'
import { site } from '@/data/site'
import { photoCredits } from '@/data/credits'
import { menuPhotos, photoCreditsForBook } from '@/data/menuPhotos'
import { allDishes } from '@/data/menu'
import { brandLogo } from '@/assets/images'

export const data = {
  site,
  faqItems,
  logo: brandLogo,
  sections: sections.map((s) => ({
    id: s.id,
    title: s.title,
    group: s.group,
    items: s.items.map((it) => ({
      id: it.id,
      name: it.name,
      portions: it.portions || null,
      blurb: it.blurb || null,
      photo: it.photo || null,
    })),
  })),
  photos: Object.fromEntries(
    Object.entries(photos).map(([id, p]) => [
      id,
      {
        kind: p.kind,
        position: p.position,
        srcset: p.w.map((w) => `${photoUrl(id, w)} ${w}w`).join(', '),
        src: photoUrl(id, 640),
        widths: Object.fromEntries(p.w.map((w) => [w, photoUrl(id, w)])),
      },
    ])
  ),
  // Site photographs (home page) and the menu's photographs, for the credits page.
  siteCredits: photoCredits,
  menuCredits: photoCreditsForBook(allDishes).filter((c) => menuPhotos[c.id]),
}
