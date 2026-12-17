import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MODULES } from '../data/modules';
import { useApp } from '../context/AppContext';
import { analyzeCidr } from '../engines/vlsm';
import { PacketWalkVisualizer } from '../components/visualizers/PacketWalkVisualizer';
import { TopologyStepperVisualizer } from '../components/visualizers/TopologyStepperVisualizer';
import { AclNatVisualizer } from '../components/visualizers/AclNatVisualizer';
import { InteractiveFlashcards } from '../components/visualizers/InteractiveFlashcards';
import { ModuleMicroQuiz } from '../components/ModuleMicroQuiz';
import { StatePanel } from '../components/StatePanel';

function InlineVlsmExplorer({ preset }: { preset: string }) {
  const [cidr, setCidr] = useState(preset);
  const res = useMemo(() => analyzeCidr(cidr), [cidr]);

  return (
    <div className="wb-card" style={{ padding: 20 }}>
      <div className="wb-kicker">EKSPLORER INTERAKTIF MAGIC NUMBER &amp; BINER</div>
      <h2 className="wb-heading-2" style={{ marginTop: 4 }}>Bedah Subnet IPv4 Secara Langsung</h2>
      <p style={{ margin: '4px 0 14px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
        Ubah IP atau prefix di bawah ini untuk melihat Network, Broadcast, Wildcard Mask, dan Magic Number seketika.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end', marginBottom: 14 }}>
        <div style={{ flex: '1 1 220px' }}>
          <label htmlFor="inline-cidr" style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
            Masukkan IP/Prefix CIDR
          </label>
          <input
            id="inline-cidr"
            className="wb-input"
            style={{ fontFamily: 'var(--font-mono)' }}
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
          />
        </div>
        {['10.10.10.75/26', '172.16.20.40/27', '172.16.255.5/30'].map((ex) => (
          <button
            key={ex}
            type="button"
            className="wb-btn wb-btn-secondary"
            style={{ minHeight: 44, padding: '6px 10px', fontSize: 12.5, fontFamily: 'var(--font-mono)' }}
            onClick={() => setCidr(ex)}
          >
            {ex}
          </button>
        ))}
      </div>

      {!res.ok ? (
        <div role="alert" style={{ padding: 12, borderRadius: 'var(--radius-chip)', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: 13.5 }}>
          {res.error}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: 'Network Address', val: `${res.data.networkAddress}/${res.data.prefix}` },
            { label: 'Broadcast Address', val: res.data.broadcastAddress },
            { label: 'Range Host Valid', val: `${res.data.firstHost} s.d. ${res.data.lastHost}` },
            { label: 'Subnet Mask', val: res.data.subnetMask },
            { label: 'Wildcard (OSPF/ACL)', val: res.data.wildcardMask },
            { label: 'Magic Number / Usable', val: `${res.data.magicNumber} (${res.data.usableHosts} host)` },
          ].map((c) => (
            <div key={c.label} className="wb-panel-recessed" style={{ padding: '10px 12px' }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{c.label}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, marginTop: 2 }}>{c.val}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ModuleViewPage() {
  const { slug } = useParams();
  const { summary, recordActivity } = useApp();

  const modIndex = MODULES.findIndex((m) => m.slug === slug);
  const mod = modIndex >= 0 ? MODULES[modIndex] : null;

  if (!mod) {
    return (
      <StatePanel
        kind="empty"
        title="Modul tidak ditemukan"
        message="Slug modul tidak ada di kurikulum ZuraNet. Pilih modul dari halaman Belajar."
        action={
          <Link to="/belajar" className="wb-btn wb-btn-primary">
            Kembali ke Daftar Modul
          </Link>
        }
      />
    );
  }

  const sameTrack = MODULES.filter((m) => m.track === mod.track);
  const pos = sameTrack.findIndex((m) => m.slug === mod.slug);
  const prevMod = pos > 0 ? sameTrack[pos - 1] : null;
  const nextMod = pos >= 0 && pos < sameTrack.length - 1 ? sameTrack[pos + 1] : null;

  const alreadyCompleted = summary.items.some(
    (i) => i.itemType === 'module' && i.itemId === mod.slug && i.status === 'completed'
  );

  const relatedLink =
    mod.relatedDrillId === 'vlsm'
      ? { to: '/latihan/vlsm', label: 'Lanjut ke VLSM Speed Arena' }
      : mod.relatedDrillId?.startsWith('cli-')
      ? { to: `/latihan/cli/${mod.relatedDrillId}`, label: 'Latih CLI Modul Ini Sekarang' }
      : mod.relatedDrillId
      ? { to: `/latihan/quiz/${mod.relatedDrillId}`, label: 'Uji Pemahaman di Quiz Arena' }
      : null;

  return (
    <article style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Link to="/belajar" style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
          Kembali ke Kurikulum
        </Link>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'var(--text-muted)' }}>
          {mod.stageLabel} / {mod.code}
        </span>
      </div>

      {/* HEADER & BEGINNER ANALOGY */}
      <section className="wb-card-featured" style={{ padding: 'clamp(18px, 2.5vw, 26px)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="wb-kicker">{mod.code} / ~{mod.estimatedMinutes} MENIT</span>
          <span className={`wb-chip ${alreadyCompleted ? 'wb-diff-easy' : `wb-diff-${mod.difficulty}`}`}>
            {alreadyCompleted ? 'Selesai' : mod.difficulty}
          </span>
        </div>

        <h1 className="wb-heading-1">{mod.title}</h1>
        <p style={{ margin: '10px 0 0', fontSize: 14.5, color: 'var(--text-secondary)', maxWidth: '68ch' }}>
          {mod.summary}
        </p>

        <div
          style={{
            marginTop: 18,
            padding: '14px 16px',
            borderRadius: 'var(--radius-btn)',
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent)',
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 700, color: 'var(--accent)', marginBottom: 4 }}>
            ANALOGI PEMULA
          </div>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)' }}>{mod.analogy}</p>
        </div>
      </section>

      {/* INTERACTIVE VISUALIZER */}
      {mod.visualizer.type === 'packet-walk' && <PacketWalkVisualizer />}
      {mod.visualizer.type === 'vlsm-explorer' && (
        <InlineVlsmExplorer preset={mod.visualizer.presetCidr} />
      )}
      {mod.visualizer.type === 'acl-nat' && <AclNatVisualizer mode={mod.visualizer.mode} />}
      {mod.visualizer.type === 'topology-stepper' && (
        <TopologyStepperVisualizer
          title={mod.visualizer.title}
          subtitle={mod.visualizer.subtitle}
          nodes={mod.visualizer.nodes}
          steps={mod.visualizer.steps}
          failoverToggle={mod.visualizer.failoverToggle}
        />
      )}
      {mod.visualizer.type === 'flashcards' && (
        <InteractiveFlashcards
          title={mod.visualizer.title}
          subtitle={mod.visualizer.subtitle}
          cards={mod.visualizer.cards}
        />
      )}

      {/* KEY TAKEAWAYS & PACKET TRACER 9.0.1 TRAPS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="wb-card" style={{ padding: 20 }}>
          <h2 className="wb-heading-2" style={{ marginBottom: 12 }}>Poin Kunci Wajib Ingat</h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--text-secondary)' }}>
            {mod.keyTakeaways.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </section>

        <section
          className="wb-card"
          style={{
            padding: 20,
            borderColor: 'var(--accent-secondary)',
          }}
        >
          <div className="wb-kicker" style={{ color: 'var(--accent-secondary)', marginBottom: 4 }}>
            PERHATIAN KHUSUS KOMPETISI
          </div>
          <h2 className="wb-heading-2" style={{ marginBottom: 12 }}>
            {mod.track === 'penyisihan' ? 'Jebakan Packet Tracer 9.0.1' : 'Catatan Babak Final PNETLab'}
          </h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--text-secondary)' }}>
            {mod.ptTraps.map((trap, idx) => (
              <li key={idx}>{trap}</li>
            ))}
          </ul>
        </section>
      </div>

      {mod.commandSpotlight && (
        <section className="wb-card" style={{ padding: 20 }}>
          <div className="wb-kicker" style={{ marginBottom: 6 }}>{mod.commandSpotlight.label}</div>
          <pre
            className="wb-panel-recessed"
            style={{ margin: 0, padding: 14, overflowX: 'auto', fontSize: 13, color: 'var(--text-primary)' }}
          >
            {mod.commandSpotlight.lines.join('\n')}
          </pre>
        </section>
      )}

      {/* MICRO-QUIZ COMPLETION GATE */}
      <ModuleMicroQuiz
        key={mod.slug}
        questions={mod.microQuiz}
        alreadyCompleted={alreadyCompleted}
        onComplete={async (score) => {
          await recordActivity({
            itemType: 'module',
            itemId: mod.slug,
            status: 'completed',
            score,
          });
        }}
      />

      {/* FOOTER NAVIGATION */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          paddingTop: 6,
        }}
      >
        <div>
          {prevMod && (
            <Link to={`/belajar/${prevMod.slug}`} className="wb-btn wb-btn-secondary">
              Sebelumnya: {prevMod.code}
            </Link>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {relatedLink && (
            <Link to={relatedLink.to} className="wb-btn wb-btn-secondary">
              {relatedLink.label}
            </Link>
          )}
          {nextMod && (
            <Link to={`/belajar/${nextMod.slug}`} className="wb-btn wb-btn-primary">
              Lanjut: {nextMod.code}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
