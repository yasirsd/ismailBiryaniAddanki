/**
 * Cross-page Back/Forward into the home page.
 *
 * When the browser restores the home page without its back-forward cache
 * (a normal reload of the history entry), its own scroll restoration runs
 * against a page that is not finished: React has not rendered yet, the
 * sections below the story mount later from a 128px placeholder, their
 * chunks load lazily, and on the desktop cinema the pins add their spacers
 * after that. The browser clamps the saved position to the short page and
 * gives up, so a reader who left from the menu gateway came back at the top,
 * at the story, or at the footer (scroll anchoring on the growing page).
 *
 * The fix records where the reader was as a content anchor (block + offset)
 * in this history entry when the page is hidden, and on a Back/Forward load
 * that has such a record the home page restores it itself, once, after the
 * page is complete (see BelowFold in App.jsx). The browser's restoration is
 * switched off only for that load and switched back on afterwards.
 * Pages restored from the back-forward cache keep their scroll position and
 * are not touched.
 */

const KEY = 'homeScroll'

/** Top-level blocks of the home page, in order: Hero, story, then each
 * section below the fold (the children of BelowFold). */
export function homeBlocks() {
  const main = document.getElementById('main')
  if (!main) return []
  const out = []
  for (const child of main.children) {
    if (child.hasAttribute('data-below-fold')) out.push(...child.children)
    else out.push(child)
  }
  return out
}

/** Records the reading position in the current history entry. */
export function saveHomePosition() {
  try {
    const blocks = homeBlocks()
    let anchor = null
    for (let i = 0; i < blocks.length; i++) {
      const r = blocks[i].getBoundingClientRect()
      if (r.bottom > 0) {
        anchor = { i, offset: Math.round(-r.top), ratio: r.height > 0 ? -r.top / r.height : 0 }
        break
      }
    }
    const state = history.state && typeof history.state === 'object' ? history.state : {}
    history.replaceState(
      { ...state, [KEY]: { y: Math.round(window.scrollY), w: window.innerWidth, n: blocks.length, anchor } },
      ''
    )
  } catch {
    // History may be unavailable (sandboxed frames); the browser default applies.
  }
}

/** The position to restore on this load, or null. Read once per document. */
export const pendingHomeRestore = (() => {
  if (typeof window === 'undefined') return null
  try {
    const nav = performance.getEntriesByType?.('navigation')?.[0]
    if (nav?.type !== 'back_forward') return null
    const saved = history.state?.[KEY]
    if (!saved || !(saved.y > 0)) return null
    // The browser must not move the page while it is still being built.
    history.scrollRestoration = 'manual'
    return saved
  } catch {
    return null
  }
})()

/** Where the saved position is in the page as it is laid out now. */
export function homeRestoreTarget(saved) {
  const blocks = homeBlocks()
  const block = saved.anchor && blocks.length === saved.n ? blocks[saved.anchor.i] : null
  if (!block) return saved.y
  const r = block.getBoundingClientRect()
  const top = r.top + window.scrollY
  // Same width: the same pixel offset into the block. Another width (a
  // rotation or fold): the same fraction of the block.
  const into = window.innerWidth === saved.w ? saved.anchor.offset : saved.anchor.ratio * r.height
  const max = document.documentElement.scrollHeight - window.innerHeight
  return Math.max(0, Math.min(Math.round(top + into), max))
}

/** True once nothing the page is still loading can move the target. */
export function homeLayoutPending() {
  return !!document.querySelector('[data-story-loading], [data-section-pending]')
}

export function finishHomeRestore() {
  try {
    history.scrollRestoration = 'auto'
  } catch {
    // ignore
  }
}
