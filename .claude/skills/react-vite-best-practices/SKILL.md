---
name: react-vite-best-practices
description: React 19 + Vite performance rules adapted from Vercel's react-best-practices (Next.js and server rules removed) - re-render control, rendering cost, bundle splitting, client event handling and JS hot paths. Use when writing, reviewing or optimising React components in this project.
---

# React + Vite best practices (adapted)

Adapted from vercel-labs/agent-skills `skills/react-best-practices` @ `5a37a6329fbad3666c3207392a6a7c0110e92efb`. The rule files in `rules/` are upstream text; read only the ones relevant to the task.

**Removed:** all `server-*` rules, `async-api-routes` and `rendering-hydration-*` (they need Next.js, server components or SSR). Where a rule mentions Next.js, apply this translation:
- `next/dynamic` → `React.lazy()` + `Suspense`, or a dynamic `import()`. The project already lazy-loads the menu book and below-fold sections. Keep `vite.config.js` `manualChunks` and `modulePreload` exclusions intact.
- `next/script` / `next/image` → plain `<script defer>` / `<img>` with width, height, `loading` and `decoding`, plus the project's webp widths.
- SWR/data fetching rules: this site is static, with no runtime data fetching. Ignore them unless that changes.

**Priorities for this project:**
1. **`rerender-*`:**
   - keep scroll-driven values out of React state (use refs or GSAP);
   - use `rerender-use-ref-transient-values` for scroll and pointer progress.
2. **`rendering-content-visibility`, `rendering-conditional-render`, `rendering-activity`:** for long off-screen sections. Never hide content from crawlers or no-JS readers.
3. **`bundle-*`:** keep the desktop engine and effects out of the mobile path (`bundle-conditional`, `bundle-dynamic-imports`, `bundle-defer-third-party`).
4. **`advanced-*`:** stable handlers for GSAP/observer callbacks; initialise once under StrictMode.
5. **`js-*`:** only in hot paths (scroll handlers, rAF loops).

Project rules (`CLAUDE.md`, `ismail-*` skills) take precedence. Do not add dependencies.
