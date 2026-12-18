import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CLI_DRILLS } from '../data/cliDrills';
import { useApp } from '../context/AppContext';
import {
  createCliSession,
  executeCliLine,
  renderPrompt,
  renderRunningConfig,
  type CliSessionState,
} from '../engines/iosCli';
import { StatePanel } from '../components/StatePanel';

function CliDeviceMiniSvg({
  hostname,
  deviceModel,
  mode,
  doneCount,
  totalCount,
}: {
  hostname: string;
  deviceModel: string;
  mode: string;
  doneCount: number;
  totalCount: number;
}) {
  const isRouter = deviceModel.includes('isr');
  const isL3 = deviceModel.includes('3560');
  const badge = isRouter ? 'ISR-RTR' : isL3 ? 'L3-SW' : 'L2-SW';
  const allOk = doneCount === totalCount && totalCount > 0;
  return (
    <div className="wb-panel-recessed" style={{ padding: '10px 12px' }}>
      <svg
        viewBox="0 0 360 76"
        width="100%"
        role="img"
        aria-label={`Diagram mini perangkat ${hostname} (${deviceModel})`}
        style={{ display: 'block', maxHeight: 78 }}
      >
        <line x1="68" y1="38" x2="112" y2="38" stroke="var(--wire-active)" strokeWidth="2.2" className="wb-wire-flow" />
        <line x1="248" y1="38" x2="292" y2="38" stroke={allOk ? 'var(--wire-active)' : 'var(--wire-idle)'} strokeWidth="2.2" strokeDasharray={allOk ? undefined : '4 3'} className={allOk ? 'wb-wire-flow' : undefined} />
        <rect x="10" y="20" width="58" height="36" rx="6" fill="var(--bg-elevated)" stroke="var(--border-subtle)" />
        <text x="39" y="36" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">CONSOLE</text>
        <text x="39" y="48" textAnchor="middle" fill="var(--accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">RS-232</text>

        <rect x="112" y="10" width="136" height="56" rx="8" fill="var(--device-fill)" stroke={allOk ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth="1.6" />
        <rect x="120" y="17" width="46" height="14" rx="3" fill="var(--accent-soft)" />
        <text x="143" y="27" textAnchor="middle" fill="var(--accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">{badge}</text>
        <circle cx="236" cy="24" r="3.5" fill={allOk ? 'var(--accent)' : 'var(--accent-secondary)'} />
        <text x="180" y="45" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">{hostname}</text>
        <text x="180" y="59" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">mode: {mode}</text>

        <rect x="292" y="20" width="58" height="36" rx="6" fill="var(--bg-elevated)" stroke="var(--border-subtle)" />
        <text x="321" y="36" textAnchor="middle" fill="var(--text-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">TARGET</text>
        <text x="321" y="48" textAnchor="middle" fill={allOk ? 'var(--accent)' : 'var(--text-primary)'} fontSize="10" fontFamily="IBM Plex Mono, monospace" fontWeight="700">{doneCount}/{totalCount}</text>
      </svg>
    </div>
  );
}

interface TerminalLogLine {
  id: number;
  kind: 'cmd' | 'ok' | 'trap' | 'error' | 'info';
  text: string;
}

export function CliTrainerPage() {
  const { id } = useParams();
  const { recordActivity } = useApp();
  const drill = CLI_DRILLS.find((d) => d.id === id) || null;

  const [session, setSession] = useState<CliSessionState>(() =>
    drill ? createCliSession(drill) : createCliSession(CLI_DRILLS[0])
  );
  const [completedGoals, setCompletedGoals] = useState<string[]>([]);
  const [allComplete, setAllComplete] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [hintIdx, setHintIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showRunModal, setShowRunModal] = useState(false);
  const [xpAwarded, setXpAwarded] = useState<number | null>(null);
  const [logs, setLogs] = useState<TerminalLogLine[]>([
    { id: 1, kind: 'info', text: 'Cisco IOS PT 9.0.1 Trainer siap. Ketik "enable" (atau "en") untuk mulai.' },
  ]);

  const recordedRef = useRef(false);
  const logCounter = useRef(2);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!drill) return;
    setSession(createCliSession(drill));
    setCompletedGoals([]);
    setAllComplete(false);
    setHintIdx(0);
    setElapsedSec(0);
    setXpAwarded(null);
    recordedRef.current = false;
    setLogs([
      {
        id: 1,
        kind: 'info',
        text: `Perangkat ${drill.hostname} (${drill.deviceModel}) siap. Ketik "enable" untuk masuk mode Privileged.`,
      },
    ]);
  }, [drill?.id]);

  useEffect(() => {
    if (allComplete) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [allComplete]);

  useEffect(() => {
    if (!showRunModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowRunModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showRunModal]);

  if (!drill) {
    return (
      <StatePanel
        kind="empty"
        title="Drill CLI tidak ditemukan"
        message="Pilih salah satu dari 10 latihan Cisco IOS CLI di Arena Latihan."
        action={
          <Link to="/latihan" className="wb-btn wb-btn-primary">
            Kembali ke Arena Latihan
          </Link>
        }
      />
    );
  }

  const promptText = renderPrompt(session);

  async function handleRunCommand(e: React.FormEvent) {
    e.preventDefault();
    if (!drill || !cmdInput.trim()) return;
    const currentPrompt = renderPrompt(session);
    const typed = cmdInput.trim();
    const res = executeCliLine(session, typed, drill);

    const added: TerminalLogLine[] = [
      { id: logCounter.current++, kind: 'cmd', text: `${currentPrompt} ${typed}` },
      ...res.outputLines.map((line) => ({
        id: logCounter.current++,
        kind: res.status,
        text: line,
      })),
    ];

    setLogs((prev) => [...prev, ...added]);
    setSession(res.nextState);
    setCompletedGoals(res.completedGoals);
    setCmdHistory((prev) => [...prev, typed]);
    setHistoryCursor(-1);
    setCmdInput('');

    if (res.allComplete && !recordedRef.current) {
      recordedRef.current = true;
      setAllComplete(true);
      const saved = await recordActivity({
        itemType: 'cli',
        itemId: drill.id,
        status: 'completed',
        score: 100,
        metadata: { blindMode, elapsedSec },
      });
      setXpAwarded(saved.xpEarned);
    }

    setTimeout(() => {
      if (typeof endRef.current?.scrollIntoView === 'function') {
        endRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 20);
  }

  function handleReset() {
    if (!drill) return;
    setSession(createCliSession(drill));
    setCompletedGoals([]);
    setAllComplete(false);
    setHintIdx(0);
    setElapsedSec(0);
    setXpAwarded(null);
    recordedRef.current = false;
    setLogs([
      { id: logCounter.current++, kind: 'info', text: 'Sesi CLI direset. Mulai lagi dari mode User EXEC.' },
    ]);
  }

  function handleShowNextHint() {
    if (!drill || blindMode) return;
    const nextHint = drill.hints[Math.min(hintIdx, drill.hints.length - 1)];
    setLogs((prev) => [
      ...prev,
      { id: logCounter.current++, kind: 'trap', text: `Hint #${hintIdx + 1}: ${nextHint}` },
    ]);
    setHintIdx((i) => Math.min(i + 1, drill.hints.length - 1));
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0'); // taste-skill-ignore: clock mm:ss
  const ss = String(elapsedSec % 60).padStart(2, '0'); // taste-skill-ignore: clock mm:ss

  function handleCliKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
      e.preventDefault();
      const nextIdx = historyCursor < 0 ? cmdHistory.length - 1 : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextIdx);
      setCmdInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown' && historyCursor >= 0) {
      e.preventDefault();
      const nextIdx = historyCursor + 1;
      if (nextIdx >= cmdHistory.length) {
        setHistoryCursor(-1);
        setCmdInput('');
      } else {
        setHistoryCursor(nextIdx);
        setCmdInput(cmdHistory[nextIdx]);
      }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <Link to="/latihan" style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
          Kembali ke Arena Latihan
        </Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className="wb-num" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Waktu: {mm}:{ss}
          </span>
          <button
            type="button"
            className={`wb-btn wb-btn-compact ${blindMode ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
            aria-pressed={blindMode}
            onClick={() => setBlindMode((v) => !v)}
          >
            {blindMode ? 'Mode Zero-AI Aktif (Blind)' : 'Mode Zero-AI (Blind Typing)'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.35fr] gap-5 items-start">
        {/* LEFT PANE: BRIEF & LIVE GOAL CHECKLIST */}
        <section className="wb-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div className="wb-meta-label">{drill.topic} · {drill.deviceModel.toUpperCase()}</div>
            <h1 className="wb-heading-1" style={{ fontSize: 21, marginTop: 2 }}>{drill.title}</h1>
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>{drill.summary}</p>
          </div>

          <CliDeviceMiniSvg
            hostname={session.config.hostname}
            deviceModel={drill.deviceModel}
            mode={session.mode}
            doneCount={completedGoals.length}
            totalCount={drill.goals.length}
          />

          {drill.ptWarning && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-chip)',
                background: 'var(--accent-secondary-soft)',
                border: '1px solid var(--accent-secondary)',
                fontSize: 13,
                color: 'var(--text-primary)',
              }}
            >
              <strong>Catatan PT 9.0.1:</strong> {drill.ptWarning}
            </div>
          )}

          <div>
            <div className="wb-meta-label wb-num" style={{ marginBottom: 8 }}>
              Target konfigurasi ({completedGoals.length} / {drill.goals.length})
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {drill.goals.map((g) => {
                const ok = completedGoals.includes(g.id);
                return (
                  <li
                    key={g.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 11px',
                      borderRadius: 'var(--radius-chip)',
                      background: ok ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      border: `1px solid ${ok ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      fontSize: 13,
                    }}
                  >
                    <span>{g.label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 700, color: ok ? 'var(--accent)' : 'var(--text-muted)' }}>
                      {ok ? 'OK' : 'BELUM'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {allComplete && (
            <div
              role="status"
              style={{
                padding: 14,
                borderRadius: 'var(--radius-btn)',
                background: 'var(--accent-soft)',
                border: '1.5px solid var(--accent)',
                color: 'var(--accent)',
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              Semua Target CLI Lulus dalam {mm}:{ss}! {xpAwarded !== null ? `(+${xpAwarded} XP tercatat ke heatmap)` : ''}
            </div>
          )}
        </section>

        {/* RIGHT PANE: INTERACTIVE CISCO IOS CONSOLE */}
        <section className="wb-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Konsol Simulasi: <strong style={{ color: 'var(--text-primary)' }}>{session.config.hostname}</strong> ({drill.deviceModel})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="wb-btn wb-btn-secondary wb-btn-compact"
                onClick={() => setShowRunModal(true)}
              >
                show running-config
              </button>
              <button
                type="button"
                className="wb-btn wb-btn-secondary wb-btn-compact"
                disabled={blindMode}
                onClick={handleShowNextHint}
              >
                {blindMode ? 'Hint Terkunci' : 'Hint Berikutnya'}
              </button>
              <button
                type="button"
                className="wb-btn wb-btn-secondary wb-btn-compact"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </div>

          <div
            style={{
              background: '#0a0e13',
              color: '#e6edf5',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-btn)',
              padding: 14,
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
              minHeight: 300,
              maxHeight: 420,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {logs.map((entry) => (
              <div
                key={entry.id}
                style={{
                  whiteSpace: 'pre-wrap',
                  color:
                    entry.kind === 'error'
                      ? '#fca5a5'
                      : entry.kind === 'trap'
                      ? '#fbbf24'
                      : entry.kind === 'ok'
                      ? '#4ade80'
                      : entry.kind === 'info'
                      ? '#94a3b8'
                      : '#f8fafc',
                }}
              >
                {entry.text}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleRunCommand} className="wb-cli-form">
            <label
              htmlFor="cli-command-input"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                color: '#4ade80',
                whiteSpace: 'nowrap',
              }}
            >
              <span className="wb-sr-only">Perintah Cisco IOS</span>
              {promptText}
            </label>
            <input
              id="cli-command-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              onKeyDown={handleCliKeyDown}
              placeholder={blindMode ? 'Ketik perintah IOS tanpa hint...' : 'Ketik perintah IOS (Arrow Up/Down untuk riwayat)...'}
              style={{
                flex: 1,
                minHeight: 40,
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: 13.5,
                outline: 'none',
              }}
            />
            <button type="submit" className="wb-btn wb-btn-primary wb-btn-compact">
              Kirim
            </button>
          </form>

          {!blindMode && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Pintasan cepat:</span>
              {['enable', 'conf t', 'exit', 'do wr'].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  className="wb-btn wb-btn-secondary wb-btn-compact"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                  onClick={() => setCmdInput(quick)}
                >
                  {quick}
                </button>
              ))}
            </div>
          )}

          <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
            Urutan konfigurasi bebas selama seluruh target terpenuhi. Mendukung singkatan standar Cisco (en, conf t, int gi0/1, sw mo tr, do wr, exit, end) dan tombol Panah Atas/Bawah untuk riwayat perintah.
          </p>
        </section>
      </div>

      {showRunModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Running Config Simulasi"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(0, 0, 0, 0.72)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
          }}
          onClick={() => setShowRunModal(false)}
        >
          <div
            className="wb-card-featured"
            style={{ width: '100%', maxWidth: 680, maxHeight: '80vh', display: 'flex', flexDirection: 'column', padding: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 className="wb-heading-2">show running-config ({session.config.hostname})</h2>
              <button
                type="button"
                className="wb-btn wb-btn-secondary wb-btn-compact"
                onClick={() => setShowRunModal(false)}
              >
                Tutup (Esc)
              </button>
            </div>
            <pre
              className="wb-panel-recessed"
              style={{ margin: 0, padding: 14, overflow: 'auto', fontSize: 12.5, flex: 1 }}
            >
              {renderRunningConfig(session)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
