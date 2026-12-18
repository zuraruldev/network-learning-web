import { useMemo, useState } from 'react';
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
  const [groupFilter, setGroupFilter] = useState<string>('Semua');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mastered, setMastered] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    const set = new Set<string>(['Semua']);
    for (const c of cards) {
      const prefix = c.category.split('/')[0].trim();
      if (prefix) set.add(prefix);
    }
    return Array.from(set);
  }, [cards]);

  const filtered = useMemo(() => {
    if (groupFilter === 'Semua') return cards;
    return cards.filter((c) => c.category.startsWith(groupFilter));
  }, [cards, groupFilter]);

  const safeIndex = Math.min(index, Math.max(0, filtered.length - 1));
  const card = filtered[safeIndex] || cards[0];
  const masteredCount = Object.values(mastered).filter(Boolean).length;

  function move(delta: number) {
    setIndex((i) => (i + delta + filtered.length) % filtered.length);
    setRevealed(false);
  }

  function markMastered(val: boolean) {
    setMastered((prev) => ({ ...prev, [card.front]: val }));
    move(1);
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
          marginBottom: 12,
        }}
      >
        <div>
          <div className="wb-meta-label wb-num">
            Kartu aktif {safeIndex + 1} / {filtered.length} · Dikuasai {masteredCount} / {cards.length}
          </div>
          <h2 className="wb-heading-2" style={{ marginTop: 2 }}>{title}</h2>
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

      {groups.length > 2 && (
        <div className="wb-tab-bar" role="tablist" aria-label="Filter Kategori Kartu" style={{ marginBottom: 14 }}>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              className="wb-tab-btn"
              aria-selected={groupFilter === g}
              onClick={() => {
                setGroupFilter(g);
                setIndex(0);
                setRevealed(false);
              }}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      <div
        className="wb-panel-recessed"
        style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span className="wb-chip wb-diff-medium">{card.category}</span>
          {mastered[card.front] && <span className="wb-chip wb-diff-easy">Sudah Paham</span>}
        </div>

        <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.4 }}>{card.front}</div>

        {revealed ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                <code style={{ display: 'block', marginTop: 8, fontSize: 12.5, color: 'var(--accent)' }}>
                  Verifikasi: {card.verifyCmd}
                </code>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="wb-btn wb-btn-accent wb-btn-compact" onClick={() => markMastered(true)}>
                Sudah Paham &amp; Lanjut
              </button>
              <button type="button" className="wb-btn wb-btn-secondary wb-btn-compact" onClick={() => markMastered(false)}>
                Perlu Ulang Nanti
              </button>
            </div>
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
