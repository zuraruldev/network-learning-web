import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CLI_CHEATSHEET_BLOCKS,
  KAMUS_ENTRIES,
  PT_GOLDEN_RULES,
} from '../data/kamus';
import { StatePanel } from '../components/StatePanel';

type KamusTab = 'all' | 'hardware' | 'kabel' | 'istilah' | 'aturan' | 'cheatsheet';

export function KamusPage() {
  const [tab, setTab] = useState<KamusTab>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KAMUS_ENTRIES.filter((entry) => {
      if (tab === 'hardware' || tab === 'kabel' || tab === 'istilah') {
        if (entry.category !== tab) return false;
      }
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.shortDesc.toLowerCase().includes(q) ||
        entry.analogy.toLowerCase().includes(q)
      );
    });
  }, [tab, query]);

  async function copyBlock(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard fallback ignored in restricted contexts
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="wb-card" style={{ padding: 22 }}>
        <div className="wb-meta-label">Kamus pemula &amp; referensi Packet Tracer 9.0.1</div>
        <h1 className="wb-heading-1" style={{ marginTop: 4 }}>
          Kamus Perangkat, Istilah &amp; Cheat Sheet CLI
        </h1>
        <p style={{ margin: '6px 0 16px', fontSize: 14, color: 'var(--text-secondary)', maxWidth: '64ch' }}>
          Buka halaman ini kapan saja bertemu kode alat Cisco (ISR 4331, Catalyst 3560, WLC-3504), kabel, atau istilah jaringan yang asing.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14 }}>
          <div style={{ flex: '1 1 260px' }}>
            <label htmlFor="kamus-search" className="wb-sr-only">Cari istilah jaringan</label>
            <input
              id="kamus-search"
              type="search"
              className="wb-input"
              placeholder="Cari istilah, perangkat, atau protokol (contoh: WLC-3504, ARP, Catalyst 3560)..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (tab === 'aturan' || tab === 'cheatsheet') setTab('all');
              }}
            />
          </div>
        </div>

        <div className="wb-tab-bar" role="tablist" aria-label="Filter Kamus">
          {([
            ['all', 'Semua Istilah'],
            ['hardware', 'Hardware Packet Tracer'],
            ['kabel', 'Jenis Kabel'],
            ['istilah', 'Istilah & Protokol'],
            ['aturan', '5 Aturan Emas PT 9.0.1'],
            ['cheatsheet', 'Cheat Sheet CLI PT'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className="wb-tab-btn"
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {tab === 'aturan' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {PT_GOLDEN_RULES.map((rule) => (
            <article key={rule.number} className="wb-card" style={{ padding: 20, borderColor: 'var(--accent-secondary)' }}>
              <div className="wb-meta-label" style={{ color: 'var(--accent-secondary)' }}>Aturan emas #{rule.number}</div>
              <h2 className="wb-heading-2" style={{ marginTop: 4 }}>{rule.title}</h2>
              <code
                style={{
                  display: 'block',
                  marginTop: 10,
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-chip)',
                  background: 'var(--bg-recessed)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                  color: 'var(--accent)',
                }}
              >
                {rule.command}
              </code>
              <p style={{ margin: '10px 0 0', fontSize: 14, color: 'var(--text-secondary)' }}>{rule.reason}</p>
            </article>
          ))}
        </div>
      ) : tab === 'cheatsheet' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {CLI_CHEATSHEET_BLOCKS.map((block) => (
            <article key={block.id} className="wb-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div>
                  <div className="wb-meta-label">{block.deviceScope}</div>
                  <h2 className="wb-heading-2" style={{ marginTop: 2 }}>{block.title}</h2>
                </div>
                <button
                  type="button"
                  className="wb-btn wb-btn-secondary wb-btn-compact"
                  onClick={() => void copyBlock(block.id, block.commands)}
                >
                  {copiedId === block.id ? 'Tersalin' : 'Salin Blok CLI'}
                </button>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: 14,
                  borderRadius: 'var(--radius-chip)',
                  background: '#0a0e13',
                  color: '#e6edf5',
                  border: '1px solid var(--border-strong)',
                  overflowX: 'auto',
                  fontSize: 12.5,
                  lineHeight: 1.6,
                }}
              >
                {block.commands}
              </pre>
            </article>
          ))}
        </div>
      ) : filteredTerms.length === 0 ? (
        <StatePanel
          kind="empty"
          title="Istilah tidak ditemukan"
          message={`Tidak ada entri yang cocok dengan pencarian "${query}". Coba kata kunci lain seperti Catalyst, VLAN, OSPF, atau WLC.`}
          action={
            <button type="button" className="wb-btn wb-btn-primary" onClick={() => setQuery('')}>
              Hapus Pencarian
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTerms.map((item) => (
            <article key={item.id} className="wb-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span className="wb-chip wb-diff-easy">
                    {item.category === 'hardware' ? 'Hardware PT' : item.category === 'kabel' ? 'Kabel' : 'Istilah'}
                  </span>
                  {item.ptMenu && (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                      {item.ptMenu}
                    </span>
                  )}
                </div>
                <h2 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>{item.term}</h2>
                <p style={{ margin: '0 0 8px', fontSize: 13.5, color: 'var(--text-primary)' }}>{item.shortDesc}</p>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{item.analogy}</p>
              </div>
              {item.moduleSlug && (
                <Link
                  to={`/belajar/${item.moduleSlug}`}
                  style={{ color: 'var(--accent)', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}
                >
                  Pelajari di Modul Interaktif
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
