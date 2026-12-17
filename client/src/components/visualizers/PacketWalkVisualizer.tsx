import { useState } from 'react';

interface PacketHop {
  nodeLabel: string;
  smac: string;
  dmac: string;
  sip: string;
  dip: string;
  ttl: string;
  changed: string[];
  title: string;
  desc: string;
}

const HOPS: PacketHop[] = [
  {
    nodeLabel: 'PC-IT',
    smac: 'AA:AA:..:01 (PC-IT)',
    dmac: '11:11:..:01 (R-HQ)',
    sip: '10.10.10.10',
    dip: '10.20.20.100',
    ttl: '64 (awal dari PC-IT)',
    changed: [],
    title: 'Hop 1: PC-IT membungkus frame menuju Default Gateway',
    desc: 'Tujuan 10.20.20.100 berbeda subnet dari 10.10.10.10/24, sehingga PC-IT memasang Destination MAC milik gateway R-HQ (bukan MAC milik server).',
  },
  {
    nodeLabel: 'SW-ACC (L2)',
    smac: 'AA:AA:..:01 (PC-IT)',
    dmac: '11:11:..:01 (R-HQ)',
    sip: '10.10.10.10',
    dip: '10.20.20.100',
    ttl: '64 (utuh di Switch L2)',
    changed: [],
    title: 'Hop 2: SW-ACC meneruskan berdasarkan CAM Table',
    desc: 'Switch Layer 2 membaca Destination MAC dan langsung meneruskan frame ke port uplink R-HQ. Header MAC, IP, maupun TTL tidak diubah sama sekali.',
  },
  {
    nodeLabel: 'R-HQ (Router)',
    smac: '11:11:..:02 (R-HQ Out)',
    dmac: 'BB:BB:..:99 (SRV-WEB)',
    sip: '10.10.10.10',
    dip: '10.20.20.100',
    ttl: '63 (berkurang 1 di Router)',
    changed: ['smac', 'dmac', 'ttl'],
    title: 'Hop 3: R-HQ menulis ulang MAC L2 & mengurangi TTL menjadi 63',
    desc: 'Router melepas header Ethernet lama, memeriksa tabel routing menuju 10.20.20.0/24, menurunkan TTL menjadi 63, lalu memasang Src/Dst MAC baru menuju SRV-WEB. Alamat IP tetap utuh.',
  },
  {
    nodeLabel: 'SRV-WEB',
    smac: '11:11:..:02 (R-HQ Out)',
    dmac: 'BB:BB:..:99 (SRV-WEB)',
    sip: '10.10.10.10',
    dip: '10.20.20.100',
    ttl: '63 (diterima oleh Server)',
    changed: [],
    title: 'Hop 4: SRV-WEB mendekapsulasi paket sampai Layer 7',
    desc: 'NIC server mencocokkan Destination MAC, menaikkan paket ke IPv4 (10.20.20.100 cocok), lalu menyerahkan segmen TCP port 443 ke layanan web.',
  },
];

export function PacketWalkVisualizer() {
  const [hopIdx, setHopIdx] = useState(0);
  const hop = HOPS[hopIdx];

  const cells = [
    { key: 'smac', label: 'L2 Source MAC', val: hop.smac },
    { key: 'dmac', label: 'L2 Dest MAC', val: hop.dmac },
    { key: 'sip', label: 'L3 Source IP', val: hop.sip },
    { key: 'dip', label: 'L3 Dest IP', val: hop.dip },
  ];

  return (
    <div className="wb-card" style={{ padding: 20 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div>
          <div className="wb-kicker">VISUALIZER INTERAKTIF: PACKET WALK</div>
          <h2 className="wb-heading-2" style={{ marginTop: 4 }}>
            Inspeksi Alur Paket: PC-IT menuju SRV-WEB
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Klik perangkat di diagram atau tombol Langkah Berikutnya untuk mengamati perubahan header L2 MAC vs L3 IP.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={() => setHopIdx((i) => (i + HOPS.length - 1) % HOPS.length)}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-primary wb-btn-compact"
            onClick={() => setHopIdx((i) => (i + 1) % HOPS.length)}
          >
            Langkah Berikutnya ({hopIdx + 1}/{HOPS.length})
          </button>
        </div>
      </div>

      <div className="wb-panel-recessed" style={{ padding: '16px 12px', overflowX: 'auto' }}>
        <svg
          viewBox="0 0 820 168"
          style={{ width: '100%', minWidth: 580, height: 'auto', display: 'block' }}
          role="img"
          aria-label="Diagram alur paket PC-IT melewati SW-ACC dan R-HQ ke SRV-WEB"
        >
          {[
            { x1: 168, x2: 255, active: hopIdx >= 1, label: 'VLAN 10' },
            { x1: 385, x2: 472, active: hopIdx >= 2, label: 'Gi0/0' },
            { x1: 602, x2: 672, active: hopIdx >= 3, label: 'VLAN 20' },
          ].map((l, idx) => (
            <g key={idx}>
              <line
                x1={l.x1}
                y1={84}
                x2={l.x2}
                y2={84}
                stroke={l.active ? 'var(--wire-active)' : 'var(--wire-idle)'}
                strokeWidth={l.active ? 3.5 : 2.2}
                strokeDasharray={l.active ? undefined : '5 5'}
              />
              <text
                x={(l.x1 + l.x2) / 2}
                y={71}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
                fontSize="11"
              >
                {l.label}
              </text>
            </g>
          ))}

          {[
            { x: 28, w: 140, title: 'PC-IT', sub: '10.10.10.10', idx: 0 },
            { x: 255, w: 130, title: 'SW-ACC (L2)', sub: 'Catalyst 2960', idx: 1 },
            { x: 472, w: 130, title: 'R-HQ (L3)', sub: '10.10.10.1 / .20.1', idx: 2 },
            { x: 672, w: 128, title: 'SRV-WEB', sub: '10.20.20.100', idx: 3 },
          ].map((n) => {
            const active = hopIdx === n.idx;
            const cx = n.x + n.w / 2;
            return (
              <g
                key={n.idx}
                role="button"
                tabIndex={0}
                aria-label={`Pilih Hop ${n.idx + 1}: ${n.title}`}
                onClick={() => setHopIdx(n.idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setHopIdx(n.idx);
                  }
                }}
              >
                <rect
                  x={n.x}
                  y={32}
                  width={n.w}
                  height={102}
                  rx={8}
                  fill="var(--device-fill)"
                  stroke={active ? 'var(--accent)' : 'var(--border-strong)'}
                  strokeWidth={active ? 2.5 : 1.5}
                />
                {n.idx === 0 && (
                  <>
                    <rect x={cx - 17} y={46} width={34} height={22} rx={2} fill="none" stroke="var(--accent)" strokeWidth={1.8} />
                    <line x1={cx - 8} y1={74} x2={cx + 8} y2={74} stroke="var(--accent)" strokeWidth={1.8} />
                  </>
                )}
                {n.idx === 1 && (
                  <>
                    <rect x={cx - 19} y={48} width={38} height={20} rx={2} fill="none" stroke="var(--text-primary)" strokeWidth={1.6} />
                    <path d={`M${cx - 12} 55 H${cx + 11} M${cx + 7} 52 L${cx + 11} 55 L${cx + 7} 58 M${cx + 11} 61 H${cx - 12} M${cx - 8} 58 L${cx - 12} 61 L${cx - 8} 64`} stroke="var(--accent)" strokeWidth={1.5} fill="none" />
                  </>
                )}
                {n.idx === 2 && (
                  <>
                    <circle cx={cx} cy={58} r={13} fill="none" stroke="var(--accent-secondary)" strokeWidth={1.8} />
                    <path d={`M${cx - 8} 58 H${cx + 8} M${cx} 50 V66`} stroke="var(--accent-secondary)" strokeWidth={1.6} />
                  </>
                )}
                {n.idx === 3 && (
                  <>
                    <rect x={cx - 12} y={44} width={24} height={28} rx={2} fill="none" stroke="var(--text-primary)" strokeWidth={1.6} />
                    <line x1={cx - 8} y1={52} x2={cx + 8} y2={52} stroke="var(--accent)" strokeWidth={1.6} />
                    <line x1={cx - 8} y1={60} x2={cx + 8} y2={60} stroke="var(--accent)" strokeWidth={1.6} />
                  </>
                )}
                <text x={cx} y={98} textAnchor="middle" fill="var(--text-primary)" fontWeight={700} fontSize={13}>
                  {n.title}
                </text>
                <text x={cx} y={116} textAnchor="middle" fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize={11}>
                  {n.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-4 mt-4">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {cells.map((c) => {
            const changed = hop.changed.includes(c.key);
            return (
              <div
                key={c.key}
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-chip)',
                  background: changed ? 'var(--accent-secondary-soft)' : 'var(--bg-elevated)',
                  border: `1px solid ${changed ? 'var(--accent-secondary)' : 'var(--border-subtle)'}`,
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                  {c.label}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                  {c.val}
                </div>
              </div>
            );
          })}
          <div
            data-testid="packet-ttl"
            style={{
              gridColumn: '1 / -1',
              padding: '10px 12px',
              borderRadius: 'var(--radius-chip)',
              background: hop.changed.includes('ttl') ? 'var(--accent-secondary-soft)' : 'var(--bg-elevated)',
              border: `1px solid ${hop.changed.includes('ttl') ? 'var(--accent-secondary)' : 'var(--border-subtle)'}`,
            }}
          >
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
              L3 TTL (Time To Live)
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, marginTop: 2 }}>
              {hop.ttl}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: 'var(--radius-chip)',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700 }}>{hop.title}</h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>{hop.desc}</p>
        </div>
      </div>
    </div>
  );
}
