import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CLI_DRILLS } from '../data/cliDrills';
import { QUIZ_CHALLENGES } from '../data/quizzes';
import type { Difficulty } from '../data/types';
import { CliPromptIcon, SubnetGridIcon, TroubleshootIcon } from '../components/NetworkIcons';
import { StatePanel } from '../components/StatePanel';

interface ChallengeRow {
  id: string;
  key: string;
  title: string;
  mode: 'cli' | 'vlsm' | 'quiz';
  modeLabel: string;
  topic: 'CCNA 1' | 'CCNA 2' | 'CCNA 3';
  difficulty: Difficulty;
  summary: string;
  to: string;
}

export function PracticePage() {
  const { summary } = useApp();
  const [modeFilter, setModeFilter] = useState<'all' | 'cli' | 'vlsm' | 'quiz'>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | Difficulty>('all');
  const [topicFilter, setTopicFilter] = useState<'all' | 'CCNA 1' | 'CCNA 2' | 'CCNA 3'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');

  const completedSet = useMemo(() => {
    const s = new Set<string>();
    for (const item of summary.items) {
      if (item.status === 'completed') s.add(`${item.itemType}:${item.itemId}`);
    }
    return s;
  }, [summary.items]);

  const allChallenges = useMemo<ChallengeRow[]>(() => {
    const list: ChallengeRow[] = [
      {
        id: 'vlsm-speed-drill',
        key: 'vlsm:vlsm-speed-drill',
        title: 'VLSM & Subnetting Speed Arena (<30 detik / soal)',
        mode: 'vlsm',
        modeLabel: 'VLSM Speed',
        topic: 'CCNA 1',
        difficulty: 'easy',
        summary: 'Mode belajar binary & magic number plus timer <30 detik untuk CIDR, Wildcard Mask, dan VLSM multi-divisi.',
        to: '/latihan/vlsm',
      },
      ...CLI_DRILLS.map((d) => ({
        id: d.id,
        key: `cli:${d.id}`,
        title: d.title,
        mode: 'cli' as const,
        modeLabel: 'CLI Trainer',
        topic: d.topic,
        difficulty: d.difficulty,
        summary: d.summary,
        to: `/latihan/cli/${d.id}`,
      })),
      ...QUIZ_CHALLENGES.map((q) => ({
        id: q.id,
        key: `quiz:${q.id}`,
        title: q.title,
        mode: 'quiz' as const,
        modeLabel: q.mode === 'fault-hunt' ? 'Fault Hunt' : 'Quiz',
        topic: q.topic,
        difficulty: q.difficulty,
        summary: q.summary,
        to: `/latihan/quiz/${q.id}`,
      })),
    ];
    return list;
  }, []);

  const filtered = useMemo(() => {
    return allChallenges.filter((c) => {
      if (modeFilter !== 'all' && c.mode !== modeFilter) return false;
      if (diffFilter !== 'all' && c.difficulty !== diffFilter) return false;
      if (topicFilter !== 'all' && c.topic !== topicFilter) return false;
      const done = completedSet.has(c.key);
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'todo' && done) return false;
      return true;
    });
  }, [allChallenges, modeFilter, diffFilter, topicFilter, statusFilter, completedSet]);

  const solvedCount = allChallenges.filter((c) => completedSet.has(c.key)).length;

  function resetFilters() {
    setModeFilter('all');
    setDiffFilter('all');
    setTopicFilter('all');
    setStatusFilter('all');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="wb-card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
          <div>
            <div className="wb-meta-label">Arena latihan Track 1: Packet Tracer 9.0.1</div>
            <h1 className="wb-heading-1" style={{ marginTop: 4 }}>
              Latihan Zero-AI (CLI, VLSM &amp; Fault Hunt)
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-secondary)', maxWidth: '64ch' }}>
              Pilih tantangan bergaya LeetCode / DevOps Labs untuk melatih ketik buta Cisco IOS, kecepatan subnetting, dan perburuan bug konfigurasi.
            </p>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13.5, color: 'var(--accent)', fontWeight: 600 }}>
            Terselesaikan: {solvedCount} / {allChallenges.length}
          </div>
        </div>

        {/* FILTER CONTROLS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', minWidth: 74 }}>MODE:</span>
            {([
              ['all', 'Semua'],
              ['cli', 'CLI Trainer'],
              ['vlsm', 'VLSM Speed'],
              ['quiz', 'Quiz & Fault Hunt'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`wb-btn wb-btn-compact ${modeFilter === val ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => setModeFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', minWidth: 74 }}>LEVEL:</span>
            {([
              ['all', 'Semua Level'],
              ['easy', 'Easy'],
              ['medium', 'Medium'],
              ['hard', 'Hard'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`wb-btn wb-btn-compact ${diffFilter === val ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => setDiffFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', minWidth: 74 }}>TOPIK:</span>
            {(['all', 'CCNA 1', 'CCNA 2', 'CCNA 3'] as const).map((val) => (
              <button
                key={val}
                type="button"
                className={`wb-btn wb-btn-compact ${topicFilter === val ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => setTopicFilter(val)}
              >
                {val === 'all' ? 'Semua Topik' : val}
              </button>
            ))}

            <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginLeft: 8 }}>STATUS:</span>
            {([
              ['all', 'Semua Status'],
              ['todo', 'Belum Selesai'],
              ['done', 'Selesai'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`wb-btn wb-btn-compact ${statusFilter === val ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => setStatusFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <StatePanel
          kind="empty"
          title="Tidak ada tantangan yang cocok"
          message="Kombinasi filter saat ini tidak menghasilkan tantangan. Reset filter untuk menampilkan seluruh bank latihan."
          action={
            <button type="button" className="wb-btn wb-btn-primary" onClick={resetFilters}>
              Reset Filter
            </button>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((item) => {
            const done = completedSet.has(item.key);
            return (
              <Link
                key={item.key}
                to={item.to}
                data-testid="challenge-row"
                className="wb-card-interactive"
                style={{
                  padding: '14px 18px',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  borderColor: done ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: '1 1 320px' }}>
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 7,
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--border-subtle)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    {item.mode === 'cli' && <CliPromptIcon size={18} />}
                    {item.mode === 'vlsm' && <SubnetGridIcon size={18} />}
                    {item.mode === 'quiz' && <TroubleshootIcon size={18} />}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{item.title}</div>
                    <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <span className="wb-chip" style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}>
                    {item.topic} / {item.modeLabel}
                  </span>
                  <span className={`wb-chip wb-diff-${item.difficulty}`}>
                    {item.difficulty === 'easy' ? 'Easy' : item.difficulty === 'medium' ? 'Medium' : 'Hard'}
                  </span>
                  {done && <span className="wb-chip wb-diff-easy">Selesai</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
