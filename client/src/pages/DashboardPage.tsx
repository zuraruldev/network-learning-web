import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  FINAL_TOTAL,
  PENYISIHAN_TOTAL,
  TRACK1_MODULES,
  TRACK2_MODULES,
} from '../data/modules';
import { CLI_DRILLS } from '../data/cliDrills';
import { QUIZ_CHALLENGES } from '../data/quizzes';
import { STUDY_CASES } from '../data/studyCases';
import { getNetcompCountdown } from '../lib/countdown';
import { ContributionHeatmap } from '../components/ContributionHeatmap';
import {
  CliPromptIcon,
  NetworkAvatar,
  RouterIcon,
  SubnetGridIcon,
  SwitchL3Icon,
  TroubleshootIcon,
} from '../components/NetworkIcons';
import { StatePanel } from '../components/StatePanel';

interface RecommendationCard {
  id: string;
  title: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  kind: 'cli' | 'vlsm' | 'quiz' | 'module';
  to: string;
  done: boolean;
}

export function DashboardPage() {
  const { user, summary, loading, error, track, setTrack, refreshSummary } = useApp();

  const completedSet = useMemo(() => {
    const s = new Set<string>();
    for (const item of summary.items) {
      if (item.status === 'completed') s.add(`${item.itemType}:${item.itemId}`);
    }
    return s;
  }, [summary.items]);

  const penyisihanDone = useMemo(() => {
    const modDone = TRACK1_MODULES.filter((m) => completedSet.has(`module:${m.slug}`)).length;
    const scDone = STUDY_CASES.filter(
      (sc) => sc.track === 'penyisihan' && completedSet.has(`study_case:${sc.id}`)
    ).length;
    return modDone + scDone;
  }, [completedSet]);

  const finalDone = useMemo(() => {
    const modDone = TRACK2_MODULES.filter((m) => completedSet.has(`module:${m.slug}`)).length;
    const scDone = STUDY_CASES.filter(
      (sc) => sc.track === 'final' && completedSet.has(`study_case:${sc.id}`)
    ).length;
    return modDone + scDone;
  }, [completedSet]);

  const nextModule = useMemo(() => {
    const list = track === 'penyisihan' ? TRACK1_MODULES : TRACK2_MODULES;
    return list.find((m) => !completedSet.has(`module:${m.slug}`)) || list[0];
  }, [track, completedSet]);

  const recommendations = useMemo<RecommendationCard[]>(() => {
    const pool: RecommendationCard[] = [
      {
        id: 'vlsm-speed',
        title: 'Speed Drill VLSM & Magic Number (<30d)',
        topic: 'CCNA 1 / Subnetting',
        difficulty: 'easy',
        kind: 'vlsm',
        to: '/latihan/vlsm',
        done: completedSet.has('vlsm:vlsm-speed-drill'),
      },
      ...CLI_DRILLS.map((d) => ({
        id: d.id,
        title: d.title.replace(/^\d+\.\s*/, ''),
        topic: `${d.topic} / CLI Trainer`,
        difficulty: d.difficulty,
        kind: 'cli' as const,
        to: `/latihan/cli/${d.id}`,
        done: completedSet.has(`cli:${d.id}`),
      })),
      ...QUIZ_CHALLENGES.map((q) => ({
        id: q.id,
        title: q.title.replace(/^\d+\.\s*/, ''),
        topic: `${q.topic} / ${q.mode === 'fault-hunt' ? 'Fault Hunt' : 'Quiz'}`,
        difficulty: q.difficulty,
        kind: 'quiz' as const,
        to: `/latihan/quiz/${q.id}`,
        done: completedSet.has(`quiz:${q.id}`),
      })),
    ];

    const pending = pool.filter((p) => !p.done);
    const chosen = pending.length >= 4 ? pending.slice(0, 4) : [...pending, ...pool.filter((p) => p.done)].slice(0, 4);
    return chosen;
  }, [completedSet]);

  const stageRows = useMemo(() => {
    const countStage = (stage: 1 | 2 | 3 | 5) => {
      const mods = TRACK1_MODULES.filter((m) => m.stage === stage);
      const done = mods.filter((m) => completedSet.has(`module:${m.slug}`)).length;
      return { done, total: mods.length };
    };
    const scPenyisihan = STUDY_CASES.filter((s) => s.track === 'penyisihan');
    const scDone = scPenyisihan.filter((s) => completedSet.has(`study_case:${s.id}`)).length;

    return [
      { id: 's1', title: 'Tahap 1: Aturan Lomba & Fondasi CCNA 1', to: '/belajar?stage=1', ...countStage(1) },
      { id: 's2', title: 'Tahap 2: Switching, HA, Routing & Wireless CCNA 2', to: '/belajar?stage=2', ...countStage(2) },
      { id: 's3', title: 'Tahap 3: Security, WAN, VPN, QoS & PT API CCNA 3', to: '/belajar?stage=3', ...countStage(3) },
      { id: 's4', title: 'Tahap 4: Study Cases Packet Tracer (SC-01 sampai SC-04)', to: '/study-cases', done: scDone, total: scPenyisihan.length },
      { id: 's5', title: 'Tahap 5: Troubleshooting L1-L7, PoC PDF & Tim 2 Orang', to: '/belajar?stage=5', ...countStage(5) },
    ];
  }, [completedSet]);

  const countdown = getNetcompCountdown(summary.todayWib);
  const activeDone = track === 'penyisihan' ? penyisihanDone : finalDone;
  const activeTotal = track === 'penyisihan' ? PENYISIHAN_TOTAL : FINAL_TOTAL;
  const pct = Math.round((activeDone / activeTotal) * 100);

  if (loading) {
    return (
      <StatePanel
        kind="loading"
        title="Memuat Workbench ZuraNet"
        message="Menyiapkan progres belajar dan peta aktivitas harian Anda."
      />
    );
  }

  if (error) {
    return (
      <StatePanel
        kind="error"
        title="Gagal memuat data progres"
        message={error}
        action={
          <button type="button" className="wb-btn wb-btn-primary" onClick={() => void refreshSummary()}>
            Muat Ulang
          </button>
        }
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* TOP BAND: PROFILE SUMMARY + 52-WEEK CONTRIBUTION HEATMAP */}
      <section
        aria-label="Ringkasan Profil dan Aktivitas Belajar"
        className="wb-card-featured"
        style={{ padding: 'clamp(16px, 2.5vw, 24px)' }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(250px,0.95fr)_minmax(0,1.65fr)] gap-6 items-start">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <NetworkAvatar
                motif={user?.avatarMotif || 'router'}
                name={user?.displayName || 'Tamu'}
                size={56}
              />
              <div>
                <div className="wb-kicker">
                  {user ? `@${user.username}` : 'MODE TAMU (LOKAL)'}
                </div>
                <h1 className="wb-heading-1" style={{ fontSize: 'clamp(20px, 2.4vw, 26px)' }}>
                  Halo, {user ? user.displayName : 'Peserta Tamu'}
                </h1>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 14,
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
              }}
            >
              <div>
                <span style={{ color: 'var(--accent-secondary)', fontWeight: 700, fontSize: 16 }}>
                  {summary.currentStreak}
                </span>{' '}
                <span style={{ color: 'var(--text-secondary)' }}>hari streak</span>
              </div>
              <div>
                <span style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 16 }}>
                  {summary.totalXp}
                </span>{' '}
                <span style={{ color: 'var(--text-secondary)' }}>XP</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 16 }}>
                  {activeDone} / {activeTotal} unit
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {user ? (
                <Link to="/profil" className="wb-btn wb-btn-secondary">
                  Lihat Profil
                </Link>
              ) : (
                <Link to="/login" className="wb-btn wb-btn-primary">
                  Masuk untuk Sinkronisasi
                </Link>
              )}
              <Link to={`/belajar/${nextModule.slug}`} className="wb-btn wb-btn-secondary">
                Lanjut: {nextModule.code}
              </Link>
            </div>

            {!user && (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
                Progres sementara tersimpan di browser ini. Masuk atau buat akun agar aktivitas dan heatmap tersinkron antar perangkat.
              </p>
            )}
          </div>

          <ContributionHeatmap
            heatmap={summary.heatmap}
            activeDays={summary.activeDays}
            totalXp={summary.totalXp}
            todayWib={summary.todayWib}
          />
        </div>
      </section>

      {/* SECOND BAND: COMPETITION COUNTDOWN & ACTIVE TRACK FOCUS */}
      <section
        aria-label="Target Kompetisi dan Jalur Belajar"
        className="grid grid-cols-1 md:grid-cols-[1.45fr_1fr] gap-5"
      >
        <div className="wb-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div className="wb-kicker">
                {track === 'penyisihan' ? 'FOKUS PENYISIHAN (PACKET TRACER 9.0.1)' : 'TRACK 2: FINAL (PNETLAB CISCO IOL)'}
              </div>
              <h2 className="wb-heading-2" style={{ marginTop: 4 }}>
                {nextModule.title}
              </h2>
            </div>

            <div role="group" aria-label="Pilih Jalur Kompetisi" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                type="button"
                className={`wb-btn wb-btn-compact ${track === 'penyisihan' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => setTrack('penyisihan')}
              >
                Track 1: Penyisihan
              </button>
              <button
                type="button"
                className={`wb-btn wb-btn-compact ${track === 'final' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => setTrack('final')}
              >
                Track 2: Final
              </button>
            </div>
          </div>

          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
            {nextModule.summary}
          </p>

          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--text-secondary)',
                marginBottom: 6,
              }}
            >
              <span>
                {track === 'penyisihan' ? 'Progres Fokus Penyisihan' : 'Progres Persiapan Final'}
              </span>
              <span>
                {activeDone} / {activeTotal} unit ({pct}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres Jalur Belajar"
              style={{
                height: 8,
                borderRadius: 4,
                background: 'var(--bg-recessed)',
                border: '1px solid var(--border-subtle)',
                overflow: 'hidden',
              }}
            >
              <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)' }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to={`/belajar/${nextModule.slug}`} className="wb-btn wb-btn-primary">
              Buka Modul Interaktif
            </Link>
            <Link to="/latihan/vlsm" className="wb-btn wb-btn-secondary">
              Tes Speed Drill VLSM
            </Link>
          </div>
        </div>

        <aside className="wb-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div className="wb-kicker">HITUNG MUNDUR NETCOMP 5.0 UGM</div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 32,
                fontWeight: 700,
                color: 'var(--accent-secondary)',
                marginTop: 6,
                lineHeight: 1.1,
              }}
            >
              {track === 'penyisihan' ? countdown.penyisihanLabel : countdown.finalLabel}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              {track === 'penyisihan'
                ? 'Menuju Babak Penyisihan 11 Jan 2027 (9 jam Packet Tracer 9.0.1 + PoC PDF).'
                : 'Menuju Babak Final 31 Jan 2027 (225 menit PNETLab Cisco IOL + Presentasi 15 menit).'}
            </p>
          </div>

          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: '12px 0 0',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: 13,
            }}
          >
            <li style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Technical Meeting</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>03 Jan 2027</span>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Warm Up E-lok</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>10 Jan 2027</span>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Babak Penyisihan</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>11 Jan 2027</span>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Babak Final TILC</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>31 Jan 2027</span>
            </li>
          </ul>
        </aside>
      </section>

      {/* THIRD BAND: RECOMMENDED NEXT DRILLS (DEVOPSLABS WORKFLOW, WORKBENCH IDENTITY) */}
      <section aria-label="Rekomendasi Latihan Berikutnya">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <h2 className="wb-heading-2">Rekomendasi Latihan Berikutnya</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Latihan Zero-AI harian untuk mengunci kecepatan VLSM, sintaks Cisco IOS, dan deteksi bug konfigurasi.
            </p>
          </div>
          <Link
            to="/latihan"
            style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}
          >
            Lihat semua tantangan
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recommendations.map((rec) => (
            <Link
              key={rec.id}
              to={rec.to}
              data-testid="recommended-card"
              className="wb-card"
              style={{
                padding: 18,
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
                borderColor: rec.done ? 'var(--accent)' : 'var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    background: 'var(--bg-recessed)',
                    border: '1px solid var(--border-subtle)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {rec.kind === 'cli' && <CliPromptIcon size={20} />}
                  {rec.kind === 'vlsm' && <SubnetGridIcon size={20} />}
                  {rec.kind === 'quiz' && <TroubleshootIcon size={20} />}
                  {rec.kind === 'module' && <RouterIcon size={20} />}
                </div>
                <div style={{ fontWeight: 600, fontSize: 14.5, lineHeight: 1.35 }}>
                  {rec.title}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className={`wb-chip wb-diff-${rec.difficulty}`}>
                  {rec.difficulty === 'easy' ? 'Easy' : rec.difficulty === 'medium' ? 'Medium' : 'Hard'}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {rec.topic}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FOURTH BAND: ROADMAP BY STAGE */}
      <section aria-label="Peta Tahap Kurikulum" className="wb-card" style={{ padding: 20 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SwitchL3Icon size={22} />
            <h2 className="wb-heading-2">
              {track === 'penyisihan' ? 'Peta Tahap Penyisihan (Tahap 1 sampai 5)' : 'Peta Persiapan Babak Final (5 Unit)'}
            </h2>
          </div>
          <Link to="/belajar" style={{ color: 'var(--accent)', fontSize: 13.5, fontWeight: 600, textDecoration: 'none' }}>
            Buka Kurikulum Penuh
          </Link>
        </div>

        {track === 'penyisihan' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {stageRows.map((row) => {
              const rowPct = Math.round((row.done / Math.max(1, row.total)) * 100);
              return (
                <Link
                  key={row.id}
                  to={row.to}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    gap: '6px 14px',
                    alignItems: 'center',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-btn)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    textDecoration: 'none',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{row.title}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: row.done === row.total ? 'var(--accent)' : 'var(--text-secondary)' }}>
                    {row.done} / {row.total} selesai
                  </span>
                  <div
                    style={{
                      gridColumn: '1 / -1',
                      height: 6,
                      borderRadius: 3,
                      background: 'var(--bg-recessed)',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ width: `${rowPct}%`, height: '100%', background: 'var(--accent)' }} />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {TRACK2_MODULES.map((mod) => {
              const done = completedSet.has(`module:${mod.slug}`);
              return (
                <Link
                  key={mod.slug}
                  to={`/belajar/${mod.slug}`}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-btn)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    textDecoration: 'none',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 14 }}>
                    {mod.code}: {mod.title}
                  </span>
                  <span className={`wb-chip ${done ? 'wb-diff-easy' : 'wb-diff-medium'}`}>
                    {done ? 'Selesai' : 'Track Final'}
                  </span>
                </Link>
              );
            })}
            <Link
              to="/study-cases?track=final"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderRadius: 'var(--radius-btn)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                textDecoration: 'none',
                color: 'var(--text-primary)',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: 14 }}>
                SC-05: Simulasi Final 225 Menit PNETLab 16-Fault Gauntlet
              </span>
              <span className={`wb-chip ${completedSet.has('study_case:sc-05') ? 'wb-diff-easy' : 'wb-diff-hard'}`}>
                {completedSet.has('study_case:sc-05') ? 'Selesai' : 'Hard'}
              </span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
