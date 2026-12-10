---
name: ismail-mobile-performance
description: Ismail Biryani standards for phones, foldables (cover and unfolded), tablets and desktop - budget Android and iPhone Safari performance, adaptive effect tiers, GPU/memory budgets, WebGL context loss, safe areas, browser toolbars, fold/orientation continuity and reduced motion. Use when building or reviewing anything that runs on mobile or affects load, scroll or rendering performance.
---

# Ismail mobile performance

Phones are the first audience (`CLAUDE.md` priorities). Mobile users get the same creative identity through suitable rendering, not a stripped-down site.

## Device matrix (verify every visual change)
| Class | Viewports (CSS px) | Notes |
|---|---|---|
| Budget/mid Android (Chrome) | 360×780, 390×844 | CPU 4× slowdown profile, DPR 2-2.75 |
| iPhone Safari | 375×812, 390×844, 402×874, 430×932, 440×956 | Toolbar collapse, `svh/dvh`, safe areas, no `requestIdleCallback` |
| Narrow / foldable cover | 280-344 wide, 320×568 | Must not overflow; compact header (≤ 640 tall) |
| Foldable unfolded | ~673-884 wide, near-square | Tablet layout; keep chapter and scroll position across fold changes |
| Landscape phone | 844×390 | No bottom bar, story pill above the safe area |
| Tablet | 768×1024, 1024×768 (touch) | Vertical story; not the desktop cinema |
| Desktop | 1280×800, 1440×900 | Cinema; must look unchanged unless approved |

Also test at 125% text size and with 47 px top / 34 px bottom safe areas. Physical-phone acceptance by the owner is the final check.

## Budgets (mobile)
- **Main thread:** no long task over 50 ms during scroll. Mobile TBT should improve, never worsen (Lighthouse baseline: 630 ms; LCP 5.6 s).
- **Animation:** transform and opacity only. Avoid scroll-time `backdrop-filter` on large scrolling areas (glass on phones is near-opaque for this reason).
- **Effect tiers,** chosen once at start from `matchMedia`, `navigator.hardwareConcurrency`, `deviceMemory` (where available), DPR, `prefers-reduced-motion` and a short first-frame probe:
  - **Tier 0:** static composition.
  - **Tier 1:** CSS layers and transforms.
  - **Tier 2:** canvas or WebGL at reduced resolution (DPR ≤ 1.5).
  - **Tier 3:** full WebGL (desktop or high-end only).
  - Downgrade at runtime if frame time stays above about 20 ms.
- **No idle loops:**
  - `requestAnimationFrame` only while visible and moving;
  - pause on `visibilitychange`, off-screen (IntersectionObserver) and when reduced motion is set.
- **GPU and memory:**
  - one WebGL context per page at most on mobile;
  - textures sized to the display, `dispose()` on unmount;
  - handle `webglcontextlost`/`restored` by falling back to tier 0 or 1 and rebuilding.
- **Loading:**
  - nothing heavy in the first paint;
  - lazy-load effect chunks after the hero is interactive;
  - preserve `vite.config.js` `modulePreload` exclusions;
  - the desktop engine (Lenis, desktop scroll, StoryDesktop) must not load on mobile. Verify in the network panel.

## Scrolling and viewport
- **Scrolling:** native on phones and tablets. No Lenis, no scroll hijacking or snapping, and no `preventDefault` on touch or wheel, except inside an explicit drag surface that has a non-drag alternative.
- **Viewport height:**
  - use `svh`/`dvh` deliberately (the hero uses `100vh; 105svh`);
  - fixed UI uses `--safe-top`/`--safe-bottom`;
  - don't resize layouts on toolbar show/hide (ScrollTrigger `ignoreMobileResize` behaviour; no refresh on every resize).
- **Fold, unfold and rotation:**
  - recalculate once (debounced);
  - restore the reading position (current chapter or section);
  - never leave pins or overlays in a stale state.

## Accessibility and resilience
- `prefers-reduced-motion`: motion becomes state changes; loops stop; scrub becomes a still.
- Every effect has a visible, usable fallback. If anything fails, the content and navigation remain.
- Touch targets ≥ 44×44 with non-overlapping hit areas.
