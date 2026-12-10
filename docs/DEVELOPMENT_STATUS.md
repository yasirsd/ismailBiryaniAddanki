# Development status

Resume from this file. The Final Premium Edition is live in production (Dec 8). The Cloudflare release candidate is accepted and frozen (Dec 10).

## Release candidate accepted, approvals recorded, engineering frozen (Dec 10)

- **Owner approvals (chat, 2026-12-10):**
  - the 30 menu book descriptions;
  - representative menu photographs;
  - photograph publication rights and permissions;
  - existing dish names and spellings;
  - dessert photographs and their publication;
  - closing time 11:00 PM (the displayed time is kept);
  - desktop scrolling Option R (story pace 1.5, Ceremony pace 3.0) and the Ceremony pin race fix;
  - the existing mobile experience, for now;
  - the menu book, Liquid Glass, overall design and functionality.
- **Still excluded:** the 99 unpublished dishes stay unpublished; their questions are future content work. No prices.
- **Candidate:** `index-iX2yi0Gf.js` / `index-dyi0iKtI.css`, 179 files; 263/263 automated checks.
- **Hosting:** Cloudflare Workers static assets, custom domain `ismailbiryani.in`.
- **Release procedure:** `Claude Restoration Archive/domain/cloudflare/CF3-release-runbook.md`.
- **Evidence:** `Claude Restoration Archive/scroll-quality/S4-final-desktop-pacing.md`.
M3 (menu book in the site) is committed and frozen on branch `feat/cinematic-menu-book` (not pushed, not merged, not deployed). LG1 (Liquid Glass) was an investigation only.

## M3 final checkpoint — always-visible contents, menu book frozen (Dec 8) — COMMITTED on the branch; NOT pushed, merged or deployed

- The book's contents are always in view while it is open (`src/components/menu-book/CategoryNav.jsx`); the Contents
  button and its panel are gone. Placement comes from the space the book actually has (`navFor()` in `MenuBook.jsx`):
  a sidebar with page numbers where the pages keep their size beside it (tablets portrait, desktops), a rail under the
  header where there is spare height (most phones), else a rail inside the header (compact and landscape phones,
  1024 × 768), so the pages never shrink for it. The category being read is marked (`aria-current`) and kept in view
  without pulling the rail from a reader who is scrolling it; the rail sits outside the page stage, so swiping it never
  turns a page. No new glass. The in-book contents page is kept.
- Build `index-BrLbf_zU.js`, `MenuBook-DQXRWfpb.js`, `MenuBook-YezVY_4u.css`: lint 0, unit 19/19, browser 113/113 (first
  run; the earlier one-off "hero essentials readable by 2s" failure did not recur), `test:menu-book` 77/77 (54 kept,
  23 new contents checks; the old Contents-panel jump check now drives the contents), 13-viewport walk 281 positions
  0 problems (with contents checks), audits 0/0, `git diff --check` clean.
- Frozen: change only for a genuine defect from personal review or physical-device testing.
- Remaining: owner approvals (30 book descriptions, photographs, spellings, desserts permission, closing time) and
  physical iPhone / Android / tablet acceptance. Details: `Claude Restoration Archive/menu-book/m3-handover.md` §14.
- LG1 Liquid Glass investigation (no source changes): `Claude Restoration Archive/liquid-glass/LG1-report.md`.

## M3 — premium menu book integrated into the site (Dec 8)

- Branch `feat/cinematic-menu-book` from `e219638`; all changes uncommitted. Production, `main`, Vercel, DNS untouched.
- One shared catalogue in `src/data/menu.js`: 17 categories, 129 printed entries with stable ids, variants, house and
  owner-question flags; the quick menu (7 categories, 14 dishes, unchanged) is derived from it. Photograph register:
  `src/data/menuPhotos.js` (31 entries with source, author, licence, changes).
- Menu book: `src/components/menu-book/`, lazy chunk opened from "Open the menu book" / "View as a list" in `Menu.jsx`.
  Dark paper only, no prices. 30 entries (12 categories) published with photographs; 99 pending, visible only in the
  dev preview (`npm run dev`, `?mball`). Owner questions: `docs/MENU_OWNER_QUESTIONS.md` (42 dish + 6 whole-menu).
- While the book is open the page behind holds still (Lenis stopped, Lenis's handler off the GSAP ticker, decorative
  CSS loops paused, `desktopScroll.js` ignores the book's history entry); closing restores scroll and focus exactly.
- Gates on the final build (`index-wSiOStAY.js`, `MenuBook-Dp-8I8f8.js`): lint 0, unit 18/18, browser 113/113,
  `test:menu-book` 44/44, 13-viewport walk 318 positions 0 problems, audit 0, `git diff --check` clean.
- Homepage load and story scroll unchanged versus production within noise; first download 0.65 KB smaller.
- Handover, numbers and device checklist: `Claude Restoration Archive/menu-book/m3-handover.md`. LAN preview
  http://192.168.29.100:4332/, review page http://192.168.29.100:4333/ (same Wi-Fi only).
- **Final refinements (Dec 8, after review):** no "Representative photograph" or "Signature" labels; credit pages
  removed from the book, all photograph credits moved to the footer's Photo credits panel (loaded on open); one
  8–16 word description per dish in the book and list (`BLURBS` in `menu.js`, awaiting owner approval in
  `MENU_OWNER_QUESTIONS.md`); short landscape pages use one dish per row. Build `index-CROx1hCq.js`: lint 0, unit
  19/19, browser 113/113, menu-book 54/54, walk 281 positions 0 problems. M3 checkpoint kept in
  `Claude Restoration Archive/builds/O-m3-wSiOStAY/` and `menu-book/checkpoints/m3-wSiOStAY/`. Details: handover §13.
- **Remaining:** personal visual review, approval of the book descriptions, physical iPhone/Android testing, owner answers (spellings, photo approval,
  desserts permission, closing time). M4 (release) needs separate authorisation.

## Final Premium Edition deployment (Dec 8) — DEPLOYED to production

- Owner confirmed in chat before the push that publication permissions (owner photographs, proprietor's consent to the AI portrait), business information (hours, claims) and testimonials were resolved.
- Pre-deploy: `git fetch` showed `origin/main` unchanged at `55ed226` (no concurrent changes). Gates on `e219638`: unit 11/11, lint 0, build `CBnvu9-w`, `git diff --check` 0, `npm audit` 0 and `--omit=dev` 0, browser 113/113 (`Claude Restoration Archive/final/gates-predeploy.log`, `browser-predeploy.log`).
- Pushed `main` without force: `55ed226..e219638`. Vercel (Git integration, `main` → Production) reported "Deployment has completed" for `e219638`; GitHub records a Production deployment for that SHA. Vercel project settings (build command, output directory) were not readable from this machine; the served output is the Vite build of this commit.
- Production URL: https://ismail-biryani-addanki.vercel.app/ serves `index-BNTjl33u.js` / `index-DVJpJ3BG.css`. The names differ from the local `CBnvu9-w` / `C_xTI3Th`: same class selectors and JS size; the CSS differs only in the last digit of a few rounded numbers. Copies in `Claude Restoration Archive/final/prod-e219638/`.
- Production smoke test (`final/prod-e219638/`):
  - Browser suite against the public site: 109/113. Two failures are expected on a public host: the testimonial QA fixture loads only on loopback hosts, so "reduced motion keeps the testimonial still" and "reduced motion can change while open" cannot run (this confirms production does not show unverified testimonials). Two were one-off network timing against fixed loopback delays ("hero essentials readable by 2s", "menu link lands at the header edge"); re-measured with timestamps (`timing-prod.jsonl`): hero readable at 1832–1947 ms (limit 2000; local 1796–1935 ms), `#menu` link lands at the header edge in 3/3 runs.
  - Passed on production: six chapters, no page snap, no blackout at rest, Chapter 1 centred (360/390/430) with notes clear, desktop notes clear, all 7 menu categories at 320/390/1440, mutton photo and image audit, gallery provenance captions and lightbox, phone/desktop glass, phone/map/WhatsApp links and enquiry form (links only; no message sent, no call placed).
  - Asset check at 390, 1194 and 1440: 0 HTTP errors, 0 broken images, 0 console errors. Visual captures in `final/prod-e219638/live/`.
- Rollback target: Vercel production deployment of `55ed226` (`DlUDaM99`), kept. Prefer Vercel instant rollback. With Git, revert all three release commits as new commits, never force: `git revert --no-edit e219638`, then `git revert -m 1 --no-edit a29026c` (reverts `24eb74c` and `67627bd`), push; or `git restore --source=55ed226 --staged --worktree -- .` and commit.
- DNS and custom-domain settings untouched.
- **Remaining: physical-device acceptance** (iPhone Safari and an Android Chrome device: hero glass, scrolling and blackout, Chapter 1, menu, gallery, call / WhatsApp / directions handoff). The implementation stays frozen unless a device test finds a confirmed defect.


## Final acceptance and release preparation (Dec 7) — FROZEN for physical and creative acceptance; NOT committed, pushed or deployed

- State: local `main` = merge `a29026c` (feature `67627bd`) plus the uncommitted acceptance change set below. `origin/main` and production remain `55ed226`. **No further development** until the owner's physical-device and creative acceptance.
- Final build `index-CBnvu9-w.js` / `index-C_xTI3Th.css`, frozen at `Claude Restoration Archive/builds/N-accept-CBnvu9-w`. Intermediate `M-accept-DBscceC9` is kept as well.
- Changed files:
  - `tests/browser/regression.mjs`: the suite starts its own preview on a free OS port (no fixed 4191), and before any assertion it checks that the served page's `index-*.js/css` match `dist/index.html`; otherwise it stops with "Wrong build". Verified: pointed at the old 4191 server it exits 1 with that message. New check for gallery provenance; Chapter 1 caption must say "recreated".
  - `src/index.css`: `@source not` for `docs`, `README.md`, `tests` and the evidence folders. Only `.container` left the CSS (generated from the word "container" in docs prose; the site never uses it). A docs-only edit with Tailwind class names now leaves the CSS hash unchanged (verified, then reverted).
  - Quiet image provenance, no badges: Chapter 1 captions "Our beginnings in Ongole, 2005 · recreated" / "Ongole, 2005 · recreated" (`ReelFounding.jsx`); gallery captions get "· recreated" (AI) or "· representative" (stand-in dish photos) from `kind` (`Gallery.jsx`, `gallery.js`); menu note "photographs are representative" (`Menu.jsx`); credits intro explains both terms (`Footer.jsx`). Alt text and licence credits unchanged.
  - This file.
- Gates on the final tree: unit 11/11, lint 0, build clean, `git diff --check` 0, `npm audit` 0 and `--omit=dev` 0, browser 113/113 (112 + gallery provenance) against `CBnvu9-w` on its own port. Logs: `Claude Restoration Archive/final/gates-acceptance.log`, `browser-acceptance-final.log`.
- Evidence: `Final Premium Testing/Review.html` → "Final acceptance" (register, 15 production-vs-final comparisons in `final-acceptance/`, 3 recordings re-made on the final build). Earlier evidence kept.
- LAN preview: http://192.168.29.100:4308/ serves `CBnvu9-w` (verified with curl from this machine; a phone may still be blocked by the Windows firewall).
- Still open (owner): opening hours (10:45 PM vs 11:00 PM); claims register; written permission for owner photographs; proprietor's consent to the AI portrait (shown as the hero avatar without a visible note) and whether the sepia founder avatar needs one; three gallery dish photos of unidentified origin; testimonials hidden until sourced; **physical-device tests not run**.
- Release procedure (on owner approval only): commit the acceptance set on `main`; re-run gates; `git push origin main` (fast-forward `55ed226..`); confirm the Vercel production deployment serves `CBnvu9-w`; smoke-test on a phone. Rollback: Vercel "instant rollback" to the `55ed226` deployment (`DlUDaM99`), or `git revert -m 1 <merge>` and push.


## Final premium refinement (Dec 7) — committed and merged into `main` locally, NOT pushed or deployed

- Feature commit on `feat/final-premium-experience` on top of `24eb74c` ("feat: refine premium glass UI and final imagery polish"), merged into local `main` with `--no-ff`. Not pushed, not deployed. Production still serves `55ed226`; `origin/main` is unchanged.
- Build at the merge `index-3pOd-_sV.js` (CSS `index-CfkIrYfA.css`; `Cfng1EeX` was the pre-commit build, hash differed only because Tailwind scanned this file), frozen at `Claude Restoration Archive/builds/L-merged-3pOd-_sV`. The intermediate review build `CMeFotdU` is frozen at `Claude Restoration Archive/builds/K-final-CMeFotdU`.
- **Visible image labels removed (owner direction):**
  - Removed: the "AI-generated", "Illustration" and "Artwork" badges; the hero AI note; the "artistic interpretation/rendering" caption wording; the footer disclosure line; and the menu note "Photographs illustrate each dish…". No public disclaimer replaces them.
  - Kept: alt text (screen readers still hear "AI-generated illustration of…" for the AI images), the licence credits (CC BY-SA requires them), and the provenance records (`src/data/gallery.js` `kind`, the R7 corrections report).
- **Mutton Dum (4 Pcs.) Biryani photo replaced:**
  - The CC0 "Hyderabadi Kachay Gosht Ki Biryani" plate, whose tomato slices read as cherries, is removed.
  - New photo: "Mutton biryani.JPG" by Bhaskaranaidu (Wikimedia Commons, CC BY-SA 4.0, described as Hyderabad mutton biryani). Cropped (wall socket removed), slight contrast/colour adjustment, 640/960/1280 WebP. Credited in the footer.
  - It appears in the menu (phone and desktop) and in the craft stage "The plate" (crop `64% 35%`).
- **Glass refinement:**
  - Edge lighting is drawn with box-shadow only: a specular top rim, side hairlines, a warm under-edge, and contact plus ambient shadows.
  - Hierarchy: strong surfaces (hero card, sheets) vs light surfaces (controls, panels).
  - Backdrop: more saturation with a moderate blur and a slight brightness drop.
  - Phone menu chips share the rim language; the selected chip has a soft lift.
  - Lightbox overlay is now 0.975 opaque.
  - The phone header stays opaque.
- **Hero card blur fixed:**
  - Before: the hero's scroll fade (an opacity animation on the content grid) made the grid the cards' backdrop root, so their blur saw none of the hero image. Measured: blur on and blur off were identical.
  - Fix: the fade now runs on the text column and on each card itself, and the entrance animation moved to the card wrappers.
  - After: the cards now frost the image (edge energy behind the card 8.7 → 0.6).
- Gates: unit 11/11, lint clean, build clean, `git diff --check` clean, `npm audit` 0/0, browser suite 112/112.
  - At the time this needed `PREVIEW_URL`; fixed in final acceptance (the suite now picks a free port and verifies the build).
  - Label checks are rewritten to require no visible source labels or disclosure. The image audit now requires the new photograph and its credit, and that the old plate is absent.
- Performance against `CMeFotdU`, interleaved medians (`Claude Restoration Archive/final/perf2/`):
  - Phone fast (5 trials): FCP 1412 → 1424 ms, LCP 1748 → 1748 ms, CLS 0, transfer identical, fling p95 16.8 ms on both.
  - Phone throttled (3 trials): FCP and LCP slightly lower. Scripted-scroll p95 83 → 117 ms; small sample, high variance.
  - Desktop (3 trials): within variance.
- **Owner blockers are unchanged:** opening hours (10:45 PM vs 11:00 PM); the claims register; image permissions and the proprietor's consent to the AI portrait; testimonials need a verified source. **Physical-device tests not run.**

## R7 development checkpoint (Dec 7) — local commit only, NOT pushed or deployed

- Local commit on `feat/final-premium-experience` ("feat: refine premium restaurant experience and release readiness"). Not pushed, not merged, not deployed. Production still serves `55ed226`.
- Final build `index-CSPidLbi.js`, frozen at `Claude Restoration Archive/builds/J-final-CSPidLbi`.
- Final corrections in this checkpoint:
  - Desserts gallery caption: worst patch 4.07:1 to 5.09:1 (gallery tile shade from black/75 to black/85).
  - Menu index text: "01 · tagline" and "N dishes" from cream/45 and cream/40 to cream/65 (4.28 and 3.68 to 7.58 and 7.76 on phones); desktop chip numbers from opacity 0.55 to 0.8 (6.37:1).
  - `?qa=testimonials` is now honoured only on loopback hosts (localhost, 127.0.0.1, ::1). Verified hidden on the LAN host; the production domain can no longer show unverified testimonials.
  - Desktop rail residual intersections (6 slow, 3 reverse of 60 rests) reviewed: dots or the active dash graze a glyph while text is moving; every word stays readable except one rest where the dash partly covers the "Chimakurti" map label (also named in the eyebrow and card). Documented, not changed.
- Gates on the final tree: unit 11/11, lint clean, build clean, `git diff --check` clean, browser suite 108/108 (107 earlier plus a menu index contrast check).
- **Release blockers (owner):** opening hours (10:45 PM vs 11:00 PM); claims in the owner-verification register; written image permissions and the proprietor's consent to the AI portrait; testimonials stay hidden until sourced. **Physical-device tests not run.**
- Registers: `Claude Restoration Archive/r7/corrections-report.md`.

## R7 targeted release corrections (Dec 7) — NOT committed

- Report and registers: `Claude Restoration Archive/r7/corrections-report.md`. Build `index-Cb85F-sd.js`, frozen at `Claude Restoration Archive/builds/I-rc-Cb85F-sd`.
- AI-generated founder, branch and proprietor images are labelled everywhere (alt, pills, gallery kind, hero note). Two owner photographs (takeaway counter, desserts) replace two stock gallery frames; permission is not on file.
- Desktop chapter rail collapses to dots between chapters (28 blocked rests of 60 to 6, photos 7 to 0). Phone maps use 10 px HTML labels. Chapter 5 captions have a backing. Testimonials are hidden (`testimonialsVerified = false`). Hours come from `site.js` (JSON-LD guarded by a test). Desktop "Request a table" leads to the enquiry form. Hero CLS 0.0042 to 0.
- Gates: unit 11/11, lint, build, diff check, browser 107/107.
- **Release blockers:** opening hours (10:45 PM vs 11:00 PM), owner claim verification, image permissions, physical-device tests.

## R7 release-candidate verification (Dec 7) — NOT committed

- Full report: `Claude Restoration Archive/r7/rc-verification.md`.
- **One code change in this review:** the Chapter 1 photo crop, from `object-position` 42% to 55% (`ReelFounding.jsx`, ×2). R7's 42% cut the end of "Ismail" and "BIRYANI"; the asset itself holds the whole sign. The build is now `index-CFIdppvK.js`.
- **Desktop chapter rail:** it can rest over incoming chapter copy when the wheel stops between chapters (the story scrubs without snapping):
  - 28 of 60 slow rests in R7, 30 of 60 in production;
  - chapter-aligned rests are clean at 4 sizes.

  A fix (collapse the rail to dots between chapters) is proposed, not applied.
- **Provenance:** the founder (2005), branch and proprietor source PNGs carry OpenAI C2PA credentials (`trainedAlgorithmicMedia`), so they are AI-generated. The R7 gallery labels two of them "Ismail Biryani". An owner decision is needed before deploying.
- **Owner content issues:**
  - the testimonials and 5★ ratings have no source;
  - the printed menu says the restaurant closes at 10:45 PM, the site says 11:00 PM;
  - several statistics are unverified (see the register).
- **Desktop CLS of 0.0042:** caused by the R7 serif hero sub-line rewrapping when Cormorant italic loads. Below threshold; optional fix.
- **Not done:** physical-device tests (the checklist is in the report).

## R7 final premium experience (Dec 7) — implemented on the branch, NOT committed

- Branch `feat/final-premium-experience` from `55ed226`. Nothing committed, pushed, merged or deployed; production still serves `55ed226`.
- Final build `index-BMKmsssp.js`, frozen at `Claude Restoration Archive/builds/G-r7-BMKmsssp`.
- Owner review pack: `Final Premium Testing/Review.html`, with 15 comparison images (LEFT production, RIGHT R7) and 3 MP4s. The folder is excluded through `.git/info/exclude`.
- Registers: `Claude Restoration Archive/r7/registers.md` (defects D1–D10, image audit, photography brief).
- Changes:
  - Menu redesign: editorial index on desktop, swipe rail on phones, dish counts, a biryani feature plate, adaptive layouts for one and three dishes, a loading placeholder. Unverified tags removed; no prices.
  - Cherry photo (Unsplash 1633…) removed from Stage 4, the menu and the gallery. CC0 kachay gosht biryani in its place.
  - Gallery: curated 8 frames, each labelled restaurant or illustration, with an accessible lightbox. The false "Every image is real" line is removed.
  - Desktop sizing: height-aware clamps from 1024px, container 1360px, logo at most 4.5rem. Phones measured unchanged.
  - Story notes moved off photos and text (phone and desktop).
  - Chapter 1 crop centred on the sign; geometry measured centred, with a test.
  - BelowFold: a jump to the page end now mounts the lower sections (was broken on phones in production).
  - Footer photo credits for the CC BY-SA and CC0 photographs.
  - Hero proportions and sub-line typography.
- Gates on `BMKmsssp`:
  - `npm test` 8/8 (3 original plus 5 image-audit tests), lint clean, build clean, `git diff --check` clean.
  - `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities each.
  - Browser suite 98/98: the 79 original assertions unchanged, plus 19 R7 assertions. Run with `REGRESSION_OUT=Claude Restoration Archive/r7/tests/...`.
- Stress, 46 runs: 0 errors, 0 waiting on screen. The same 3 desktop slow/direct-jump scenarios exceed 2 s as in R5 (`r7/stress-summary.txt`).
- Performance against production, interleaved, 5 trials each (`r7/perf-summary.txt`): parity within noise. Desktop CLS rose from 0 to 0.0042 (new, small, not traced).
- Open:
  - No photographs of the restaurant's own food exist (brief in the registers).
  - Unsplash and local stock photos have unverified provenance; they are labelled as illustrations.
  - No physical-device test.
  - Prices are pending owner confirmation.
  - Commit and deploy need separate authorisation.
- Line endings: some edits had written CRLF; all changed files were renormalised to LF to match `HEAD`.

## Integration for online mobile testing (Dec 6, owner instruction)

### Result: deployed for testing (Dec 6, 16:20 UTC)
- Restoration commit `e96afc36580bad225fe52f42d3063f39f30272f4` (25 files) on `fix/cinematic-experience-restoration`.
- Merge commit `55ed2262ab83da2c58e21a5e19d6da9335b9035b` (`--no-ff`) on `main`. Pushed `ecf8a23..55ed226` without force. `origin/main` = `55ed226`. The restoration branch itself is not pushed.
- Gates on the merged revision (`r5/merged-gates.log`):
  - oxlint clean, unit 3/3, `npm audit --omit=dev` 0 vulnerabilities, `git diff --check` clean;
  - the build is byte-identical to the verified `index-twX6wQL9.js`;
  - browser suite 79/79.
- Vercel: GitHub status "Deployment has completed" for `55ed226`, Production environment. https://ismail-biryani-addanki.vercel.app/ serves entry `assets/index-DlUDaM99.js` and CSS `assets/index-COT7x_jE.css`.
  - The filenames differ from the local build. Vercel's Linux build rounds a few CSS colour values differently in the last digit (for example lab 19.4146 vs 19.4147). That changes the CSS hash, so the entry hash changes, and with it the 3 lazy chunks that import the entry.
  - Every other JS chunk is byte-identical, and the entry JS differs only in chunk filenames.
  - Copies are in `r5/prod-55ed226/`.
- Production smoke test (`r5/prod-55ed226/`):
  - The browser suite against the live URL: **79/79**. The contact form only builds a wa.me link and sends nothing; no WhatsApp message or call was made.
  - Stress smoke, 10 runs: 0 errors, 0 waiting on screen. The worst phone run was 592 ms; desktop direct6 was 1552 ms (inherited case).
  - 35 images, none broken; no console errors; no error screen.
  - The touch tablet gets the vertical story, and desktop with a mouse gets the pinned cinema.
- Rollback target: commit `ecf8a23`, the previous Vercel production deployment (entry `index-D2nFWU-1.js`, CSS `index-Mw_QInAF.css`). Roll back by promoting that deployment in Vercel or reverting merge `55ed226`; neither has been done.
- Still open (unchanged by this deployment): physical-device acceptance, business-information approval, photograph permissions, custom domain (`ismailbiryani.com` untouched). Final production acceptance is pending.
- This status update is made after the merge and is not committed.

- The owner accepted R5 and the adaptive animation behaviour: slow scrolling plays full entrances, fast flicks show settled content, and revealed content stays visible.
- The owner instructed:
  - commit the restoration on `fix/cinematic-experience-restoration`;
  - merge it into `main` and push without force;
  - let Vercel deploy it publicly for physical-device and creative acceptance testing.
- **Recorded before publication:**
  - This deployment is for testing, not final production acceptance.
  - Still unresolved: physical-device acceptance (Android Chrome, iPhone Safari), business-information approval, permissions for external photographs, and custom-domain requirements.
  - The deploy instruction does not grant image rights or confirm business facts.
  - DNS, the custom domain, business information and photographs are not changed.
- Pre-merge state:
  - `origin/main` = local `main` = `ecf8a23` (fetched; no concurrent changes).
  - The branch adds local checkpoint `65a7471` plus the restoration commit.
- Rollback target:
  - Production deployment `https://ismail-biryani-addanki.vercel.app/` serving `assets/index-D2nFWU-1.js` and `index-Mw_QInAF.css`, built from `ecf8a23`.
  - Last-Modified Sat, 05 Dec 2026 09:01:40 GMT.
- What the commit includes: application source, `src/hooks/useRevealOnce.js`, `src/lib/observerFallback.js`, the browser regression suite and this file.
- What stays local (git-excluded through `.git/info/exclude`): QA evidence, screenshots, recordings, archived builds, benchmarking tools, `dist`, `node_modules`.
- The browser suite must run with `REGRESSION_OUT` set. Its default folder holds the preserved Phase 6A failure record.

## R5 final integrated verification — COMPLETE (log)

### Gates on final (`r5/gates.log`)
- oxlint exit 0; `npm test` 3/3.
- `npm run build` reproduces `builds/F-final-twX6wQL9` byte-identically.
- `git diff --check` clean.
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities each.
- No source maps or debugger statements in dist.
- Browser suite run twice against :4183 (final): **79/79 both** (`r5/regression-run1`, `r5/regression-run2`).

### Evidence and preview
- `Claude Final Testing`: 15 PNG and 3 MP4, captured from the final build (17:32–17:38). All 3 play from Review.html; all 15 images load (`r5/review-playcheck.json`).
- Review.html has a new R5 section. R5 raw data is copied to `test-results/r5-final-build/`. The checklist is `DEVICE-TEST-CHECKLIST.md`.
- Finding (low severity, not changed): screenshot 08 shows a faint half-cut line of the previous section in the header's 12 px bottom fade after a menu jump. The header row itself is opaque.
- LAN: the WiFi IPv4 is still 192.168.29.100. :4173 is bound to it and serves `index-twX6wQL9.js` (asset sha256 matches).
  - Network profile "Public"; the existing Node.js inbound allow rules cover the Public profile. No firewall changes made.
  - Not verified from a second device.

## R5 log (batches)

Verification phase only: no optimisation cycle. Nothing is committed, pushed, merged or deployed. All R5 outputs are in `Claude Restoration Archive/r5/`.

### State verified (Dec 6, R5 start)
- HEAD `65a7471a7a95296320ea2f904610dc7103fe1ef9` on branch `fix/cinematic-experience-restoration` with 25 uncommitted entries. `main` is at `ecf8a23` and untouched.
- `dist` is byte-identical to `builds/F-final-twX6wQL9` (`diff -rq` clean). Hashes:
  - `index-twX6wQL9.js`: sha256 `735b9762…`
  - `index-OD3_kl2_.css`: sha256 `a9173a58…`
- Preserved builds: A0 original `CXsjMLVr`, A1 production `D3GKkW8L`, A candidate `pMps4Ch3`, B R2 `CPGjlIDC`, C R3 `CVmG4S9_`, C2 R4 `DaUCL1LE`, F intermediate `Cl1SxGEL`, F final `twX6wQL9`.
- Servers:
  - :4183 (local) and 192.168.29.100:4173 (LAN) both serve `index-twX6wQL9.js`.
  - The Wi-Fi IPv4 address is 192.168.29.100.
- Evidence provenance found by file times and labels:
  - R4 "refined" performance rows (`r4/final-*.jsonl`, `cardtime-1440`) are build **C2 `DaUCL1LE`**, not final.
  - `r4/stress-final-build.jsonl` (4 runs) is `Cl1SxGEL`.
  - Screenshots, MP4s and capture overhead were made after `twX6wQL9` was built (17:32–17:41) from :4183 = final.
- Correction to the R3/R4 report: the 46-run matrix (`C11bg1n7`) also had desktop `repeat` normal-CPU at **2519 ms** ("Chapter 05") and desktop `repeat` 4× at 1200 ms. Only `direct6` and throttled `slow` were reported. Re-tested on the final build below.

### Stress batch 1/4 on final `twX6wQL9` (`r5/stress-final-twX6wQL9.jsonl`, runner `tools/r5-stress.sh`)
- Phone 390x844, 13 scenarios, normal CPU: 13/13, 0 errors, 0 waiting on screen.
- Worst 912 ms (no-images, hero "Ismail Biryani"); none over 1.2 s; late-io 453 ms; no-io 0 ms.

### Stress batch 2/4 on final (phone, 4× CPU)
- 13/13 runs, 0 errors, 0 waiting on screen, none over 1.2 s.
- Worst 916 ms (reduced); late-io 290 ms; no-io 0 ms.

### Stress batch 3/4 on final (landscape 844x390, touch tablet 1194x834)
- 10/10 runs, 0 errors, 0 waiting on screen, none over 1.2 s.
- Worst 1039 ms: landscape `fast`, chapter 1 ("Rice, saffron, patience."). It was 887–892 ms on `CVmG4S9_` and 1192 ms on `C11bg1n7`, so run-to-run variance is about ±150 ms.

### Stress batch 4/4 on final (desktop 1440x900 mouse, normal and 4× CPU) — matrix complete, 46/46
- 0 errors and 0 waiting on screen in every run.
- Over 1.2 s, the same as the R3 matrix and inherited:
  - `direct6`: 1801 ms (normal) and 2548 ms (4×), "Boarding pass" (chapter 6 copy entering on activation).
  - `slow` 4×: 1763 ms, 40 runs.
  - For comparison, R2 and the candidate (`r3/stress-desktop-compare.jsonl`) measure direct6 1.62–1.79 s and slow 4× 1.53–1.80 s.
- Desktop `repeat`: 599 ms (normal) and 718 ms (4×).
- The unreported 2519 ms from the R3 matrix did not reproduce. In 9 interleaved runs (A/B/F × 3, `r5/stress-desktop-repeat-ABF.jsonl`) all three builds measured 588–605 ms. Treated as an unexplained one-off in the `C11bg1n7` run; disclosed, not hidden.

### Motion and visibility on final (`tools/r5motion.mjs`, `r5/motion-final.jsonl`, 390x844, normal and 4× CPU)
- Reading pace: 15/15 entrances were full choreography; no text faint at rest.
- Brisk flings: mostly `now` and `quick` (normal 12/4, 4× 6 now / 8 quick / 2 full); nothing faint at rest.
- Near the gate (mixed swipe speeds): 0 nodes decided twice; `data-rv-wait` re-added 0 times. There is no flip-flop because each node's mode is decided once.
- Revisit, back up through all chapters: 0 faint samples in 16 stops; nothing hidden again.
- Watchdog timers once nothing waits:
  - The 250 ms in-scroll sweep scheduled **0** timers. ✓
  - The 300 ms idle debounce is still re-armed on each scroll event (~21 per swipe) and sweeps an empty set. This is negligible, and the listener is removed on unmount.
  - Not changed: a fix would change the final build and invalidate its evidence for no customer-facing gain. Recorded as a low-severity finding.
- Background, direct chapter 6, reduced motion mid-session, no IntersectionObserver and remount on resize are covered by the 46-run matrix: 0 errors and 0 waiting on screen; no-io shows the story, with no error screen.

### Responsive composition on final
- Geometry (`tools/geom.mjs`, 20 viewports, `r5/geom-final.txt`): identical to R3 `geom-r3c` except first-text offsets of ±1–4 px (entrance transform at sample time). Header row opaque at every size. At chapter rest positions the chapter pill never overlaps text; the phone bottom bar overlaps lower text, which scrolls clear.
- Fixed-control coverage over the whole page (`tools/r5cover.mjs`, `r5/cover-final.jsonl`; 320x568, 390x844, 844x390, 834x1194 touch, 1194x834 touch and mouse, 1440x900):
  - Nothing is covered at the true page end.
  - The chapter pill never covers text.
  - WhatsApp covers the "Desserts" menu tab at one 1194x834-mouse stop; it is transient and scrolls clear.
  - The first coverage run was invalid (it read the page height before lower sections mounted) and is kept as `cover-final-INVALID-stale-max.jsonl`.

### Performance on final (interleaved, all trials kept; lab only)
- **Phone 390x844, normal CPU** (`r5/perf-fast-390.jsonl`, A vs F × 5):

  | Metric | A | F |
  | --- | --- | --- |
  | FCP | 1160 | 1240 (**+80 ms**, the R4 ~90 ms reproduces) |
  | LCP | 1544 | 1532 |
  | Hours card | 1890 | 1554 |
  | Founder | 2540 | 1740 |
  | CLS | 0 | 0 |
  | Scripted p95 / frames over 50 ms | 50 / 5 | 50 / 5 |
  | Touch fling p95 | 17 | 17 |
  | Long-task total | 561 | 606 |

- **Phone 4× CPU, set 1** (`r5/perf-slow-390.jsonl`): A FCP 4628 / F 5516; LCP 5680 / 6716; frames over 50 ms 7 / 23. F's spread was wide (4864–5872).
- **Lineage check, 4× CPU** (`r5/perf-slow-390-lineage.jsonl`, A/B/C/C2/E/F × 3, interleaved). The first round was slow for every build (5.0–5.7 s FCP); machine noise.

  | Build | FCP | LCP | Frames over 50 ms |
  | --- | --- | --- | --- |
  | A | 3660 | 4828 | 10 |
  | B | 4056 | 5072 | 14 |
  | C | 3976 | 5008 | 18 |
  | C2 | 3928 | 4928 | 10 |
  | E | 3936 | 4984 | 16 |
  | F | 3876 | 4924 | 15 |

  F is not worse than the R4 builds (C2/E). The late fixes (arm batching, opaque header) did not regress it. F is ~200 ms behind A at 4× FCP, and the restored builds (B, C, C2, E, F) all sit 200–400 ms behind A.
- Set 1's +900 ms is not reproduced by the lineage run. It is kept and reported.
- **Phone 4× CPU, set 2** (`r5/perf-slow-390-b.jsonl`, A vs F × 5):

  | Metric | A | F |
  | --- | --- | --- |
  | FCP | 3704 | 3860 (+156) |
  | LCP | 4908 | 4944 |
  | Card | 4716 | 4529 |
  | Founder | 5354 | 4604 |
  | Long-task total | 2921 | 3170 |
  | Scripted p95 / frames over 50 ms | 50 / 7 | 66.7 / 10 (the R4 regression reproduces) |
  | Touch fling p95 | 33 | 33 |
  | CLS | 0 | 0 |

- **Desktop 1440x900, normal CPU** (`r5/perf-fast-1440.jsonl`):

  | Metric | A | F |
  | --- | --- | --- |
  | FCP | 1108 | 1160 |
  | LCP | 1340 | 1312 |
  | Founder | 2443 | 1644 |
  | Scripted p95 | 49.9 | 33.5 |
  | Fling p95 | 16.9 | 16.9 |
  | CLS | 0 | 0 |

  The visible desktop hours card, measured directly (`r5/cardtime-1440.jsonl`), is A 1985–2155 and F 1415–1498 ms.
- **Initial mobile dependencies** (`tools/r5deps.mjs`, `r5/deps-390.jsonl`, cold, no scroll, × 3): A and F load the same 6 JS chunks before FCP and none after it.
  - JS 150.3 → 152.7 KB, CSS 17.3 → 18.8 KB, images 304.1 KB (same), total 475.5 → 479.4 KB.
  - FCP in this probe: A 1036–1100, F 1100–1208 ms.

### Regression test tightened (R5 coverage review)
- `SAMPLE` used to skip on-screen story images that had not loaded, which is how R2 passed. They are now reported as `image unloaded`.
- The scroll check retries an image-only issue up to 3 times, 500 ms apart (680, 1180 and 1680 ms), and fails if the image is still hidden or unloaded.
- Headings stay strict at 180 ms.
- The assertion count is unchanged (79).

## R3/R4 refinement — COMPLETE on the branch, not committed (log)

Branch `fix/cinematic-experience-restoration`, HEAD `65a7471`, nothing committed. Comparison builds preserved in `Claude Restoration Archive/builds/` (A0 `CXsjMLVr` :4191, A1 production `D3GKkW8L` :4192, A candidate `pMps4Ch3` :4194, B R2 `CPGjlIDC` :4195). R2 patch, hashes and evidence in `Claude Restoration Archive/` (git-excluded).

### Recovery (13:16, Dec 6)
- Stress matrix (task bol5zhlnq) was **still running**, not terminated: 15/46 runs written to `r3/stress-final.jsonl`, all with 0 errors, 0 nodes waiting on screen at the end. Build under test: `dist` = `index-C11bg1n7.js` on :4183. It is left running; no build into `dist` and no benchmark until it ends.
- R3 source changes present (uncommitted): header token `--header-h` and surface (Navbar, Logo, index.css), content-aware chapter pill (ChapterDock), landscape action bar step-aside and sticky lead media, tablet reel lane, pointer-aware cinema gate (useMediaQuery, index.css), height-aware desktop type (ReelShell, ReelCraft, ReelToday, ReelTomorrow), anchor `scroll-margin-top`, observer fallback (`src/lib/observerFallback.js`), latch artifacts on the reveal system (Artifact.jsx), revisit cue (`char-lift`, `artifact-float` CSS), R3 regression block (tests/browser/regression.mjs, syntax-checked, never run yet).
- Partial: R3 regression block unrun; full suite not run since R3 edits; R4 not started.

### Late-observer invisibility (investigated)
- Only in the synthetic `late-io` case (every observer callback delayed 4s): 12 text runs hidden on screen >1.2s, worst 1341ms, all chapter-1 copy ("Chapter 01", "Family Recipe" — essential, not decorative). The chapter is not blank: images and the chapter frame are visible; the copy is.
- Cause: the watchdog only swept 300ms after scrolling stopped, and the gesture + momentum kept resetting it. Not CSS scheduling or main-thread load (other scenarios release in ≤0.9s).
- Fix (source, pending rebuild): `useRevealOnce` also sweeps at most every 250ms during continuous scroll while anything still waits; above-edge nodes released by the sweep get no transition.

### Stress matrix (complete, 46/46, build `index-C11bg1n7.js`, `r3/stress-final.jsonl`)
- Phone 390x844, 13 scenarios x {normal, 4x CPU}: 0 errors, 0 nodes left waiting on screen. Over 1.2s only in `late-io` (1341ms normal, 1720ms throttled; fixed below).
- Landscape 844x390, tablet 1194x834 touch, desktop 1440x900 mouse x {slow, fast, reverse, repeat, direct6}: all within 1.2s except desktop `direct6` (1.8s / 2.5s throttled) and desktop `slow` throttled (1.6s, 39 runs) — see next.
- Desktop cinema finding (inherited, identical in R2 1.79s and candidate 1.62s, `r3/stress-desktop-compare.jsonl`): chapters sit on a horizontal track and the incoming panel slides in before it becomes active, so its copy is on screen but not yet entered. Direct blank-stage probe (`tools/blank.mjs`, `r3/blank-desktop.jsonl`): while scrubbing, normal and 4x CPU, at least 3 readable text runs are always on screen (no blank stage); during a 5-chapter jump the stage is empty for at most 97ms (R2: 197ms). No change made (would be a redesign of the cinema timeline).

### Watchdog fix verified (build `index-CVmG4S9_.js`, `r3/stress-r3d.jsonl`)
- late-io: 1341 -> 304ms (normal), 1720 -> 281ms (4x CPU). Landscape fling 1192 -> 892ms. Phone slow/fast unchanged (902 / 447ms).

### R3 checkpoint — PASSED
- `npm run lint` clean; `npm test` 3/3; `npm run build` -> `index-CVmG4S9_.js`.
- Browser suite (`REGRESSION_OUT=Claude Restoration Archive/r3/regression-r3b`): **79/79 pass** (57 original + 22 R3: header clearance and chapter pill at 390/320/667/844/1024, landscape action bar, menu anchor at header edge, touch 1194 vertical, mouse 1280x720 and 1100x800 cinema with header/edge/rail checks, no-IntersectionObserver story).
- Changed expectation (documented in the test): `scroll <y>` first run failed `["image","image"]` at 4000px — decorative artifact images 180ms into their 0.35s arrival fade. R2 had the same transient (probe `tools/img4000.mjs`: opacity 0 at 180ms in both) but passed because its lazy images had not loaded and were skipped. Titles stay strict at 180ms; images get one extra sample at 680ms and still fail if stuck.
- Archived: `builds/C-r3-CVmG4S9_` (served on :4196), `r3/r3-tracked.patch`, `r3/source/`, hashes in `SHA256SUMS.txt`.

### R4 — performance (lab, headless Chrome, this machine; not field data, not display FPS)
Interleaved A (`pMps4Ch3`, :4194) / B (`CPGjlIDC`, :4195) / C (`CVmG4S9_`, :4196), 5 trials each, order rotated, every row kept (`r4/bench-*.jsonl`, summary `tools/summ.py`). Medians [min-max]:
- 390x844 unthrottled: FCP A 1056 / B 1100 / C 1084; LCP 1424 / 1384 / 1368; hours card 1878 / 1444 / 1428; founder 2539 / 1711 / 1692; CLS 0; scripted-scroll p95 50 / 50 / 50; touch-fling p95 17 / 17 / 17, no frame over 50ms, no long animation frames.
- 390x844 4x CPU + 1.6Mbps/150ms: FCP 3840 / 3936 / 3916; LCP 4956 / 4968 / 4980; card 4822 / 4507 / 4454; founder 5457 / 4682 / 4676; CLS 0; touch-fling p95 33 / 33 / 33; **scripted-scroll p95 50 / 66.7 / 66.8, over-50ms frames 5 / 8 / 13** — the one regression left from R2.
- The earlier "50 -> 67ms unthrottled" did not reproduce under interleaving (all three 50ms).

Attribution of the throttled scripted-scroll regression:
- Trace of the scroll window (`tools/tracescroll.mjs`, `r4/tracescroll.jsonl`, 3x interleaved): A vs C per 2s at 4x — scroll EventDispatch 290 -> 650ms, TimerFire 90 -> 330, FunctionCall 1000 -> 1330, style recalc 700 -> 970ms (elements 2800 -> 4400); layout/paint ~equal; 0 forced layouts in the trace window.
- Per-handler timing (`tools/handlers.mjs`): JS in handlers is similar (A ~450ms, C ~500ms; BottomNav innerHeight read and Framer frame loop dominate in both).
- Toggle experiments (`tools/exp.mjs`, `r4/exp-scroll*.jsonl`, 3 trials each, interleaved): only "reveal entrances off" restores frames (107 -> 124; A 134) and long-frame time (900 -> 660ms). No effect beyond noise: in-scroll sweep, BottomNav listener, chapter pill, backdrop blur, looping animations, chars/blocks/draw alone, shorter entrances, opacity-only entrances.
- Fix: `useRevealOnce` releases content that enters while the page moves faster than ~1200px/s with no transition (at that speed an element moves ~20px per frame; its entrance would finish off screen). Reading-speed entrances, jump settles and slow scroll are unchanged. 2000px/s was tried first and barely fired under 4x CPU (`r4/exp-fling-gate.jsonl`).
- Result (`r4/exp-fling-gate-1200.jsonl`, 5x interleaved): frames A 130 / C 109 / D 118; over-50ms 8 / 17 / 12; long-frame ms 475 / 1047 / 786. Partial recovery; the rest is the larger restored DOM (style recalc of more elements), not reducible without removing restored content.
- Trade-off to judge on a real phone: a brisk flick into a chapter shows it settled instead of with a quick 0.35s settle.

Startup (also profiled): biggest long task is React's initial render/commit (MessagePort scheduler task in react-vendor), same size in A/B/C. Below-fold sections mount together when the sentinel is 800px away; the Radix accordion in FAQ measures its height in a layout effect (forced layout of the newly mounted DOM, ~145ms unthrottled) — identical in all builds, not changed.

### Build D (`index-DaUCL1LE.js`, archived `builds/C2-r4-DaUCL1LE`, :4199)
- lint clean, unit 3/3, browser suite 79/79 (`r4/regression-final`), stress re-run 9 scenarios all < 1.2s, 0 waiting on screen, 0 errors (`r3/stress-r4gate.jsonl`).

### Late fixes after the final benchmarks
- Reveal arming reads all positions before writing attributes (no read/write interleave before first paint). Startup long task 380 -> 350ms max, 638 -> 584ms total (`r4/arm-batch-fast-390.jsonl`); FCP unchanged.
- Unthrottled FCP is ~90ms later than A across 10 interleaved trials (A 1074, refined 1164 median); throttled FCP/LCP equal. Not attributed: not asset size (+7KB CSS, +7KB JS), not the reveal arming, not the hero CSS entrances (disabling them did not help, `r4/fcp-heroanim.txt`).
- Header surface made opaque over the header row (was 86-95%): the R4 evidence capture showed the previous section's text readable behind the logo after a menu anchor jump. R3 regression introduced in the scrim rework; fixed.
- Desktop hours-card timing: the R4 harness picked the hidden mobile copy on desktop (reads 0 for B/C). Visible card measured directly: A ~1986, B ~1497, refined ~1473ms (`r4/cardtime-1440.jsonl`).

### Final build `index-twX6wQL9.js` (CSS `index-OD3_kl2_.css`)
- Archived `builds/F-final-twX6wQL9`, hashes in `SHA256SUMS.txt`, tracked patch `r4/final-tracked.patch`, untracked sources `r4/final-source/`.
- Gates: `npm test` 3/3, oxlint exit 0, build reproducible, `npm audit --omit=dev` 0 vulnerabilities, `git diff --check` clean, no console/debugger/sourcemaps/harness globals in dist. Browser suite 79/79 (`r4/regression-final3`).
- Evidence: `Claude Final Testing/` — 15 PNG (R2 vs refined), 3 H.264 MP4 at 30fps with metadata and playback checks, test results, Review.html. R2 evidence preserved byte-identical in `r2-evidence/Claude Final Testing (R2 review)`.
- Capture overhead (separate runs, `r4/capture-overhead.jsonl`): rAF frames -1.7%, over-50ms 6 -> 10.
- LAN preview: http://192.168.29.100:4173/ (existing vite preview of repo `dist`, serves `index-twX6wQL9.js`). Wi-Fi briefly reported 192.168.0.118 during the session; if the address changes again, restart the preview on the new address. No firewall or port-forwarding changes made.

### Remaining
- Physical Android and iPhone testing (feel of the fling gate above ~1200px/s, real smoothness).
- Throttled scripted-scroll pacing regression from R2 only partly recovered (over-50ms frames A 6 / refined 10).
- Unthrottled FCP +~90ms vs A, unattributed.
- Desktop cinema: incoming chapter copy appears only on activation (inherited, unchanged).
- Nothing committed, pushed, merged or deployed.

## Cinematic restoration (December 6, 2026) — complete on the branch, not committed

- Branch: `fix/cinematic-experience-restoration`, created from `65a7471`. `65a7471` is untouched and stays the rollback point. Nothing committed, pushed, merged or deployed.
- Baselines built in isolated worktrees (scratchpad, detached): original `50e5159` (local entry `index-CXsjMLVr.js`), production source `ecf8a23` (local build `index-D3GKkW8L.js`; the Vercel build of the same commit is `index-D2nFWU-1.js`), candidate `65a7471` (`index-pMps4Ch3.js`, served from a backup copy of `dist`).
- Evidence and review page: `Claude Final Testing/` (git-excluded, not in `public/`).

### Root causes confirmed

1. Original blackout (`50e5159`): every phone chapter element animated `opacity: 0 → 1` on `active`, and `active` was a single chapter chosen from the middle 40% of the screen. Measured: at rest, chapter 4's title and paragraph sat below 0.25 opacity while on screen; on fast reverse scroll 6 of 6 visible story elements were dark.
2. Phase 6 fix (`ecf8a23`, `65a7471`): the entrances were deleted rather than re-triggered. Measured on a fresh jump into each chapter: original 10–11 animated elements per chapter, production/candidate 0–2. That is the "static" feeling.
3. Hero: business essentials (hours card, founder names, tagline) waited on a Framer timeline (0.9–1.1s delay); fully readable only near 2.5s. The "faint" candidate frame and the missing desktop hours card in the old comparison were captures taken mid-fade, not a rendering defect.
4. Desktop chapter 6 WhatsApp button: Framer entrance with a 1.6s delay. Same capture-timing cause. Not removed.
5. Tablet: the horizontal cinema mounted from 768px wide. At 768×1024, 834×1194, 1024×768 and 1112×834, chapter 1 copy ran under the polaroid; at 1024×768 chapter 4 cards and chapter 5 copy were cut by the bottom edge; chapter 3's wordmark crowded the header.
6. Landscape phone: a rule capped every lead picture at 4.75rem tall above the copy, leaving most of the width unused.
7. Menu overlap: the header is fully transparent, so the previous section's copy slid under the logo.
8. Chapter dock: a bare outline over copy; when hidden it still caught taps (inner `pointer-events-auto`).
9. Chapter 6 routes used `Math.random()` during render and redrew on every active change.

### Changes

- `STORY_CINEMA_QUERY` and the `cinema` CSS variant: `(min-width: 1100px) and (min-height: 700px)`. Below that the vertical story is used, with a tablet composition (zoomed chapter column) and a two-column landscape composition (`index.css`).
- `useRevealOnce` + `[data-reveal]`: one-way CSS reveals for every phone chapter (chip, lead picture, kinetic letters, copy, cards, map and route drawing). Never re-hidden; armed only when an IntersectionObserver exists and motion is allowed; a short settle for elements first seen deep in the viewport (jumps, flings).
- Artifacts on phones latch once placed (`latch`).
- Hero, hours card, header and floating WhatsApp entrances are CSS animations with a shorter timeline.
- Phone hero: the storefront band sits behind the headline with feathered edges; supporting copy has a legibility shadow.
- Header scroll scrim (shorter on viewports under 500px tall). Dock: solid tinted pill (backdrop blur removed for scroll cost), tucks while scrolling down on short screens, hidden dock no longer catches taps.
- Floating actions shown from 768px wide (tablets no longer lose the WhatsApp control).
- Desktop chapter 1 polaroid width respects the copy column; chapter 3 wordmark scales with height.
- Browser suite: tablet cinema expectation replaced by vertical-story and copy-collision checks at 768×1024 and 1024×768, a cinema collision sweep at 1180×820, hero-readable-by-2s, reveals-armed, reveals-settle, reveals-never-rehide, reduced-motion-arms-nothing. `REGRESSION_OUT` added so runs need not overwrite the Phase 6A record (it was overwritten once during this work and restored from `phase-06a-baseline-verification/failed-evidence/regression.json`).

### Measured results (lab, headless Chrome on this machine; not field data)

- Final entry: `index-CPGjlIDC.js` (124.11 kB, 27.77 kB gzip). CLS 0 in every trial of every build.
- Unthrottled 390×844, interleaved A/B, 6 cold loads each (candidate `65a7471` vs restored): FCP 1258 → 1326 ms (within run-to-run noise; disabling all CSS entrances did not move it earlier), LCP 1632 → 1626 ms, founder names fully readable 2598 → 1789 ms, hours card 1950 → 1612 ms, longest task 361 → 382 ms, rAF gap p95 during a scripted story scroll 50 → 67 ms.
- 4× CPU + slow 4G, back to back, 5 loads each: FCP 4548 → 4960 ms, LCP 5612 → 6172 ms, founder 6095 → 5707 ms, scroll p95 50–67 → 83–133 ms. The restored build is slower to first paint under throttling and costs roughly one to two frames more at p95 while scrolling. Not hidden: listed below.
- Motion: elements animating on a fresh jump into each phone chapter, restored 10 / 13 / 11 / 11 / 12 / 9 (original 10–11, production and candidate 0–2). Blackout sweep: 0 dark elements late in a chapter and 0 on fast reverse scroll (original: 6 of 6 on reverse).
- Startup long task (all builds, ≈330–480 ms unthrottled, ≈2.1–2.5 s at 4× CPU) is the first React commit plus the first full style/layout pass. Not changed here. Remedy for a later phase: mount chapters below the first screen lazily.

### Verification on `index-CPGjlIDC.js`

- `npm test` 3/3, `npm run lint` clean, `npm run build` clean, `git diff --check` clean, `npm audit` and `npm audit --omit=dev` 0 vulnerabilities.
- `npm run test:browser` with `REGRESSION_OUT="Claude Final Testing/test-results"`: see that folder's log; the Phase 6A record under `qa-evidence/` is unchanged.

### Remaining (not fixed here)

- Scroll p95 about one frame worse than the candidate unthrottled, one to two frames under 4× CPU; throttled FCP/LCP about 0.4–0.5 s later in back-to-back trials.
- 1180×820 cinema: chapter 1 polaroid's right edge sits slightly under the chapter dock panel.
- Fixed dock and floating WhatsApp/top buttons cover the bottom of tablet and landscape content while it scrolls past (overlay by design, but they cover the chapter 5 stats card at 1024×768 at rest).
- 320×568 is still tight.
- The header scrim dims the top ~2 rem of content scrolling under it.
- No physical Android or iPhone testing; Lighthouse not run; no field Core Web Vitals.
- Licensing, owner-supplied facts and domain items from earlier phases are still open.
- Release recommendation: NO-GO until the physical-device pass and owner review.

## Current (before the restoration)

- Phase: 7 — production readiness. Local checkpoint created. Not deployed.
- Task: none in progress. The next action is the owner’s answers in `qa-evidence/phase-07-production-readiness/owner-decisions.md`, then device checks.
- Branch: `fix/phase-06b-desktop-navigation`
- Checkpoint: `65a7471a7a95296320ea2f904610dc7103fe1ef9`
- Parent: `ecf8a23643af4ea2045692c20966d50f4ccc5b9d`
- Message: `fix: stabilize mobile and desktop experience, security, accessibility and SEO`
- Uncommitted: `docs/DEVELOPMENT_STATUS.md` only. This note was written after the checkpoint. QA evidence remains untracked. Nothing is pushed, merged, or deployed.
- Release candidate: `dist/assets/index-pMps4Ch3.js`, SHA-256 `C5CF5965F80986B02C74F7F7711616757C37220B3DB1DF89E6AAC17B6E62C9D8`. CSS `index-BwH75E5W.css`. Desktop scroll chunk `desktop-scroll-B8xY-kgd.js`, hash unchanged.
- Private preview: `http://192.168.29.100:4173/` serves `index-pMps4Ch3.js`. This is not production.
- Public site: `https://ismail-biryani-addanki.vercel.app/` still serves `index-D2nFWU-1.js`. `https://ismailbiryani.com/` still shows Launching Soon.
- Exact next action: wait for the owner. Do not commit or deploy.

## What Phase 7 changed

External menu, gallery, and craft photographs are described as photographs. Local restaurant photographs were not relabeled. No photograph was replaced, and no Wikimedia credit was inserted. Business claims were not edited.

## Verification on `index-pMps4Ch3.js`

| Command | Exit | Result |
| --- | --- | --- |
| `npm test` | 0 | 3 passed |
| `npm run lint` | 0 | no diagnostics |
| `npm run build` | 0 | entry `index-pMps4Ch3.js` |
| `npm run test:browser` | 0 | two runs, 45 assertions, 0 failures |
| `git diff --check` | 0 | clean |
| `npm audit` | 0 | 0 vulnerabilities |
| `npm audit --omit=dev` | 0 | 0 vulnerabilities |

Phone preloads are the app, rolldown runtime, icons, React, Framer Motion, and shared. The Phase 6A failure JSON remains at `qa-evidence/phase-06-quality-reliability/test-results/regression.json`.

## 89-task inventory

Denominator remains 89. Passed 74. Failed 0. In progress 1 (L9). Implemented, not tested 0. Not started 10 (G8, I1, I2, I3, I4, I5, J2, L4, L6, L8). Blocked 4 (H1, H2, H3, H6). Unknown 0.

The alternative-text wording does not close the image-permission tasks.

## Release recommendation

NO-GO. Owner facts, photograph permission, the domain, both physical devices, and an explicit deploy instruction are still open. The plans are in `qa-evidence/phase-07-production-readiness/`.

## Permanent constraints

- Do not reset, revert, stash, discard, commit, push, or deploy unless the owner asks.
- Do not change DNS, Vercel, or Search Console unless the owner asks.
- Do not overwrite the failed Phase 6A regression JSON.
- Do not report a physical-device pass, a screen-reader pass, a Lighthouse score, or the original blackout suite as executed.
