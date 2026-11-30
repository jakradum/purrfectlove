'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import styles from './ECardBuilder.module.css';
import { CAT_FRAMES, MAIN_ART } from './CatFrames';

const FRAMES = [...CAT_FRAMES, { id: 'none', label: 'Ohne', render: () => null }];

const MESSAGE_MAX = 240;

// Main image sits at the top of the 500 x 700 card, clear of the top-left corner cat.
const MAIN_W = 330;
const MAIN_H = (MAIN_W * MAIN_ART.h) / MAIN_ART.w;

export default function ECardBuilder() {
  const [frame, setFrame] = useState('yarn');
  const [headline, setHeadline] = useState('Frohe Weihnachten');
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState(
    'Ich wünsche dir eine warme und gemütliche Weihnachtszeit. Statt eines Geschenks habe ich an Purrfect Love gespendet, damit auch Straßenkatzen gut durch den Winter kommen.'
  );
  const [sender, setSender] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const cardRef = useRef(null);

  const activeFrame = FRAMES.find((f) => f.id === frame);

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError('');
    try {
      const { toPng } = await import('html-to-image');
      const node = cardRef.current;
      const dataUrl = await toPng(node, { pixelRatio: 1080 / node.offsetWidth, cacheBust: true });
      const link = document.createElement('a');
      link.download = 'purrfectlove-weihnachtskarte.png';
      link.href = dataUrl;
      link.click();
    } catch {
      setDownloadError('Die Karte konnte nicht erstellt werden. Bitte versuche es noch einmal.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className={styles.wrapper} id="weihnachtskarte" aria-labelledby="ecard-heading">
      <div className={styles.container}>
        <header className={styles.header}>
          <h2 id="ecard-heading" className={styles.heading}>Weihnachtskarte gestalten</h2>
          <p className={styles.subheading}>
            Wähle einen Rahmen, schreib deine Nachricht und verschenke Wärme. Jede Karte erinnert daran, dass Straßenkatzen auch im Winter Hilfe brauchen.
          </p>
        </header>

        <div className={styles.builder}>
          <section className={styles.controls} aria-label="Karte bearbeiten">
            <div className={styles.group}>
              <p className={styles.groupLabel}>Rahmen</p>
              <div className={styles.optionRow} role="radiogroup" aria-label="Rahmen">
                {FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={frame === f.id}
                    className={`${styles.option} ${frame === f.id ? styles.optionActive : ''}`}
                    onClick={() => setFrame(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <label className={styles.field}>
              <span className={styles.groupLabel}>Überschrift</span>
              <input className={styles.input} value={headline} maxLength={32} onChange={(e) => setHeadline(e.target.value)} />
            </label>

            <label className={styles.field}>
              <span className={styles.groupLabel}>An</span>
              <input className={styles.input} value={recipient} maxLength={40} placeholder="z. B. Liebe Oma" onChange={(e) => setRecipient(e.target.value)} />
            </label>

            <label className={styles.field}>
              <span className={styles.groupLabel}>Deine Nachricht</span>
              <textarea className={styles.textarea} rows={5} value={message} maxLength={MESSAGE_MAX} onChange={(e) => setMessage(e.target.value)} />
              <span className={styles.counter}>{message.length}/{MESSAGE_MAX}</span>
            </label>

            <label className={styles.field}>
              <span className={styles.groupLabel}>Von</span>
              <input className={styles.input} value={sender} maxLength={40} placeholder="Dein Name" onChange={(e) => setSender(e.target.value)} />
            </label>
          </section>

          <section className={styles.previewColumn} aria-label="Vorschau">
            <div className={styles.card} ref={cardRef}>
              <svg className={styles.cardArt} viewBox="0 0 500 700" aria-hidden="true">
                <rect width="500" height="700" fill="#FBF8F3" />
                <image href={MAIN_ART.src} x={(500 - MAIN_W) / 2} y={44} width={MAIN_W} height={MAIN_H} />
                {activeFrame.render()}
              </svg>

              <div className={styles.cardText}>
                <p className={styles.cardHeadline}>{headline || ' '}</p>
                {recipient && <p className={styles.cardRecipient}>{recipient},</p>}
                <p className={styles.cardMessage}>{message}</p>
                {sender && <p className={styles.cardSender}>{sender}</p>}
              </div>

              <div className={styles.cardBrand}>
                <Image src="/logo.svg" alt="Purrfect Love" width={54} height={18} className={styles.cardLogo} />
                <span>Purrfect Love e.V. · purrfectlove.org/spenden</span>
              </div>
            </div>

            <button type="button" className={styles.downloadButton} onClick={handleDownload} disabled={downloading}>
              {downloading ? 'Karte wird erstellt…' : 'Karte herunterladen'}
            </button>
            {downloadError && <p className={styles.downloadError}>{downloadError}</p>}

            <div className={styles.donateBox}>
              <p className={styles.donateText}>
                Mach die Karte komplett: Spende den Betrag, den du sonst für ein Geschenk ausgegeben hättest.
              </p>
              <a href="#bankverbindung" className={styles.donateButton}>
                <span className={styles.donateHeart}>♥</span> Jetzt spenden
              </a>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
