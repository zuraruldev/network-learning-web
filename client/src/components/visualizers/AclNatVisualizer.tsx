import { useState } from 'react';

const ACL_RULES = [
  { line: 10, text: 'permit tcp 172.16.10.0 0.0.0.63 any eq 22', match: (src: string, port: number) => src === 'it' && port === 22, action: 'PERMIT' },
  { line: 20, text: 'deny ip 172.16.30.0 0.0.0.127 172.16.50.0 0.0.0.15', match: (src: string, _port: number, dst: string) => src === 'guest' && dst === 'server', action: 'DENY' },
  { line: 30, text: 'permit ospf any any', match: (_src: string, port: number) => port === 89, action: 'PERMIT' },
  { line: 40, text: 'deny ip any any (implicit)', match: () => true, action: 'DENY' },
];

export function AclNatVisualizer({ mode }: { mode: 'acl' | 'nat' }) {
  const [src, setSrc] = useState<'it' | 'guest'>('it');
  const [dst, setDst] = useState<'server' | 'internet' | 'branch'>('server');
  const [port, setPort] = useState<number>(22);
  const [exemptionFirst, setExemptionFirst] = useState(true);
  const [hitCounts, setHitCounts] = useState<Record<number, number>>({ 10: 1, 20: 0, 30: 0, 40: 0 });

  if (mode === 'acl') {
    const matchedIdx = ACL_RULES.findIndex((r) => r.match(src, port, dst));
    const matched = ACL_RULES[matchedIdx];

    function sendProbePacket() {
      setHitCounts((prev) => ({ ...prev, [matched.line]: (prev[matched.line] || 0) + 1 }));
    }

    return (
      <div className="wb-card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10, marginBottom: 14 }}>
          <div>
            <div className="wb-meta-label">Simulator evaluasi ACL top-down</div>
            <h2 className="wb-heading-2" style={{ marginTop: 2 }}>Uji Paket Melewati Extended ACL</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Pilih asal, tujuan, dan port lalu kirim paket uji untuk melihat baris ACL yang cocok dan counter match bertambah.
            </p>
          </div>
          <button type="button" className="wb-btn wb-btn-primary wb-btn-compact" onClick={sendProbePacket}>
            Kirim Paket Uji
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label htmlFor="acl-src" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Sumber Paket</label>
            <select id="acl-src" className="wb-input" value={src} onChange={(e) => setSrc(e.target.value as 'it' | 'guest')}>
              <option value="it">VLAN 10 IT (172.16.10.10)</option>
              <option value="guest">VLAN 30 Guest (172.16.30.25)</option>
            </select>
          </div>
          <div>
            <label htmlFor="acl-dst" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Tujuan Paket</label>
            <select id="acl-dst" className="wb-input" value={dst} onChange={(e) => setDst(e.target.value as 'server' | 'internet')}>
              <option value="server">VLAN 50 Server (172.16.50.10)</option>
              <option value="internet">Internet (203.0.113.1)</option>
            </select>
          </div>
          <div>
            <label htmlFor="acl-port" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Protokol / Port</label>
            <select id="acl-port" className="wb-input" value={port} onChange={(e) => setPort(Number(e.target.value))}>
              <option value={22}>TCP 22 (SSH)</option>
              <option value={80}>TCP 80 (HTTP)</option>
              <option value={89}>OSPF Hello (Proto 89)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {ACL_RULES.map((rule, idx) => {
            const isMatch = idx === matchedIdx;
            const passedOver = idx < matchedIdx;
            const hits = hitCounts[rule.line] || 0;
            return (
              <div
                key={rule.line}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-chip)',
                  background: isMatch
                    ? rule.action === 'PERMIT'
                      ? 'var(--accent-soft)'
                      : 'var(--danger-soft)'
                    : 'var(--bg-elevated)',
                  border: `1px solid ${
                    isMatch
                      ? rule.action === 'PERMIT'
                        ? 'var(--accent)'
                        : 'var(--danger)'
                      : 'var(--border-subtle)'
                  }`,
                }}
              >
                <code style={{ fontSize: 12.5 }}>
                  {rule.line}: {rule.text}
                </code>
                <div className="wb-num" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>({hits} matches)</span>
                  {passedOver && <span style={{ color: 'var(--text-muted)' }}>dilewati</span>}
                  {isMatch && (
                    <strong style={{ color: rule.action === 'PERMIT' ? 'var(--accent)' : 'var(--danger)' }}>
                      COCOK -&gt; {rule.action}
                    </strong>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p style={{ margin: '12px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Keputusan akhir: <strong style={{ color: matched.action === 'PERMIT' ? 'var(--accent)' : 'var(--danger)' }}>{matched.action}</strong> pada baris {matched.line}.
        </p>
      </div>
    );
  }

  // NAT + NAT Exemption simulator
  const hitsPat = dst === 'internet' || (dst === 'branch' && !exemptionFirst);
  const entersVpn = dst === 'branch' && exemptionFirst;

  return (
    <div className="wb-card" style={{ padding: 20 }}>
      <div className="wb-meta-label">Simulator NAT Exemption vs PAT Overload</div>
      <h2 className="wb-heading-2" style={{ marginTop: 2 }}>Uji Urutan ACL NAT untuk Internet &amp; VPN</h2>
      <p style={{ margin: '4px 0 14px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
        Lihat kenapa baris deny VPN wajib berada di atas baris permit PAT saat ada Site-to-Site IPsec.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <button
          type="button"
          className={`wb-btn wb-btn-compact ${dst === 'branch' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
          onClick={() => setDst('branch')}
        >
          Kirim Paket ke Branch (10.60.70.10)
        </button>
        <button
          type="button"
          className={`wb-btn wb-btn-compact ${dst === 'internet' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
          onClick={() => setDst('internet')}
        >
          Kirim Paket ke Internet (203.0.113.1)
        </button>
        <button
          type="button"
          className={`wb-btn wb-btn-compact ${exemptionFirst ? 'wb-btn-secondary' : 'wb-btn-accent'}`}
          onClick={() => setExemptionFirst((v) => !v)}
        >
          Urutan ACL: {exemptionFirst ? 'Benar (Deny VPN di Atas)' : 'Salah (Permit PAT di Atas)'}
        </button>
      </div>

      {/* PIPELINE TRACE VISUAL */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
        <div className="wb-panel-recessed" style={{ padding: '10px 12px' }}>
          <div className="wb-meta-label">1. Paket Masuk (Inside)</div>
          <code style={{ display: 'block', marginTop: 4, fontSize: 12.5 }}>10.50.10.15 -&gt; {dst === 'branch' ? '10.60.70.10' : '203.0.113.1'}</code>
        </div>
        <div
          className="wb-panel-recessed"
          style={{
            padding: '10px 12px',
            borderColor: entersVpn ? 'var(--accent)' : dst === 'branch' ? 'var(--danger)' : 'var(--accent-secondary)',
          }}
        >
          <div className="wb-meta-label">2. Evaluasi ACL NAT</div>
          <code style={{ display: 'block', marginTop: 4, fontSize: 12.5 }}>
            {entersVpn ? 'deny ip HQ Branch (Exempt)' : 'permit ip HQ any (PAT)'}
          </code>
        </div>
        <div
          className="wb-panel-recessed"
          style={{
            padding: '10px 12px',
            borderColor: entersVpn ? 'var(--accent)' : dst === 'branch' ? 'var(--danger)' : 'var(--accent)',
          }}
        >
          <div className="wb-meta-label">3. Keluar Interface WAN</div>
          <code style={{ display: 'block', marginTop: 4, fontSize: 12.5, color: entersVpn ? 'var(--accent)' : dst === 'branch' ? 'var(--danger)' : 'var(--accent-secondary)' }}>
            {hitsPat ? '198.51.100.2:51420 (PAT)' : 'IPsec ESP Encrypted'}
          </code>
        </div>
      </div>

      <div
        className="wb-panel-recessed"
        style={{
          padding: 14,
          fontSize: 12.5,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <code>Inside Local (Asal): 10.50.10.15:51420</code>
        <code>
          Inside Global (Keluar WAN):{' '}
          <strong style={{ color: entersVpn ? 'var(--accent)' : hitsPat && dst === 'branch' ? 'var(--danger)' : 'var(--accent-secondary)' }}>
            {hitsPat ? '198.51.100.2:51420 (Diterjemahkan PAT)' : '10.50.10.15 (Tetap Privat -> Masuk Crypto Map IPsec)'}
          </strong>
        </code>
        <div style={{ marginTop: 4, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {entersVpn
            ? 'SUKSES: Paket ke Branch dikecualikan dari PAT sehingga langsung cocok dengan ACL-VPN dan dienkripsi IPsec ESP.'
            : dst === 'branch'
            ? 'GAGAL VPN: Karena permit PAT berada di baris 1, IP asal diubah menjadi IP publik 198.51.100.2 sehingga tidak lagi cocok dengan Crypto Map IPsec!'
            : 'SUKSES INTERNET: Paket tujuan publik melewati baris 1 dan diterjemahkan oleh PAT Overload menuju Internet.'}
        </div>
      </div>
    </div>
  );
}
