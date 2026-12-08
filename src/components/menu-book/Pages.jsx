import { photos, photoUrl } from './sections'
import { pageTitle } from './paginate'

const urlAt = (id, px) => photoUrl(id, Math.round(px * DPR))

const DPR = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1

/** A photograph at the width it is drawn (CSS px), from the smallest local file that covers it. */
export function Photo({ id, px, alt, className = '' }) {
  const p = photos[id]
  return (
    <img
      className={`bk-img ${className}`}
      src={urlAt(id, px)}
      alt={alt}
      decoding="async"
      draggable={false}
      data-photo={id}
      style={{ objectPosition: p.position }}
    />
  )
}

// Under a dish name: one short line about the dish (src/data/menu.js).
function Desc({ it }) {
  return it.blurb ? <p className="bk-desc">{it.blurb}</p> : null
}

function Portions({ it }) {
  return it.portions ? <span className="bk-portions">{it.portions.join(' · ')}</span> : null
}

function Pending() {
  return (
    <span className="bk-pending" data-pending="true">
      <span className="bk-pending-mark" aria-hidden="true" />
    </span>
  )
}

export function Block({ b, ctx }) {
  if (b.type === 'tochead') {
    return (
      <div className={b.continued ? 'bk-b bk-head is-cont' : 'bk-b bk-head'} data-key={b.key}>
        {!b.continued && <div className="bk-kicker">The Table Menu</div>}
        <h3 className="bk-title">Contents{b.continued && <span className="bk-cont"> continued</span>}</h3>
        {!b.continued && <div className="bk-rule" aria-hidden="true"><span /></div>}
      </div>
    )
  }
  if (b.type === 'toc') {
    const s = b.target
    const pno = ctx.measure ? '00' : ctx.numberOf(ctx.starts[s.id])
    return (
      <button type="button" className="bk-b bk-toc-row" data-key={b.key} onClick={ctx.measure ? undefined : () => ctx.goToSection(s.id)} data-section={s.id}>
        <span className="bk-toc-line">
          <span className="bk-name">{s.title}</span>
          <span className="bk-leader" aria-hidden="true" />
          <span className="bk-pno">{pno}</span>
        </span>
      </button>
    )
  }
  if (b.type === 'tocnote') {
    return (
      <p className="bk-b bk-toc-note" data-key={b.key}>
        A photographic selection from our table menu; the full menu is available at the restaurant.
        Photographs are representative of each dish, not of our own plates. Credits are under Photo credits at the foot of the website.
      </p>
    )
  }
  const s = b.section
  if (b.type === 'head') {
    return (
      <div className={b.continued ? 'bk-b bk-head is-cont' : 'bk-b bk-head'} data-key={b.key}>
        {!b.continued && <div className="bk-kicker">{s.group}</div>}
        <h3 className="bk-title">
          {s.title}
          {b.continued && <span className="bk-cont"> continued</span>}
        </h3>
        {!b.continued && <div className="bk-rule" aria-hidden="true"><span /></div>}
      </div>
    )
  }
  if (b.type === 'note') return <p className="bk-b bk-note" data-key={b.key}>{s.note}</p>
  // a row of dishes in the compact collection
  const thumb = ctx?.thumbPx || 72
  return (
    <ul className="bk-b bk-row" data-key={b.key} style={{ '--cols': b.cols }}>
      {b.items.map((it) => (
        <li key={it.id} className={it.photo ? 'bk-dish has-photo' : 'bk-dish is-pending'} data-dish={it.id}>
          <span className="bk-thumb">
            {it.photo ? (ctx.measure ? <span className="bk-img" /> : <Photo id={it.photo} px={thumb} alt={it.name} />) : <Pending />}
          </span>
          <span className="bk-dish-t">
            <span className="bk-name">{it.name}</span>
            <Portions it={it} />
            {it.photo ? <Desc it={it} /> : <span className="bk-sub">Photograph pending</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function RunningHead({ right }) {
  return (
    <header className="bk-runhead" aria-hidden="true">
      <span>Ismail Biryani</span>
      <span>{right}</span>
    </header>
  )
}

function Folio({ number, side }) {
  return (
    <footer className={`bk-folio is-${side}`}>
      <span className="bk-num">{number ?? ''}</span>
      <span className="bk-orn" aria-hidden="true">◆</span>
    </footer>
  )
}

function Leather({ children, back }) {
  return (
    <div className={back ? 'bk-leather is-back' : 'bk-leather'}>
      <div className="bk-frame" aria-hidden="true" />
      {children}
    </div>
  )
}

function Paper({ side, children, className = '' }) {
  return <div className={`bk-page is-paper is-${side} ${className}`}>{children}</div>
}

/** One page. `side` is 'left' | 'right' | 'single' (gutter shading follows the spine). */
export function Page({ page, side, ctx }) {
  if (!page) return <div className="bk-page is-void" />
  const k = page.kind
  const n = ctx.numberOf(page.index)
  const pw = ctx.pageW || 400

  if (k === 'cover') {
    return (
      <div className={`bk-page is-cover is-${side}`}>
        <Leather>
          <div className="bk-cover">
            <div className="bk-medal" aria-hidden="true" />
            <div className="bk-cover-text">
              <div className="bk-wordmark"><span>Ismail</span> <span className="is-gold">Biryani</span></div>
              <div className="bk-cover-menu">The Table Menu</div>
              <div className="bk-cover-place">Addanki · Since 2005</div>
            </div>
          </div>
        </Leather>
      </div>
    )
  }
  if (k === 'back') {
    const site = ctx.site
    return (
      <div className={`bk-page is-cover is-backcover is-${side}`}>
        <Leather back>
          <div className="bk-backcover">
            <div className="bk-medal is-small" aria-hidden="true" />
            <div className="bk-wordmark is-small"><span>Ismail</span> <span className="is-gold">Biryani</span></div>
            <div className="bk-back-place">Addanki</div>
            <div className="bk-back-hours">Everyday · {site.hours}</div>
            <div className="bk-back-actions">
              <a href={`tel:${site.phone.replace(/\s/g, '')}`}>Call {site.phone}</a>
              <a href={site.map} target="_blank" rel="noreferrer">Directions</a>
            </div>
            <div className="bk-back-addr">{site.address}</div>
          </div>
        </Leather>
      </div>
    )
  }
  if (k === 'endpaper') return <div className={`bk-page is-endpaper is-${side}`} aria-hidden="true"><div className="bk-endpaper-mark">ISMAIL · BIRYANI</div></div>
  if (k === 'paperback') return <div className={`bk-page is-paper is-${side}`} aria-hidden="true" />
  if (k === 'blank') {
    return (
      <Paper side={side}>
        <div className="bk-inner"><div className="bk-body bk-blank"><div className="bk-medal is-ghost" aria-hidden="true" /></div></div>
      </Paper>
    )
  }

  if (k === 'contents') {
    const blocks = page.blocks || []
    return (
      <Paper side={side}>
        <div className="bk-inner">
          <RunningHead right="Contents" />
          <div className="bk-body">
            {blocks.filter((b) => b.type === 'tochead').map((b) => <Block key={b.key} b={b} ctx={ctx} />)}
            <nav aria-label="Menu contents" className="bk-toc">
              {blocks.filter((b) => b.type === 'toc').map((b) => <Block key={b.key} b={b} ctx={ctx} />)}
            </nav>
            {blocks.filter((b) => b.type === 'tocnote').map((b) => <Block key={b.key} b={b} ctx={ctx} />)}
          </div>
          <Folio number={n} side={side} />
        </div>
      </Paper>
    )
  }

  const s = page.section
  if (k === 'opener') {
    return (
      <Paper side={side} className="is-opener">
        <div className="bk-opener" data-composition="opener">
          <figure className="bk-opener-fig">
            <Photo id={page.photo} px={pw} alt={photos[page.photo].label} />
          </figure>
          <div className="bk-opener-text">
            <div className="bk-kicker">{s.group}</div>
            <h3 className="bk-title is-display">{s.title}</h3>
            <div className="bk-rule" aria-hidden="true"><span /></div>
          </div>
          <Folio number={n} side={side} />
        </div>
      </Paper>
    )
  }
  if (k === 'signature') {
    const it = page.item
    return (
      <Paper side={side}>
        <div className="bk-inner">
          <RunningHead right={page.section?.group || pageTitle(page)} />
          <div className="bk-body bk-feature" data-composition="signature">
            <figure className="bk-frame-photo is-hero">
              <Photo id={it.photo} px={pw} alt={it.name} />
            </figure>
            <div className="bk-feature-t" data-dish={it.id}>
              <h3 className="bk-dishname is-xl">{it.name}</h3>
              <Portions it={it} />
              <Desc it={it} />
            </div>
          </div>
          <Folio number={n} side={side} />
        </div>
      </Paper>
    )
  }
  if (k === 'pair') {
    return (
      <Paper side={side}>
        <div className="bk-inner">
          <RunningHead right={page.section?.group || pageTitle(page)} />
          <div className="bk-body bk-pair" data-composition="pair">
            {page.first && (
              <div className="bk-pair-head">
                <div className="bk-kicker">{s.group}</div>
                <h3 className="bk-title">{s.title}</h3>
              </div>
            )}
            <div className="bk-pair-grid">
              {page.items.map((it) => (
                <div className="bk-pair-cell" key={it.id} data-dish={it.id}>
                  <figure className="bk-frame-photo"><Photo id={it.photo} px={pw * 0.9} alt={it.name} /></figure>
                  <h4 className="bk-dishname">{it.name}</h4>
                  <Portions it={it} />
                  <Desc it={it} />
                </div>
              ))}
            </div>
          </div>
          <Folio number={n} side={side} />
        </div>
      </Paper>
    )
  }
  // compact collection page
  return (
    <Paper side={side}>
      <div className="bk-inner">
        <RunningHead right={page.section?.group || pageTitle(page)} />
        <div className="bk-body" data-composition="collection">
          {page.blocks.map((b) => <Block key={b.key} b={b} ctx={ctx} />)}
        </div>
        <Folio number={n} side={side} />
      </div>
    </Paper>
  )
}

/** The exact image URLs a page renders, so neighbours can be fetched and decoded ahead of a turn. */
// eslint-disable-next-line react-refresh/only-export-components
export function pageImageUrls(page, ctx) {
  if (!page) return []
  const pw = ctx.pageW || 400
  if (page.kind === 'opener') return [urlAt(page.photo, pw)]
  if (page.kind === 'signature') return [urlAt(page.item.photo, pw)]
  if (page.kind === 'pair') return page.items.map((i) => urlAt(i.photo, pw * 0.9))
  if (page.kind === 'menu') {
    return page.blocks.flatMap((b) => (b.type === 'row' ? b.items.filter((i) => i.photo).map((i) => urlAt(i.photo, ctx.thumbPx || 72)) : []))
  }
  return []
}
