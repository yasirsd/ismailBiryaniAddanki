# Skill inventory (project scope)

Reviewed 2026-12-10. All skills are copied text (no symlinks, no auto-update, no hooks, no executables). They live in `.claude/skills/`, which is untracked by git. To update a skill: re-clone the source at a new SHA, review the diff, copy it, and update this file.

| Skill | Source @ reviewed commit | Status | Purpose / invoke when | Restrictions |
|---|---|---|---|---|
| ismail-cinematic-motion | project | Authored | Any animation or effect work | Project rules first |
| ismail-mobile-performance | project | Authored | Phones, foldables, tablets, performance | — |
| ismail-quality-assurance | project | Authored | Before integration or release; after risky changes | Never weaken tests |
| gsap-scrolltrigger | greensock/gsap-skills @ aed9cfd | Installed, **1 correction** | Scroll-linked animation, pins, parallax | refreshPriority: higher = first |
| gsap-core | same | Installed verbatim | Tweens, easing, `matchMedia`, reduced motion | — |
| gsap-timeline | same | Installed verbatim | Sequencing and choreography | — |
| gsap-performance | same | Installed verbatim | Jank, transforms, `will-change` | — |
| gsap-react | same | Installed verbatim | GSAP lifecycle in React | Project uses `gsap.context()`; do not add `@gsap/react` without approval |
| web-design-guidelines | vercel-labs/agent-skills @ 5a37a63 | Installed verbatim | UI, accessibility and UX review (`file:line` findings) | Review only; snapshot hash mismatch noted |
| frontend-design | anthropics/skills @ c82f95b | Installed verbatim | New visual design and creative direction | DESIGN.md brand signatures win |
| react-vite-best-practices | vercel-labs/agent-skills @ 5a37a63 | Adapted (57 of 70 rules) | React performance in Vite | No Next.js/server rules |
| design-critique-impeccable | pbakaus/impeccable @ ea6c368 | Adapted (5 reference docs) | Critique, polish, motion review | Never run the Impeccable binary |

**Not installed:**
- **gsap-plugins** (deferred: ScrollSmoother overlaps Lenis; load the docs when a specific plugin is chosen).
- **gsap-utils** and **gsap-frameworks** (low value or not applicable).
- **Impeccable plugin and hooks** (rejected: executable hooks on every edit, and a binary download).
- **taste-skill** (rejected for install: its symlink installer auto-updates via `git pull`, its Node gate scripts are heavy, and it restricts shaders and WebGL to tech pages; principles distilled into `DESIGN.md` and the review below).
- **awesome-design-md** (reference only).
- **Three.js and WebGL skills** (deferred until the rendering architecture is chosen).
- **webapp-testing** (deferred: the project's own Chrome harness covers it).
