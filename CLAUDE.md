# Ismail Biryani website: project rules

Restaurant site for Ismail Biryani, Addanki. Live at https://ismailbiryani.in/ (Cloudflare Workers static assets, Free plan).
These rules override any installed skill. Where a skill disagrees with this file, `DESIGN.md` or verified regression evidence, follow the project.

## Stack (do not change without approval)
- React 19 + Vite 8, Tailwind v4 (`@theme` in `src/index.css`), framer-motion, GSAP 3.15 + ScrollTrigger, Lenis (desktop only). No Next.js, no SSR, no `@gsap/react` (GSAP is managed with `gsap.context()`/`matchMedia()` and explicit cleanup).
- Desktop "cinema" gate: `@custom-variant cinema` = min-width 1100px, min-height 700px, hover and fine pointer (`STORY_CINEMA_QUERY`). Below it: native scrolling, vertical story, phone/tablet UI.
- Below-fold sections mount through `BelowFold` in `src/App.jsx`. Menu book: `src/components/menu-book/` (lazy chunk). Data: `src/data/*` (menu, photos, site, faq).
- Hosting: `wrangler.jsonc` (custom domain only, `workers_dev:false`, `preview_urls:false`), `public/_headers`. JSON-LD lives in `index.html`.

## Production protection
- The release is commit `2b4b2f4` (reservation request form); Cloudflare version `b32feca7` (100%). Rollback targets: `e182d820` (hotfix `3b1eaf2`, first choice), then `05377a82` (`0fe1fe4`), `ea620f56` (`96731d1`), F1 fallback `764de365`; prototype `proto/mobile-ui` @ `cb37c39` (worktree `../ismail-proto-2b0`, never merged).
- Never commit, push, merge, deploy, change Cloudflare/DNS/billing, or change repository settings without the owner's explicit approval for that action. Never disconnect Vercel. Never print or store tokens.
- Rollback: `npx --yes wrangler@4 versions deploy <id>@100% --yes` (runbook: `Claude Restoration Archive/domain/cloudflare/CF3-release-runbook.md`).
- Work on new ideas in a separate worktree/branch. Prototype code never enters `main` until the owner accepts it.

## Feature freeze (owner, 2026-12-11)
Feature development is frozen at release `2b4b2f4`. Changes are limited to: customer-facing functional defects, security fixes, essential browser compatibility, restaurant information updates, owner-approved reservation policy values (`src/data/reservation.js`), replacing representative assets with genuine restaurant photography, and essential SEO/operational maintenance. No new effects, redesigns, frameworks, dependencies, booking infrastructure, speculative optimisation or features without the owner's explicit authorisation. Every maintenance change still passes the full gate list under Workflow (plus `npm run test:reservation` and `npm run test:scroll-restore`) and is released only with the owner's approval.

## Content rules (owner decisions)
- No menu prices anywhere, including structured data (`priceRange` omitted).
- Only the 30 published dishes appear (dishes with a cleared photograph); the other 99 catalogue entries stay unpublished.
- Dish photographs are representative (Wikimedia Commons) unless `kind: 'owner'`; never present them as the restaurant's own. Disclosure is one footer line on every page plus alt text; author, source, licence and changes live on `/photo-credits/` (CC0 files need none). No per-image tags, badges or credit blocks in the browsing experience (owner decision, final integration).
- Branch, storefront and early-shopfront images are AI illustrations, disclosed by the same footer line, their alt text and `/photo-credits/`; do not use them as genuine photographs.
- Hours 11:00 AM - 11:00 PM every day (`src/data/site.js`, kept in sync with `index.html`).
- Reservations are requests the restaurant confirms on WhatsApp/phone; one form (`#reserve`), rules in `src/lib/reservation.js`, policy values in `src/data/reservation.js` (slot step, last time, notice, booking window, closed dates and guest prompts await owner confirmation). Never show availability, capacity or a booking confirmation.
- Do not use or investigate ismailbiryani.com.

## Priorities
1. Phones (budget Android and iPhone Safari), 2. foldables folded and unfolded, 3. tablets, 4. desktop cinema, 5. performance, reliability, accessibility and SEO everywhere.

## Never regress (verified, keep)
- Desktop pacing: story 1.5, Ceremony 3.0 (`src/lib/cinemaPacing.js`).
- Story pin `refreshPriority: 1` (`StoryDesktop.jsx`). GSAP: HIGHER refreshPriority refreshes first (official docs, gsap source). The upstream gsap-scrolltrigger skill text said the opposite; it is corrected locally.
- Native scrolling on phones/tablets (no Lenis, no snapping, no scroll hijacking); Lenis + GSAP only in the desktop cinema.
- Menu book page turning and its history/scroll restoration; Liquid Glass (`src/config/glass.js` = optical).
- No horizontal overflow; touch targets >= 44x44 without overlapping hit areas.

## Workflow
- Read the relevant archive report before investigating: `Claude Restoration Archive/` (SEO: `seo/SEO-Progress.md`; mobile UI: `seo/phase2b0/`; launch: `release/`). Do not repeat completed audits.
- Smallest change that solves the problem; fix causes, do not hide them (never reduce an effect only to mask a bug).
- Before any change is proposed for release: `npm run lint`, `npm test`, `npm run build`, `npm run test:browser`, `npm run test:menu-book`, `npm run test:scroll-pacing`, `npm run test:scroll-restore`, `npm run test:reservation`. Never weaken or delete an assertion to make new work pass.
- Visual work: verify at 320, 360, 390, 430 px, a foldable cover (~280-344 px) and unfolded (~673-884 px), landscape, 768/1024 tablet, desktop 1280/1440, 125% text and safe areas. Then the owner checks on a physical phone. Previews are LAN only (no tunnels, no port forwarding).
- Release only after the owner's explicit approval of the integrated candidate.
- Keep evidence in `Claude Restoration Archive/` (git-ignored); never fabricate results. End owner reports with the Overall SEO Development Progress tracker.

## Skills (project scope, `.claude/skills/`, inventory in `.claude/skills/INVENTORY.md`)
Load only what the task needs:
- **Motion work:** `ismail-cinematic-motion` plus `gsap-scrolltrigger`/`gsap-timeline`/`gsap-core`/`gsap-performance`/`gsap-react`.
- **Phone/foldable/performance work:** `ismail-mobile-performance`.
- **Before any release or after risky changes:** `ismail-quality-assurance`.
- **New visual design:** `frontend-design` within `DESIGN.md`.
- **Reviews:** `web-design-guidelines` (UI/accessibility review), `design-critique-impeccable` (critique, polish).
- **React performance:** `react-vite-best-practices`.

Generic design-skill advice (e.g. avoid eyebrows, middle dots, accent words) does not override the approved brand signatures listed in `DESIGN.md`.
