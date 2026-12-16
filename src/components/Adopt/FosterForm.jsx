'use client';

import { useEffect, useRef, useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import styles from './FosterForm.module.css';

const TEXT = {
  en: {
    title: "Can't adopt right now? Foster instead.",
    intro: 'A foster home looks after a cat for a few weeks or months until it finds its family. Leave your details and we will get in touch.',
    open: 'Register your interest', close: 'Close',
    name: 'Name', email: 'Email', phone: 'Phone', city: 'City',
    hasPets: 'I have other pets', cats: 'Cats', dogs: 'Dogs', howMany: 'How many?', pickPet: 'Please tick cats or dogs.',
    reason: 'Why do you want to foster?', minChars: 'characters minimum',
    consent: 'We use these details only to contact you about fostering.',
    submit: 'Send', sending: 'Sending…', yourId: 'Your ID:',
    sendCode: 'Send code', resend: 'Send again', code: '6-digit code', codeSent: 'We have emailed you a code. Enter it below.',
    done: 'Thank you! Your email is confirmed and we will be in touch soon.',
    error: 'Something went wrong. Please try again.',
  },
  de: {
    title: 'Adoption passt gerade nicht? Werde Pflegestelle.',
    intro: 'Eine Pflegestelle betreut eine Katze für einige Wochen oder Monate, bis sie ein Zuhause findet. Hinterlasse deine Daten und wir melden uns.',
    open: 'Interesse anmelden', close: 'Schließen',
    name: 'Name', email: 'E-Mail', phone: 'Telefon', city: 'Stadt',
    hasPets: 'Ich habe andere Haustiere', cats: 'Katzen', dogs: 'Hunde', howMany: 'Wie viele?', pickPet: 'Bitte wähle Katzen oder Hunde aus.',
    reason: 'Warum möchtest du Pflegestelle werden?', minChars: 'Zeichen mindestens',
    consent: 'Wir verwenden diese Angaben nur, um dich zum Thema Pflegestelle zu kontaktieren.',
    submit: 'Absenden', sending: 'Wird gesendet…', yourId: 'Deine ID:',
    sendCode: 'Code senden', resend: 'Erneut senden', code: '6-stelliger Code', codeSent: 'Wir haben dir einen Code per E-Mail geschickt. Gib ihn unten ein.',
    done: 'Danke! Deine E-Mail ist bestätigt. Wir melden uns bald bei dir.',
    error: 'Etwas ist schiefgelaufen. Bitte versuche es noch einmal.',
  },
};

const EMPTY = { name: '', email: '', phone: '', city: '', hasPets: false, hasCats: false, catCount: '', hasDogs: false, dogCount: '', reason: '', _pels: '' };

export default function FosterForm({ locale = 'en' }) {
  const t = TEXT[locale] || TEXT.en;
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(EMPTY);
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [codeFor, setCodeFor] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [fosterId, setFosterId] = useState('');
  const loadedAt = useRef(0);
  const turnstileRef = useRef();

  // The link under the page heading points at #foster and opens the same popup.
  useEffect(() => {
    const openFromHash = () => window.location.hash === '#foster' && setOpen(true);
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const close = () => {
    setOpen(false);
    setToken('');
    setError('');
    if (window.location.hash === '#foster') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  useEffect(() => {
    if (!open) return;
    loadedAt.current = Date.now();
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = 'unset';
    };
  }, [open]);

  const set = (e) => {
    const { name, type, value, checked } = e.target;
    setData((d) => ({ ...d, [name]: type === 'checkbox' ? checked : value }));
  };

  const email = data.email.trim().toLowerCase();
  const codeSent = codeFor !== '' && codeFor === email;

  const sendCode = async () => {
    setError('');
    setSendingCode(true);
    try {
      const res = await fetch('/api/foster-interest/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, locale, turnstileToken: token, formLoadedAt: loadedAt.current, _pels: data._pels }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t.error);
      setCodeFor(email);
      setCode('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingCode(false);
      turnstileRef.current?.reset();
      setToken('');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (data.hasPets && !data.hasCats && !data.hasDogs) {
      setError(t.pickPet);
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/foster-interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, locale, code }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t.error);
      setFosterId(json.fosterId);
      setStatus('done');
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  };

  const field = (name, type = 'text', required = true) => (
    <label className={styles.field}>
      <span>{t[name]}</span>
      <input type={type} name={name} value={data[name]} onChange={set} required={required} maxLength={120} />
    </label>
  );

  return (
    <section id="foster" className={styles.band}>
      <h2 className={styles.title}>{t.title}</h2>
      <p className={styles.intro}>{t.intro}</p>

      <button type="button" className={styles.button} onClick={() => setOpen(true)}>{t.open}</button>

      {open && (
        <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && close()}>
          <div className={styles.modal} role="dialog" aria-modal="true" aria-label={t.open}>
            <button type="button" className={styles.close} onClick={close} aria-label={t.close}>&times;</button>
            <h3 className={styles.modalTitle}>{t.open}</h3>
            {status === 'done' ? (
              <p className={styles.done}>{t.done} {t.yourId} #{fosterId}</p>
            ) : (
              <form className={styles.form} onSubmit={submit}>
                {field('name')}
                {field('email', 'email')}
                {field('phone', 'tel')}
                {field('city')}
                <div className={`${styles.pets} ${styles.wide}`}>
                  <label className={styles.check}>
                    <input type="checkbox" name="hasPets" checked={data.hasPets} onChange={set} />
                    <span>{t.hasPets}</span>
                  </label>
                  <div className={styles.petRow}>
                    {[['hasCats', 'catCount', t.cats], ['hasDogs', 'dogCount', t.dogs]].map(([box, count, label]) => (
                      <div key={box} className={`${styles.pet} ${styles.fade} ${data.hasPets ? styles.shown : ''}`}>
                        <label className={styles.check}>
                          <input type="checkbox" name={box} checked={data[box]} onChange={set} disabled={!data.hasPets} />
                          <span>{label}</span>
                        </label>
                        <input type="number" name={count} value={data[count]} onChange={set} min="1" max="50" required disabled={!data.hasPets || !data[box]} placeholder={t.howMany} aria-label={`${label}: ${t.howMany}`} className={`${styles.petCount} ${styles.fade} ${data[box] ? styles.shown : ''}`} />
                      </div>
                    ))}
                  </div>
                </div>
                <label className={`${styles.field} ${styles.wide}`}>
                  <span>{t.reason}</span>
                  <textarea name="reason" rows={3} value={data.reason} onChange={set} required minLength={50} maxLength={1000} />
                  <small className={styles.count}>{data.reason.trim().length}/50 {t.minChars}</small>
                </label>
                <input type="hidden" name="_pels" value={data._pels} onChange={set} />
                <p className={`${styles.consent} ${styles.wide}`}>{t.consent}</p>
                <div className={`${styles.verify} ${styles.wide}`}>
                  <Turnstile
                    ref={turnstileRef}
                    siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                    onSuccess={setToken}
                    onExpire={() => setToken('')}
                  />
                  <button type="button" className={styles.button} onClick={sendCode} disabled={!token || !email.includes('@') || sendingCode}>
                    {sendingCode ? t.sending : codeSent ? t.resend : t.sendCode}
                  </button>
                </div>
                <label className={`${styles.field} ${styles.wide} ${styles.fade} ${codeSent ? styles.shown : ''}`}>
                  <span>{t.codeSent}</span>
                  <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder={t.code} required disabled={!codeSent} />
                </label>
                {error && <p className={`${styles.error} ${styles.wide}`}>{error}</p>}
                <button type="submit" className={`${styles.button} ${styles.wide}`} disabled={!codeSent || code.length !== 6 || status === 'sending'}>
                  {status === 'sending' ? t.sending : t.submit}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
