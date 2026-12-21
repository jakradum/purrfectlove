// IMPORTANT: when you add a new top-level page or section under src/app, add it here too, or the
// middleware will answer 404 for it. `node scripts/check-route-guard.mjs` catches a missed one.
//
// Refuses requests for pages that cannot exist before the site renders anything for them.
// Scanners and fuzzers request thousands of made-up URLs, and each one used to run a full
// server render of a 404 page. This answers them with a few bytes instead.
// Edge-safe: plain fetch only. Anything unclear is allowed through, so a Sanity outage never
// blocks real pages.

const STATIC = {
  adopt: ['adopted', 'any-cat', 'feedback'],
  guides: ['faqs', 'onboarding', 'process'],
}
const DE_ONLY = ['impressum', 'spenden', 'datenschutz', 'karten-vorschau']

const SLUG_TTL_MS = 60_000
const RECHECK_MS = 10_000
let cache = { at: 0, slugs: null }

async function loadSlugs() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  const token = process.env.SANITY_API_TOKEN
  const query = `{
    "cat": *[_type == "cat" && defined(slug.current)].slug.current,
    "team": *[_type == "teamMember" && defined(slug.current)].slug.current,
    "blog": array::unique([...*[_type == "blogPost" && defined(slug.current)].slug.current, ...*[_type == "blogPost" && defined(slugDe.current)].slugDe.current])
  }`
  const url = new URL(`https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}`)
  url.searchParams.set('query', query)
  const res = await fetch(url.toString(), { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: 'no-store' })
  if (!res.ok) throw new Error(`Sanity ${res.status}`)
  const { result } = await res.json()
  return { cat: new Set(result.cat), team: new Set(result.team), blog: new Set(result.blog) }
}

// True if the slug exists. Unknown to a fresh list means no. Unknown to an older list
// triggers one refresh (at most every RECHECK_MS), so a page published a moment ago still works.
async function slugExists(kind, slug) {
  const now = Date.now()
  try {
    if (!cache.slugs || now - cache.at > SLUG_TTL_MS) cache = { at: now, slugs: await loadSlugs() }
    if (cache.slugs[kind].has(slug)) return true
    if (now - cache.at > RECHECK_MS) cache = { at: now, slugs: await loadSlugs() }
    return cache.slugs[kind].has(slug)
  } catch {
    return true
  }
}

export async function isKnownPublicPath(pathname) {
  let parts
  try {
    parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    return false
  }
  const de = parts[0] === 'de'
  if (de) parts = parts.slice(1)
  const [section, second, third, extra] = parts

  if (extra !== undefined) return false
  if (!section) return true
  if (de && DE_ONLY.includes(section)) return second === undefined

  switch (section) {
    case 'contact':
      return second === undefined
    case 'adopt':
      if (second === undefined) return true
      if (third !== undefined) return false
      return STATIC.adopt.includes(second) || slugExists('cat', second)
    case 'about':
      if (third !== undefined) return false
      return second === undefined || slugExists('team', second)
    case 'guides':
      if (second === undefined) return true
      if (second === 'blog') return third === undefined || slugExists('blog', third)
      return third === undefined && STATIC.guides.includes(second)
    default:
      return false
  }
}
