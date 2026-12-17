import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { TRACK1_MODULES, TRACK2_MODULES } from '../data/modules';
import type { CourseModule, TrackId } from '../data/types';
import {
  PacketIcon,
  RouterIcon,
  ShieldAclIcon,
  SubnetGridIcon,
  SwitchL2Icon,
  SwitchL3Icon,
  VpnTunnelIcon,
  WlcIcon,
} from '../components/NetworkIcons';

function ModuleIcon({ slug }: { slug: string }) {
  if (slug.includes('osi')) return <PacketIcon size={20} />;
  if (slug.includes('vlsm')) return <SubnetGridIcon size={20} />;
  if (slug.includes('vlan') || slug.includes('l2sec')) return <SwitchL2Icon size={20} />;
  if (slug.includes('stp') || slug.includes('hsrp')) return <SwitchL3Icon size={20} />;
  if (slug.includes('wireless')) return <WlcIcon size={20} />;
  if (slug.includes('acl')) return <ShieldAclIcon size={20} />;
  if (slug.includes('ipsec')) return <VpnTunnelIcon size={20} />;
  return <RouterIcon size={20} />;
}

export function LearnPage() {
  const { summary, track, setTrack } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const stageParam = searchParams.get('stage');
  const [activeStage, setActiveStage] = useState<string>(stageParam || 'all');

  const completedSlugs = useMemo(() => {
    const s = new Set<string>();
    for (const item of summary.items) {
      if (item.itemType === 'module' && item.status === 'completed') s.add(item.itemId);
    }
    return s;
  }, [summary.items]);

  const list = track === 'penyisihan' ? TRACK1_MODULES : TRACK2_MODULES;
  const filtered = useMemo(() => {
    if (track === 'final' || activeStage === 'all') return list;
    return list.filter((m) => String(m.stage) === activeStage);
  }, [list, track, activeStage]);

  const grouped = useMemo(() => {
    const map = new Map<string, CourseModule[]>();
    for (const mod of filtered) {
      const group = map.get(mod.stageLabel) || [];
      group.push(mod);
      map.set(mod.stageLabel, group);
    }
    return Array.from(map.entries());
  }, [filtered]);

  function switchTrack(next: TrackId) {
    setTrack(next);
    setActiveStage('all');
    setSearchParams({});
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wb-card" style={{ padding: 22 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 14,
          }}
        >
          <div>
            <div className="wb-kicker">KURIKULUM INTERAKTIF NETCOMP 5.0</div>
            <h1 className="wb-heading-1" style={{ marginTop: 4 }}>
              Belajar Jaringan dari Nol
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-secondary)', maxWidth: '62ch' }}>
              Setiap modul dirancang untuk pemula: analogi singkat, diagram interaktif yang bisa diklik, jebakan Packet Tracer 9.0.1, dan uji pemahaman cepat.
            </p>
          </div>

          <div role="group" aria-label="Pilih Track Kurikulum" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className={`wb-btn wb-btn-compact ${track === 'penyisihan' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
              onClick={() => switchTrack('penyisihan')}
            >
              Track 1: Penyisihan ({TRACK1_MODULES.length})
            </button>
            <button
              type="button"
              className={`wb-btn wb-btn-compact ${track === 'final' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
              onClick={() => switchTrack('final')}
            >
              Track 2: Final ({TRACK2_MODULES.length})
            </button>
          </div>
        </div>

        {track === 'penyisihan' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
            {[
              { id: 'all', label: 'Semua Tahap (16)' },
              { id: '1', label: 'Tahap 1: Fondasi & CCNA 1' },
              { id: '2', label: 'Tahap 2: CCNA 2 Switching/Routing' },
              { id: '3', label: 'Tahap 3: CCNA 3 Security/VPN' },
              { id: '5', label: 'Tahap 5: Hari-H & Tim' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                className={`wb-btn wb-btn-compact ${activeStage === s.id ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
                onClick={() => {
                  setActiveStage(s.id);
                  setSearchParams(s.id === 'all' ? {} : { stage: s.id });
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {grouped.map(([stageTitle, items]) => (
        <section key={stageTitle} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="wb-heading-2">{stageTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((mod) => {
              const done = completedSlugs.has(mod.slug);
              return (
                <Link
                  key={mod.slug}
                  to={`/belajar/${mod.slug}`}
                  data-testid="module-card"
                  className="wb-card"
                  style={{
                    padding: 18,
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                    borderColor: done ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 7,
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-subtle)',
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          <ModuleIcon slug={mod.slug} />
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                          {mod.code} / ~{mod.estimatedMinutes} menit
                        </span>
                      </div>
                      <span className={`wb-chip ${done ? 'wb-diff-easy' : `wb-diff-${mod.difficulty}`}`}>
                        {done ? 'Selesai' : mod.difficulty === 'easy' ? 'Easy' : mod.difficulty === 'medium' ? 'Medium' : 'Hard'}
                      </span>
                    </div>

                    <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>
                      {mod.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                      {mod.summary}
                    </p>
                  </div>

                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>
                    {done ? 'Ulangi Modul Interaktif' : 'Mulai Modul Interaktif'}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
