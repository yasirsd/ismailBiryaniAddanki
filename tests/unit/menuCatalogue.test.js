// The shared menu catalogue (src/data/menu.js), the book's photograph
// register (src/data/menuPhotos.js) and the menu book's source: counts,
// stable ids, no prices, provenance, owner questions.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = (...p) => readFileSync(path.join(ROOT, ...p), 'utf8')

// menu.js imports images through the '@' alias; stand those in for Node.
const menuSrc = read('src', 'data', 'menu.js')
const stubbed = menuSrc.replace(
  /^import \{([^}]+)\} from '@\/assets\/images'$/m,
  (_, names) => `const {${names}} = new Proxy({}, { get: (_t, k) => 'asset:' + String(k) })`
)
const menu = await import('data:text/javascript,' + encodeURIComponent(stubbed))
const { menuPhotos } = await import(pathToFileURL(path.join(ROOT, 'src', 'data', 'menuPhotos.js')).href)

test('the catalogue holds the printed menu: 17 categories, 129 entries, unique ids', () => {
  assert.equal(menu.catalogue.length, 17)
  assert.equal(menu.allDishes.length, 129)
  assert.equal(new Set(menu.allDishes.map((d) => d.id)).size, 129)
  assert.equal(new Set(menu.catalogue.map((c) => c.id)).size, 17)
  for (const d of menu.allDishes) assert.match(d.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, d.id)
})

test('the quick menu is derived from the catalogue and keeps its selection', () => {
  assert.deepEqual(menu.menuItems.map((i) => i.name), [
    'Butter Naan', 'Roti', 'Chicken Dum (2 Pcs.) Biryani', 'Chicken Fry (3 Pcs.) Biryani',
    'Mutton Dum (4 Pcs.) Biryani', 'Paneer Butter Masala', 'Palak Paneer', 'Kadai Paneer',
    'Chicken Curry', 'Butter Chicken', 'Veg. Fried Rice', 'Egg Fried Rice', 'Zeera Rice',
    'Lassi (Sweet / Salt)',
  ])
  const cats = new Set(menu.menuCategories.map((c) => c.id))
  for (const i of menu.menuItems) {
    assert.ok(cats.has(i.category), i.id)
    assert.ok(i.description && i.image, i.id)
    assert.equal(i.name, menu.dishById[i.id].name)
  }
})

test('no prices anywhere in the menu data or the menu book', () => {
  const files = [
    ['src', 'data', 'menu.js'], ['src', 'data', 'menuPhotos.js'], ['src', 'components', 'sections', 'Menu.jsx'],
    ...readdirSync(path.join(ROOT, 'src', 'components', 'menu-book')).filter((f) => /\.(jsx?|css)$/.test(f)).map((f) => ['src', 'components', 'menu-book', f]),
  ]
  for (const f of files) {
    // code and rendered text only: comments may say that no prices are stored
    const src = read(...f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
    assert.doesNotMatch(src, /₹|\bRs\.?\s?\d|\bINR\b|\bprices?\b|\bdiscount/i, f.join('/'))
  }
  for (const d of menu.allDishes) {
    assert.ok(!('price' in d) && !('prices' in d), d.id)
    assert.doesNotMatch(d.name, /\d+\s*\/-|₹/, d.id)
  }
})

test('every published dish has a registered, provenanced photograph with local files', () => {
  const published = menu.allDishes.filter((d) => d.photo)
  assert.ok(published.length >= 30, `published ${published.length}`)
  const assets = readdirSync(path.join(ROOT, 'src', 'assets', 'menu-book'))
  for (const d of published) {
    const p = menuPhotos[d.photo]
    assert.ok(p, `${d.id}: no register entry for ${d.photo}`)
    assert.ok(!d.house || p.kind === 'owner', `${d.id}: a house dish needs an owner photograph`)
    assert.ok(assets.includes(`${d.photo}-320.webp`) && assets.includes(`${d.photo}-640.webp`), d.photo)
  }
  for (const [id, p] of Object.entries(menuPhotos)) {
    assert.ok(p.position && p.changes, id)
    if (p.kind === 'owner') continue
    assert.match(p.license, /^(CC BY-SA (2\.0|4\.0)|CC BY (2\.0|4\.0)|CC0)$/, id)
    assert.match(p.licenseUrl, /^https:\/\/creativecommons\.org\//, id)
    assert.match(p.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, id)
    assert.ok(p.author && p.file, id)
  }
})

test('portions that share one photograph are named as portions', () => {
  const groups = {}
  for (const d of menu.allDishes) if (d.variant && d.photo) (groups[`${d.variant}:${d.photo}`] ||= []).push(d)
  for (const list of Object.values(groups)) {
    if (list.length < 2) continue
    for (const d of list) assert.ok(d.portion && d.ask, `${d.id}: shared photograph needs a portion and an owner question`)
  }
})

test('every open owner question is documented', () => {
  const doc = read('docs', 'MENU_OWNER_QUESTIONS.md')
  const asked = menu.allDishes.filter((d) => d.ask)
  assert.ok(asked.length >= 40, `asked ${asked.length}`)
  for (const d of asked) assert.ok(doc.includes('`' + d.id + '`'), `${d.id} missing from MENU_OWNER_QUESTIONS.md`)
})

test('the menu book ships no prototype or development content to visitors', () => {
  const dir = path.join(ROOT, 'src', 'components', 'menu-book')
  const all = readdirSync(dir).filter((f) => /\.(jsx?|css)$/.test(f)).map((f) => read('src', 'components', 'menu-book', f)).join('\n')
  assert.doesNotMatch(all, /Private prototype|paper-ivory|#menu-book'/)
  assert.ok(existsSync(path.join(dir, 'img', 'logo.webp')))
  // the development preview of pending dishes exists only under the dev server
  assert.match(read('src', 'components', 'menu-book', 'sections.js'), /import\.meta\.env\.DEV && /)
})

test('every dish in the book has a short description, without prices or labels', () => {
  const published = menu.allDishes.filter((d) => d.photo)
  const doc = read('docs', 'MENU_OWNER_QUESTIONS.md')
  for (const d of published) {
    assert.ok(d.blurb, `${d.id}: no description`)
    const words = d.blurb.trim().split(/\s+/).length
    assert.ok(words >= 8 && words <= 16, `${d.id}: ${words} words`)
    assert.match(d.blurb, /^[A-Z].*\.$/, d.id)
    assert.doesNotMatch(d.blurb, /₹|\bRs\.?\s?\d|\d|\bprice|representative|signature|award|famous|best\b|authentic|secret/i, d.id)
    // descriptions await the owner's approval, each listed by id
    assert.ok(doc.includes('`' + d.id + '`'), `${d.id}: description missing from MENU_OWNER_QUESTIONS.md`)
  }
  // only published dishes carry one: nothing written for dishes the book does not show
  for (const d of menu.allDishes) if (!d.photo) assert.ok(!d.blurb, `${d.id}: description without a published photograph`)
})
