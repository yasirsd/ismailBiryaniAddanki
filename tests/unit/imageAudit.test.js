// R7 image audit. Source-level checks that need no bundler: the rejected
// photographs stay out, Stage 4 and the menu use the licensed mutton
// biryani, every local image an import names exists, and every licensed
// photograph carries its credit.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { photoCredits } from '../../src/data/credits.js'

const SRC = path.resolve('src')
const files = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(jsx?|css|html)$/.test(name)) files.push(p)
  }
}
walk(SRC)
files.push(path.resolve('index.html'))
const read = (p) => readFileSync(p, 'utf8')

test('rejected photographs are not referenced anywhere', () => {
  // 1633945274405: platter garnished with cherries, captioned as biryani.
  // 1543353071: a Western salad captioned as chef plating.
  for (const file of files) {
    const text = read(file)
    assert.ok(!text.includes('1633945274405'), `cherry platter in ${file}`)
    assert.ok(!text.includes('1543353071'), `salad in ${file}`)
  }
})

test('Stage 4 and the Mutton Dum dish use the licensed mutton biryani', () => {
  const story = read(path.join(SRC, 'data', 'story.js'))
  const stage4 = story.slice(story.indexOf('The plate'))
  assert.match(stage4.slice(0, 600), /muttonBiryaniPic/)
  const menu = read(path.join(SRC, 'data', 'menu.js'))
  const mutton = menu.slice(menu.indexOf('Mutton Dum'))
  assert.match(mutton.slice(0, 600), /muttonBiryaniPic/)
})

test('every local image import resolves to a file', () => {
  const index = path.join(SRC, 'assets', 'images', 'index.js')
  const imports = [...read(index).matchAll(/from '(\.\/[^']+)'/g)].map((m) => m[1])
  assert.ok(imports.length > 10)
  for (const rel of imports) assert.ok(existsSync(path.join(path.dirname(index), rel)), rel)
})

test('licensed photographs carry a complete credit', () => {
  assert.ok(photoCredits.length >= 7)
  for (const c of photoCredits) {
    for (const key of ['subject', 'title', 'author', 'source', 'license', 'licenseUrl', 'changes']) {
      assert.ok(typeof c[key] === 'string' && c[key].length > 1, `${c.title}: ${key}`)
    }
    assert.match(c.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    assert.match(c.license, /^CC (BY-SA 4\.0|0 1\.0)|^CC0 1\.0$/)
  }
  // Every Wikimedia file the menu loads is credited.
  const menu = read(path.join(SRC, 'data', 'menu.js'))
  const used = [...menu.matchAll(/upload\.wikimedia\.org\/[^'"]*\/([^/'"]+\.jpg)\//gi)].map((m) => decodeURIComponent(m[1]))
  const credited = photoCredits.map((c) => decodeURIComponent(c.source.split('File:')[1]))
  for (const file of used) assert.ok(credited.includes(file), `uncredited ${file}`)
})

test('gallery frames say what they show', () => {
  const gallery = read(path.join(SRC, 'data', 'gallery.js'))
  const kinds = [...gallery.matchAll(/kind: '(\w+)'/g)].map((m) => m[1])
  assert.equal(kinds.length, 8)
  assert.ok(kinds.every((k) => k === 'restaurant' || k === 'illustration' || k === 'ai'))
  assert.ok(!/Every image is real/.test(read(path.join(SRC, 'components', 'sections', 'Gallery.jsx'))))
})

// RC corrections: the founder (2005 shopfront), branch and proprietor source
// files carry OpenAI C2PA credentials (digitalSourceType trainedAlgorithmicMedia).
// Wherever they appear they must be labelled as AI-generated, never as photographs.
test('AI-generated images are labelled wherever they are used', () => {
  const gallery = read(path.join(SRC, 'data', 'gallery.js'))
  for (const entry of gallery.split('\n  {').slice(1)) {
    if (/src: (branchPic|founderAvatar|founderPic|proprietorPic)/.test(entry)) {
      assert.match(entry, /kind: 'ai'/)
      assert.match(entry, /alt: 'AI-generated/)
    } else {
      assert.doesNotMatch(entry, /kind: 'ai'/)
    }
  }
  const files = ['components/sections/Hero.jsx', 'components/sections/story/reels/ReelFounding.jsx', 'components/sections/story/reels/ReelAddanki.jsx']
  for (const f of files) {
    const src = read(path.join(SRC, ...f.split('/')))
    // Every <img> fed by one of the three assets carries an AI-generated alt,
    // or an empty alt inside an aria-hidden layer (the hero backdrop).
    for (const m of src.matchAll(/<img[\s\S]*?\/>/g)) {
      const tag = m[0]
      if (!/(branchPic|founderPic|founderAvatar|proprietorPic|IMAGE|IMG_MAIN|avatar)/.test(tag)) continue
      assert.ok(/alt=\{alt \?\? name\}|alt="AI-generated|alt=""/.test(tag), `${f}: ${tag.slice(0, 120)}`)
    }
    assert.match(src, /AI-generated/)
  }
  assert.doesNotMatch(read(path.join(SRC, 'components', 'sections', 'story', 'reels', 'ReelFounding.jsx')), /founding kitchen/)
})
