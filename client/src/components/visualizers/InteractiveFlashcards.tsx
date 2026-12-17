import { useState } from 'react';
import type { FlashcardItem } from '../../data/types';

export function InteractiveFlashcards({
  title,
  subtitle,
  cards,
}: {
  title: string;
  subtitle: string;
  cards: FlashcardItem[];
}) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = cards[index] || cards[0];

  function move(delta: number) {
    setIndex((i) => (i + delta + cards.length) % cards.length);
    setRevealed(false);
  }

  return (
    <div className="wb-card" style={{ padding: 20 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div>
          <div className="wb-kicker">KARTU LATIHAN AKTIF ({index + 1} / {cards.length})</div>
          <h2 className="wb-heading-2" style={{ marginTop: 4 }}>{title}</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>{subtitle}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={() => move(-1)}
          >
            Kartu Sebelumnya
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-primary wb-btn-compact"
            onClick={() => move(1)}
          >
            Kartu Berikutnya
          </button>
        </div>
      </div>

      <div
        className="wb-panel-recessed"
        style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <span className="wb-chip wb-diff-medium" style={{ alignSelf: 'flex-start' }}>
          {card.category}
        </span>

        <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{card.front}</div>

        {revealed ? (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 'var(--radius-chip)',
              background: 'var(--accent-soft)',
              border: '1px solid var(--accent)',
              fontSize: 14,
              color: 'var(--text-primary)',
            }}
          >
            <p style={{ margin: 0 }}>{card.back}</p>
            {card.verifyCmd && (
              <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'var(--accent)' }}>
                Verifikasi: {card.verifyCmd}
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            className="wb-btn wb-btn-secondary"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => setRevealed(true)}
          >
            Tampilkan Jawaban &amp; Penjelasan
          </button>
        )}
      </div>
    </div>
  );
}
