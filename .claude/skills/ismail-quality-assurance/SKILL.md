---
name: ismail-quality-assurance
description: Ismail Biryani permanent regression safeguards and release gate - chapter blackouts, scroll sensitivity, chapter/Ceremony jumps, pin races, scroll-position loss, breakpoint transitions, overflow, overlapping or small touch targets, menu-book regressions, resource use and deployment mistakes. Use before proposing any change for integration or release, and after any change to scrolling, story, Ceremony, menu book, layout or hosting.
---

# Ismail quality assurance

## Protected behaviour (never change without explicit approval)
- **Desktop pacing:** story 1.5, Ceremony 3.0 (`src/lib/cinemaPacing.js`).
- **Story pin:** `refreshPriority: 1` (`StoryDesktop.jsx`). A HIGHER priority refreshes first. This keeps the lazily created Ceremony pin after the story's scroll length; without it the Ceremony did not pin and its dots jumped.
- **Mobile scrolling:** native. Desktop: Lenis with GSAP only under the `cinema` gate.
- **Menu book:** page turns, contents, history entry, Back/Escape close and exact scroll restoration.
- **Production identity:** `96731d1` / `ea620f56`, F1 `764de365`.

## Automated gates (run all; never weaken or delete an assertion)
```
npm run lint
npm test                    # unit: hosting, business data, menu catalogue, images
npm run build
npm run test:browser        # site regression
npm run test:menu-book
npm run test:scroll-pacing
```
If a test fails, fix the code or show the owner why the expectation itself must change; don't edit the test to pass.

## Known failure classes: check each when relevant
| Class | What to check |
|---|---|
| Mobile chapter blackout | Every chapter has visible content at every scroll position: no element stuck at opacity 0; the `useRevealOnce` watchdog and `observerFallback` work; works in a tall non-scrolling render |
| Scroll sensitivity / pacing | One wheel or trackpad flick crosses the intended distance (`test:scroll-pacing`) |
| Chapter / Ceremony jumps | Dock and anchor jumps land with headings below `--header-h` and clear of the bottom bar; Ceremony stage index does not skip |
| Pin initialisation race | Load with a cold cache and with the Ceremony chunk resolving before and after the story; ScrollTrigger order is correct after `refresh()` |
| Scroll-position loss | Book open and close, drawer, Back/forward, resize, rotation and fold keep the position |
| Breakpoint transitions | Resize across 767/768, 1099/1100, 640 and 699/700 tall: no stale pins, no double engines, no blank sections |
| Horizontal overflow | `scrollWidth === innerWidth` at all matrix widths (`ismail-mobile-performance`) |
| Touch targets / overlap | Every interactive element ≥ 44×44; no hit areas overlap (pairwise check); fixed UI never covers a destination |
| Resource use | No new long tasks during scroll; rAF loops idle when off-screen; WebGL disposed; memory stable after 3 cycles of book open and close |
| Content rules | No prices; only the 30 published dishes; photo disclosure and credits present; hours match `index.html` JSON-LD |

## Evidence
- Reuse the existing harnesses: the `tests/browser/*`, plus the prototype sweep tools in `../ismail-proto-2b0/scripts/proto-pages/` (`measure.js`, `sweep.cjs`, `final.cjs`).
- Archive outputs under `Claude Restoration Archive/`. Re-test only what a change can affect.

## Release gate (deployment)
1. The owner has accepted the integrated candidate on a physical phone, and has approved the release explicitly in chat.
2. Clean tree on the release commit; all automated gates pass; `npx wrangler@4 deploy --dry-run` reviewed.
3. Staged upload first if available. Record the new and previous version IDs, and confirm the rollback command works.
4. **After the deploy:**
   - the live HTML references the new bundle;
   - headers, redirects (`www` → apex, `/index.html` → `/`) and the TLS certificate are correct;
   - smoke-test on a phone.
   - Never alter DNS, Cloudflare settings or billing as part of a release without separate approval.
