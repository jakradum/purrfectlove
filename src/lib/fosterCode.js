import { createHash, createHmac } from 'crypto'
import { createClient } from '@sanity/client'

export const serverClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  token: process.env.SANITY_API_TOKEN,
  apiVersion: '2024-01-01',
  useCdn: false
})

export const fail = (error, status = 400) => Response.json({ error }, { status })
export const cleanEmail = (v) => String(v || '').trim().toLowerCase().slice(0, 120)
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

// The dot in the id keeps these documents unreadable without a token.
export const codeDocId = (email) => `fosterCode.${createHash('sha256').update(email).digest('hex').slice(0, 40)}`
export const hashCode = (email, code) =>
  createHmac('sha256', process.env.TURNSTILE_SECRET_KEY).update(`${email}:${code}`).digest('hex')

const hits = new Map()
export function tooMany(key, limit) {
  const now = Date.now()
  const recent = (hits.get(key) || []).filter((t) => now - t < 3600000)
  if (recent.length >= limit) return true
  hits.set(key, [...recent, now])
  return false
}
