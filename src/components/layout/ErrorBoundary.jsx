import { Component } from 'react'

function PageFallback() {
  return (
    <main
      role="alert"
      className="grid min-h-svh place-items-center bg-luxury-black px-6 text-cream"
    >
      <div className="max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-saffron">
          Ismail Biryani
        </p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
          The page hit a snag.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-cream/70">
          The menu and the story did not finish drawing. Reloading brings them back.
          You can also call the Addanki branch.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-saffron px-5 py-3 text-sm font-semibold text-luxury-black"
          >
            Reload the page
          </button>
          <a
            href="tel:+919010111454"
            className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold"
          >
            Call the branch
          </a>
        </div>
      </div>
    </main>
  )
}

/**
 * Recovers the app from transient DOM reconciliation errors caused by
 * third-party scripts (browser translation extensions, ad blockers, password
 * managers, etc.) that mutate the DOM between React's render and commit
 * phases - most commonly surfacing as:
 *
 *   NotFoundError: Failed to execute 'insertBefore' on 'Node'
 *
 * When such an error is caught the boundary shows a visible fallback
 * with a reload and the branch phone number. It does not remount the
 * page, because that reset the scroll position and painted one blank
 * frame. The console still receives the original exception.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Keep the raw error visible. Do not clear it on the next frame:
    // that remounted the whole page, dropped the scroll position, and
    // painted one blank frame first.
    // eslint-disable-next-line no-console
    const name = error?.name || 'Error'
    const message = error?.message || String(error)
    console.error(`[ErrorBoundary] ${name}: ${message}`, error?.stack || '', info?.componentStack || '')
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <PageFallback />
    }
    return this.props.children
  }
}
