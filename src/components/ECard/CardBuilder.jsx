'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Turnstile } from '@marsidev/react-turnstile';
import CardPreview from './CardPreview';
import { DESIGNS, MESSAGE_MAX, NAME_MAX } from '@/lib/cardDesigns.mjs';
import styles from './CardBuilder.module.css';

const MIN_AMOUNT = 5;
const SAMPLE =
  'Ich wünsche dir eine warme und gemütliche Weihnachtszeit. Statt eines Geschenks habe ich an Purrfect Love gespendet, damit auch Straßenkatzen gut durch den Winter kommen.';

export default function CardBuilder({ previewOnly = false }) {
  const [design, setDesign] = useState(1);
  const [data, setData] = useState({
    donorName: '', recipientName: '', message: SAMPLE, amount: '10',
    donorEmail: '', recipientEmail: '', consent: false, _pels: '',
  });
  const [token, setToken] = useState('');
  const [code, setCode] = useState('');
  const [codeFor, setCodeFor] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const turnstileRef = useRef();
  const loadedAt = useRef(Date.now());

  const set = (e) => {
    const { name, type, value, checked } = e.target;
    setData((d) => ({ ...d, [name]: type === 'checkbox' ? checked : value }));
  };

  const email = data.donorEmail.trim().toLowerCase();
  const codeSent = codeFor !== '' && codeFor === email;

  const sendCode = async () => {
    setError('');
    setSendingCode(true);
    try {
      const res = await fetch('/api/cards/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstileToken: token, formLoadedAt: loadedAt.current, _pels: data._pels }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Der Code konnte nicht gesendet werden.');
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
    setStatus('sending');
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, design, code }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Etwas ist schiefgelaufen. Bitte versuche es noch einmal.');
      setDone({ ref: json.cardRef, amount: json.amount });
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  };

  const field = (name, label, props = {}) => (
    <label className={styles.field}>
      <span>{label}</span>
      <input name={name} value={data[name]} onChange={set} required className={styles.input} {...props} />
    </label>
  );

  return (
    <section className={styles.wrapper} id="weihnachtskarte" aria-labelledby="card-heading">
      <div className={styles.container}>
        {previewOnly && (
          <p className={styles.previewNote} role="note">
            Diese Funktion startet in Kürze. Du kannst die Karte schon gestalten, abschicken ist noch nicht möglich.
          </p>
        )}
        <header className={styles.header}>
          <h2 id="card-heading" className={styles.heading}>Weihnachtskarte verschenken</h2>
          <p className={styles.subheading}>
            Spende und verschenke eine persönliche Karte an jemanden, der Katzen liebt. Wir senden sie
            per E-Mail, sobald deine Spende bei uns eingegangen ist.
          </p>
        </header>

        <div className={styles.builder}>
          {done ? (
            <section className={styles.done} aria-live="polite">
              <h3 className={styles.doneTitle}>Danke, deine Anfrage ist bei uns!</h3>
              <p>
                Bitte überweise <strong>{done.amount} €</strong> mit dem Verwendungszweck{' '}
                <strong>Weihnachtskarte {done.ref}</strong>:
              </p>
              <p className={styles.bank}>
                Purrfect Love e.V.<br />
                IBAN DE32 6007 0214 0091 8896 00<br />
                Verwendungszweck: Weihnachtskarte {done.ref}
              </p>
              <p>
                Sobald die Spende eingegangen ist, senden wir die Karte an die beschenkte Person. Eine
                Bestätigung mit diesen Angaben haben wir dir per E-Mail geschickt.
              </p>
            </section>
          ) : (
            <form className={styles.controls} onSubmit={submit}>
              <div className={styles.group}>
                <p className={styles.groupLabel}>Motiv</p>
                <div className={styles.designs} role="radiogroup" aria-label="Motiv">
                  {DESIGNS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      role="radio"
                      aria-checked={design === d.id}
                      aria-label={`Motiv ${d.label}`}
                      className={`${styles.designButton} ${design === d.id ? styles.designActive : ''}`}
                      onClick={() => setDesign(d.id)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/cards/card-${d.id}.jpg`} alt="" />
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.row}>
                {field('donorName', 'Dein Name', { maxLength: NAME_MAX, autoComplete: 'given-name' })}
                {field('recipientName', 'Name der beschenkten Person', { maxLength: NAME_MAX })}
              </div>

              <label className={styles.field}>
                <span>Deine Nachricht</span>
                <textarea name="message" rows={5} value={data.message} onChange={set} maxLength={MESSAGE_MAX} required className={styles.textarea} />
                <small className={styles.count}>{data.message.length}/{MESSAGE_MAX}</small>
              </label>

              <label className={styles.field}>
                <span>Dein Spendenbetrag (mindestens {MIN_AMOUNT} €)</span>
                <input name="amount" type="number" min={MIN_AMOUNT} max="10000" step="1" value={data.amount} onChange={set} required className={styles.input} />
              </label>

              <label className={styles.field}>
                <span>Deine E-Mail-Adresse</span>
                <input name="donorEmail" type="email" value={data.donorEmail} onChange={set} required className={styles.input} autoComplete="email" />
              </label>

              <div className={styles.verify}>
                <Turnstile
                  ref={turnstileRef}
                  siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                  onSuccess={setToken}
                  onExpire={() => setToken('')}
                />
                <button type="button" className={styles.button} onClick={sendCode} disabled={previewOnly || !token || !email.includes('@') || sendingCode}>
                  {sendingCode ? 'Wird gesendet…' : codeSent ? 'Erneut senden' : 'Code senden'}
                </button>
              </div>

              <label className={`${styles.field} ${styles.fade} ${codeSent ? styles.shown : ''}`}>
                <span>Wir haben dir einen Code per E-Mail geschickt. Gib ihn hier ein.</span>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="6-stelliger Code"
                  required
                  disabled={!codeSent}
                  className={styles.input}
                />
              </label>

              <label className={styles.field}>
                <span>E-Mail-Adresse der beschenkten Person</span>
                <input name="recipientEmail" type="email" value={data.recipientEmail} onChange={set} required className={styles.input} />
              </label>

              <input type="hidden" name="_pels" value={data._pels} onChange={set} />

              <label className={styles.check}>
                <input type="checkbox" name="consent" checked={data.consent} onChange={set} required />
                <span>
                  Ich versichere, dass die beschenkte Person sich über die Karte freut, und habe die{' '}
                  <Link href="/de/datenschutz">Datenschutzerklärung</Link> gelesen.
                </span>
              </label>

              {error && <p className={styles.error} role="alert">{error}</p>}

              <button type="submit" className={styles.button} disabled={previewOnly || !codeSent || code.length !== 6 || status === 'sending'}>
                {status === 'sending' ? 'Wird gesendet…' : 'Karte anfragen'}
              </button>
            </form>
          )}

          <div className={styles.previewColumn} aria-label="Vorschau">
            <CardPreview designId={design} to={data.recipientName} from={data.donorName} message={data.message} />
          </div>
        </div>
      </div>
    </section>
  );
}
