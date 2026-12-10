import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { site } from '../../src/data/site.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8')
const OFFICIAL = 'https://ismailbiryani.in/'

function filesUnder(dir) {
  const out = []
  for (const name of readdirSync(path.join(ROOT, dir))) {
    const rel = path.join(dir, name)
    if (statSync(path.join(ROOT, rel)).isDirectory()) out.push(...filesUnder(rel))
    else out.push(rel)
  }
  return out
}

test('every published address names the official .in domain', () => {
  assert.equal(site.seo.url, OFFICIAL)
  const html = read('index.html')
  assert.equal(html.match(/rel="canonical" href="([^"]+)"/)[1], site.seo.url)
  assert.equal(html.match(/property="og:url" content="([^"]+)"/)[1], site.seo.url)
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.equal(ld.url, site.seo.url)
  const locs = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  assert.ok(locs.length > 0)
  for (const loc of locs) assert.ok(loc.startsWith(site.seo.url), loc)
  const robots = read('public/robots.txt')
  assert.match(robots, /^User-agent: \*$/m)
  assert.match(robots, /^Allow: \/$/m)
  assert.doesNotMatch(robots, /^Disallow: \/\s*$/m)
  assert.equal(robots.match(/^Sitemap: (.+)$/m)[1].trim(), `${site.seo.url}sitemap.xml`)
})

test('no production source names the .com domain the business does not own', () => {
  const text = /\.(html|js|jsx|css|json|txt|xml|svg)$|_headers$/
  const files = ['index.html', ...filesUnder('public'), ...filesUnder('src')].filter((f) => text.test(f))
  assert.ok(files.length > 50)
  const hits = files.filter((f) => /ismailbiryani\.com/i.test(read(f)))
  assert.deepEqual(hits, [])
})

test('Cloudflare serves the Vite build as static assets only', () => {
  const config = JSON.parse(read('wrangler.jsonc').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')
    .replace(/\s\/\/.*$/gm, ''))
  assert.equal(config.assets.directory, './dist')
  assert.equal(config.main, undefined, 'no Worker script: asset requests stay free')
  // Unknown paths get the friendly 404 page (dist/404.html) with a real 404
  // status, never the home page with a 200 (single-page-application mode).
  assert.equal(config.assets.not_found_handling, '404-page', 'unknown paths return a real 404')
  assert.ok(read('404.html').includes('<!--page:notfound-->'), 'the 404 page is built')
  assert.equal(config.assets.run_worker_first, undefined)
  const headers = read('public/_headers')
  const blocks = headers.split(/\r?\n(?=\/)/).filter((b) => b.startsWith('/'))
  const rule = (p) => blocks.find((b) => b.split(/\r?\n/)[0].trim() === p) ?? ''
  assert.match(rule('/assets/*'), /Cache-Control: public, max-age=31536000, immutable/)
  assert.doesNotMatch(rule('/*'), /Cache-Control/, 'HTML must not be cached past a deployment')
  assert.match(rule('/*'), /X-Content-Type-Options: nosniff/)
})

test('production serves only the official domain, with no public preview copies', () => {
  const config = JSON.parse(read('wrangler.jsonc').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')
    .replace(/\s\/\/.*$/gm, ''))
  assert.equal(config.name, 'ismail-biryani')
  assert.deepEqual(config.routes, [{ pattern: new URL(site.seo.url).hostname, custom_domain: true }],
    'exactly one route: the official root domain as a Custom Domain (www redirects at the zone)')
  assert.equal(config.route, undefined)
  assert.equal(config.workers_dev, false, 'no public workers.dev copy')
  assert.equal(config.preview_urls, false, 'no public per-version preview URLs')
  assert.equal(config.env, undefined, 'one environment: what is tested is what deploys')
})
