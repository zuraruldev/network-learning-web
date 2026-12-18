import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { STUDY_CASES } from '../data/studyCases';
import type { StepperNode, TrackId } from '../data/types';
import { useApp } from '../context/AppContext';
import { StatePanel } from '../components/StatePanel';

function extractCheckedFromSummary(items: ReturnType<typeof useApp>['summary']['items']) {
  const map: Record<string, Record<string, boolean>> = {};
  for (const item of items) {
    if (item.itemType === 'study_case' && item.metadata && typeof item.metadata.checked === 'object') {
      map[item.itemId] = { ...(item.metadata.checked as Record<string, boolean>) };
    }
  }
  return map;
}

function StudyCaseSchematicSvg({ nodes, code }: { nodes: StepperNode[]; code: string }) {
  const count = Math.max(1, nodes.length);
  const viewW = 760;
  const stepX = count > 1 ? 560 / (count - 1) : 0;

  return (
    <div
      className="wb-panel-recessed"
      style={{ padding: '14px 12px 10px', overflowX: 'auto' }}
    >
      <svg
        viewBox={`0 0 ${viewW} 126`}
        width="100%"
        role="img"
        aria-label={`Skema topologi ${code}`}
        style={{ display: 'block', minWidth: 520, maxHeight: 136 }}
      >
        {nodes.map((node, idx) => {
          if (idx === nodes.length - 1) return null;
          const x1 = 100 + idx * stepX;
          const x2 = 100 + (idx + 1) * stepX;
          return (
            <g key={`link-${node.id}`}>
              <line
                x1={x1 + 58}
                y1={46}
                x2={x2 - 58}
                y2={46}
                stroke="var(--wire-active)"
                strokeWidth="2.2"
              />
              <circle cx={(x1 + x2) / 2} cy={46} r="3.5" fill="var(--accent)" />
            </g>
          );
        })}

        {nodes.map((node, idx) => {
          const cx = count === 1 ? viewW / 2 : 100 + idx * stepX;
          const badge =
            node.kind === 'router'
              ? 'RTR'
              : node.kind === 'switch-l3'
              ? 'L3-SW'
              : node.kind === 'switch-l2'
              ? 'L2-SW'
              : node.kind === 'wlc'
              ? 'WLC'
              : node.kind === 'cloud'
              ? 'WAN'
              : 'SRV';
          return (
            <g key={node.id}>
              <rect
                x={cx - 64}
                y={18}
                width={128}
                height={56}
                rx={8}
                fill="var(--device-fill)"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
              />
              <rect
                x={cx - 56}
                y={25}
                width={42}
                height={15}
                rx={3}
                fill="var(--accent-soft)"
              />
              <text
                x={cx - 35}
                y={36}
                textAnchor="middle"
                fill="var(--accent)"
                fontSize="9.5"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
              >
                {badge}
              </text>
              <circle cx={cx + 50} cy={32} r="3.5" fill="var(--accent)" />
              <text
                x={cx}
                y={58}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="11.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="700"
              >
                {node.label}
              </text>
              <text
                x={cx}
                y={96}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {node.sublabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function StudyCasesPage() {
  const { summary, loading, recordActivity } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTrack = (searchParams.get('track') === 'final' ? 'final' : 'penyisihan') as TrackId;
  const [activeTrack, setActiveTrack] = useState<TrackId>(initialTrack);
  const [activeId, setActiveId] = useState<string>(
    initialTrack === 'final' ? 'sc-05' : 'sc-01'
  );
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [localCheckedOverrides, setLocalCheckedOverrides] = useState<
    Record<string, Record<string, boolean>>
  >({});

  const serverCheckedMap = useMemo(
    () => extractCheckedFromSummary(summary.items),
    [summary.items]
  );

  // Clear optimistic overrides once summary updates from server/guest store
  useEffect(() => {
    setLocalCheckedOverrides({});
  }, [summary.items]);

  const trackCases = useMemo(
    () => STUDY_CASES.filter((s) => s.track === activeTrack),
    [activeTrack]
  );
  const current = trackCases.find((c) => c.id === activeId) || trackCases[0];

  if (loading) {
    return (
      <StatePanel
        kind="loading"
        title="Memuat progres Study Cases..."
        message="Menyinkronkan checklist rubrik dan PoC tersimpan dari akun ZuraNet kamu."
      />
    );
  }

  const currentChecked: Record<string, boolean> = {
    ...(serverCheckedMap[current.id] || {}),
    ...(localCheckedOverrides[current.id] || {}),
  };
  const completedTasks = current.tasks.filter((t) => currentChecked[t.id]).length;
  const allTasksDone = completedTasks === current.tasks.length;
  const isCompletedSaved = summary.items.some(
    (i) => i.itemType === 'study_case' && i.itemId === current.id && i.status === 'completed'
  );

  async function toggleCheckKey(checkKey: string) {
    const nextForCase = { ...currentChecked, [checkKey]: !currentChecked[checkKey] };
    setLocalCheckedOverrides((prev) => ({ ...prev, [current.id]: nextForCase }));
    const doneCount = current.tasks.filter((t) => nextForCase[t.id]).length;
    const score = Math.round((doneCount / current.tasks.length) * 100);
    await recordActivity({
      itemType: 'study_case',
      itemId: current.id,
      status: doneCount === current.tasks.length ? 'completed' : 'in_progress',
      score,
      metadata: { checked: nextForCase },
    });
  }

  function switchTrack(next: TrackId) {
    setActiveTrack(next);
    const first = STUDY_CASES.find((s) => s.track === next);
    if (first) setActiveId(first.id);
    setSearchParams(next === 'final' ? { track: 'final' } : {});
  }

  const isSpoilerOpen = Boolean(revealedIds[current.id]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="wb-card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14 }}>
          <div>
            <div className="wb-meta-label">Build from scratch (spoiler-locked)</div>
            <h1 className="wb-heading-1" style={{ marginTop: 4 }}>Study Cases NETCOMP 5.0</h1>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-secondary)', maxWidth: '64ch' }}>
              Bangun topologi dari nol di Packet Tracer 9.0.1 (SC-01 sampai SC-04) atau PNETLab (SC-05). Kunci solusi sengaja terkunci agar kamu terlatih Zero-AI.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className={`wb-btn wb-btn-compact ${activeTrack === 'penyisihan' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
              onClick={() => switchTrack('penyisihan')}
            >
              Penyisihan (SC-01 s.d. SC-04)
            </button>
            <button
              type="button"
              className={`wb-btn wb-btn-compact ${activeTrack === 'final' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
              onClick={() => switchTrack('final')}
            >
              Final PNETLab (SC-05)
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          {trackCases.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={`wb-btn wb-btn-compact ${current.id === sc.id ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
              onClick={() => setActiveId(sc.id)}
            >
              {sc.code}: {sc.title.split(':')[0].slice(0, 26)}
            </button>
          ))}
        </div>
      </section>

      <section className="wb-card-featured" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <div className="wb-meta-label">{current.code} · {current.platform} · Target {current.durationTarget}</div>
            <h2 className="wb-heading-2" style={{ marginTop: 4 }}>{current.title}</h2>
          </div>
          <span className={`wb-chip ${allTasksDone || isCompletedSaved ? 'wb-diff-easy' : `wb-diff-${current.difficulty}`}`}>
            {allTasksDone || isCompletedSaved ? 'Selesai' : `${completedTasks} / ${current.tasks.length} target`}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>{current.scenario}</p>

        {/* BESPOKE SVG TOPOLOGY SCHEMATIC */}
        <StudyCaseSchematicSvg nodes={current.topologySummary} code={current.code} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-5">
        <section className="wb-card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>
            Checklist Spesifikasi Rubrik (100 Poin)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {current.tasks.map((task) => {
              const checked = Boolean(currentChecked[task.id]);
              return (
                <label
                  key={task.id}
                  htmlFor={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '11px 12px',
                    minHeight: 44,
                    borderRadius: 'var(--radius-chip)',
                    background: checked ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    border: `1px solid ${checked ? 'var(--accent)' : 'var(--border-subtle)'}`,
                    fontSize: 13.5,
                  }}
                >
                  <input
                    id={task.id}
                    type="checkbox"
                    checked={checked}
                    onChange={() => void toggleCheckKey(task.id)}
                    style={{ marginTop: 3 }}
                  />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--accent-secondary)', display: 'block' }}>
                      {task.section} ({task.points} poin)
                    </span>
                    <span>{task.text}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section className="wb-card" style={{ padding: 20 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>
            Checklist Wajib PoC PDF (4 Bab)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {current.pocChecklist.map((item, idx) => {
              const pocKey = `poc-${current.id}-${idx + 1}`;
              const checked = Boolean(currentChecked[pocKey]);
              return (
                <label
                  key={pocKey}
                  htmlFor={pocKey}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 12px',
                    minHeight: 44,
                    borderRadius: 'var(--radius-chip)',
                    background: checked ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    border: `1px solid ${checked ? 'var(--accent)' : 'var(--border-subtle)'}`,
                    fontSize: 13.5,
                    color: 'var(--text-primary)',
                  }}
                >
                  <input
                    id={pocKey}
                    type="checkbox"
                    checked={checked}
                    onChange={() => void toggleCheckKey(pocKey)}
                    style={{ marginTop: 3 }}
                  />
                  <span>{item}</span>
                </label>
              );
            })}
          </div>

          <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
              PERINTAH VERIFIKASI WAJIB:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {current.verifyCommands.map((cmd) => (
                <code
                  key={cmd}
                  style={{
                    padding: '4px 8px',
                    borderRadius: 4,
                    background: 'var(--bg-recessed)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12,
                  }}
                >
                  {cmd}
                </code>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* SPOILER-LOCKED SOLUTION SECTION */}
      <section className="wb-card" style={{ padding: 22, borderColor: 'var(--accent-secondary)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <div className="wb-meta-label" style={{ color: 'var(--accent-secondary)' }}>Solusi terisolasi (spoiler-locked)</div>
            <h3 style={{ margin: '4px 0 0', fontSize: 16, fontWeight: 700 }}>
              Kunci Referensi Konfigurasi {current.code}
            </h3>
          </div>
          <button
            type="button"
            className="wb-btn wb-btn-secondary"
            onClick={() => setRevealedIds((prev) => ({ ...prev, [current.id]: !prev[current.id] }))}
          >
            {isSpoilerOpen ? 'Sembunyikan Kunci Solusi' : 'Buka Kunci Solusi (Saya Sudah Mencoba Mandiri)'}
          </button>
        </div>

        {isSpoilerOpen ? (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>{current.solutionSummary}</p>
            {current.solutionCommands.map((block) => (
              <div key={block.device}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  {block.device}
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
                  }}
                >
                  {block.commands.join('\n')}
                </pre>
              </div>
            ))}
            {current.verifySamples && current.verifySamples.length > 0 && (
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, fontWeight: 600, marginBottom: 6, color: 'var(--accent)' }}>
                  CONTOH OUTPUT VERIFIKASI (SHOW COMMAND)
                </div>
                {current.verifySamples.map((sample) => (
                  <pre
                    key={sample.command}
                    style={{
                      margin: 0,
                      padding: 14,
                      borderRadius: 'var(--radius-chip)',
                      background: '#0a0e13',
                      color: '#86efac',
                      border: '1px solid var(--border-strong)',
                      overflowX: 'auto',
                      fontSize: 12,
                    }}
                  >
                    {`${sample.command}\n${sample.output}`}
                  </pre>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p style={{ margin: '10px 0 0', fontSize: 13.5, color: 'var(--text-muted)' }}>
            Kunci solusi terkunci untuk menjaga disiplin Zero-AI. Selesaikan checklist di atas di Packet Tracer terlebih dahulu sebelum membukanya.
          </p>
        )}
      </section>
    </div>
  );
}
