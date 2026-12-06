// Shared column for the phone story. The shell is at least one screen
// tall and grows with the chapter, so short chapters still fill the
// viewport and taller ones join the page scroll.
export const reelFlowClass = 'reel-flow relative z-10 flex w-full flex-1 flex-col'

export function reelFlowStyle(gap = '0.75rem') {
  return {
    paddingTop: 'var(--reel-safe-top)',
    paddingBottom: 'var(--reel-safe-bottom)',
    paddingLeft: 'var(--reel-safe-left)',
    paddingRight: 'var(--reel-safe-left)',
    justifyContent: 'safe center',
    gap,
  }
}

/**
 * Props for a one-way scroll reveal (see useRevealOnce and index.css).
 * `delay` staggers siblings that enter together; `y` is the rise.
 */
export function reveal(delay = 0, y, extra) {
  const style = { '--rv-delay': `${delay}s` }
  if (y != null) style['--rv-y'] = y
  return { 'data-reveal': extra ?? '', style }
}
