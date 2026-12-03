import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import lastModifiedDates from './sitemap-lastmod.json'

const origin = 'https://evolatec.pl'
const header = '<?xml version="1.0" encoding="UTF-8"?>'
const namespace = 'http://www.sitemaps.org/schemas/sitemap/0.9'
// Static pages use verified content change dates. Build timestamps reset on each deployment.
const lastModifiedByRoute: Record<string, string> = lastModifiedDates

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function tags(head: string, name: 'link' | 'meta') {
  return Array.from(head.matchAll(new RegExp(`<${name}\\s[^>]*>`, 'gi')), ([tag]) =>
    Object.fromEntries(Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), ([, key, value]) => [key, value])),
  )
}

export async function writeSitemaps(publicDir: string, routes: { route: string; fileName?: string; error?: unknown }[]) {
  const groups = new Map([
    ['sitemap-pages.xml', new Map<string, string | undefined>()],
    ['blog-sitemap.xml', new Map<string, string | undefined>()],
  ])

  for (const { route, fileName, error } of routes) {
    if (error || !fileName?.endsWith('.html')) continue
    const url = new URL(route, origin)
    if (url.origin !== origin || url.search || url.hash) continue
    const head = (await readFile(join(publicDir, fileName), 'utf8')).split('</head>', 1)[0]!
    const canonicals = tags(head, 'link').filter(link => link.rel === 'canonical')
    if (canonicals.length !== 1 || canonicals[0]?.href !== url.href) continue
    const meta = tags(head, 'meta')
    if (meta.some(tag => /^(robots|googlebot)$/i.test(tag.name ?? '') && /\b(noindex|none)\b/i.test(tag.content ?? ''))) continue

    const isBlog = url.pathname === '/blog' || url.pathname.startsWith('/blog/')
    const modified = meta.find(tag => tag.property === 'article:modified_time')?.content
    const lastmod = modified?.match(/^\d{4}-\d{2}-\d{2}(?=T|$)/)?.[0] ?? lastModifiedByRoute[url.pathname]
    groups.get(isBlog ? 'blog-sitemap.xml' : 'sitemap-pages.xml')!.set(url.href, lastmod)
  }

  await Promise.all([...groups].map(([file, entries]) => {
    const urls = [...entries.keys()].sort().map((url) => {
      const lastmod = entries.get(url)
      return `  <url><loc>${escapeXml(url)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
    })
    return writeFile(join(publicDir, file), `${header}\n<urlset xmlns="${namespace}">\n${urls.join('\n')}\n</urlset>\n`)
  }))

  const sitemaps = [...groups].filter(([, entries]) => entries.size > 0)
    .map(([file]) => `  <sitemap><loc>${origin}/${file}</loc></sitemap>`)
  await writeFile(join(publicDir, 'sitemap.xml'), `${header}\n<sitemapindex xmlns="${namespace}">\n${sitemaps.join('\n')}\n</sitemapindex>\n`)
}
