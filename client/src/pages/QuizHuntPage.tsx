import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QUIZ_CHALLENGES } from '../data/quizzes';
import { useApp } from '../context/AppContext';
import { StatePanel } from '../components/StatePanel';

export function QuizHuntPage() {
  const { id } = useParams();
  const { summary, recordActivity } = useApp();
  const challenge = QUIZ_CHALLENGES.find((q) => q.id === id) || null;

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [xpAwarded, setXpAwarded] = useState<number | null>(null);

  if (!challenge) {
    return (
      <StatePanel
        kind="empty"
        title="Tantangan Quiz tidak ditemukan"
        message="Pilih salah satu Quiz atau Fault Hunt dari Arena Latihan."
        action={
          <Link to="/latihan" className="wb-btn wb-btn-primary">
            Kembali ke Arena Latihan
          </Link>
        }
      />
    );
  }

  const alreadyDone = summary.items.some(
    (i) => i.itemType === 'quiz' && i.itemId === challenge.id && i.status === 'completed'
  );
  const allAnswered = challenge.questions.every((q) => answers[q.id] !== undefined);
  const correctCount = challenge.questions.filter((q) => answers[q.id] === q.correctIndex).length;

  async function handleSubmit() {
    if (!challenge) return;
    setSubmitted(true);
    const score = Math.round((correctCount / challenge.questions.length) * 100);
    const res = await recordActivity({
      itemType: 'quiz',
      itemId: challenge.id,
      status: score >= 70 ? 'completed' : 'in_progress',
      score,
    });
    setXpAwarded(res.xpEarned);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <Link to="/latihan" style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
          Kembali ke Arena Latihan
        </Link>
        <span className={`wb-chip wb-diff-${challenge.difficulty}`}>
          {challenge.topic} / {challenge.mode === 'fault-hunt' ? 'Fault Hunt' : 'Quiz'}
        </span>
      </div>

      <section className="wb-card-featured" style={{ padding: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div className="wb-meta-label">{challenge.mode === 'fault-hunt' ? 'Analisis konfigurasi rusak' : 'Uji konsep NETCOMP'}</div>
            <h1 className="wb-heading-1" style={{ marginTop: 4 }}>{challenge.title}</h1>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-secondary)' }}>{challenge.summary}</p>
          </div>
          {alreadyDone && <span className="wb-chip wb-diff-easy" style={{ alignSelf: 'flex-start' }}>Selesai</span>}
        </div>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {challenge.questions.map((q, idx) => {
          const picked = answers[q.id];
          const isCorrect = submitted && picked === q.correctIndex;
          return (
            <section key={q.id} className="wb-card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700 }}>
                {idx + 1}. {q.prompt}
              </h2>

              {q.configSnippet && (
                <pre
                  style={{
                    margin: '0 0 14px',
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
                  {q.configSnippet}
                </pre>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {q.options.map((opt, oIdx) => {
                  const radioId = `${q.id}-${oIdx}`;
                  const selected = picked === oIdx;
                  return (
                    <label
                      key={radioId}
                      htmlFor={radioId}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '10px 12px',
                        minHeight: 44,
                        borderRadius: 'var(--radius-chip)',
                        border: `1px solid ${selected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                        background: selected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        fontSize: 14,
                      }}
                    >
                      <input
                        id={radioId}
                        type="radio"
                        name={q.id}
                        checked={selected}
                        onChange={() => {
                          setAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                          setSubmitted(false);
                        }}
                        style={{ marginTop: 3 }}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>

              {submitted && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-chip)',
                    background: isCorrect ? 'var(--accent-soft)' : 'var(--danger-soft)',
                    border: `1px solid ${isCorrect ? 'var(--accent)' : 'var(--danger)'}`,
                    fontSize: 13.5,
                  }}
                >
                  <strong style={{ color: isCorrect ? 'var(--accent)' : 'var(--danger)' }}>
                    {isCorrect ? 'Tepat: ' : 'Belum tepat: '}
                  </strong>
                  <span>{q.explanation}</span>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
        <button
          type="button"
          className="wb-btn wb-btn-primary"
          disabled={!allAnswered}
          onClick={() => void handleSubmit()}
        >
          Periksa Semua Jawaban
        </button>
        {submitted && (
          <span role="status" style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: 'var(--accent)' }}>
            Skor: {correctCount} / {challenge.questions.length} ({Math.round((correctCount / challenge.questions.length) * 100)}%)
            {xpAwarded ? ` (+${xpAwarded} XP)` : ''}
          </span>
        )}
      </div>
    </div>
  );
}
