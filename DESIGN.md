# Ismail Biryani: design specification

Status markers: **[Approved]** is live in production (`96731d1`). **[Prototype]** is refined Option B and the `/menu/`/`/visit/` designs on `proto/mobile-ui` @ `cb37c39`, awaiting the owner's physical-device acceptance. **[Future]** is a direction recorded for later phases; it needs a prototype and approval first.
Values are taken from `src/index.css`, `src/config/glass.js`, components and the 2B-0 measurements (`Claude Restoration Archive/seo/phase2b0/`). Do not invent new tokens; extend these.

## 1. Identity and philosophy [Approved]
- A family biryani kitchen since 2005 (Ongole, then Addanki), told as a film: night, smoke, saffron light, the dum seal opening. Black and gold, warm, cinematic. Never generic restaurant-template or SaaS styling.
- One idea per screen; the food and the story lead. Motion explains (the seal opens, steam rises, pages turn); it is not decoration.
- Honest imagery: representative photos are disclosed; AI illustrations are labelled.

## 2. Colour
Tokens (`@theme`):

| Token | Value | Use |
|---|---|---|
| `--color-background-dark` | `#090909` | Page ground (dark site) |
| `--color-luxury-black` | `#111111` | Text on gold, dark panels |
| `--color-saffron` | `#e59a2e` | Primary accent, eyebrows, icons, active states |
| `--color-gold` | `#d4af37` | Gold gradients, rims |
| `--color-deep-red` | `#9b111e` | Fire gradient start, glow |
| `--color-cream` | `#faf7f2` | Text on dark (used at 55-90% alpha) |
| `--color-olive` | `#556b52` | Rare secondary |

- **Warm cream in glass and the book:** `rgb(241 230 208)` (`#f1e6d0`).
- **Gold button gradient:** `#f0c060 → #d4962c`.
- **WhatsApp green:** `#25D366` (icons and labels only).
- **Fire gradient** (`.gradient-text-fire`): `linear-gradient(120deg, #9b111e 0%, #e59a2e 60%, #d4af37 100%)`, for the accent phrase of a section title (e.g. "Come, sit at our table *in Addanki.*").
- **Contrast:** body text uses cream at ≥70% on dark (≈7.7:1); never put saffron text smaller than 12 px on photographs without a scrim.

## 3. Typography [Approved]
- **Display and UI:** Inter (variable), via `--font-display`/`--font-sans`.
  - Section titles: extrabold, tracking about −0.025em, a fire-gradient accent phrase.
  - Wordmark: "ISMAIL **BIRYANI**", uppercase bold 1.15rem with "Biryani" in saffron, over the tagline "Addanki · Since 2005" (9.5 px, 600, tracking 0.32em, cream 55%).
- **Serif:** Cormorant Garamond (500-700, italic 500), via `--font-serif`, for:
  - editorial taglines ("Twenty years of Hyderabadi dum…");
  - dish names in the menu book and menu page;
  - book headings.
- **Eyebrows** (`.eyebrow`): 0.72rem, 600, uppercase, tracking 0.28em, saffron or cream 50%, often with a short rule.
- **Brand signatures (keep):** eyebrows, middle-dot meta lines, the fire-gradient accent phrase and chapter labels ("CHAPTER 02 · ONGOLE • CHIMAKURTI"). Generic design-skill advice against these does not apply here.
- **Sizes:**
  - minimum readable UI label 10 px (bottom bar), 11 px elsewhere;
  - body 16 px;
  - line length under about 75 characters.

## 4. Material: Liquid Glass [Approved]
- `GLASS_MATERIAL = 'optical'` (`src/config/glass.js`).
- **Classes:**
  - `.glass-nav`: header surface after the hero, opaque on phones;
  - `.glass-card`: hero business card;
  - `.glass-panel`: scrolling content cards, no blur;
  - `.glass-control`: floating controls (bar, docks, buttons);
  - `.glass-modal`: drawer and sheets.
  - Optical variants: `glass-btn`, `glass-rim`, `lg-bar`, with `--lg-r` radius tokens.
- **Edge language, drawn with box-shadow only:**
  - a specular top edge `rgb(255 244 226 / .14-.2)`;
  - faint side rims;
  - an amber under-edge `rgb(229 154 46 / .06-.12)`;
  - a contact shadow and a long ambient drop.
- **Blur only where it is cheap and visible:**
  - card 22 px;
  - control 16 px;
  - modal 24 px;
  - desktop header 24 px.
- **Fallbacks:**
  - `prefers-reduced-transparency`: solid `rgb(16 12 9)`;
  - no-backdrop-filter browsers: solid near-black.
- **Press feedback** (`.glass-press`): colour and border only, never blur or shadow changes.

## 5. Shape, depth, easing
- **Radii:** `--radius-xl 1.25rem`, `2xl 1.75rem`, `3xl 2.25rem`, `4xl 3rem`. Pills and controls are fully rounded; tiles 1rem; the drawer 2rem.
- **Shadows:**
  - `--shadow-glow 0 40px 80px -30px rgba(155,17,30,.35)`;
  - `--shadow-plate 0 30px 80px -20px rgba(17,17,17,.25)`.
- **Easing:**
  - `--ease-out-luxury cubic-bezier(.16,1,.3,1)` for entrances and UI;
  - `--ease-in-out-luxury cubic-bezier(.65,0,.35,1)` for scene changes.
- **Ambient loops** (CSS, cheap):
  - shimmer 3.2 s, float-slow 9 s, steam 6 s, spice 14 s, marquee 40 s.
  - All of them stop under reduced motion.

## 6. Spacing and responsive layout [Approved]
- **Spacing:**
  - `--gutter: clamp(1.25rem, 4vw, 3rem)`;
  - `--section-py: clamp(3.5rem, 9vw, 10rem)`, tightened by height from 1024 px wide;
  - container `.container-luxury` max 1360 px.
- **Breakpoints:**
  - phone < 768 (bottom bar);
  - tablet and landscape 768-1099 (vertical story, bottom chapter pill);
  - desktop cinema ≥ 1100 × 700 with a fine pointer (horizontal story, Lenis, dock rail).
  - Short screens (≤ 640 px tall) use the compact header.
- **Header geometry tokens:** `--logo-h`, `--hdr-row-py`, `--header-h`. These are the single source of what content clears; anchors use `scroll-margin-top: var(--header-h)`.
- **Safe areas:** `--safe-top`, `--safe-bottom` (env insets) on every fixed element.
- **Foldables [Future requirement]:** cover screens about 280-344 px wide must keep the 320 px layout without overflow; unfolded about 673-884 px uses the tablet layout. Continuity across fold changes is required (no lost scroll position or chapter).

## 7. Navigation and controls
| Element | Production [Approved] | Refined Option B [Prototype] |
|---|---|---|
| Header | Full-width; 84 px scrolled (logo 52, row padding 10); `.glass-nav` after the hero | Floating pill inset 20 px, 52 px tall, 94-96% opaque glass; smoked fade behind it after the hero (94% → 0, 18 px below); header 64 px; logo 36; menu button 40 px with a 44 px hit ring; `--header-h` = pill bottom + 6 px |
| Bottom bar (phones) | 73 px, items 85×59, icon 20, labels 10 px/600/0.16em, solid gold Reserve | 54 px, items 88×46, icon 18, labels 10 px/0.13em, Reserve outlined saffron (`rgb(229 154 46/.55)` ring, `#f0c060` text), 8 px above the safe area |
| Hero card actions | 97×63 stacked tiles | One 44 px chip row (50 px stacked tiles below 360 px) |
| Contact and drawer tiles | 73 px | 56 px |
| Drawer links | 24 px extrabold | 21 px |
| Chapter dock dots | 28-36 px wide below 420 px | 44×44 at all widths (progress line hidden below 380 px, counter below 360 px) |
| Ceremony stage dots | 24×44 | 44×44, touching, no overlap |
| Contact text links | 20 px tall | 44 px (12 px padding, gap 0) |
| Menu book arrows | 64×56 (≤ 420 px), labelled above | unchanged |

**Rules:**
- Every target ≥ 44×44 CSS px; invisible extensions may not overlap neighbours.
- Primary navigation keeps text labels.
- Active states use a saffron indicator.
- Focus: 2 px saffron outline, offset 3.

## 8. Photography and food presentation
- **Sources:**
  - Dish photographs come from `src/data/menuPhotos.js`: licensed Commons files (graded, cropped by `object-position`, resized to webp widths) or the owner's own photos.
  - Credits are built by `photoCreditsForBook()`.
  - The provenance register is in the archive (`menu-book/m3-provenance-register.md`).
- **Presentation:**
  - Food is shown large, warm and close, on dark ground with a soft plate shadow.
  - 4:3 or square crops; focal point set per photo.
  - No stock "restaurant interior" filler.
- **Disclosure:**
  - One general, visible disclosure per surface ("representative: shows each dish as commonly prepared").
  - Full per-photo credit (file, author, licence, changes) reachable on the same page.
  - No per-photo badges.
- **Needed:** a genuine owner photograph for `og:image` and JSON-LD `image` (tracked).

## 9. Editorial layouts
- **Home:**
  - the hero (headline, family pair, open-status card);
  - a six-chapter story (desktop: horizontal pinned cinema; phones: vertical reels);
  - the Ceremony (dum reveal);
  - menu, why-us, gallery, FAQ and contact.
- **Menu book [Approved]:** spread or page book with always-visible contents and page turning, used as the full menu.
- **Static `/menu/` and `/visit/` [Prototype]:**
  - plain HTML in the same brand type and glass;
  - sticky category chips;
  - Call / WhatsApp / Directions chips.
  - Superseded for `/menu/` by the cinematic menu direction below, while still serving as the crawlable baseline.

## 10. Motion aesthetics
- **[Approved]:**
  - Scroll-linked, never time-forced, on the desktop cinema (GSAP ScrollTrigger scrub with Lenis; pacing: story 1.5, Ceremony 3.0).
  - On phones: native scroll, one-way reveals (`useRevealOnce`), with a watchdog so content never stays invisible.
  - Entrance keyframes `enter-rise/word/drop/pop` with `--enter-delay`.
  - Menu book page turns.
- **Principles:**
  - Motion follows the hand: continuous through direction changes, no snapping, no jumps.
  - Depth through layered parallax with stable geometry.
  - One orchestrated moment per screen.
  - Everything readable without motion.
- **[Future] cinematic menu (`/menu/`):**
  - a food-focused opening;
  - moving objects with depth;
  - scroll storytelling;
  - an interactive signature dish;
  - a touch 3D carousel;
  - the full approved collection;
  - the existing menu book relocated here.
  - The homepage gets a distinctive gateway to it.
  - All menu content stays crawlable without JS.
- **[Future] effects to prototype one at a time:**
  - fluid simulation, scroll-driven 3D, silk transitions, pour-scroll, ripple distortion, steam and particles.
  - Mobile receives the same identity through suitable techniques, not a stripped version.

## 11. Accessibility [Approved baseline]
- Semantic landmarks and headings; dialog semantics for the drawer and book; skip link on static pages.
- `prefers-reduced-motion`: reveals instant, loops off, scrub replaced by states; `prefers-reduced-transparency` respected.
- Text at 125% must not break layout or targets (verified in 2B-0).
- Colour is never the only signal; icons with labels in primary navigation.

## 12. Consistency across routes
- Every route uses the same wordmark, tokens, glass classes, focus style, safe-area handling and contact actions (Call, WhatsApp with a prefilled message, Directions to `site.branch.mapLink`).
- New routes reuse `src/data/*` as the single source (no duplicated dish or business data).
