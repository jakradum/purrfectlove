// Fails if a page under src/app is refused by the middleware's route guard.
// Run: node scripts/check-route-guard.mjs
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { isKnownPublicPath } from '../src/lib/routeGuard.mjs'

const root = new URL('../src/app', import.meta.url).pathname
const skip = ['care', 'studio', 'api']
const pages = []

function walk(dir, segs) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      const group = /^\(.*\)$/.test(name)
      walk(full, group ? segs : [...segs, name])
    } else if (/^page\.(js|jsx|ts|tsx)$/.test(name)) pages.push(segs)
  }
}
walk(root, [])

// Dynamic routes are validated against Sanity at runtime, so only the fixed pages are checked here.
const fixed = pages.filter((s) => !s.some((p) => p.startsWith('[')) && !skip.includes(s[0]) && !(s[0] === 'de' && s[1] === 'care'))
const refused = []
for (const segs of fixed) {
  const path = '/' + segs.join('/')
  if (!(await isKnownPublicPath(path))) refused.push(path)
}
if (refused.length) {
  console.error('Refused by the route guard (add them to src/lib/routeGuard.mjs):\n' + refused.join('\n'))
  process.exit(1)
}
console.log(`ok: ${fixed.length} fixed pages are all accepted`)
