// Run after the Vite build. Check public HTML without loading ads or calling any APIs.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const origin = 'https://lol-teamtool.pages.dev'
const read = file => readFileSync(join('dist', file), 'utf8')
const active = readdirSync('dist').filter(file => file.endsWith('.html') && file !== '404.html')
const pages = new Map(active.map(file => [file === 'index.html' ? '/' : '/' + file.slice(0, -5), read(file)]))
const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1])
assert.deepEqual(urls.sort(), [...pages.keys()].map(path => origin + path).sort())
assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
assert.match(read('404.html'), /name="robots" content="noindex"/)
const publisher = read('ads.txt').match(/google\.com,\s*(pub-\d+),/)[1]
assert.ok(pages.get('/').includes(`name="google-adsense-account" content="ca-${publisher}"`))
const adFree = new Set(['/', '/about', '/articles', '/faq', '/mistakes', '/privacy', '/404'])
const titles = new Set()
const links = new Map()

for (const [path, html] of [...pages, ['/404', read('404.html')]]) {
  const title = html.match(/<title>(.+?)<\/title>/)?.[1]
  assert.ok(title && !titles.has(title), path + ' title')
  titles.add(title)
  assert.equal(html.match(/<h1\b/g)?.length, 1, path + ' heading')
  if (pages.has(path)) assert.ok(html.includes(`rel="canonical" href="${origin + path}"`), path + ' canonical')
  if (adFree.has(path)) assert.doesNotMatch(html, /adsbygoogle|googlesyndication/, path)
  const slots = html.match(/<ins class="adsbygoogle"/g) ?? []
  assert.ok(slots.length <= 1, path + ' multiple ads')
  if (slots.length) {
    assert.ok(html.includes(`data-ad-client="ca-${publisher}"`), path + ' ad account')
    assert.ok(html.indexOf('<ins ') > html.lastIndexOf('</h2>'), path + ' ad placement')
  }
  const targets = new Set()
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = new URL(ref, origin + path)
    if (url.origin !== origin) continue
    const target = pages.get(url.pathname)
    if (!target) {
      assert.ok(/\.\w+$/.test(url.pathname) && existsSync(join('dist', url.pathname)), path + ' → ' + ref)
      continue
    }
    if (url.hash && !url.hash.startsWith('#/')) {
      assert.ok(target.includes(`id="${url.hash.slice(1)}"`), path + ' → ' + ref)
    }
    // A canonical tag alone is not a navigable link.
    if (html.includes(`<a href="${ref}"`)) targets.add(url.pathname)
  }
  links.set(path, targets)
}
const reachable = new Set(['/'])
for (const path of reachable) for (const next of links.get(path)) reachable.add(next)
assert.deepEqual(reachable, new Set(pages.keys()), 'Unlinked pages')
console.log(`Checked ${pages.size} pages, 404, local links, sitemap and ad placements.`)
