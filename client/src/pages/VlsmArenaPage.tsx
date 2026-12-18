import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  allocateVlsm,
  analyzeCidr,
  checkVlsmAnswer,
  generateVlsmQuestion,
  type VlsmDrillQuestion,
} from '../engines/vlsm';

export function VlsmArenaPage() {
  const { recordActivity } = useApp();
  const [tab, setTab] = useState<'learn' | 'speed'>('learn');

  // Learning Explorer State
  const [cidrInput, setCidrInput] = useState('172.16.10.75/26');
  const analysis = useMemo(() => analyzeCidr(cidrInput), [cidrInput]);

  // Multi-Department VLSM Slicer State
  const [baseNet, setBaseNet] = useState('192.168.10.0/24');
  const [deptText, setDeptText] = useState('IT-OPS:60, Finance:28, Server:12, Link-P2P:2');
  const vlsmRes = useMemo(() => {
    const reqs = deptText
      .split(',')
      .map((part) => {
        const [name, num] = part.split(':');
        return { name: (name || '').trim(), hosts: Number((num || '').trim()) };
      })
      .filter((r) => r.name.length > 0);
    return allocateVlsm(baseNet, reqs);
  }, [baseNet, deptText]);

  // Speed Drill State (<30s Target)
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [questions, setQuestions] = useState<VlsmDrillQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{ correct: boolean; expected: string; explanation: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [xpEarned, setXpEarned] = useState<number | null>(null);

  useEffect(() => {
    if (tab !== 'speed' || questions.length === 0 || finished || feedback !== null) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tab, questions.length, finished, feedback]);

  function startDrill(count: number) {
    const baseSeed = Date.now();
    const list: VlsmDrillQuestion[] = [];
    for (let i = 0; i < count; i += 1) {
      list.push(generateVlsmQuestion(difficulty, baseSeed + i * 97));
    }
    setQuestions(list);
    setQIdx(0);
    setAnswer('');
    setSecondsLeft(30);
    setCorrectCount(0);
    setFeedback(null);
    setFinished(false);
    setXpEarned(null);
  }

  function handleCheckAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!questions[qIdx] || feedback) return;
    const res = checkVlsmAnswer(questions[qIdx], answer);
    setFeedback(res);
    if (res.correct) setCorrectCount((c) => c + 1);
  }

  async function handleNextQuestion() {
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
      const accuracy = Math.round((correctCount / questions.length) * 100);
      const saved = await recordActivity({
        itemType: 'vlsm',
        itemId: 'vlsm-speed-drill',
        status: accuracy >= 80 ? 'completed' : 'in_progress',
        score: accuracy,
      });
      setXpEarned(saved.xpEarned);
      return;
    }
    setQIdx((i) => i + 1);
    setAnswer('');
    setSecondsLeft(30);
    setFeedback(null);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <Link to="/latihan" style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
          Kembali ke Arena Latihan
        </Link>
        <div className="wb-tab-bar" role="tablist" aria-label="Pilih Mode VLSM">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'learn'}
            className="wb-tab-btn"
            onClick={() => setTab('learn')}
          >
            Mode Belajar &amp; Kalkulator VLSM
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'speed'}
            className="wb-tab-btn"
            onClick={() => setTab('speed')}
          >
            Speed Drill (&lt;30 Detik)
          </button>
        </div>
      </div>

      {tab === 'learn' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="wb-card" style={{ padding: 22 }}>
            <div className="wb-meta-label">Eksplorer subnet &amp; bit masker IPv4</div>
            <h1 className="wb-heading-1" style={{ marginTop: 2 }}>Bedah IPv4 CIDR &amp; Magic Number</h1>
            <p style={{ margin: '6px 0 14px', fontSize: 14, color: 'var(--text-secondary)' }}>
              Ketik sembarang alamat IP/prefix untuk melihat pembagian biner, Wildcard Mask untuk OSPF/ACL, dan Magic Number tanpa menebak.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end', marginBottom: 16 }}>
              <div style={{ flex: '1 1 240px' }}>
                <label htmlFor="vlsm-cidr-input" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 5 }}>
                  IP / Prefix CIDR
                </label>
                <input
                  id="vlsm-cidr-input"
                  className="wb-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  value={cidrInput}
                  onChange={(e) => setCidrInput(e.target.value)}
                />
              </div>
              {['10.10.10.75/26', '172.16.20.19/27', '172.16.255.2/30', '10.50.0.10/22'].map((p) => (
                <button
                  key={p}
                  type="button"
                  className="wb-btn wb-btn-secondary"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, padding: '6px 10px' }}
                  onClick={() => setCidrInput(p)}
                >
                  {p}
                </button>
              ))}
            </div>

            {!analysis.ok ? (
              <div role="alert" style={{ padding: 12, borderRadius: 'var(--radius-chip)', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: 13.5 }}>
                {analysis.error}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                  {[
                    { label: 'Network Address', val: `${analysis.data.networkAddress}/${analysis.data.prefix}` },
                    { label: 'Broadcast Address', val: analysis.data.broadcastAddress },
                    { label: 'Range Host Valid', val: `${analysis.data.firstHost} - ${analysis.data.lastHost}` },
                    { label: 'Subnet Mask', val: analysis.data.subnetMask },
                    { label: 'Wildcard Mask', val: analysis.data.wildcardMask },
                    { label: 'Magic Number / Usable', val: `${analysis.data.magicNumber} (${analysis.data.usableHosts} host)` },
                  ].map((item) => (
                    <div key={item.label} className="wb-panel-recessed" style={{ padding: '11px 13px' }}>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{item.label}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="wb-panel-recessed" style={{ padding: 14, overflowX: 'auto' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <label htmlFor="vlsm-prefix-slider" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      Geser Prefix CIDR: <code style={{ color: 'var(--accent)' }}>/{analysis.data.prefix}</code> (Oktet ke-{analysis.data.interestingOctet})
                    </label>
                    <input
                      id="vlsm-prefix-slider"
                      type="range"
                      min={16}
                      max={30}
                      value={Math.max(16, Math.min(30, analysis.data.prefix))}
                      onChange={(e) => {
                        const ipPart = cidrInput.split('/')[0] || '10.10.10.75';
                        setCidrInput(`${ipPart}/${e.target.value}`);
                      }}
                      style={{ width: 180, accentColor: 'var(--accent)' }}
                    />
                  </div>

                  {/* CLICKABLE 32-BIT SUBNET MASK BAR */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }} aria-label="Peta 32-bit Subnet Mask">
                    {[0, 1, 2, 3].map((octIdx) => (
                      <div key={octIdx} style={{ display: 'flex', gap: 2 }}>
                        {Array.from({ length: 8 }).map((_, bIdx) => {
                          const bitPos = octIdx * 8 + bIdx + 1;
                          const isNetBit = bitPos <= analysis.data.prefix;
                          return (
                            <button
                              key={bitPos}
                              type="button"
                              title={`Set prefix /${bitPos}`}
                              onClick={() => {
                                if (bitPos >= 8 && bitPos <= 30) {
                                  const ipPart = cidrInput.split('/')[0] || '10.10.10.75';
                                  setCidrInput(`${ipPart}/${bitPos}`);
                                }
                              }}
                              style={{
                                width: 20,
                                height: 24,
                                padding: 0,
                                borderRadius: 3,
                                border: `1px solid ${isNetBit ? 'var(--accent)' : 'var(--border-subtle)'}`,
                                background: isNetBit ? 'var(--accent-soft)' : 'var(--bg-surface)',
                                color: isNetBit ? 'var(--accent)' : 'var(--text-muted)',
                                fontFamily: 'var(--font-mono)',
                                fontSize: 11,
                                fontWeight: 600,
                              }}
                            >
                              {isNetBit ? '1' : '0'}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
                    <code>IP   : {analysis.data.binaryOctets.join(' . ')}</code>
                    <code style={{ color: 'var(--accent)' }}>Mask : {analysis.data.maskBinaryOctets.join(' . ')}</code>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="wb-card" style={{ padding: 22 }}>
            <div className="wb-meta-label">Pemotong blok VLSM otomatis (terbesar ke terkecil)</div>
            <h2 className="wb-heading-2" style={{ marginTop: 2 }}>Simulasi Alokasi VLSM Multi-Divisi</h2>

            <div className="grid grid-cols-1 md:grid-cols-[0.65fr_1.35fr] gap-4 mt-4 mb-4">
              <div>
                <label htmlFor="vlsm-base" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 5 }}>
                  Blok IP Induk
                </label>
                <input
                  id="vlsm-base"
                  className="wb-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  value={baseNet}
                  onChange={(e) => setBaseNet(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="vlsm-depts" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 5 }}>
                  Kebutuhan Divisi (format Nama:JumlahHost, pisahkan koma)
                </label>
                <input
                  id="vlsm-depts"
                  className="wb-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  value={deptText}
                  onChange={(e) => setDeptText(e.target.value)}
                />
              </div>
            </div>

            {!vlsmRes.ok ? (
              <div role="alert" style={{ padding: 12, borderRadius: 'var(--radius-chip)', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: 13.5 }}>
                {vlsmRes.error}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, fontFamily: 'var(--font-mono)' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-strong)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '8px 10px' }}>Divisi</th>
                      <th style={{ padding: '8px 10px' }}>Butuh</th>
                      <th style={{ padding: '8px 10px' }}>Blok CIDR</th>
                      <th style={{ padding: '8px 10px' }}>Range Host</th>
                      <th style={{ padding: '8px 10px' }}>Wildcard</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vlsmRes.allocations.map((a) => (
                      <tr key={a.name} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '9px 10px', fontFamily: 'var(--font-body)', fontWeight: 600 }}>{a.name}</td>
                        <td style={{ padding: '9px 10px' }}>{a.requestedHosts} (cap {a.usableHosts})</td>
                        <td style={{ padding: '9px 10px', color: 'var(--accent)', fontWeight: 600 }}>{a.cidr}</td>
                        <td style={{ padding: '9px 10px' }}>{a.firstHost} - {a.lastHost}</td>
                        <td style={{ padding: '9px 10px' }}>{a.wildcardMask}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  Sisa alamat belum terpakai di blok induk: {vlsmRes.remainingAddresses} alamat IP.
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="wb-card-featured" style={{ padding: 24 }}>
          <div className="wb-meta-label">Latihan kecepatan Zero-AI (&lt;30 detik / soal)</div>
          <h1 className="wb-heading-1" style={{ marginTop: 4 }}>VLSM &amp; Subnetting Speed Drill</h1>
          <p style={{ margin: '6px 0 18px', fontSize: 14, color: 'var(--text-secondary)' }}>
            Raih akurasi minimal 80% untuk membuka status selesai (+30 XP). Siapkan kertas coretan atau hitung langsung di kepala memakai magic number.
          </p>

          {questions.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {(['easy', 'medium', 'hard'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`wb-btn ${difficulty === lvl ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                    onClick={() => setDifficulty(lvl)}
                  >
                    {lvl === 'easy' ? 'Easy (Mask / Wildcard / Host)' : lvl === 'medium' ? 'Medium (Network & Broadcast)' : 'Hard (VLSM Prefix & /20-/23)'}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="wb-btn wb-btn-primary" onClick={() => startDrill(5)}>
                  Mulai 5 Soal
                </button>
                <button type="button" className="wb-btn wb-btn-secondary" onClick={() => startDrill(10)}>
                  Mulai 10 Soal
                </button>
              </div>
            </div>
          ) : finished ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                className="wb-panel-recessed"
                style={{ padding: 20, borderColor: correctCount / questions.length >= 0.8 ? 'var(--accent)' : 'var(--accent-secondary)' }}
              >
                <div className="wb-meta-label">Hasil Speed Drill</div>
                <h2 className="wb-heading-2" style={{ marginTop: 4 }}>
                  Skor: {correctCount} / {questions.length} ({Math.round((correctCount / questions.length) * 100)}%)
                </h2>
                <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-secondary)' }}>
                  {correctCount / questions.length >= 0.8
                    ? `Mantap! Lulus target akurasi >= 80%. ${xpEarned ? `(+${xpEarned} XP tercatat)` : ''}`
                    : 'Akurasi masih di bawah 80%. Ulangi lagi sampai refleks magic number di bawah 30 detik.'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="wb-btn wb-btn-primary" onClick={() => startDrill(questions.length)}>
                  Latihan Ronde Baru
                </button>
                <button type="button" className="wb-btn wb-btn-secondary" onClick={() => setQuestions([])}>
                  Ubah Level
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                <span>Soal {qIdx + 1} / {questions.length} (Benar: {correctCount})</span>
                <span style={{ color: secondsLeft <= 8 ? 'var(--danger)' : 'var(--accent-secondary)', fontWeight: 700 }}>
                  Target Waktu: {secondsLeft}s
                </span>
              </div>

              <div className="wb-panel-recessed" style={{ padding: 18 }}>
                <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{questions[qIdx].prompt}</p>
              </div>

              <form onSubmit={handleCheckAnswer} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <label htmlFor="speed-ans" className="wb-sr-only">Jawaban VLSM</label>
                <input
                  id="speed-ans"
                  className="wb-input"
                  style={{ flex: '1 1 240px', fontFamily: 'var(--font-mono)' }}
                  placeholder={questions[qIdx].placeholder}
                  value={answer}
                  disabled={feedback !== null}
                  onChange={(e) => setAnswer(e.target.value)}
                />
                {!feedback ? (
                  <button type="submit" className="wb-btn wb-btn-primary" disabled={!answer.trim()}>
                    Periksa Jawaban
                  </button>
                ) : (
                  <button type="button" className="wb-btn wb-btn-primary" onClick={() => void handleNextQuestion()}>
                    {qIdx + 1 >= questions.length ? 'Lihat Hasil Akhir' : 'Soal Berikutnya'}
                  </button>
                )}
              </form>

              {feedback && (
                <div
                  role="status"
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-btn)',
                    background: feedback.correct ? 'var(--accent-soft)' : 'var(--danger-soft)',
                    border: `1px solid ${feedback.correct ? 'var(--accent)' : 'var(--danger)'}`,
                    color: feedback.correct ? 'var(--accent)' : 'var(--danger)',
                    fontSize: 13.5,
                  }}
                >
                  <strong>{feedback.correct ? 'Benar!' : `Belum tepat (Jawaban benar: ${feedback.expected}).`}</strong>{' '}
                  <span style={{ color: 'var(--text-primary)' }}>{feedback.explanation}</span>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
