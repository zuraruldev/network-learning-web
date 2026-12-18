import { useEffect, useState } from 'react';

interface PacketHop {
  nodeLabel: string;
  smac: string;
  dmac: string;
  sip: string;
  dip: string;
  ttl: string;
  activeLayer: 'L2' | 'L3' | 'L4-L7';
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
    activeLayer: 'L4-L7',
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
    activeLayer: 'L2',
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
    activeLayer: 'L3',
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
    activeLayer: 'L4-L7',
    changed: [],
    title: 'Hop 4: SRV-WEB mendekapsulasi paket sampai Layer 7',
    desc: 'NIC server mencocokkan Destination MAC, menaikkan paket ke IPv4 (10.20.20.100 cocok), lalu menyerahkan segmen TCP port 443 ke layanan web.',
  },
];

const TCP_STEPS = [
  { flag: 'SYN (Seq=100)', dir: 'PC-IT -> SRV-WEB:443', note: 'Klien meminta sesi TCP baru ke port HTTPS 443.' },
  { flag: 'SYN-ACK (Seq=300, Ack=101)', dir: 'SRV-WEB -> PC-IT', note: 'Server menerima dan mengonfirmasi kesiapan port 443.' },
  { flag: 'ACK (Seq=101, Ack=301)', dir: 'PC-IT -> SRV-WEB:443', note: 'Koneksi ESTABLISHED: data HTTP/TLS mulai dikirim andal.' },
];

export function PacketWalkVisualizer() {
  const [hopIdx, setHopIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewMode, setViewMode] = useState<'walk' | 'tcp'>('walk');
  const [tcpStep, setTcpStep] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setHopIdx((i) => (i + 1) % HOPS.length);
    }, 1200);
    return () => window.clearInterval(timer);
  }, [playing]);

  const hop = HOPS[hopIdx];

  const cells = [
    { key: 'smac', label: 'L2 Source MAC', val: hop.smac },
    { key: 'dmac', label: 'L2 Dest MAC', val: hop.dmac },
    { key: 'sip', label: 'L3 Source IP', val: hop.sip },
    { key: 'dip', label: 'L3 Dest IP', val: hop.dip },
  ];

  const nodes = [
    { x: 28, w: 140, title: 'PC-IT', sub: '10.10.10.10', idx: 0 },
    { x: 255, w: 130, title: 'SW-ACC (L2)', sub: 'Catalyst 2960', idx: 1 },
    { x: 472, w: 130, title: 'R-HQ (L3)', sub: '10.10.10.1 / .20.1', idx: 2 },
    { x: 672, w: 128, title: 'SRV-WEB', sub: '10.20.20.100', idx: 3 },
  ];
  const activeNode = nodes[hopIdx];

  return (
    <div className="wb-card" style={{ padding: 20 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div>
          <div className="wb-meta-label">Simulasi interaktif enkapsulasi L2/L3</div>
          <h2 className="wb-heading-2" style={{ marginTop: 2 }}>
            Inspeksi Alur Paket: PC-IT menuju SRV-WEB
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Klik perangkat di diagram, putar otomatis, atau melangkah satu per satu untuk memantau perubahan MAC vs IP.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? 'Jeda Animasi' : 'Putar Otomatis'}
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={() => {
              setPlaying(false);
              setHopIdx((i) => (i + HOPS.length - 1) % HOPS.length);
            }}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-primary wb-btn-compact"
            onClick={() => {
              setPlaying(false);
              setHopIdx((i) => (i + 1) % HOPS.length);
            }}
          >
            Langkah Berikutnya ({hopIdx + 1}/{HOPS.length})
          </button>
        </div>
      </div>

      <div className="wb-tab-bar" role="tablist" aria-label="Mode Visualisasi Paket" style={{ marginBottom: 14 }}>
        <button
          type="button"
          role="tab"
          className="wb-tab-btn"
          aria-selected={viewMode === 'walk'}
          onClick={() => setViewMode('walk')}
        >
          Alur Paket L2 MAC vs L3 IP
        </button>
        <button
          type="button"
          role="tab"
          className="wb-tab-btn"
          aria-selected={viewMode === 'tcp'}
          onClick={() => setViewMode('tcp')}
        >
          TCP 3-Way Handshake (SYN / ACK)
        </button>
      </div>

      {viewMode === 'tcp' ? (
        <div className="wb-panel-recessed" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>Simulasi Jabat Tangan TCP (Port 443)</span>
            <button
              type="button"
              className="wb-btn wb-btn-secondary wb-btn-compact"
              onClick={() => setTcpStep((s) => (s + 1) % TCP_STEPS.length)}
            >
              Tahap Handshake ({tcpStep + 1}/3)
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {TCP_STEPS.map((st, i) => {
              const active = i === tcpStep;
              return (
                <button
                  key={st.flag}
                  type="button"
                  onClick={() => setTcpStep(i)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-chip)',
                    background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div>
                    <code style={{ fontSize: 12.5, fontWeight: 600, color: active ? 'var(--accent)' : 'var(--text-primary)' }}>
                      {st.flag}
                    </code>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>{st.note}</div>
                  </div>
                  <code style={{ fontSize: 12, color: 'var(--text-muted)' }}>{st.dir}</code>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="wb-panel-recessed" style={{ padding: '16px 12px', overflowX: 'auto' }}>
            <svg
              viewBox="0 0 820 176"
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
                    y1={92}
                    x2={l.x2}
                    y2={92}
                    stroke={l.active ? 'var(--wire-active)' : 'var(--wire-idle)'}
                    strokeWidth={l.active ? 3 : 2}
                    strokeDasharray={l.active ? undefined : '5 5'}
                    className={l.active ? 'wb-wire-flow' : undefined}
                  />
                  <text
                    x={(l.x1 + l.x2) / 2}
                    y={78}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="11"
                  >
                    {l.label}
                  </text>
                </g>
              ))}

              {nodes.map((n) => {
                const active = hopIdx === n.idx;
                const cx = n.x + n.w / 2;
                return (
                  <g
                    key={n.idx}
                    role="button"
                    tabIndex={0}
                    className="wb-node-interactive"
                    aria-label={`Pilih Hop ${n.idx + 1}: ${n.title}`}
                    onClick={() => {
                      setPlaying(false);
                      setHopIdx(n.idx);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPlaying(false);
                        setHopIdx(n.idx);
                      }
                    }}
                  >
                    <rect
                      x={n.x}
                      y={40}
                      width={n.w}
                      height={102}
                      rx={6}
                      fill="var(--device-fill)"
                      stroke={active ? 'var(--accent)' : 'var(--border-strong)'}
                      strokeWidth={active ? 2.4 : 1.4}
                    />
                    {n.idx === 0 && (
                      <>
                        <rect x={cx - 17} y={54} width={34} height={22} rx={2} fill="none" stroke="var(--accent)" strokeWidth={1.7} />
                        <line x1={cx - 8} y1={82} x2={cx + 8} y2={82} stroke="var(--accent)" strokeWidth={1.7} />
                      </>
                    )}
                    {n.idx === 1 && (
                      <>
                        <rect x={cx - 19} y={56} width={38} height={20} rx={2} fill="none" stroke="var(--text-primary)" strokeWidth={1.5} />
                        <path d={`M${cx - 12} 63 H${cx + 11} M${cx + 7} 60 L${cx + 11} 63 L${cx + 7} 66 M${cx + 11} 69 H${cx - 12} M${cx - 8} 66 L${cx - 12} 69 L${cx - 8} 72`} stroke="var(--accent)" strokeWidth={1.5} fill="none" />
                      </>
                    )}
                    {n.idx === 2 && (
                      <>
                        <circle cx={cx} cy={66} r={13} fill="none" stroke="var(--accent-secondary)" strokeWidth={1.7} />
                        <path d={`M${cx - 8} 66 H${cx + 8} M${cx} 58 V74`} stroke="var(--accent-secondary)" strokeWidth={1.5} />
                      </>
                    )}
                    {n.idx === 3 && (
                      <>
                        <rect x={cx - 12} y={52} width={24} height={28} rx={2} fill="none" stroke="var(--text-primary)" strokeWidth={1.5} />
                        <line x1={cx - 8} y1={60} x2={cx + 8} y2={60} stroke="var(--accent)" strokeWidth={1.5} />
                        <line x1={cx - 8} y1={68} x2={cx + 8} y2={68} stroke="var(--accent)" strokeWidth={1.5} />
                      </>
                    )}
                    <text x={cx} y={106} textAnchor="middle" fill="var(--text-primary)" fontWeight={700} fontSize={13}>
                      {n.title}
                    </text>
                    <text x={cx} y={124} textAnchor="middle" fill="var(--text-muted)" fontFamily="IBM Plex Mono, monospace" fontSize={11}>
                      {n.sub}
                    </text>
                  </g>
                );
              })}

              {/* TRAVELING PACKET INDICATOR */}
              <g transform={`translate(${activeNode.x + activeNode.w / 2}, 18)`}>
                <rect x={-38} y={-10} width={76} height={20} rx={4} fill="var(--accent)" />
                <text x={0} y={4} textAnchor="middle" fill="#0b1c15" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  PKT · {hop.activeLayer}
                </text>
              </g>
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
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{c.label}</span>
                      {changed && <strong style={{ color: 'var(--accent-secondary)' }}>Diubah</strong>}
                    </div>
                    <code style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                      {c.val}
                    </code>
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
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>L3 TTL (Time To Live)</div>
                <code style={{ display: 'block', fontSize: 13, fontWeight: 600, marginTop: 2 }}>
                  {hop.ttl}
                </code>
              </div>
            </div>

            <div
              style={{
                padding: '14px 16px',
                borderRadius: 'var(--radius-chip)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700 }}>{hop.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>{hop.desc}</p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(['L2', 'L3', 'L4-L7'] as const).map((layer) => (
                  <span
                    key={layer}
                    className={`wb-chip ${hop.activeLayer === layer ? 'wb-diff-easy' : ''}`}
                    style={
                      hop.activeLayer === layer
                        ? undefined
                        : { background: 'var(--bg-surface)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }
                    }
                  >
                    Proses {layer}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
