---
name: design-critique-impeccable
description: Design critique, visual polish and motion review for Ismail Biryani, adapted (text only) from Impeccable - critique rubric, polish checklist, animate guidance and craft floor. Use for a structured critique of an existing screen, a polish pass, or reviewing whether motion and composition feel generic.
---

# Design critique (adapted from Impeccable)

Source: github.com/pbakaus/impeccable @ `ea6c368455ab63a77ae59aabe933fa560691c019`, `plugin/skills/impeccable/reference/` (Apache-2.0, `LICENSE`).
**Modification:** every line that runs the Impeccable binary (`scripts/impeccable …`) was removed.
- **Never** download or run the Impeccable launcher or binary, or its hooks.
- To view a screen, use the project's own tools instead: the built-in browser, or the sweep scripts in the prototype worktree.

## Use
- **Critique:** read `reference/critique.md` and score with `reference/critique-rubric.md`.
  - Ground every point in a screenshot at a real viewport (phone first).
  - Report findings ranked by impact, each naming the element and a concrete change.
- **Polish pass:** `reference/polish.md` + `reference/craft-floor.md`.
- **Motion review:** `reference/animate.md`, together with `ismail-cinematic-motion` (project standards win).

## Project constraints
- `DESIGN.md` defines the brand. Its brand signatures are approved choices, not "AI tells":
  - eyebrows;
  - middle-dot meta lines;
  - fire-gradient accent phrases;
  - chapter labels;
  - black and gold.
- A critique is a review: propose, don't redesign approved components without the owner's approval.
- Ignore Impeccable's own setup steps (PRODUCT.md, `init`, `live`, `pin`, `foundations`).
