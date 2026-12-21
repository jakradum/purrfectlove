import { CARD_W, CARD_H, layoutCard } from '@/lib/cardDesigns.mjs';
import styles from './CardBuilder.module.css';

const pct = (v, total) => `${(v / total) * 100}%`;

// The whole card (cover on top, inside below) with the text laid over the inside page.
export default function CardPreview({ designId, to, from, message }) {
  const { design, blocks } = layoutCard(designId, { to, from, message });
  const panel = design.panel;
  return (
    <div className={styles.card}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.cardImage} src={`/cards/card-${design.id}.jpg`} alt="" width={CARD_W} height={CARD_H} />
      {panel?.fill && (
        <div
          className={styles.panel}
          style={{ left: pct(panel.x, CARD_W), top: pct(panel.y, CARD_H), width: pct(panel.w, CARD_W), height: pct(panel.h, CARD_H), background: panel.fill, borderRadius: `${(panel.radius / CARD_W) * 100}cqw` }}
        />
      )}
      {blocks.map((b, i) => (
        <div
          key={i}
          className={`${styles.block} ${b.font === 'outfit' ? styles.outfit : styles.lora}`}
          style={{
            left: pct(b.x, CARD_W),
            top: pct(b.y, CARD_H),
            width: pct(b.w, CARD_W),
            height: pct(b.h, CARD_H),
            fontSize: `${(b.size / CARD_W) * 100}cqw`,
            color: b.color,
            textAlign: b.align,
            justifyContent: b.align === 'center' ? 'center' : b.align === 'right' ? 'flex-end' : 'flex-start',
          }}
        >
          <span>{b.text}</span>
        </div>
      ))}
    </div>
  );
}
