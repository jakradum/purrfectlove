import { randomInt, randomUUID } from 'crypto'
import { Resend } from 'resend'
import { serverClient, fail, cleanEmail, isEmail, codeDocId, hashCode, tooMany } from '@/lib/fosterCode'
import { fosterSupportEmail, fosterThanksEmail } from '@/lib/fosterEmail.mjs'

const resend = new Resend(process.env.RESEND_API_KEY)

const clean = (value, max) => String(value || '').trim().slice(0, max)

// Same 4-character format as adoption applications, unique across both.
async function generateId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (let i = 0; i < 10; i++) {
    const id = Array.from({ length: 4 }, () => chars[randomInt(chars.length)]).join('')
    const taken = await serverClient.fetch('count(*[fosterId == $id || applicationId == $id])', { id })
    if (!taken) return id
  }
  return Date.now().toString(36).slice(-4).toUpperCase()
}

const petCount = (body, box, field) => {
  const n = parseInt(body[field], 10)
  return body.hasPets && body[box] && n > 0 ? Math.min(n, 50) : 0
}

export async function POST(request) {
  try {
    const body = await request.json()
    if (body._pels) return fail('Invalid submission')

    const entry = {
      name: clean(body.name, 120),
      email: cleanEmail(body.email),
      phone: clean(body.phone, 40),
      city: clean(body.city, 120),
      catCount: petCount(body, 'hasCats', 'catCount'),
      dogCount: petCount(body, 'hasDogs', 'dogCount'),
      reason: clean(body.reason, 1000),
      locale: body.locale === 'de' ? 'de' : 'en'
    }
    if (!entry.name || !entry.city || !isEmail(entry.email) || entry.phone.replace(/\D/g, '').length < 8) {
      return fail('Please check the required fields.')
    }
    if (body.hasPets && !entry.catCount && !entry.dogCount) return fail('Please tell us how many cats or dogs you have.')
    if (entry.reason.length < 50) return fail('Please tell us a little more (at least 50 characters).')

    const code = clean(body.code, 6)
    if (!/^\d{6}$/.test(code)) return fail('Please enter the 6-digit code from your email.')
    if (tooMany(`submit:${request.headers.get('x-forwarded-for') || 'unknown'}`, 20)) return fail('Too many attempts. Please try again later.', 429)

    const id = codeDocId(entry.email)
    const saved = await serverClient.getDocument(id)
    if (!saved || Date.now() - new Date(saved.sentAt).getTime() > 600000) {
      return fail('That code has expired. Please ask for a new one.')
    }
    // Counted before comparing, so parallel guesses can't get past the limit.
    const { attempts } = await serverClient.patch(id).inc({ attempts: 1 }).commit()
    if (attempts > 5) return fail('Too many wrong codes. Please ask for a new one.', 429)
    if (saved.codeHash !== hashCode(entry.email, code)) return fail('That code is not right. Please check it.')

    await serverClient.delete(id)

    // Checked after the code, so only the owner of the address learns that it is already registered.
    const prior = await serverClient.fetch(
      '*[_type == "fosterInterest" && email == $email && !defined(isDuplicateOf)] | order(submittedAt asc){ _id, fosterId, status }',
      { email: entry.email }
    )
    const active = prior.find((p) => p.status !== 'not suitable')
    if (active) return fail(`You have already registered your interest (ID #${active.fosterId}). Our team will be in touch.`, 409)

    const fosterId = await generateId()
    // Saved as a draft on purpose: the dataset is publicly readable, but only for published
    // documents. Drafts need the server key, so these personal details stay private.
    const docId = randomUUID()
    await serverClient.create({
      _id: `drafts.${docId}`,
      _type: 'fosterInterest',
      fosterId,
      ...entry,
      submittedAt: new Date().toISOString(),
      status: 'new',
      ...(prior.length ? { isDuplicateOf: { _type: 'reference', _ref: prior[0]._id.replace(/^drafts\./, ''), _weak: true } } : {})
    })

    const from = 'Purrfect Love <no-reply@purrfectlove.org>'
    const studioUrl = `https://www.purrfectlove.org/studio/structure/purrfectLoveWebsite;catsApplications;fosterInterest;${docId}`
    const first = entry.name.split(/\s+/)[0]
    const thanks = fosterThanksEmail(entry, fosterId)

    const sent = await Promise.all([
      resend.emails.send({
        from,
        to: ['support@purrfectlove.org'],
        replyTo: entry.email,
        subject: `${first} wants to be a fosterer (#${fosterId})${prior.length ? ' [REPEAT]' : ''}`,
        html: fosterSupportEmail(entry, fosterId, prior.length > 0, studioUrl),
        text: Object.entries({ fosterId, ...entry }).map(([k, v]) => `${k}: ${v === 0 ? 0 : v || '-'}`).join('\n')
      }),
      resend.emails.send({ from, to: [entry.email], replyTo: 'support@purrfectlove.org', ...thanks })
    ])
    for (const { error } of sent) if (error) console.error('Foster email failed:', error)

    return Response.json({ success: true, fosterId })
  } catch (error) {
    console.error('Foster interest error:', error)
    return fail('Something went wrong. Please try again.', 500)
  }
}
