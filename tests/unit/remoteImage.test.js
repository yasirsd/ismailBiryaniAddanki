import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { remoteImage } from '../../src/lib/remoteImage.js'
import { site } from '../../src/data/site.js'

test('remoteImage rewrites Unsplash width and quality', () => {
  const src = 'https://images.unsplash.com/photo-1?auto=format&fit=crop&w=2000&q=85'
  const image = remoteImage(src, { widths: [480, 800], quality: 75, sizes: '100vw' })
  assert.equal(image.src, 'https://images.unsplash.com/photo-1?auto=format&fit=crop&w=800&q=75')
  assert.match(image.srcSet, /w=480&q=75 480w/)
  assert.match(image.srcSet, /w=800&q=75 800w/)
  assert.equal(image.sizes, '100vw')
})

test('remoteImage leaves local and Wikimedia files unchanged', () => {
  const local = '/assets/founder.webp'
  const wiki = 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/29/Butter_Naan_2.jpg/960px-Butter_Naan_2.jpg'
  assert.deepEqual(remoteImage(local), { src: local, srcSet: undefined, sizes: undefined })
  assert.equal(remoteImage(wiki).src, wiki)
  assert.equal(remoteImage(wiki).srcSet, undefined)
})

test('public HTML matches the verified restaurant record', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
  const sitemap = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8')
  assert.equal(html.match(/Skip to content/g)?.length ?? 0, 0)
  assert.match(html, /application\/ld\+json/)
  assert.match(html, new RegExp(site.name))
  assert.match(html, new RegExp(site.branch.phone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  assert.match(html, /Syed Ismail Basha/)
  assert.match(html, /"opens": "11:00"/)
  assert.match(html, /"closes": "23:00"/)
  // The indexable pages: home, the menu, the visit page and photo credits.
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), [
    'https://ismailbiryani.in/',
    'https://ismailbiryani.in/menu/',
    'https://ismailbiryani.in/visit/',
    'https://ismailbiryani.in/photo-credits/',
  ])
  assert.doesNotMatch(sitemap, /#menu|#story|#contact/)
  assert.match(html, /rel="canonical" href="https:\/\/ismailbiryani\.in\/"/)
  assert.match(html, /property="og:url" content="https:\/\/ismailbiryani\.in\/"/)
  assert.match(html, /property="og:type" content="website"/)
  assert.equal(site.seo.url, 'https://ismailbiryani.in/')
  assert.doesNotMatch(html, /canonical" href="http:\/\/|og:url" content="http:\/\/|localhost|127\.0\.0\.1|vercel\.app|192\.168\./)
  const robots = readFileSync(new URL('../../public/robots.txt', import.meta.url), 'utf8')
  assert.match(robots, /Sitemap: https:\/\/ismailbiryani\.in\/sitemap\.xml/)
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  assert.ok(jsonLd)
  const data = JSON.parse(jsonLd[1])
  assert.equal(data['@type'], 'Restaurant')
  assert.equal(data.url, 'https://ismailbiryani.in/')
  assert.equal(data.name, site.name)
  assert.equal(data.telephone, site.branch.phone)
  assert.equal(data.aggregateRating, undefined)
})
