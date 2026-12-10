import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'

/**
 * Opens the menu book over the /menu/ page. The book engine (MenuBook) is
 * unchanged; this is the opener that used to live in the home page's menu
 * section (R7/M3): history entry, Back and Escape, scroll and focus
 * restoration, the lazy chunk and its failure state.
 *
 * Openers are ordinary links in the page's HTML (`[data-open-book]`, with a
 * working href), so the page works without JavaScript; here a click opens
 * the book instead. `/menu/#book` opens it directly: the hash is dropped
 * first, so Back from the book leaves /menu/ and nothing reopens it.
 */
export const loadBook = () => import('./MenuBook')
const MenuBook = lazy(loadBook)

export function BookHost() {
  const book = useMenuBook()
  const { show } = book

  useEffect(() => {
    const opener = (target) => target?.closest?.('[data-open-book]')
    const onClick = (e) => {
      const a = opener(e.target)
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      show(a.getAttribute('data-open-book') === 'list' ? 'list' : 'book', a)
    }
    const preload = (e) => {
      if (opener(e.target)) loadBook()
    }
    const fromHash = () => {
      if (location.hash !== '#book') return
      history.replaceState(history.state, '', location.pathname + location.search)
      show('book', document.querySelector('[data-open-book="book"]'))
    }
    document.addEventListener('click', onClick)
    document.addEventListener('pointerover', preload, { passive: true })
    document.addEventListener('focusin', preload)
    document.addEventListener('touchstart', preload, { passive: true })
    addEventListener('hashchange', fromHash)
    fromHash()
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('pointerover', preload)
      document.removeEventListener('focusin', preload)
      document.removeEventListener('touchstart', preload)
      removeEventListener('hashchange', fromHash)
    }
  }, [show])

  return book.open ? <BookLayer book={book} /> : null
}

function useMenuBook() {
  const [open, setOpen] = useState(null)
  const openerRef = useRef(null)
  const atRef = useRef({ y: 0, restoration: 'auto' })
  const show = useCallback((view, opener) => {
    openerRef.current = opener || null
    // The browser's own history restoration (scroll to the URL's #fragment,
    // focus reset) must not run when Back leaves the book's entry.
    atRef.current = { y: window.scrollY, restoration: history.scrollRestoration }
    history.scrollRestoration = 'manual'
    performance.clearMarks('mb-click')
    performance.mark('mb-click')
    setOpen({ view, n: Date.now() })
  }, [])
  // Put the page back exactly where the visitor left it, focus on the opener.
  const settle = useCallback(() => {
    const { y, restoration } = atRef.current
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, left: 0, behavior: 'instant' })
    const opener = openerRef.current
    if (opener?.isConnected && document.activeElement !== opener) opener.focus({ preventScroll: true })
    history.scrollRestoration = restoration
  }, [])
  // fromPop: the visitor pressed Back, which already left the book's entry
  const close = useCallback(
    (fromPop) => {
      flushSync(() => setOpen(null))
      const root = document.documentElement
      openerRef.current?.focus({ preventScroll: true })
      if (!fromPop && history.state?.menuBook) {
        // Leave the book's history entry; the page itself does not move.
        root.setAttribute('data-menu-book', 'closing')
        const done = () => {
          clearTimeout(t)
          removeEventListener('popstate', done)
          if (root.getAttribute('data-menu-book') === 'closing') root.removeAttribute('data-menu-book')
          requestAnimationFrame(settle)
        }
        const t = setTimeout(done, 1000)
        addEventListener('popstate', done)
        history.back()
      } else {
        requestAnimationFrame(settle)
      }
    },
    [settle]
  )
  return { open, show, close }
}

const LAYER = {
  position: 'fixed', inset: 0, zIndex: 210, display: 'grid', placeItems: 'center',
  background: 'radial-gradient(120% 80% at 50% 45%, #2a1d13 0%, #160f0a 55%, #0a0705 100%)',
  color: '#e8d9bd', fontSize: 16,
}

function BookLayer({ book }) {
  return createPortal(
    <BookBoundary onClose={() => book.close(false)}>
      <Suspense fallback={<div style={LAYER} role="status">Opening the menu…</div>}>
        <MenuBook key={book.open.n} initialView={book.open.view} onClose={book.close} />
      </Suspense>
    </BookBoundary>,
    document.body
  )
}

// The book's chunk failed to load (offline, a deploy in between): say so and
// let the visitor close; the menu on the page keeps working.
class BookBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {}
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div style={LAYER} role="alertdialog" aria-modal="true" aria-label="Menu book unavailable" data-testid="menu-book-failed">
        <div style={{ display: 'grid', gap: 16, justifyItems: 'center', padding: 24, textAlign: 'center' }}>
          <p style={{ margin: 0 }}>The menu book could not open. The menu on this page is still available.</p>
          <button
            type="button"
            autoFocus
            onClick={this.props.onClose}
            style={{ minHeight: 44, padding: '0 22px', borderRadius: 999, border: '1px solid rgb(255 244 226 / 0.3)', background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
      </div>
    )
  }
}
