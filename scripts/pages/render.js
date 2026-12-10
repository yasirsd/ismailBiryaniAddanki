// Static page renderer: /menu/, /visit/, /photo-credits/ and the 404 page.
// Called at build time (and by the dev server) from scripts/pages/plugin.js
// with the data exported by src/pages/data.js. The HTML is complete and
// readable without JavaScript; /menu/ adds its effects and the menu book on
// top (src/menu-page/main.jsx).

export const ORIGIN = 'https://ismailbiryani.in'

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c')

const icon = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
  seat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
}

/** Restaurant structured data from the one source of business facts. */
export function restaurantLd(site) {
  const b = site.branch
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': `${ORIGIN}/#restaurant`,
    name: 'Ismail Biryani',
    url: `${ORIGIN}/`,
    telephone: '+91 9010 111 454',
    email: b.email,
    hasMenu: `${ORIGIN}/menu/`,
    hasMap: b.mapLink,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'D.No. 6-130/A, Kakani Palem, Near Bhavani Center',
      addressLocality: 'Addanki',
      postalCode: '523201',
      addressRegion: 'Andhra Pradesh',
      addressCountry: 'IN',
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: b.opens,
      closes: b.closes,
    },
    sameAs: [site.socials.instagram, site.socials.youtube],
  }
}

function ctx(data) {
  const { site } = data
  const b = site.branch
  const wa = (text) => `https://wa.me/${b.whatsapp.replace('+', '')}?text=${encodeURIComponent(text)}`
  return { site, b, tel: `tel:${b.whatsapp}`, wa, hours: `${b.opensLabel} – ${b.closesLabel}` }
}

function bar(data, current) {
  const link = (href, label, id) => `<a href="${href}"${current === id ? ' aria-current="page"' : ''}>${label}</a>`
  return `<header class="bar" data-bar>
  <a class="brand" href="/" aria-label="Ismail Biryani - Home">
    <span class="mark"><img src="${data.logo}" alt="" width="420" height="594" /></span>
    <span class="word"><span class="w1">Ismail <b>Biryani</b></span><span class="w2">Addanki · Since 2005</span></span>
  </a>
  <nav aria-label="Pages" class="toplinks">${link('/menu/', 'Menu', 'menu')}${link('/visit/', 'Visit', 'visit')}</nav>
</header>`
}

function foot(data) {
  const { site, b, tel, hours } = ctx(data)
  return `<footer class="foot">
  <p class="foot-name">Ismail Biryani · Addanki</p>
  <p>${esc(b.address)}</p>
  <p><a href="${tel}">${esc(b.phoneDisplay)}</a> · <a href="mailto:${b.email}">${esc(b.email)}</a></p>
  <p>Open every day, ${esc(hours)}</p>
  <p class="foot-links"><a href="/">Home</a><a href="/menu/">Menu</a><a href="/visit/">Visit &amp; FAQ</a><a href="${site.socials.instagram}" rel="noopener">Instagram</a><a href="${site.socials.facebook}" rel="noopener">Facebook</a><a href="${site.socials.youtube}" rel="noopener">YouTube</a></p>
  <p class="foot-note">Dish photographs are illustrative; some scenes are digital illustrations. <a href="/photo-credits/">Photo credits</a></p>
</footer>`
}

function head({ title, description, path, jsonld, index = true }) {
  const url = `${ORIGIN}${path}`
  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="${index ? 'index, follow, max-image-preview:large' : 'noindex, follow'}" />
    ${index ? `<link rel="canonical" href="${url}" />` : ''}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Ismail Biryani" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="en_IN" />
    ${jsonld ? `<script type="application/ld+json">${json(jsonld)}</script>` : ''}`
}

/* ------------------------------ /menu/ ------------------------------ */

const SIGNATURE = ['chicken-dum-2', 'mutton-dum-4', 'chicken-65', 'butter-chicken', 'andhra-chicken-curry-bone', 'chicken-lolly-pop', 'paneer-butter-masala']
const LINES = {
  biryani: 'Rice and meat layered in the handi, sealed with dough and cooked slowly on dum.',
  'veg-snacks': 'Crisp, saucy and quick to the table.',
  'chicken-snacks-bones': 'On the bone, fried crisp and tossed hot.',
  'chicken-snacks-boneless': 'Boneless bites, fried and tossed in spice.',
  egg: 'Simple, homely and ready in minutes.',
  mutton: 'Slow-simmered mutton in a deep, spiced gravy.',
  'veg-curries': 'Paneer, vegetables and cashew, cooked into rich gravies.',
  'chicken-curries-bones': 'Home-style curries, with the bone in.',
  'chicken-curries-boneless': 'Creamy, mild and boneless.',
  'indian-bread': 'Fresh breads to go with every curry.',
  'fried-rice': 'Light rice dishes for any meal.',
  desserts: 'Something sweet to finish.',
}
const crumbs = Array.from({ length: 12 }, (_, k) => `<span class="crumb-w" style="--a:${k * 30 + (k % 3) * 4}deg;--k:${k}"><i class="crumb"></i></span>`).join('')
const spice = {
  anise: '<svg viewBox="-40 -40 80 80" aria-hidden="true"><defs><radialGradient id="an" cx="0" cy="0" r="40" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3b1a0b"/><stop offset=".55" stop-color="#7a3d1a"/><stop offset="1" stop-color="#4a2410"/></radialGradient></defs>' + Array.from({ length: 8 }, (_, k) => `<g transform="rotate(${k * 45})"><path d="M0 -3C7 -8 9 -24 0 -36C-9 -24 -7 -8 0 -3Z" fill="url(#an)" stroke="#2a1207" stroke-width="1"/><ellipse cx="0" cy="-20" rx="3" ry="5" fill="#c98a4b"/></g>`).join('') + '<circle r="5" fill="#3a1a0a"/></svg>',
  bay: '<svg viewBox="-20 -48 40 96" aria-hidden="true"><defs><linearGradient id="bl" x1="0" x2="1"><stop offset="0" stop-color="#4f5221"/><stop offset=".5" stop-color="#8d8a45"/><stop offset="1" stop-color="#5d5a27"/></linearGradient></defs><path d="M0 46C15 24 15-20 0-46C-15-20-15 24 0 46Z" fill="url(#bl)"/><path d="M0 44V-44" stroke="#c9c08a" stroke-width="1.2" opacity=".6"/></svg>',
  cardamom: '<svg viewBox="-12 -20 24 40" aria-hidden="true"><defs><linearGradient id="cd" x1="0" x2="1"><stop offset="0" stop-color="#58652a"/><stop offset=".45" stop-color="#a6b260"/><stop offset="1" stop-color="#4a5622"/></linearGradient></defs><ellipse rx="9" ry="17" fill="url(#cd)"/><path d="M-4-14C-6 0-6 6-4 14M3-15C5 0 5 6 3 15" stroke="#3d4719" stroke-width=".9" fill="none" opacity=".7"/></svg>',
  clove: '<svg viewBox="-10 -24 20 48" aria-hidden="true"><path d="M0 22V-8" stroke="#4a2210" stroke-width="4" stroke-linecap="round"/><circle cy="-13" r="6" fill="#5a2a12"/><circle cx="-4" cy="-17" r="3" fill="#6e3518"/><circle cx="4" cy="-17" r="3" fill="#6e3518"/></svg>',
}
const handiBody = '<svg class="body-svg" viewBox="0 0 118 72" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hb" x1="0" x2="1"><stop offset="0" stop-color="#1a0d05"/><stop offset=".14" stop-color="#5e3315"/><stop offset=".24" stop-color="#c98d48"/><stop offset=".3" stop-color="#7a431c"/><stop offset=".62" stop-color="#3a1e0c"/><stop offset="1" stop-color="#0f0703"/></linearGradient><linearGradient id="hs" y1="0" y2="1" x1="0" x2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient></defs><path d="M9 0C2 9 0 25 6 40C14 59 37 70 59 70C81 70 104 59 112 40C118 25 116 9 109 0Z" fill="url(#hb)"/><path d="M9 0C2 9 0 25 6 40C14 59 37 70 59 70C81 70 104 59 112 40C118 25 116 9 109 0Z" fill="url(#hs)"/></svg>'

export function menuPage(data) {
  const { sections, photos } = data
  const { b, tel, wa, hours } = ctx(data)
  const all = sections.flatMap((s) => s.items.map((it) => ({ ...it, section: s })))
  const byId = Object.fromEntries(all.map((d) => [d.id, d]))
  const dishCount = all.reduce((n, d) => n + (d.portions ? d.portions.length : 1), 0)
  if (dishCount !== 30) throw new Error(`expected 30 published dishes, got ${dishCount}`)
  const img = (p, sizes, cls = '', eager = false) =>
    `<img${cls ? ` class="${cls}"` : ''} src="${p.src}" srcset="${p.srcset}" sizes="${sizes}" alt="" width="640" height="480" style="object-position:${p.position}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />`
  const portions = (d) => (d.portions ? `<p class="dish-portions">${d.portions.map(esc).join(' · ')}</p>` : '')
  const hero = photos['chicken-dum']

  const intro = `
<section class="intro" id="top" aria-labelledby="intro-title">
  <div class="stage" data-stage>
    <div class="light" aria-hidden="true"></div>
    <div class="scene" data-scene aria-hidden="true">
      <div class="pot-shadow" data-pshadow></div>
      <div class="pot" data-pot>
        <div class="body" data-body>${handiBody}</div>
        <div class="food" data-food>
          ${img(hero, '(min-width: 1100px) 44vw, 84vw', 'plate-img', true)}
          <canvas class="plate-gl" data-gl data-tex-sm="${hero.widths[640]}" data-tex-lg="${hero.widths[1280] || hero.widths[960] || hero.src}" data-focus="${hero.position}"></canvas>
          <i class="food-shade"></i><i class="veil" data-veil></i>
        </div>
        <div class="rim"></div>
        <div class="seal" data-seal>${crumbs}</div>
        <div class="lid" data-lid><i class="lid-sheen"></i><i class="knob"></i></div>
      </div>
      <div class="steam" data-steam><i></i><i></i><i></i><i></i><i></i><i></i></div>
    </div>
    <div class="spices" data-spices aria-hidden="true">
      <span class="sp sp-anise" data-depth="1.6">${spice.anise}</span>
      <span class="sp sp-bay" data-depth=".7">${spice.bay}</span>
      <span class="sp sp-card1" data-depth="1">${spice.cardamom}</span>
      <span class="sp sp-card2" data-depth=".85">${spice.cardamom}</span>
      <span class="sp sp-clove1" data-depth="1.2">${spice.clove}</span>
      <span class="sp sp-clove2" data-depth=".6">${spice.clove}</span>
    </div>
    <div class="intro-copy" data-copy>
      <p class="eyebrow">Ismail Biryani · The menu</p>
      <h1 id="intro-title">Lift <span class="fire">the lid.</span></h1>
      <p class="intro-sub">Sealed with dough, slow-cooked on dum, opened at your table. Everything we cook, in one place.</p>
      <nav class="intro-jump" aria-label="Jump to">
        <a class="chip chip-gold" href="#collection">Browse the menu</a>
        <a class="chip" href="#book" data-open-book="book">${icon.book}<span>Open the menu book</span></a>
      </nav>
    </div>
    <p class="hint" data-hint aria-hidden="true"><span></span>Scroll</p>
  </div>
</section>`

  const sig = SIGNATURE.map((id) => byId[id]).filter(Boolean)
  const showcase = `
<section class="sig" id="signature" aria-labelledby="sig-title">
  <div class="silk" data-silk-band aria-hidden="true">
    <svg class="silk-still" viewBox="0 0 400 120" preserveAspectRatio="none"><defs><linearGradient id="sk" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#4d0710"/><stop offset=".45" stop-color="#b5541c"/><stop offset=".6" stop-color="#f0c060"/><stop offset=".75" stop-color="#9b3a14"/><stop offset="1" stop-color="#3a050c"/></linearGradient></defs><path d="M-10 70C60 20 120 110 200 60S330 10 410 50V78C330 40 270 100 200 90S60 50-10 98Z" fill="url(#sk)" opacity=".85"/></svg>
    <canvas data-silk></canvas>
  </div>
  <header class="sec-head">
    <h2 id="sig-title">Start with <span class="fire">the classics.</span></h2>
    <p class="sec-sub">Seven plates our guests come back for. Turn the table to choose one.</p>
  </header>
  <div class="table" data-ring role="region" aria-roledescription="carousel" aria-label="Signature plates">
    <div class="table-glow" aria-hidden="true"></div>
    <ul class="ring" data-ring-list>
      ${sig
        .map(
          (d, i) => `<li class="card" data-card style="--i:${i}">
        <a href="#dish-${d.id}" aria-label="${esc(d.name)}: see it in the menu">
          <span class="plate-shadow" aria-hidden="true"></span>
          <span class="dish-plate"><span class="dish-well">${img(photos[d.photo], '(min-width: 1100px) 380px, 70vw')}</span><span class="plate-dim" aria-hidden="true"></span></span>
          <span class="card-name">${esc(d.name)}</span>
          <span class="card-cat">${esc(d.section.title)}</span>
        </a>
      </li>`
        )
        .join('\n      ')}
    </ul>
    <div class="dish-info" data-info hidden>
      ${sig.map((d, i) => `<div class="di" data-di="${i}"><p class="di-cat">${esc(d.section.title)}</p><p class="di-name">${esc(d.name)}</p>${d.blurb ? `<p class="di-blurb">${esc(d.blurb)}</p>` : ''}</div>`).join('\n      ')}
    </div>
    <div class="ring-ctrl" data-ring-ctrl hidden>
      <button type="button" class="ring-btn" data-prev aria-label="Previous plate">${icon.prev}</button>
      <p class="ring-now" data-now aria-hidden="true"></p>
      <button type="button" class="ring-btn" data-next aria-label="Next plate">${icon.next}</button>
    </div>
    <p class="vh" data-status aria-live="polite"></p>
    <p class="ring-go" data-go-wrap hidden><a class="chip" data-go href="#collection">See it in the menu</a></p>
  </div>
</section>`

  const chips = sections.map((s) => `<a class="cat-chip" href="#cat-${s.id}" data-cat-link="${s.id}">${esc(s.title)}</a>`).join('')
  const dishText = (d) => `<div class="dish-text">
          <h4 class="dish-name">${esc(d.name)}</h4>
          ${portions(d)}
          ${d.blurb ? `<p class="dish-blurb">${esc(d.blurb)}</p>` : ''}
        </div>`
  const collection = `
<section class="collection" id="collection" aria-labelledby="col-title">
  <header class="sec-head">
    <h2 id="col-title">Every plate <span class="fire">we serve.</span></h2>
    <p class="sec-sub">Biryani, starters, curries, breads, rice and something sweet. Choose a category to go straight to it.</p>
  </header>
  <nav class="cats" aria-label="Menu categories"><div class="cats-track">${chips}</div></nav>
  ${sections
    .map(
      (s, n) => `<section class="cat" id="cat-${s.id}" aria-labelledby="h-${s.id}" data-cat="${s.id}">
    <header class="cat-intro">
      <span class="cat-no" aria-hidden="true">${String(n + 1).padStart(2, '0')}</span>
      <h3 id="h-${s.id}" class="cat-title"><span class="cat-group">${esc(s.group)}</span> ${esc(s.title)}</h3>
      ${LINES[s.id] ? `<p class="cat-line">${esc(LINES[s.id])}</p>` : ''}
    </header>
    <ul class="dishes">
      ${s.items
        .map((d, k) =>
          k === 0
            ? `<li class="dish feature" id="dish-${d.id}" data-dish>
        <figure class="dish-photo" data-par>${img(photos[d.photo], '(min-width: 1100px) 640px, 92vw')}</figure>
        ${dishText(d)}
      </li>`
            : `<li class="dish row" id="dish-${d.id}" data-dish>
        <figure class="dish-thumb">${img(photos[d.photo], '112px')}</figure>
        ${dishText(d)}
      </li>`
        )
        .join('\n      ')}
    </ul>
  </section>`
    )
    .join('\n  ')}
</section>`

  const bookSec = `
<section class="booksec" id="book" aria-labelledby="book-title">
  <div class="book3d" data-book aria-hidden="true">
    <div class="book-back"></div>
    <div class="book-pages"></div>
    <div class="book-cover" data-cover><span class="bc-mark">Ismail <b>Biryani</b></span><span class="bc-line">The menu book</span></div>
  </div>
  <div class="book-copy">
    <h2 id="book-title">Our menu <span class="fire">book.</span></h2>
    <p class="sec-sub">The same dishes, page by page, like the book on our tables.</p>
    <p class="book-actions">
      <a class="chip chip-gold" href="#book" data-open-book="book" data-testid="open-menu-book">${icon.book}<span>Open the menu book</span></a>
      <a class="chip chip-quiet" href="#collection" data-open-book="list" data-testid="open-menu-list">View as a list</a>
    </p>
  </div>
</section>`

  const visit = `
<section class="visit" id="visit" aria-labelledby="visit-title">
  <h2 id="visit-title">Order, reserve <span class="fire">or visit.</span></h2>
  <p class="sec-sub">Open every day, ${esc(hours)}. ${esc(b.address)}</p>
  <div class="actions" role="group" aria-label="Contact the restaurant">
    <a class="act" href="${tel}">${icon.phone}<span>Call</span></a>
    <a class="act" href="${wa('Hello Ismail Biryani, I would like to order.')}" rel="noopener">${icon.chat}<span>WhatsApp</span></a>
    <a class="act act-gold" href="${wa('Hello Ismail Biryani, I would like to reserve a table.')}" rel="noopener">${icon.seat}<span>Reserve</span></a>
    <a class="act" href="${b.mapLink}" rel="noopener">${icon.pin}<span>Directions</span></a>
  </div>
</section>`

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    '@id': `${ORIGIN}/menu/#menu`,
    name: 'Ismail Biryani menu',
    url: `${ORIGIN}/menu/`,
    inLanguage: 'en',
    mainEntityOfPage: `${ORIGIN}/menu/`,
    hasMenuSection: sections.map((s) => ({
      '@type': 'MenuSection',
      name: s.title,
      hasMenuItem: s.items.map((it) => ({
        '@type': 'MenuItem',
        name: it.name,
        ...(it.blurb ? { description: it.blurb } : {}),
      })),
    })),
  }

  return {
    head: head({
      title: 'Menu | Ismail Biryani, Addanki',
      description: 'The Ismail Biryani menu in Addanki: Hyderabadi dum biryani, chicken and mutton dishes, vegetarian curries, breads, rice and desserts, with photographs.',
      path: '/menu/',
      jsonld: ld,
    }) + `\n    <link rel="preload" as="image" href="${hero.widths[960] || hero.src}" />`,
    body: `<a class="skip" href="#collection">Skip to the menu</a>
${bar(data, 'menu')}
<main id="content">
${intro}
${showcase}
${collection}
${bookSec}
${visit}
</main>
${foot(data)}`,
  }
}

/* ------------------------------ /visit/ ----------------------------- */

export function visitPage(data) {
  const { faqItems } = data
  const { b, tel, wa, hours } = ctx(data)
  const actions = `<div class="actions" role="group" aria-label="Contact the restaurant">
    <a class="act" href="${tel}">${icon.phone}<span>Call</span></a>
    <a class="act" href="${wa('Hello Ismail Biryani, I would like to reserve a table.')}" rel="noopener">${icon.chat}<span>WhatsApp</span></a>
    <a class="act act-gold" href="${b.mapLink}" rel="noopener">${icon.pin}<span>Directions</span></a>
  </div>`
  const body = `<a class="skip" href="#content">Skip to content</a>
${bar(data, 'visit')}
<main id="content" class="page">
<section class="page-intro">
  <p class="eyebrow">Ismail Biryani · Since 2005</p>
  <h1>Visit us <span class="fire">in Addanki.</span></h1>
  <p class="lede">Hyderabadi dum biryani, cooked the slow way since 2005. Walk in, call ahead, or message us on WhatsApp.</p>
  ${actions}
</section>
<section class="info" aria-label="Restaurant details">
  <div class="info-item">
    <h2>Address</h2>
    <p>${esc(b.address)}</p>
    <a class="more" href="${b.mapLink}" rel="noopener">Open in Google Maps</a>
  </div>
  <div class="info-item">
    <h2>Opening hours</h2>
    <p>Every day<br />${esc(hours)}</p>
  </div>
  <div class="info-item">
    <h2>Contact</h2>
    <p><a href="${tel}">${esc(b.phoneDisplay)}</a><br /><a href="${wa('Hello Ismail Biryani')}" rel="noopener">WhatsApp</a><br /><a href="mailto:${b.email}">${esc(b.email)}</a></p>
  </div>
</section>
<section class="faq" aria-labelledby="faq-h">
  <h2 id="faq-h">Questions guests ask</h2>
  ${faqItems.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n  ')}
</section>
<section class="next">
  <h2>See what we cook</h2>
  <p>Our biryanis, curries, snacks and breads, with photographs.</p>
  <a class="more" href="/menu/">View the menu</a>
</section>
</main>
${foot(data)}`
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  return {
    head: head({
      title: 'Visit Ismail Biryani, Addanki: address, hours and directions',
      description: `Address, opening hours (every day ${hours}), phone, WhatsApp and directions for Ismail Biryani in Addanki, with answers to common questions.`,
      path: '/visit/',
      jsonld: [restaurantLd(data.site), faqLd],
    }),
    body,
  }
}

/* -------------------------- /photo-credits/ ------------------------- */

export function creditsPage(data) {
  const cap = (t) => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1)
  const ext = (href, text, rel = 'noopener') => `<a href="${esc(href)}" rel="${rel}">${esc(text)}</a>`
  // Public-domain (CC0) files need no credit and are left out.
  const needs = (c) => c.kind === 'owner' || !/^CC0/.test(c.license || '')
  const site = data.siteCredits.filter(needs).map(
    (c) => `<li><span class="what">${esc(c.subject.replace(/\s*\([^)]*\)\s*$/, ''))}</span> ${ext(c.source, c.title)} by ${esc(c.author)}, ${ext(c.licenseUrl, c.license, 'noopener license')}. ${esc(cap(c.changes))}.</li>`
  )
  const menu = data.menuCredits.filter(needs).map((c) =>
    c.kind === 'owner'
      ? `<li><span class="what">${esc(c.subject)}</span> Photograph by Ismail Biryani.</li>`
      : `<li><span class="what">${esc(c.subject)}</span> ${ext(c.source, c.file)} by ${esc(c.author)}, Wikimedia Commons, ${ext(c.licenseUrl, c.license, 'noopener license')}. ${esc(cap(c.changes))}.</li>`
  )
  const body = `<a class="skip" href="#content">Skip to content</a>
${bar(data, '')}
<main id="content" class="page">
<section class="page-intro">
  <h1>Photo credits</h1>
  <p class="lede">Dish photographs on this site are illustrative: they show each dish as it is commonly prepared, and most are not plates from our kitchen. The branch, storefront and early shopfront scenes are digital illustrations. Photographs by others are used under the licences below.</p>
</section>
<section class="credits-list" aria-labelledby="cr-site">
  <h2 id="cr-site">Home page</h2>
  <ul>${site.join('\n')}</ul>
</section>
<section class="credits-list" aria-labelledby="cr-menu">
  <h2 id="cr-menu">Menu</h2>
  <ul data-testid="menu-book-credits">${menu.join('\n')}</ul>
</section>
</main>
${foot(data)}`
  return {
    head: head({
      title: 'Photo credits | Ismail Biryani, Addanki',
      description: 'Credits and licences for the photographs used on the Ismail Biryani website.',
      path: '/photo-credits/',
    }),
    body,
  }
}

/* ------------------------------- 404 -------------------------------- */

export function notFoundPage(data) {
  return {
    head: head({ title: 'Page not found | Ismail Biryani, Addanki', description: 'This page does not exist.', path: '/404', index: false }),
    body: `${bar(data, '')}
<main id="content" class="page page-404">
<section class="page-intro">
  <p class="eyebrow">404</p>
  <h1>This page is <span class="fire">not on the menu.</span></h1>
  <p class="lede">The address may have changed. Everything we cook is a step away.</p>
  <p class="links"><a class="more" href="/">Home</a><a class="more" href="/menu/">The menu</a><a class="more" href="/visit/">Visit us</a></p>
</section>
</main>
${foot(data)}`,
  }
}

export const PAGES = { menu: menuPage, visit: visitPage, credits: creditsPage, notfound: notFoundPage }

