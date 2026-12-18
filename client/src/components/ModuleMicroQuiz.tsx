import { useState } from 'react';
import type { MicroQuizQuestion } from '../data/types';

export function ModuleMicroQuiz({
  questions,
  alreadyCompleted,
  onComplete,
}: {
  questions: MicroQuizQuestion[];
  alreadyCompleted: boolean;
  onComplete: (score: number) => Promise<void>;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const allAnswered = questions.every((q) => answers[q.id] !== undefined);
  const passed = submitted && correctCount === questions.length;

  async function handleCheck() {
    setSubmitted(true);
    const score = Math.round((correctCount / questions.length) * 100);
    if (correctCount === questions.length) {
      setSaving(true);
      try {
        await onComplete(score);
      } finally {
        setSaving(false);
      }
    }
  }

  return (
    <section className="wb-card" style={{ padding: 22 }} aria-label="Uji Pemahaman Modul">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div>
          <div className="wb-meta-label">Cek pemahaman singkat</div>
          <h2 className="wb-heading-2" style={{ marginTop: 4 }}>Uji Cepat Sebelum Lanjut</h2>
        </div>
        {(alreadyCompleted || passed) && (
          <span className="wb-chip wb-diff-easy">Modul Selesai (+50 XP)</span>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {questions.map((q, qIdx) => {
          const picked = answers[q.id];
          const isRight = submitted && picked === q.correctIndex;
          const isWrong = submitted && picked !== undefined && picked !== q.correctIndex;
          return (
            <div
              key={q.id}
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
                padding: 16,
                background: 'var(--bg-elevated)',
              }}
            >
              <fieldset style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
                <legend
                  style={{
                    fontWeight: 700,
                    fontSize: 14.5,
                    lineHeight: 1.45,
                    padding: 0,
                    marginBottom: 10,
                    width: '100%',
                    color: 'var(--text-primary)',
                  }}
                >
                  {qIdx + 1}. {q.question}
                </legend>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {q.options.map((opt, oIdx) => {
                    const optId = `${q.id}-opt-${oIdx}`;
                    const selected = picked === oIdx;
                    return (
                      <label
                        key={optId}
                        htmlFor={optId}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: '10px 12px',
                          minHeight: 44,
                          borderRadius: 'var(--radius-chip)',
                          border: `1px solid ${selected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                          background: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          fontSize: 13.5,
                        }}
                      >
                        <input
                          id={optId}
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
                      marginTop: 10,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-chip)',
                      background: isRight ? 'var(--accent-soft)' : 'var(--danger-soft)',
                      color: isRight ? 'var(--accent)' : 'var(--danger)',
                      fontSize: 13,
                    }}
                  >
                    <strong>{isRight ? 'Benar: ' : isWrong ? 'Belum tepat: ' : ''}</strong>
                    {q.explanation}
                  </div>
                )}
              </fieldset>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="wb-btn wb-btn-primary"
          disabled={!allAnswered || saving}
          onClick={() => void handleCheck()}
        >
          {saving ? 'Menyimpan...' : 'Periksa Jawaban & Tandai Selesai'}
        </button>
        {submitted && !passed && (
          <span style={{ fontSize: 13.5, color: 'var(--accent-secondary)', fontWeight: 600 }}>
            Skor: {correctCount}/{questions.length}. Perbaiki jawaban yang belum tepat agar modul tercentang selesai.
          </span>
        )}
      </div>
    </section>
  );
}
