import { catalogue, dishById } from '@/data/menu'
import { menuPhotos } from '@/data/menuPhotos'

/*
 * The book's content, derived from the shared catalogue (src/data/menu.js)
 * and the photograph register (src/data/menuPhotos.js). This file only
 * chooses the order and the page compositions; it holds no dish data.
 *
 * Customer book: only published dishes (an accurate, cleared photograph).
 * Development preview (`npm run dev`, ?mball): every catalogue entry, with
 * "Photograph pending" tiles. That view is never built for visitors.
 */

const files = import.meta.glob(
  ['../../assets/menu-book/*.webp', '../../assets/images/opt/desserts-*.webp'],
  { eager: true, query: '?url', import: 'default' }
)
const widths = {}
for (const [path, url] of Object.entries(files)) {
  const m = path.match(/\/([a-z0-9-]+)-(\d+)\.webp$/)
  if (!m) continue
  ;(widths[m[1]] ||= []).push([Number(m[2]), url])
}
for (const list of Object.values(widths)) list.sort((a, b) => a[0] - b[0])

export const DEV_ALL =
  import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('mball')

/** Photographs the book can show: register entry + local widths. */
export const photos = Object.fromEntries(
  Object.entries(menuPhotos)
    .filter(([id]) => widths[id])
    .map(([id, p]) => [
      id,
      {
        ...p,
        w: widths[id].map(([w]) => w),
      },
    ])
)

/** Smallest local width that covers `px` device pixels. */
export function photoUrl(id, px) {
  const list = widths[id]
  const hit = list.find(([w]) => w >= px) || list[list.length - 1]
  return hit[1]
}

// Book order and compositions. `group` is the running head and kicker.
const LAYOUT = [
// Feature pages (opener, signature, pair) always start a page, so they are
// kept for sections whose remaining dishes still fill a page; the other
// sections flow on as one continuous collection.
  { cat: 'biryani', group: 'Biryani', opener: 'dum-handi', signature: ['mutton-dum-4', 'chicken-dum-2'] },
  { cat: 'veg-snacks', group: 'Vegetarian', pair: ['chilly-paneer', 'chilli-baby-corn'] },
  { cat: 'chicken-snacks-bones', group: 'Chicken' },
  { cat: 'chicken-snacks-boneless', group: 'Chicken' },
  { cat: 'egg', group: 'Egg' },
  { cat: 'mutton', group: 'Mutton' },
  { cat: 'veg-curries', group: 'Vegetarian', pair: ['paneer-butter-masala', 'kadai-paneer'] },
  { cat: 'chicken-curries-bones', group: 'Chicken' },
  { cat: 'chicken-curries-boneless', group: 'Chicken' },
  { cat: 'indian-bread', group: 'Breads' },
  { cat: 'fried-rice', group: 'Rice' },
  { cat: 'desserts', group: 'Desserts', opener: 'desserts' },
]
// development preview only: the categories with nothing published yet
const DEV_GROUPS = { 'soups-veg': 'Soups', 'soups-non-veg': 'Soups', prawns: 'Seafood', fish: 'Seafood', thandoor: 'Thandoor' }

const VARIANT_NAMES = { 'chicken-dum': 'Chicken Dum Biryani' }

/**
 * Book items for a category. Portions of one dish that share one
 * photograph (variants) become one item that names every printed portion.
 */
function itemsFor(cat, all) {
  const out = []
  const seen = new Map()
  for (const dish of cat.dishes) {
    const photo = dish.photo && photos[dish.photo] ? dish.photo : null
    if (!photo && !all) continue
    const key = dish.variant && photo ? `${dish.variant}:${photo}` : null
    if (key && seen.has(key)) {
      const it = seen.get(key)
      it.portions.push(dish.portion)
      it.dishes.push(dish.id)
      continue
    }
    const it = { id: dish.id, name: dish.name, dishes: [dish.id], ...(photo ? { photo } : {}), ...(dish.blurb ? { blurb: dish.blurb } : {}) }
    if (key) {
      it.name = VARIANT_NAMES[dish.variant] || dish.name
      it.portions = [dish.portion]
      seen.set(key, it)
    }
    out.push(it)
  }
  for (const it of out) if (it.portions?.length < 2) { it.name = dishById[it.id].name; delete it.portions }
  return out
}

function build(all) {
  const byId = Object.fromEntries(catalogue.map((cat) => [cat.id, cat]))
  const layout = all
    ? [...LAYOUT, ...catalogue.filter((cat) => !LAYOUT.some((l) => l.cat === cat.id)).map((cat) => ({ cat: cat.id, group: DEV_GROUPS[cat.id] || cat.name }))]
    : LAYOUT
  const out = []
  for (const l of layout) {
    const cat = byId[l.cat]
    const items = itemsFor(cat, all)
    if (!items.length) continue
    const has = (id) => items.some((i) => i.id === id)
    const s = { id: cat.id, title: cat.name, group: l.group, items }
    if (l.opener && photos[l.opener]) s.opener = l.opener
    if (l.signature?.every(has)) s.signature = l.signature
    if (l.pair && l.pair.every(has)) s.pair = l.pair
    out.push(s)
  }
  return out
}

export const sections = build(DEV_ALL)

export const itemById = (id) => {
  for (const s of sections) for (const i of s.items) if (i.id === id) return i
  return null
}
