import { randomInt } from 'crypto'
import { Resend } from 'resend'
import { serverClient, fail, cleanEmail, isEmail, codeDocId, hashCode, tooMany } from '@/lib/fosterCode'
import { fosterCodeEmail } from '@/lib/fosterEmail.mjs'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request) {
  try {
    const body = await request.json()
    if (body._pels) return fail('Invalid submission')
    if (typeof body.formLoadedAt === 'number' && Date.now() - body.formLoadedAt < 3000) return fail('Please try again in a moment.')
    if (!body.turnstileToken) return fail('Please complete the verification box.')

    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: process.env.TURNSTILE_SECRET_KEY, response: body.turnstileToken })
    })
    if (!(await check.json()).success) return fail('Verification failed. Please try again.')

    const email = cleanEmail(body.email)
    if (!isEmail(email)) return fail('Please enter a valid email address.')
    if (tooMany(`send:${request.headers.get('x-forwarded-for') || 'unknown'}`, 6)) return fail('Too many attempts. Please try again later.', 429)

    const id = codeDocId(email)
    const existing = await serverClient.getDocument(id)
    if (existing && Date.now() - new Date(existing.sentAt).getTime() < 60000) {
      return fail('Please wait a minute before asking for another code.', 429)
    }

    const code = String(randomInt(0, 1000000)).padStart(6, '0')
    await serverClient.createOrReplace({
      _id: id,
      _type: 'fosterCode',
      codeHash: hashCode(email, code),
      sentAt: new Date().toISOString(),
      attempts: 0
    })

    const de = body.locale === 'de'
    const { error } = await resend.emails.send({
      from: 'Purrfect Love <no-reply@purrfectlove.org>',
      to: [email],
      subject: de ? `${code} ist dein Bestätigungscode` : `${code} is your confirmation code`,
      html: fosterCodeEmail(code, body.locale),
      text: de
        ? `Schön, dass du helfen möchtest!\n\nDein Bestätigungscode: ${code}\n\nEr ist 10 Minuten gültig. Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail.\n\nPurrfect Love`
        : `Thank you for wanting to foster!\n\nYour confirmation code: ${code}\n\nIt works for 10 minutes. If you didn't ask for it, ignore this email.\n\nPurrfect Love`
    })
    if (error) {
      await serverClient.delete(id)
      console.error('Foster code email failed:', error)
      return fail('We could not send the code. Please try again.', 502)
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error('Foster send-code error:', error)
    return fail('Something went wrong. Please try again.', 500)
  }
}
