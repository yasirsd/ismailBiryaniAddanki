import { useEffect, useRef } from 'react'
import { sections } from './sections'

// The book's contents, always in view while it is open: a rail of categories
// (in the header, or in a row under it) or, where the window is wide enough,
// a sidebar. It sits outside the page stage, so scrolling it never turns a
// page. The category being read is marked and kept in view, without pulling
// the rail away from a reader who is scrolling it.
export default function CategoryNav({ placement, activeId, starts, numberOf, onPick, reduced, hidden }) {
  const scroller = useRef(null)
  const userAt = useRef(0)
  const first = useRef(true)
  const side = placement === 'side'

  useEffect(() => {
    const el = scroller.current
    const chip = activeId && el?.querySelector(`[data-section="${activeId}"]`)
    if (!chip) return
    const instant = first.current || reduced
    first.current = false
    // leave the rail alone while the reader is moving it
    if (!instant && performance.now() - userAt.current < 1500) return
    const a = side ? chip.offsetTop : chip.offsetLeft
    const size = side ? chip.offsetHeight : chip.offsetWidth
    const view = side ? el.clientHeight : el.clientWidth
    const at = side ? el.scrollTop : el.scrollLeft
    if (a >= at + 8 && a + size <= at + view - 8) return
    const to = Math.max(0, a - (view - size) / 2)
    el.scrollTo({ [side ? 'top' : 'left']: to, behavior: instant ? 'instant' : 'smooth' })
  }, [activeId, side, reduced, placement])

  const touch = () => { userAt.current = performance.now() }

  return (
    <nav
      className={`mb-cats is-${placement}`}
      aria-label="Menu categories"
      inert={hidden || undefined}
      aria-hidden={hidden || undefined}
    >
      {side && <div className="mb-cats-h">Contents</div>}
      <ul
        className="mb-cats-list"
        ref={scroller}
        onPointerDown={touch}
        onWheel={touch}
        onTouchStart={touch}
      >
        {sections.map((s) => {
          const on = s.id === activeId
          const n = side && starts ? numberOf(starts[s.id]) : null
          return (
            <li key={s.id}>
              <button
                type="button"
                className={`mb-cat${on ? ' is-on' : ''}`}
                data-section={s.id}
                aria-current={on ? 'true' : undefined}
                onClick={() => onPick(s.id)}
              >
                <span className="mb-cat-t">{s.title}</span>
                {n != null && <span className="mb-cat-n">{n}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
