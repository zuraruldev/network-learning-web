import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

type LabNodeId = 'pc' | 'acc' | 'core1' | 'core2' | 'border';
type LabScenario = 'ping-normal' | 'hsrp-failover' | 'vty-deny';

interface NodeMeta {
  id: LabNodeId;
  label: string;
  ip: string;
  model: string;
  x: number;
  y: number;
  roleNormal: string;
  roleFailover: string;
  iosSnippet: string;
}

const LAB_NODES: Record<LabNodeId, NodeMeta> = {
  pc: {
    id: 'pc',
    label: 'PC-IT / PC-MKT',
    ip: '172.16.10.10 / .30.10',
    model: 'End Host',
    x: 92,
    y: 120,
    roleNormal: 'Gateway diarahkan ke VIP HSRP 172.16.10.1 (VLAN 10 IT).',
    roleFailover: 'Tetap mengirim ke VIP 172.16.10.1 tanpa perlu ubah konfigurasi PC.',
    iosSnippet: 'ipconfig -> IPv4 172.16.10.10 /26 | GW 172.16.10.1',
  },
  acc: {
    id: 'acc',
    label: 'ACC-OFFICE-1',
    ip: 'VLAN 10, 30, 99',
    model: 'Catalyst 2960',
    x: 266,
    y: 120,
    roleNormal: 'PortFast + BPDU Guard + DHCP Snooping; uplink LACP Po2 ke CORE-1.',
    roleFailover: 'Rapid-PVST+ alihkan forwarding ke uplink cadangan menuju CORE-2 (<2s).',
    iosSnippet: 'interface Port-channel2\n ip dhcp snooping trust\n switchport trunk native vlan 999',
  },
  core1: {
    id: 'core1',
    label: 'CORE-ARJUNA-1',
    ip: '172.16.10.2 (Pri 110)',
    model: 'Catalyst 3560 L3',
    x: 468,
    y: 62,
    roleNormal: 'STP Root Primary (4096) & HSRP Active (Priority 110, preempt, track Gi0/1 -20).',
    roleFailover: 'Uplink Gi0/1 DOWN! Priority turun 110 -> 90, status beralih ke Standby.',
    iosSnippet: 'interface Vlan10\n standby 10 priority 110\n standby 10 preempt\n standby 10 track Gi0/1 20',
  },
  core2: {
    id: 'core2',
    label: 'CORE-ARJUNA-2',
    ip: '172.16.10.3 (Pri 100)',
    model: 'Catalyst 3560 L3',
    x: 468,
    y: 178,
    roleNormal: 'HSRP Standby (Priority 100, preempt) memantau Hello CORE-1 setiap 3 detik.',
    roleFailover: 'Pri 100 > 90: mengambil alih HSRP Active VIP 172.16.10.1 otomatis!',
    iosSnippet: 'interface Vlan10\n standby 10 ip 172.16.10.1\n standby 10 priority 100\n standby 10 preempt',
  },
  border: {
    id: 'border',
    label: 'R-BORDER-INET',
    ip: 'OSPF · PAT · ACL',
    model: 'ISR 4331',
    x: 668,
    y: 120,
    roleNormal: 'OSPF Area 0 + PAT Overload + access-class ACL-VTY in (khusus IT 172.16.10.0/26).',
    roleFailover: 'Menerima rute balik via CORE-ARJUNA-2 (OSPF Area 0 tetap FULL).',
    iosSnippet: 'ip access-list standard ACL-VTY\n permit 172.16.10.0 0.0.0.63\nline vty 0 15\n access-class ACL-VTY in',
  },
};

const SCENARIO_HOPS: Record<
  LabScenario,
  Array<{
    node: LabNodeId;
    rtt: string;
    log: string;
    verdict: 'ok' | 'warn' | 'deny';
  }>
> = {
  'ping-normal': [
    { node: 'pc', rtt: '0.1 ms', log: 'PC-IT (172.16.10.10) membungkus ICMP Echo -> VIP HSRP 172.16.10.1', verdict: 'ok' },
    { node: 'acc', rtt: '0.5 ms', log: 'ACC-OFFICE-1 forward frame VLAN 10 via LACP Po2 (trusted uplink)', verdict: 'ok' },
    { node: 'core1', rtt: '1.1 ms', log: 'CORE-ARJUNA-1 (HSRP Active, Pri 110) tulis ulang MAC & kurangi TTL -1', verdict: 'ok' },
    { node: 'border', rtt: '1.9 ms', log: 'R-BORDER-INET terima paket & balas ICMP Echo Reply (0% loss)', verdict: 'ok' },
  ],
  'hsrp-failover': [
    { node: 'pc', rtt: '0.1 ms', log: 'PC-IT tetap kirim ke VIP 172.16.10.1 (transparan terhadap failover)', verdict: 'ok' },
    { node: 'acc', rtt: '0.6 ms', log: 'Uplink CORE-1 putus! ACC-OFFICE-1 alihkan frame ke CORE-ARJUNA-2', verdict: 'warn' },
    { node: 'core2', rtt: '1.4 ms', log: '%HSRP-5-STATECHANGE: CORE-2 (Pri 100 > 90) ambil alih peran Active!', verdict: 'ok' },
    { node: 'border', rtt: '2.2 ms', log: 'R-BORDER-INET terima paket via jalur cadangan CORE-2 (0% downtime)', verdict: 'ok' },
  ],
  'vty-deny': [
    { node: 'pc', rtt: '0.1 ms', log: 'PC-MKT (172.16.30.10 / VLAN 30) mencoba SSH tcp/22 ke R-BORDER', verdict: 'warn' },
    { node: 'acc', rtt: '0.5 ms', log: 'ACC-OFFICE-1 meneruskan frame VLAN 30 melalui trunk 802.1Q', verdict: 'warn' },
    { node: 'core1', rtt: '1.1 ms', log: 'CORE-ARJUNA-1 merutekan paket dari SVI Vlan30 menuju R-BORDER', verdict: 'warn' },
    { node: 'border', rtt: 'DROP', log: 'DENY oleh access-class ACL-VTY in (hanya 172.16.10.0/26 IT yang diizinkan)', verdict: 'deny' },
  ],
};

export function LiveTopologyWorkbench() {
  const [scenario, setScenario] = useState<LabScenario>('ping-normal');
  const [selectedNode, setSelectedNode] = useState<LabNodeId>('core1');
  const [hopIndex, setHopIndex] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const hops = SCENARIO_HOPS[scenario];
  const currentHop = hops[Math.min(hopIndex, hops.length - 1)];
  const failoverActive = scenario === 'hsrp-failover';
  const aclDenyActive = scenario === 'vty-deny';

  useEffect(() => {
    if (!isRunning) return;
    if (hopIndex >= hops.length - 1) {
      setIsRunning(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = hopIndex + 1;
      setHopIndex(next);
      setSelectedNode(hops[next].node);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [isRunning, hopIndex, hops]);

  function runScenario(next: LabScenario) {
    setScenario(next);
    setHopIndex(0);
    setSelectedNode(SCENARIO_HOPS[next][0].node);
    setIsRunning(true);
  }

  function stepManual() {
    setIsRunning(false);
    const next = (hopIndex + 1) % hops.length;
    setHopIndex(next);
    setSelectedNode(hops[next].node);
  }

  const activeNodeMeta = LAB_NODES[selectedNode];
  const packetNode = LAB_NODES[currentHop.node];

  return (
    <section
      aria-label="Laboratorium Topologi Interaktif CORE-ARJUNA"
      className="wb-card"
      style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div>
          <div className="wb-meta-label">Simulasi Langsung Arsitektur Dual-Core CORE-ARJUNA</div>
          <h2 className="wb-heading-2" style={{ marginTop: 2 }}>
            Uji Ping, Failover HSRP &amp; VTY ACL Secara Interaktif
          </h2>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div className="wb-tab-bar" role="group" aria-label="Skenario Simulasi Paket" style={{ borderBottom: 0 }}>
            <button
              type="button"
              className="wb-tab-btn"
              aria-pressed={scenario === 'ping-normal'}
              onClick={() => runScenario('ping-normal')}
            >
              Kirim Ping (Normal)
            </button>
            <button
              type="button"
              className="wb-tab-btn"
              aria-pressed={scenario === 'hsrp-failover'}
              onClick={() => runScenario('hsrp-failover')}
            >
              Putuskan CORE-1 (HSRP Failover)
            </button>
            <button
              type="button"
              className="wb-tab-btn"
              aria-pressed={scenario === 'vty-deny'}
              onClick={() => runScenario('vty-deny')}
            >
              Uji SSH PC-MKT (VTY ACL)
            </button>
          </div>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={stepManual}
          >
            Hop +1 ({hopIndex + 1}/{hops.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4 items-stretch">
        {/* INTERACTIVE SVG TOPOLOGY CANVAS */}
        <div className="wb-panel-recessed" style={{ padding: '12px 10px', overflowX: 'auto' }}>
          <svg
            viewBox="0 0 760 232"
            width="100%"
            role="img"
            aria-label="Diagram interaktif CORE-ARJUNA Dual-Core HA"
            style={{ display: 'block', minWidth: 560, maxHeight: 235 }}
          >
            {/* LINK: PC -> ACC */}
            <line
              x1={154}
              y1={120}
              x2={204}
              y2={120}
              stroke={aclDenyActive ? 'var(--accent-secondary)' : 'var(--wire-active)'}
              strokeWidth="2.2"
              className="wb-wire-flow"
            />
            <text x="179" y="109" textAnchor="middle" fill="var(--text-muted)" fontSize="9.5" fontFamily="Public Sans, sans-serif">
              {aclDenyActive ? 'VLAN 30' : 'VLAN 10'}
            </text>

            {/* LINK: ACC -> CORE-1 */}
            <line
              x1={328}
              y1={108}
              x2={402}
              y2={68}
              stroke={!failoverActive ? (aclDenyActive ? 'var(--accent-secondary)' : 'var(--wire-active)') : 'var(--wire-idle)'}
              strokeWidth={!failoverActive ? 2.4 : 1.5}
              className={!failoverActive ? 'wb-wire-flow' : undefined}
            />
            <text x="358" y="79" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="Public Sans, sans-serif">
              Po2
            </text>

            {/* LINK: ACC -> CORE-2 */}
            <line
              x1={328}
              y1={132}
              x2={402}
              y2={172}
              stroke={failoverActive ? 'var(--wire-active)' : 'var(--wire-idle)'}
              strokeWidth={failoverActive ? 2.4 : 1.5}
              strokeDasharray={failoverActive ? undefined : '4 4'}
              className={failoverActive ? 'wb-wire-flow' : undefined}
            />
            <text x="358" y="168" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="Public Sans, sans-serif">
              Po3
            </text>

            {/* LINK: CORE-1 <-> CORE-2 (Inter-Core Po1) */}
            <line
              x1={468}
              y1={92}
              x2={468}
              y2={148}
              stroke="var(--wire-idle)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <text x="488" y="124" textAnchor="start" fill="var(--text-muted)" fontSize="9" fontFamily="Public Sans, sans-serif">
              Po1 HSRP
            </text>

            {/* LINK: CORE-1 -> R-BORDER */}
            <line
              x1={534}
              y1={68}
              x2={604}
              y2={108}
              stroke={failoverActive ? 'var(--danger)' : aclDenyActive ? 'var(--danger)' : 'var(--wire-active)'}
              strokeWidth={failoverActive ? 2 : 2.4}
              strokeDasharray={failoverActive ? '5 4' : undefined}
              className={!failoverActive ? 'wb-wire-flow' : undefined}
            />
            {failoverActive && (
              <g>
                <circle cx="569" cy="88" r="10" fill="var(--bg-recessed)" stroke="var(--danger)" strokeWidth="1.8" />
                <line x1="565" y1="84" x2="573" y2="92" stroke="var(--danger)" strokeWidth="2" />
                <line x1="573" y1="84" x2="565" y2="92" stroke="var(--danger)" strokeWidth="2" />
                <text x="569" y="72" textAnchor="middle" fill="var(--danger)" fontSize="9" fontWeight="700">
                  Gi0/1 DOWN
                </text>
              </g>
            )}

            {/* LINK: CORE-2 -> R-BORDER */}
            <line
              x1={534}
              y1={172}
              x2={604}
              y2={132}
              stroke={failoverActive ? 'var(--wire-active)' : 'var(--wire-idle)'}
              strokeWidth={failoverActive ? 2.4 : 1.5}
              strokeDasharray={failoverActive ? undefined : '4 4'}
              className={failoverActive ? 'wb-wire-flow' : undefined}
            />

            {/* CLICKABLE HARDWARE NODES */}
            {(Object.values(LAB_NODES) as NodeMeta[]).map((node) => {
              const isSelected = selectedNode === node.id;
              const isPacketHere = currentHop.node === node.id;
              const isBroken = failoverActive && node.id === 'core1';
              const isBlocked = aclDenyActive && node.id === 'border' && currentHop.node === 'border';
              const strokeColor = isBlocked
                ? 'var(--danger)'
                : isBroken
                ? 'var(--danger)'
                : isPacketHere
                ? 'var(--accent)'
                : isSelected
                ? 'var(--text-primary)'
                : 'var(--border-strong)';

              const statusColor = isBroken || isBlocked
                ? 'var(--danger)'
                : node.id === 'core2' && !failoverActive
                ? 'var(--accent-secondary)'
                : 'var(--accent)';

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspeksi perangkat ${node.label}`}
                  className="wb-node-interactive"
                  onClick={() => setSelectedNode(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNode(node.id);
                    }
                  }}
                >
                  <rect
                    x={node.x - 64}
                    y={node.y - 30}
                    width={128}
                    height={60}
                    rx={6}
                    fill="var(--device-fill)"
                    stroke={strokeColor}
                    strokeWidth={isPacketHere || isSelected ? 2 : 1.3}
                  />
                  <circle cx={node.x + 50} cy={node.y - 16} r={3.5} fill={statusColor} />
                  <text
                    x={node.x - 54}
                    y={node.y - 12}
                    fill="var(--text-muted)"
                    fontSize="9"
                    fontFamily="Public Sans, sans-serif"
                  >
                    {node.model}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 6}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="Public Sans, sans-serif"
                  >
                    {node.id === 'pc' ? (aclDenyActive ? 'PC-MKT (V30)' : 'PC-IT (V10)') : node.label}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 21}
                    textAnchor="middle"
                    fill={isBroken ? 'var(--danger)' : isPacketHere ? 'var(--accent)' : 'var(--text-muted)'}
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.id === 'core1'
                      ? failoverActive
                        ? 'Standby (Pri 90)'
                        : 'Active (Pri 110)'
                      : node.id === 'core2'
                      ? failoverActive
                        ? 'Active (Pri 100)'
                        : 'Standby (Pri 100)'
                      : node.id === 'pc'
                      ? aclDenyActive
                        ? '172.16.30.10'
                        : '172.16.10.10'
                      : node.ip}
                  </text>
                </g>
              );
            })}

            {/* LIVE PACKET MARKER */}
            <g transform={`translate(${packetNode.x}, ${packetNode.y - 40})`}>
              <rect
                x={-30}
                y={-10}
                width={60}
                height={18}
                rx={4}
                fill={
                  currentHop.verdict === 'deny'
                    ? 'var(--danger)'
                    : currentHop.verdict === 'warn'
                    ? 'var(--accent-secondary)'
                    : 'var(--accent)'
                }
              />
              <text
                x={0}
                y={2}
                textAnchor="middle"
                fill="#0b1c15"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {currentHop.verdict === 'deny' ? 'DENY' : aclDenyActive ? 'SSH:22' : 'ICMP'}
              </text>
            </g>
          </svg>
        </div>

        {/* LIVE TELEMETRY & DEVICE INSPECTOR */}
        <div
          className="wb-panel-recessed"
          style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                Log Paket Langsung
              </span>
              <span
                data-testid="lab-hop-status"
                className={`wb-chip ${
                  currentHop.verdict === 'deny'
                    ? 'wb-diff-hard'
                    : currentHop.verdict === 'warn'
                    ? 'wb-diff-medium'
                    : 'wb-diff-easy'
                }`}
              >
                Hop {hopIndex + 1}/{hops.length} · {currentHop.rtt}
              </span>
            </div>

            <div
              aria-live="polite"
              style={{
                padding: '9px 11px',
                borderRadius: 'var(--radius-chip)',
                background: 'var(--bg-surface)',
                border: `1px solid ${
                  currentHop.verdict === 'deny'
                    ? 'var(--danger)'
                    : currentHop.verdict === 'warn'
                    ? 'var(--accent-secondary)'
                    : 'var(--accent)'
                }`,
                fontSize: 12.5,
                color: 'var(--text-primary)',
                lineHeight: 1.45,
              }}
            >
              {currentHop.log}
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                  Inspeksi: {activeNodeMeta.label}
                </strong>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Klik perangkat di kiri</span>
              </div>
              <p style={{ margin: '4px 0 8px', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {failoverActive ? activeNodeMeta.roleFailover : activeNodeMeta.roleNormal}
              </p>
              <pre
                style={{
                  margin: 0,
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-chip)',
                  background: '#09090c',
                  color: '#d8f3e7',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 11.5,
                  lineHeight: 1.5,
                  overflowX: 'auto',
                }}
              >
                {activeNodeMeta.iosSnippet}
              </pre>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Link to="/latihan/cli/cli-hsrp-track" className="wb-btn wb-btn-secondary wb-btn-compact" style={{ flex: 1 }}>
              Latih CLI HSRP Track
            </Link>
            <Link to="/belajar/ccna2-stp-hsrp" className="wb-btn wb-btn-ghost wb-btn-compact">
              Teori Dual-Core
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
