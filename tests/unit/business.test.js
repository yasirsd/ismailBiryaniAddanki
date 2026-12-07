// RC corrections: owner-dependent content stays honest.
//  - Opening hours have one source (data/site.js); the static JSON-LD in
//    index.html must agree with it.
//  - Unverified testimonials stay hidden until the owner confirms them, and
//    their source content is preserved for restoration.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { site } from '../../src/data/site.js'
import { testimonials, testimonialsVerified } from '../../src/data/testimonials.js'
import { unverifiedTestimonials } from '../../docs/owner-review/unverified-testimonials.js'
import { qaTestimonials } from '../../src/data/testimonials.qa.js'

const read = (p) => readFileSync(p, 'utf8')

test('opening hours have one source and the JSON-LD agrees', () => {
  const html = read('index.html')
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  const spec = [ld].flat().find((x) => x.openingHoursSpecification)?.openingHoursSpecification
  assert.ok(spec, 'openingHoursSpecification')
  assert.equal(spec.opens, site.branch.opens)
  assert.equal(spec.closes, site.branch.closes)
  assert.match(site.branch.hours[0].time, new RegExp(`^${site.branch.opensLabel} - ${site.branch.closesLabel}$`))
  // No component may carry its own copy of the hours.
  const card = read('src/components/sections/hero/OpenNowCard.jsx')
  assert.doesNotMatch(card, /'1[01]:\d\d (AM|PM)'|hour >= \d|hour < \d/)
})

test('unverified testimonials are hidden but preserved', () => {
  assert.equal(testimonialsVerified, false)
  // Nothing unverified is shipped: the bundled list is empty, the five
  // originals are preserved outside src/, and the QA fixture carries no
  // names, quotes or ratings from them.
  assert.equal(testimonials.length, 0)
  assert.equal(unverifiedTestimonials.length, 5)
  for (const t of unverifiedTestimonials) assert.ok(t.name && t.quote && t.rating === 5)
  assert.equal(qaTestimonials.length, 5)
  for (const q of qaTestimonials) {
    assert.equal(q.rating, null)
    assert.ok(!unverifiedTestimonials.some((t) => t.name === q.name || t.quote === q.quote))
  }
  const app = read('src/App.jsx')
  assert.match(app, /showTestimonials \? \(/)
  assert.match(app, /testimonialsVerified \|\|/)
  // The QA override is honoured only on a loopback host.
  const gate = app.slice(app.indexOf('const showTestimonials'), app.indexOf('export default function App'))
  assert.match(gate, /LOOPBACK\.has\(window\.location\.hostname\) &&/)
  assert.match(app, /const LOOPBACK = new Set\(\['localhost', '127\.0\.0\.1', '\[::1\]', '::1'\]\)/)
})
