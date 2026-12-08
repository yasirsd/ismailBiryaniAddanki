import { sections, itemById } from './sections'

/**
 * Pages are generated from data, never hand-built.
 *
 * Feature compositions (opener, signature, pair) are whole pages whose
 * photograph flexes to the page, so they need no measuring. Every other dish
 * goes into a compact collection: rows of `cols` dishes, measured in a hidden
 * page of the same width and type scale (so the reader's text size is
 * respected), then packed into pages. Rules:
 * - a collection heading keeps at least one row with it;
 * - a short collection shares a page when it fits whole;
 * - a long collection continues under a "continued" heading;
 * - a closing note travels with the last row; a row is never split;
 * - a collection that needs several pages spreads its rows evenly over them,
 *   so no page is left holding a stray row or two.
 * The contents are measured and packed the same way. Photograph credits are
 * not in the book: they are in the site's footer (Photo credits).
 */
export function featuredIds(s) {
  return [...(s.signature || []), ...(s.pair || [])]
}

export function collectionBlocks(s, cols) {
  const feat = new Set(featuredIds(s))
  const items = s.items.filter((i) => !feat.has(i.id))
  const hasFeature = !!(s.opener || s.signature || s.pair)
  // every dish is on a feature page: no collection, not even a heading
  if (hasFeature && !items.length && !s.note) return []
  const blocks = [{ key: `${hasFeature ? 'cont' : 'head'}:${s.id}`, type: 'head', section: s, continued: hasFeature }]
  for (let i = 0; i < items.length; i += cols) {
    const row = items.slice(i, i + cols)
    blocks.push({ key: `row:${row.map((x) => x.id).join('+')}`, type: 'row', section: s, items: row, cols })
  }
  if (s.note) blocks.push({ key: `note:${s.id}`, type: 'note', section: s })
  return blocks
}

export function allMeasureBlocks(cols) {
  const out = []
  for (const s of sections) {
    const b = collectionBlocks(s, cols)
    out.push(...b)
    // both heading styles, whichever pagination needs
    out.push({ key: `cont:${s.id}`, type: 'head', section: s, continued: true })
    out.push({ key: `head:${s.id}`, type: 'head', section: s, continued: false })
  }
  out.push(...contentsBlocks(), TOC_CONT)
  const seen = new Set()
  return out.filter((b) => (seen.has(b.key) ? false : seen.add(b.key)))
}

const TOC_CONT = { key: 'toccont', type: 'tochead', continued: true }

export function contentsBlocks() {
  return [
    { key: 'tochead', type: 'tochead' },
    // `target`, not `section`: a contents entry must not count as the section's start
    ...sections.map((s) => ({ key: `toc:${s.id}`, type: 'toc', target: s })),
    { key: 'tocnote', type: 'tocnote' },
  ]
}

/**
 * Packs a list (the contents) into pages of `kind`; a page
 * that continues the list starts with `cont`. Entries are spread evenly so
 * the last page is not a lone line.
 */
function listPages(blocks, cont, kind, entryType, measure, bodyHeight) {
  const entries = blocks.filter((b) => b.type === entryType).length
  const pack = (quota) => {
    const pages = []
    let cur = []
    let used = 0
    let here = 0
    for (const b of blocks) {
      const h = measure(b.key)
      if ((used + h > bodyHeight || (b.type === entryType && here >= quota)) && cur.length > 1) {
        pages.push({ kind, blocks: cur })
        cur = [cont]
        used = measure(cont.key); here = 0
      }
      cur.push(b); used += h
      if (b.type === entryType) here++
    }
    pages.push({ kind, blocks: cur })
    return pages
  }
  const greedy = pack(Infinity)
  if (greedy.length < 2) return greedy
  const even = pack(Math.ceil(entries / greedy.length))
  return even.length === greedy.length ? even : greedy
}

export const contentsPages = (measure, bodyHeight) => listPages(contentsBlocks(), TOC_CONT, 'contents', 'toc', measure, bodyHeight)

// Below this body height two photographs and their names no longer fit one
// page legibly, so a pair is set as two single-dish pages instead.
export const PAIR_MIN_BODY = 430

function featurePages(s, compact) {
  const pages = []
  if (s.opener) pages.push({ kind: 'opener', section: s, photo: s.opener, keys: [`open:${s.id}`] })
  for (const id of s.signature || []) pages.push({ kind: 'signature', section: s, item: itemById(id), keys: [`item:${id}`] })
  if (s.pair) {
    const first = !s.opener && !s.signature
    if (compact) s.pair.forEach((id, i) => pages.push({ kind: 'pair', section: s, items: [itemById(id)], first: first && i === 0, keys: [`item:${id}`] }))
    else pages.push({ kind: 'pair', section: s, items: s.pair.map(itemById), first, keys: s.pair.map((id) => `item:${id}`) })
  }
  return pages
}

export function paginate(measure, bodyHeight, cols) {
  const pages = []
  let cur = null
  let used = 0
  const open = () => { cur = { kind: 'menu', blocks: [] }; used = 0 }
  const close = () => {
    if (cur && cur.blocks.length) {
      cur.section = cur.blocks[0].section
      cur.keys = cur.blocks.flatMap((b) => (b.type === 'row' ? b.items.map((i) => `item:${i.id}`) : []))
      pages.push(cur)
    }
    cur = null
  }
  open()
  for (const s of sections) {
    const feats = featurePages(s, bodyHeight < PAIR_MIN_BODY)
    if (feats.length) { close(); pages.push(...feats); open() }
    const blocks = collectionBlocks(s, cols)
    if (!blocks.length) continue
    const total = blocks.reduce((a, b) => a + measure(b.key), 0)
    const leadH = measure(blocks[0].key) + (blocks[1] ? measure(blocks[1].key) : 0)
    const fitsWhole = used + total <= bodyHeight
    if (!fitsWhole && (used + leadH > bodyHeight || total <= bodyHeight)) { close(); open() }
    let quota = Infinity
    let rowsHere = 0
    // On a page this section starts fresh, share the remaining rows evenly
    // between the pages they need.
    const plan = (from, headH) => {
      const rows = blocks.slice(from).filter((x) => x.type === 'row')
      const rest = blocks.slice(from).reduce((a, x) => a + measure(x.key), 0)
      const pagesNeeded = Math.max(1, Math.ceil(rest / Math.max(1, bodyHeight - headH)))
      quota = pagesNeeded > 1 ? Math.ceil(rows.length / pagesNeeded) : Infinity
      rowsHere = 0
    }
    if (used === 0) plan(1, measure(blocks[0].key))
    for (let bi = 0; bi < blocks.length; bi++) {
      const b = blocks[bi]
      const h = measure(b.key)
      const next = blocks[bi + 1]
      const need = h + (b.type === 'row' && next?.type === 'note' ? measure(next.key) : 0)
      const keepNote = b.type === 'note' && cur.blocks.length && cur.blocks[cur.blocks.length - 1].type === 'row'
      const full = b.type === 'row' && rowsHere >= quota
      if (!keepNote && (used + need > bodyHeight || full) && cur.blocks.length) {
        close(); open()
        if (b.type !== 'head') {
          const cont = { key: `cont:${s.id}`, type: 'head', section: s, continued: true }
          cur.blocks.push(cont); used += measure(cont.key)
          plan(bi, used)
        }
      }
      cur.blocks.push(b); used += h
      if (b.type === 'row') rowsHere++
    }
  }
  close()
  return pages
}

/** Full page sequence for a layout mode. Spreads need endpapers and an even count. */
export function buildSequence(menuPages, mode, tocPages = [{ kind: 'contents', blocks: contentsBlocks() }]) {
  const seq = [{ kind: 'cover' }]
  if (mode === 'spread') seq.push({ kind: 'endpaper', side: 'front' })
  seq.push(...tocPages)
  seq.push(...menuPages)
  if (mode === 'spread') {
    if ((seq.length + 2) % 2 !== 0) seq.push({ kind: 'blank' })
    seq.push({ kind: 'endpaper', side: 'back' })
  }
  seq.push({ kind: 'back' })
  return seq.map((p, i) => ({ ...p, index: i }))
}

/** First page index of each section, for the contents page. */
export function sectionStarts(seq) {
  const starts = {}
  const note = (s, i) => { if (s && starts[s.id] == null) starts[s.id] = i }
  // a short section may start part-way down a page another section began
  seq.forEach((p, i) => { note(p.section, i); p.blocks?.forEach((b) => note(b.section, i)) })
  return starts
}

/** The first dish (or feature) on a page: the reading anchor kept across re-pagination. */
export function pageAnchor(page) {
  if (!page) return null
  if (page.keys?.length) return page.keys[0]
  return `kind:${page.kind}`
}

export function findAnchor(seq, anchor) {
  if (!anchor) return 0
  if (anchor.startsWith('kind:')) {
    const k = anchor.slice(5)
    const i = seq.findIndex((p) => p.kind === k)
    return i < 0 ? 0 : i
  }
  const i = seq.findIndex((p) => p.keys?.includes(anchor))
  return i < 0 ? 0 : i
}

export const isMenuPage = (p) => !!p?.section

export function pageTitle(page) {
  if (!page) return ''
  if (page.kind === 'cover') return 'Cover'
  if (page.kind === 'back') return 'Back cover'
  if (page.kind === 'contents') return 'Contents'
  return page.section ? page.section.group : ''
}

/** Photograph ids a page shows (for preloading neighbours). */
export function pagePhotos(page) {
  if (!page) return []
  if (page.kind === 'opener') return [page.photo]
  if (page.kind === 'signature') return [page.item.photo]
  if (page.kind === 'pair') return page.items.map((i) => i.photo)
  if (page.kind === 'menu') return page.blocks.flatMap((b) => (b.type === 'row' ? b.items.map((i) => i.photo).filter(Boolean) : []))
  return []
}
