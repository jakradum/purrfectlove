const TEXT = {
  en: {
    title: 'Thank you for wanting to foster!',
    enter: 'Enter this code in the form to confirm your email address.',
    expiry: 'It works for 10 minutes.',
    ignore: "If you didn't ask for it, you can ignore this email.",
    foot: 'Every cat deserves a loving home.'
  },
  de: {
    title: 'Schön, dass du helfen möchtest!',
    enter: 'Gib diesen Code im Formular ein, um deine E-Mail-Adresse zu bestätigen.',
    expiry: 'Er ist 10 Minuten gültig.',
    ignore: 'Wenn du ihn nicht angefordert hast, kannst du diese E-Mail ignorieren.',
    foot: 'Jede Katze verdient ein liebevolles Zuhause.'
  }
}

// System fonts only: a Google Fonts link would contact Google every time the email is opened.
export function fosterCodeEmail(code, locale) {
  const t = TEXT[locale] || TEXT.en
  const head = "'Outfit','Trebuchet MS',Arial,sans-serif"
  const body = "'Lora',Georgia,serif"
  return `<!doctype html>
<html lang="${locale === 'de' ? 'de' : 'en'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title}</title></head>
<body style="margin:0;padding:0;background:#F6F4F0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F4F0;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
  <tr><td align="center" style="padding:32px 32px 8px;">
    <img src="https://www.purrfectlove.org/logo.png" alt="Purrfect Love" width="96" style="display:block;border:0;">
  </td></tr>
  <tr><td align="center" style="padding:16px 32px 0;">
    <h1 style="margin:0;font-family:${head};font-size:22px;color:#2C5F4F;">${t.title}</h1>
    <p style="margin:12px 0 0;font-family:${body};font-size:15px;line-height:1.6;color:#2A2A2A;">${t.enter}</p>
  </td></tr>
  <tr><td align="center" style="padding:24px 32px;">
    <div style="display:inline-block;background:#F5D5C8;border-radius:34px 16px 30px 14px / 14px 24px 12px 22px;padding:20px 28px 20px 36px;font-family:${head};font-size:36px;font-weight:700;letter-spacing:8px;color:#2C5F4F;">${code}</div>
  </td></tr>
  <tr><td align="center" style="padding:0 32px 32px;">
    <p style="margin:0;font-family:${body};font-size:13px;line-height:1.6;color:#6B6B6B;">${t.expiry}<br>${t.ignore}</p>
  </td></tr>
  <tr><td align="center" style="background:#2C5F4F;padding:20px 32px;">
    <p style="margin:0;font-family:${body};font-size:13px;color:#F6F4F0;">${t.foot}</p>
    <p style="margin:6px 0 0;font-family:${head};font-size:12px;color:#F5D5C8;">Bangalore • Stuttgart</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

const HEAD = "'Outfit','Trebuchet MS',Arial,sans-serif"
const BODY = "'Lora',Georgia,serif"
const SITE = 'https://www.purrfectlove.org'

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const shell = (lang, title, inner) => `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#F6F4F0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F4F0;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">
${inner}
</table>
</td></tr>
</table>
</body>
</html>`

const p = (text, extra = '') => `<p style="margin:0 0 14px;font-family:${BODY};font-size:15px;line-height:1.65;color:#2A2A2A;${extra}">${text}</p>`
const h = (text) => `<h2 style="margin:24px 0 10px;font-family:${HEAD};font-size:17px;color:#2C5F4F;">${text}</h2>`
const list = (items) => `<ul style="margin:0 0 14px;padding-left:20px;font-family:${BODY};font-size:15px;line-height:1.7;color:#2A2A2A;">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`

// To the team. Terracotta header and paw, so it can't be mistaken for a green adoption application email.
export function fosterSupportEmail(entry, fosterId, repeat, studioUrl) {
  const first = String(entry.name).trim().split(/\s+/)[0]
  const pets = [entry.catCount ? `${entry.catCount} cat${entry.catCount > 1 ? 's' : ''}` : '', entry.dogCount ? `${entry.dogCount} dog${entry.dogCount > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') || 'None'
  const row = (label, value) => `<tr><td style="padding:4px 12px 4px 0;font-family:${HEAD};font-size:13px;color:#6B6B6B;white-space:nowrap;vertical-align:top;">${label}</td><td style="padding:4px 0;font-family:${BODY};font-size:15px;color:#2A2A2A;">${value}</td></tr>`
  return shell('en', `${first} wants to be a fosterer`, `
  <tr><td align="center" style="background:#C85C3F;padding:32px;">
    <div style="font-size:30px;line-height:1;">🐾</div>
    <h1 style="margin:10px 0 0;font-family:${HEAD};font-size:25px;color:#F6F4F0;">${esc(first)} wants to be a fosterer</h1>
    <p style="margin:8px 0 0;font-family:${BODY};font-size:14px;color:#F6F4F0;">New foster application #${esc(fosterId)}</p>
  </td></tr>
  <tr><td style="padding:32px;">
    ${repeat ? p('<strong>Returning applicant:</strong> this email has registered before.', 'background:#FEF3C7;border-left:4px solid #F59E0B;padding:12px 16px;') : ''}
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
      ${row('Name', esc(entry.name))}
      ${row('Email', `<a href="mailto:${esc(entry.email)}" style="color:#C85C3F;">${esc(entry.email)}</a>`)}
      ${row('Phone', esc(entry.phone))}
      ${row('City', esc(entry.city))}
      ${row('Pets at home', esc(pets))}
      ${row('Site', entry.locale === 'de' ? 'German' : 'Indian')}
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#F5D5C8;border-radius:12px;padding:20px 24px;">
      <p style="margin:0 0 8px;font-family:${HEAD};font-size:14px;font-weight:700;color:#2C5F4F;">Why they want to foster</p>
      <p style="margin:0;font-family:${BODY};font-size:15px;line-height:1.65;color:#2A2A2A;">${esc(entry.reason).replace(/\n/g, '<br>')}</p>
    </td></tr></table>
    <p style="margin:28px 0 0;text-align:center;"><a href="${studioUrl}" style="display:inline-block;background:#2C5F4F;color:#F6F4F0;font-family:${HEAD};font-size:15px;font-weight:600;text-decoration:none;padding:13px 28px;border-radius:999px;">View foster application</a></p>
  </td></tr>`)
}

const THANKS = {
  en: {
    subject: 'Thanks for applying to foster',
    title: 'Thanks for applying to be a foster!',
    hi: (n) => `Hi ${n},`,
    intro: "Thank you for offering your home to a cat in need. Here's what happens next.",
    nextTitle: 'What happens next',
    next: ['Someone from the Purrfect Love team will get in touch.', "We'll arrange a short call.", "Then we'll meet and get to know each other."],
    traitsTitle: 'What we look for in fosterers',
    traits: ['A cat-safe home, with windows and balconies secured', 'Some pet parenting skills: feeding, litter and noticing when a cat is unwell', 'Time each day to spend with the cat', 'Everyone at home is happy to have a foster cat', 'A quiet space for the first few days'],
    readTitle: 'Worth a read',
    posts: [
      ['Message for foster moms', 'guides/blog/message-for-foster-moms-what-to-focus-on-when-recruiting-an-adopter'],
      ['Why your cat deserves safety first', 'guides/blog/not-just-cute-why-your-cat-deserves-safety-first'],
      ['The first weeks together', 'guides/blog/a-gentle-guide-for-new-cats-navigating-the-first-weeks-together'],
      ['Introducing a new cat to a resident cat', 'guides/blog/how-to-introduce-a-new-cat-to-a-resident-cat']
    ],
    ref: 'Your application ID',
    bye: 'Warmly,<br>the Purrfect Love team'
  },
  de: {
    subject: 'Danke für deine Anmeldung als Pflegestelle',
    title: 'Danke, dass du Pflegestelle werden möchtest!',
    hi: (n) => `Hallo ${n},`,
    intro: 'Danke, dass du einer Katze in Not dein Zuhause anbietest. So geht es weiter.',
    nextTitle: 'Die nächsten Schritte',
    next: ['Jemand aus dem Purrfect Love Team meldet sich bei dir.', 'Wir vereinbaren ein kurzes Telefonat.', 'Danach lernen wir uns bei einem Treffen kennen.'],
    traitsTitle: 'Worauf wir bei Pflegestellen achten',
    traits: ['Ein katzensicheres Zuhause mit gesicherten Fenstern und Balkonen', 'Etwas Erfahrung mit Haustieren: Füttern, Katzenklo und erkennen, wenn es einer Katze nicht gut geht', 'Jeden Tag Zeit für die Katze', 'Alle im Haushalt freuen sich über eine Pflegekatze', 'Ein ruhiger Platz für die ersten Tage'],
    readTitle: 'Lesenswert',
    posts: [
      ['Deine Rolle als Pflegemama bei der Adoption', 'de/guides/blog/deine-rolle-bei-der-adoption-mehr-als-nur-die-katze-vorzustellen'],
      ['Drinnen oder draußen: Sicherheit zuerst', 'de/guides/blog/warum-wir-ueber-das-leben-unserer-katzen-nachdenken-sollten-drinnen-vs-draussen'],
      ['Die ersten Wochen gemeinsam meistern', 'de/guides/blog/ein-sanfter-leitfaden-fuer-neue-katzen-die-ersten-wochen-gemeinsam-meistern'],
      ['Eine neue Katze einziehen lassen', 'de/guides/blog/eine-neue-katze-einziehen-lassen-so-klappt-das-zusammenfuehren']
    ],
    ref: 'Deine Anmeldenummer',
    bye: 'Herzliche Grüße,<br>dein Purrfect Love Team'
  }
}

export function fosterThanksEmail(entry, fosterId) {
  const lang = entry.locale === 'de' ? 'de' : 'en'
  const t = THANKS[lang]
  const first = String(entry.name).trim().split(/\s+/)[0]
  const posts = t.posts.map(([title, path]) => [title, `${SITE}/${path}`])
  const html = shell(lang, t.title, `
  <tr><td align="center" style="padding:32px 32px 0;"><img src="${SITE}/logo.png" alt="Purrfect Love" width="96" style="display:block;border:0;"></td></tr>
  <tr><td style="padding:24px 32px 8px;">
    <h1 style="margin:0 0 20px;font-family:${HEAD};font-size:23px;color:#2C5F4F;text-align:center;">${t.title}</h1>
    ${p(t.hi(esc(first)))}${p(t.intro)}
    ${h(t.nextTitle)}${list(t.next)}
    ${h(t.traitsTitle)}${list(t.traits)}
    ${h(t.readTitle)}${list(posts.map(([title, url]) => `<a href="${url}" style="color:#C85C3F;">${title}</a>`))}
    ${p(`${t.ref}: <strong>#${esc(fosterId)}</strong>`, 'margin-top:22px;')}
    ${p(t.bye)}
  </td></tr>
  <tr><td align="center" style="background:#2C5F4F;padding:18px 32px;"><p style="margin:0;font-family:${HEAD};font-size:12px;color:#F5D5C8;">Bangalore • Stuttgart</p></td></tr>`)
  const plain = (s) => s.replace(/<br>/g, '\n')
  const text = [t.hi(first), t.intro, `${t.nextTitle}:\n${t.next.map((i) => `- ${i}`).join('\n')}`, `${t.traitsTitle}:\n${t.traits.map((i) => `- ${i}`).join('\n')}`, `${t.readTitle}:\n${posts.map(([a, b]) => `- ${a}: ${b}`).join('\n')}`, `${t.ref}: #${fosterId}`, plain(t.bye)].join('\n\n')
  return { subject: t.subject, html, text }
}
