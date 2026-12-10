---
name: ismail-cinematic-motion
description: Ismail Biryani engineering and artistic standards for cinematic motion - parallax, scroll-driven storytelling, pinned scenes, 3D and touch carousels, fluid/ripple/pour/silk/steam effects, page transitions, menu-book page turns and Liquid Glass interactions. Use before designing, building, reviewing or debugging any animation or visual effect in this project.
---

# Ismail cinematic motion

Project rules in `CLAUDE.md` and `DESIGN.md` §10 come first. Pair with `gsap-scrolltrigger`, `gsap-timeline`, `gsap-core`, `gsap-performance` and `gsap-react` for API detail. Project corrections to those skills always win. In particular, HIGHER `refreshPriority` refreshes first, and the story pin keeps `refreshPriority: 1`.

## Intent
Motion is meaningful, not decorative:
- the dum seal opening;
- steam rising;
- the story moving through time;
- the book's pages turning.

**One orchestrated moment per screen.** Richness comes from composition, depth and timing, not from stacking effects.

## Non-negotiables
1. **Follow the hand.** Scroll and touch drive progress (scrub/drag), with continuous motion through direction changes and no snapping, so a reversed scroll plays the same path backwards. Time-based tweens are only for UI responses and entrances.
2. **Stable geometry.** Never animate layout properties (top, height, margin) on scroll. Use transform and opacity, and reserve space up front. A pin must not change the document height after `refresh()`, or scroll positions jump.
3. **No scroll jumps.** Do not call `scrollTo` from effects. Let ScrollTrigger order pins by page position, and create or refresh in page order. A lazy section must refresh after it mounts (as the Ceremony does).
4. **Never blank.** Content is visible by default in HTML and CSS; animation only enhances. Any "start hidden" state needs a fallback (`useRevealOnce` watchdog, `observerFallback`) and must be visible without JS, in screenshots and in tall-viewport renderers (SEO-26 lesson).
5. **Navigation is sacred.** Anchors, the chapter dock, the bottom bar, the drawer and the book's Back behaviour must keep working mid-animation. Effects never intercept wheel or touch events.
6. **Lifecycle.**
   - Every GSAP setup lives in `gsap.context()` (or `gsap.matchMedia()`) and is reverted on unmount and breakpoint change.
   - Kill observers, `requestAnimationFrame` loops, listeners and WebGL resources.
   - React StrictMode double-mounts in development, so setups must be idempotent.
7. **Fix causes, not symptoms.** Do not reduce parallax intensity or remove a layer to hide jitter. Find the cause first, typically:
   - transform fighting between libraries;
   - subpixel snapping;
   - image decode during scroll;
   - layout thrash;
   - Lenis and ScrollTrigger out of sync;
   - `will-change` overuse.
8. **Graceful fallback.** If WebGL, a shader or a worker fails (no context, context lost, low memory or reduced motion), show the designed static composition (still frame, poster or CSS layer). It must not be blank or broken, and must keep the same layout.

## Engine boundaries
- **Desktop cinema** (`cinema` variant): GSAP ScrollTrigger and Lenis (`src/providers/desktopScroll.js`). Pacing is in `src/lib/cinemaPacing.js` (story 1.5, Ceremony 3.0); don't change it without approval.
- **Phones and tablets:**
  - native scrolling only (no Lenis, no ScrollSmoother, no `normalizeScroll`, no snapping);
  - use IntersectionObserver, CSS scroll-driven animations where supported (with a fallback), or ScrollTrigger without pinning long sections;
  - the desktop engine must never load on mobile.
- **Menu book:** reuse the existing engine (`src/components/menu-book/`). Page turns, history entries and scroll restoration are verified behaviour; don't rebuild them.

## Effect standards (future prototypes, one at a time, behind a flag)
| Effect | How |
|---|---|
| Parallax | 2-4 depth layers with transform-only translation, scale ≤ 1.15 to avoid soft images, rounded to device pixels on mobile, and pre-decoded images (`decode()`) |
| Scroll-driven 3D / touch 3D carousel | CSS 3D transforms first. Use WebGL (Three.js, deferred until the rendering architecture is chosen) only when depth, lighting or material really need it. Drag has inertia and stays clamped; keyboard and button alternatives are required; every card remains a crawlable link |
| Fluid, ripple, pour, silk | A shader on a single canvas layer at reduced resolution on mobile (DPR ≤ 1.5); pause off-screen; the static image underneath is the fallback |
| Steam, particles, atmosphere | CSS or canvas with budgeted counts; pause off-screen and when the tab is hidden |
| Page transitions | View Transitions API where supported, otherwise a crossfade; must not block navigation or break Back |
| Liquid Glass | Keep the `glass-*` language; press feedback changes colour and border only; no animated blur |

## Process
1. **Brief:** say what the motion means and where the one moment is.
2. **Prototype:** build in an isolated worktree with a `?fx=` flag.
3. **Measure** on a mid-range Android profile and an iPhone:
   - frame times;
   - long tasks;
   - memory;
   - GPU (no sustained dropped frames during scroll).
4. **Check behaviour** in reverse scroll, fast flicks, resize/fold, orientation change, reduced motion and failure mode.
5. **Run `ismail-quality-assurance`**, then the owner checks on a device, then integrate.
