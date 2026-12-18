import { useEffect, useState } from 'react';
import type { StepperNode, StepperStep } from '../../data/types';

interface TopologyStepperProps {
  title: string;
  subtitle: string;
  nodes: StepperNode[];
  steps: StepperStep[];
  failoverToggle?: {
    label: string;
    activeTitle: string;
    activeDescription: string;
    brokenNodeId: string;
    backupNodeId: string;
  };
}

export function TopologyStepperVisualizer({
  title,
  subtitle,
  nodes,
  steps,
  failoverToggle,
}: TopologyStepperProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [failoverOn, setFailoverOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (!playing || failoverOn) return;
    const timer = window.setInterval(() => {
      setStepIdx((i) => (i + 1) % steps.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [playing, failoverOn, steps.length]);

  const step = steps[stepIdx] || steps[0];
  const nodeWidth = 156;
  const gap = 54;
  const totalWidth = Math.max(540, nodes.length * nodeWidth + (nodes.length - 1) * gap + 48);
  const inspectedNode = nodes.find((n) => n.id === inspectedNodeId) || null;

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
          <div className="wb-meta-label">Simulasi topologi interaktif</div>
          <h2 className="wb-heading-2" style={{ marginTop: 2 }}>{title}</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>{subtitle}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {failoverToggle && (
            <button
              type="button"
              className={`wb-btn wb-btn-compact ${failoverOn ? 'wb-btn-accent' : 'wb-btn-secondary'}`}
              aria-pressed={failoverOn}
              onClick={() => {
                setPlaying(false);
                setFailoverOn((v) => !v);
              }}
            >
              {failoverOn ? 'Pulihkan Link Primary' : failoverToggle.label}
            </button>
          )}
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={() => {
              setFailoverOn(false);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Jeda' : 'Putar Otomatis'}
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-secondary wb-btn-compact"
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => (i + steps.length - 1) % steps.length);
            }}
          >
            Sebelumnya
          </button>
          <button
            type="button"
            className="wb-btn wb-btn-primary wb-btn-compact"
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => (i + 1) % steps.length);
            }}
          >
            Tahap ({stepIdx + 1}/{steps.length})
          </button>
        </div>
      </div>

      <div className="wb-panel-recessed" style={{ padding: '16px 12px', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${totalWidth} 146`}
          style={{ width: '100%', minWidth: Math.min(totalWidth, 560), height: 'auto', display: 'block' }}
          role="img"
          aria-label={title}
        >
          {nodes.slice(0, -1).map((_, idx) => {
            const x1 = 24 + idx * (nodeWidth + gap) + nodeWidth;
            const x2 = x1 + gap;
            const midX = (x1 + x2) / 2;
            const isBrokenLink =
              failoverOn &&
              failoverToggle &&
              (nodes[idx].id === failoverToggle.brokenNodeId ||
                nodes[idx + 1].id === failoverToggle.brokenNodeId);
            const isActive = !isBrokenLink && step.activeLinkIndexes.includes(idx);

            return (
              <g key={idx}>
                <line
                  x1={x1}
                  y1={72}
                  x2={x2}
                  y2={72}
                  stroke={
                    isBrokenLink
                      ? 'var(--danger)'
                      : isActive
                      ? 'var(--wire-active)'
                      : 'var(--wire-idle)'
                  }
                  strokeWidth={isActive || isBrokenLink ? 3 : 2}
                  strokeDasharray={isActive ? undefined : '5 5'}
                  className={isActive ? 'wb-wire-flow' : undefined}
                />
                {isBrokenLink && (
                  <g>
                    <circle cx={midX} cy={72} r={9} fill="var(--bg-recessed)" stroke="var(--danger)" strokeWidth="1.6" />
                    <line x1={midX - 4} y1={68} x2={midX + 4} y2={76} stroke="var(--danger)" strokeWidth="1.8" />
                    <line x1={midX + 4} y1={68} x2={midX - 4} y2={76} stroke="var(--danger)" strokeWidth="1.8" />
                  </g>
                )}
              </g>
            );
          })}

          {nodes.map((n, idx) => {
            const x = 24 + idx * (nodeWidth + gap);
            const cx = x + nodeWidth / 2;
            const isBroken = failoverOn && failoverToggle?.brokenNodeId === n.id;
            const isBackupActive = failoverOn && failoverToggle?.backupNodeId === n.id;
            const isActive = isBackupActive || (!isBroken && step.activeNodeIds.includes(n.id));
            const isPicked = inspectedNodeId === n.id;

            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                className="wb-node-interactive"
                aria-label={`Inspeksi ${n.label}`}
                onClick={() => setInspectedNodeId((curr) => (curr === n.id ? null : n.id))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedNodeId((curr) => (curr === n.id ? null : n.id));
                  }
                }}
              >
                <rect
                  x={x}
                  y={24}
                  width={nodeWidth}
                  height={96}
                  rx={6}
                  fill="var(--device-fill)"
                  stroke={
                    isBroken
                      ? 'var(--danger)'
                      : isPicked
                      ? 'var(--text-primary)'
                      : isActive
                      ? 'var(--accent)'
                      : 'var(--border-strong)'
                  }
                  strokeWidth={isActive || isBroken || isPicked ? 2.2 : 1.4}
                />
                <circle
                  cx={x + nodeWidth - 14}
                  cy={38}
                  r={4.2}
                  fill={isBroken ? 'var(--danger)' : isActive ? 'var(--accent)' : 'var(--border-strong)'}
                />
                <text x={cx} y={66} textAnchor="middle" fill="var(--text-primary)" fontWeight={700} fontSize={13}>
                  {n.label}
                </text>
                <text x={cx} y={88} textAnchor="middle" fill="var(--text-muted)" fontFamily="IBM Plex Mono, monospace" fontSize={10.5}>
                  {isBroken ? 'LINK DOWN' : isBackupActive ? 'ACTIVE FAILOVER' : n.sublabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {inspectedNode && (
        <div
          style={{
            marginTop: 10,
            padding: '9px 12px',
            borderRadius: 'var(--radius-chip)',
            background: 'var(--bg-recessed)',
            border: '1px solid var(--border-strong)',
            fontSize: 12.5,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span>
            <strong>{inspectedNode.label}</strong> ({inspectedNode.kind}): {inspectedNode.sublabel}
          </span>
          <button
            type="button"
            className="wb-btn wb-btn-ghost wb-btn-compact"
            onClick={() => setInspectedNodeId(null)}
          >
            Tutup
          </button>
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          padding: '14px 16px',
          borderRadius: 'var(--radius-chip)',
          background: failoverOn ? 'var(--accent-secondary-soft)' : 'var(--bg-elevated)',
          border: `1px solid ${failoverOn ? 'var(--accent-secondary)' : 'var(--border-subtle)'}`,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
            {failoverOn && failoverToggle ? failoverToggle.activeTitle : step.title}
          </h3>
          {step.highlightMetric && !failoverOn && (
            <span className="wb-chip wb-diff-easy">{step.highlightMetric}</span>
          )}
        </div>
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {failoverOn && failoverToggle ? failoverToggle.activeDescription : step.description}
        </p>

        {step.codeSnippet && !failoverOn && (
          <pre
            style={{
              margin: '12px 0 0',
              padding: '10px 12px',
              borderRadius: 'var(--radius-chip)',
              background: '#09090c',
              border: '1px solid var(--border-subtle)',
              fontSize: 12.5,
              overflowX: 'auto',
              color: '#d8f3e7',
            }}
          >
            {step.codeSnippet}
          </pre>
        )}
      </div>
    </div>
  );
}
