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
import { LiveTopologyWorkbench } from '../components/visualizers/LiveTopologyWorkbench';
import {
  CliPromptIcon,
  NetworkAvatar,
  RouterIcon,
  SubnetGridIcon,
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
  const { user, summary, error, track, setTrack, refreshSummary } = useApp();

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
    return pending.length >= 4
      ? pending.slice(0, 4)
      : [...pending, ...pool.filter((p) => p.done)].slice(0, 4);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* TITLE ROW & DATA-TERMINAL TRACK TABS */}
      <section aria-label="Ringkasan Akun dan Jalur Kompetisi" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NetworkAvatar
              motif={user?.avatarMotif || 'router'}
              name={user?.displayName || 'Tamu'}
              size={46}
            />
            <div>
              <div className="wb-meta-label">
                {user ? `@${user.username}` : 'Mode tamu (tersimpan lokal di browser)'}
              </div>
              <h1 className="wb-heading-1" style={{ marginTop: 1 }}>
                Halo, {user ? user.displayName : 'Peserta Tamu'}
              </h1>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <Link to={`/belajar/${nextModule.slug}`} className="wb-btn wb-btn-primary wb-btn-compact">
              Buka Modul Interaktif
            </Link>
            {user ? (
              <Link to="/profil" className="wb-btn wb-btn-secondary wb-btn-compact">
                Lihat Profil
              </Link>
            ) : (
              <Link to="/login" className="wb-btn wb-btn-secondary wb-btn-compact">
                Masuk untuk Sinkronisasi
              </Link>
            )}
          </div>
        </div>

        <div className="wb-tab-bar" role="group" aria-label="Pilih Jalur Kompetisi">
          <button
            type="button"
            className="wb-tab-btn"
            aria-pressed={track === 'penyisihan'}
            onClick={() => setTrack('penyisihan')}
          >
            Track 1: Penyisihan (Packet Tracer 9.0.1)
          </button>
          <button
            type="button"
            className="wb-tab-btn"
            aria-pressed={track === 'final'}
            onClick={() => setTrack('final')}
          >
            Track 2: Final (PNETLab Cisco IOL)
          </button>
        </div>

        {/* UNIFIED 1PX-DIVIDED KPI STRIP (NO ICON-IN-TILE CARDS) */}
        <div className="wb-kpi-strip wb-num">
          <div className="wb-kpi-cell">
            <div className="wb-meta-label">Streak harian (WIB)</div>
            <div style={{ marginTop: 4, fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>
              {summary.currentStreak} <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>hari</span>
            </div>
          </div>
          <div className="wb-kpi-cell">
            <div className="wb-meta-label">Total pengalaman</div>
            <div style={{ marginTop: 4, fontSize: 22, fontWeight: 600, color: 'var(--accent)' }}>
              {summary.totalXp} <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>XP</span>
            </div>
          </div>
          <div className="wb-kpi-cell">
            <div className="wb-meta-label">
              {track === 'penyisihan' ? 'Progres Fokus Penyisihan' : 'Progres Persiapan Final'}
            </div>
            <div style={{ marginTop: 4, fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>
              {activeDone} / {activeTotal} unit{' '}
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>({pct}%)</span>
            </div>
          </div>
          <div className="wb-kpi-cell">
            <div className="wb-meta-label">
              {track === 'penyisihan' ? 'Menuju Penyisihan (11 Jan 2027)' : 'Menuju Final TILC (31 Jan 2027)'}
            </div>
            <div style={{ marginTop: 4, fontSize: 22, fontWeight: 600, color: 'var(--accent-secondary)' }}>
              {track === 'penyisihan' ? countdown.penyisihanLabel : countdown.finalLabel}
            </div>
          </div>
        </div>
      </section>

      {/* SIGNATURE INTERACTIVE NETWORK LAB RIGHT ON THE FIRST SCREEN */}
      <LiveTopologyWorkbench />

      {/* FULL-WIDTH UNCLIPPED 52-WEEK CONTRIBUTION HEATMAP */}
      <section aria-label="Peta Aktivitas Belajar 52 Minggu" className="wb-card" style={{ padding: 16 }}>
        <ContributionHeatmap
          heatmap={summary.heatmap}
          activeDays={summary.activeDays}
          totalXp={summary.totalXp}
          todayWib={summary.todayWib}
        />
      </section>

      {/* NEXT MODULE + COMPETITION ROADMAP / SCHEDULE */}
      <section
        aria-label="Target Modul dan Jadwal NETCOMP 5.0"
        className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 items-start"
      >
        <div className="wb-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <div className="wb-meta-label">
                {track === 'penyisihan' ? 'Langkah berikutnya: Packet Tracer 9.0.1' : 'Langkah berikutnya: PNETLab Cisco IOL'}
              </div>
              <h2 className="wb-heading-2" style={{ marginTop: 2 }}>
                {nextModule.title}
              </h2>
            </div>
            <span className="wb-chip wb-diff-easy">{nextModule.code}</span>
          </div>

          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
            {nextModule.summary}
          </p>

          <div>
            <div
              className="wb-num"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12.5,
                color: 'var(--text-muted)',
                marginBottom: 6,
              }}
            >
              <span>Kelengkapan jalur aktif</span>
              <span>{activeDone} / {activeTotal} unit ({pct}%)</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres Jalur Belajar"
              style={{
                height: 6,
                borderRadius: 3,
                background: 'var(--bg-recessed)',
                overflow: 'hidden',
              }}
            >
              <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)', transition: 'width 200ms ease' }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to={`/belajar/${nextModule.slug}`} className="wb-btn wb-btn-secondary wb-btn-compact">
              Lanjut: {nextModule.code}
            </Link>
            <Link to="/latihan/vlsm" className="wb-btn wb-btn-secondary wb-btn-compact">
              Tes Speed Drill VLSM
            </Link>
            <Link to="/latihan/cli/cli-vlan-trunk-3560" className="wb-btn wb-btn-ghost wb-btn-compact">
              Latihan CLI Catalyst 3560
            </Link>
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>Peta 5 Tahap Penyisihan</span>
              <Link to="/belajar" style={{ fontSize: 12.5, color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
                Buka Kurikulum
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {stageRows.map((row) => {
                const rowPct = Math.round((row.done / Math.max(1, row.total)) * 100);
                return (
                  <Link
                    key={row.id}
                    to={row.to}
                    className="wb-card-interactive"
                    style={{
                      padding: '10px 12px',
                      textDecoration: 'none',
                      color: 'inherit',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <span style={{ fontSize: 13.5, fontWeight: 500 }}>{row.title}</span>
                    <div className="wb-num" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <div style={{ width: 64, height: 4, borderRadius: 2, background: 'var(--bg-recessed)', overflow: 'hidden' }}>
                        <div style={{ width: `${rowPct}%`, height: '100%', background: 'var(--accent)' }} />
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', minWidth: 36, textAlign: 'right' }}>
                        {row.done}/{row.total}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="wb-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div className="wb-meta-label">Linimasa Resmi NETCOMP 5.0 UGM</div>
            <h2 className="wb-heading-2" style={{ marginTop: 2 }}>
              Target Hari-H Kompetisi
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              {track === 'penyisihan'
                ? 'Babak Penyisihan 11 Jan 2027 (9 jam murni Cisco Packet Tracer >= 9.0.1 + PoC PDF, Zero-AI).'
                : 'Babak Final 31 Jan 2027 (225 menit PNETLab Cisco IOL + 15 menit Presentasi & Q&A Juri).'}
            </p>
          </div>

          <ul
            className="wb-num"
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              fontSize: 13,
            }}
          >
            {[
              { label: 'Technical Meeting', date: '03 Jan 2027', highlight: false },
              { label: 'Warm Up E-lok', date: '10 Jan 2027', highlight: false },
              { label: 'Babak Penyisihan (PT 9.0.1)', date: '11 Jan 2027', highlight: true },
              { label: 'Babak Final TILC (PNETLab)', date: '31 Jan 2027', highlight: false },
            ].map((m) => (
              <li
                key={m.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ color: m.highlight ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: m.highlight ? 600 : 400 }}>
                  {m.label}
                </span>
                <span style={{ color: m.highlight ? 'var(--accent)' : 'var(--text-muted)', fontWeight: m.highlight ? 600 : 400 }}>
                  {m.date}
                </span>
              </li>
            ))}
          </ul>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Link to="/study-cases" className="wb-btn wb-btn-secondary wb-btn-compact" style={{ justifyContent: 'space-between' }}>
              <span>Study Cases SC-01 s.d. SC-05</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Spoiler-locked</span>
            </Link>
            <Link to="/kamus" className="wb-btn wb-btn-secondary wb-btn-compact" style={{ justifyContent: 'space-between' }}>
              <span>Kamus Perangkat &amp; 5 Aturan Emas PT</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Cheat sheet</span>
            </Link>
          </div>
        </aside>
      </section>

      {/* RECOMMENDED NEXT DRILLS (4 INTERACTIVE CARDS) */}
      <section aria-label="Rekomendasi Latihan Berikutnya">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <h2 className="wb-heading-2">Rekomendasi Latihan Berikutnya</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Latihan Zero-AI harian untuk mengunci kecepatan VLSM, sintaks Cisco IOS, dan deteksi bug konfigurasi.
            </p>
          </div>
          <Link to="/latihan" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--accent)', textDecoration: 'none' }}>
            Lihat semua tantangan
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {recommendations.map((rec) => (
            <Link
              key={rec.id}
              to={rec.to}
              data-testid="recommended-card"
              className="wb-card-interactive"
              style={{
                padding: 16,
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span style={{ color: 'var(--text-muted)', marginTop: 2, flexShrink: 0 }}>
                  {rec.kind === 'cli' && <CliPromptIcon size={17} />}
                  {rec.kind === 'vlsm' && <SubnetGridIcon size={17} />}
                  {rec.kind === 'quiz' && <TroubleshootIcon size={17} />}
                  {rec.kind === 'module' && <RouterIcon size={17} />}
                </span>
                <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.38 }}>{rec.title}</div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className={`wb-chip wb-diff-${rec.difficulty}`}>
                  {rec.difficulty === 'easy' ? 'Easy' : rec.difficulty === 'medium' ? 'Medium' : 'Hard'}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {rec.topic}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
