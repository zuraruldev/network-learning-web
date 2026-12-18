import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { AvatarMotif } from '../lib/api';
import { ApiError } from '../lib/api';
import { MODULES } from '../data/modules';
import { CLI_DRILLS } from '../data/cliDrills';
import { QUIZ_CHALLENGES } from '../data/quizzes';
import { STUDY_CASES } from '../data/studyCases';
import { ContributionHeatmap } from '../components/ContributionHeatmap';
import { NetworkAvatar } from '../components/NetworkIcons';
import { StatePanel } from '../components/StatePanel';

const MOTIFS: Array<{ id: AvatarMotif; label: string }> = [
  { id: 'router', label: 'Router' },
  { id: 'switch', label: 'Core Switch' },
  { id: 'packet', label: 'Packet Frame' },
  { id: 'shield', label: 'ACL Shield' },
];

export function ProfilePage() {
  const { user, loading, summary, updateProfile, logout } = useApp();
  const navigate = useNavigate();

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftMotif, setDraftMotif] = useState<AvatarMotif | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraftName(null);
    setDraftMotif(null);
  }, [user?.id]);

  const displayName = draftName ?? user?.displayName ?? '';
  const avatarMotif: AvatarMotif = draftMotif ?? user?.avatarMotif ?? 'router';

  const completedSet = useMemo(() => {
    const s = new Set<string>();
    for (const item of summary.items) {
      if (item.status === 'completed') s.add(`${item.itemType}:${item.itemId}`);
    }
    return s;
  }, [summary.items]);

  const masteryGroups = useMemo(() => {
    const modCount = (topic: string) => {
      const list = MODULES.filter((m) => m.topic === topic);
      return { done: list.filter((m) => completedSet.has(`module:${m.slug}`)).length, total: list.length };
    };
    const cliDone = CLI_DRILLS.filter((d) => completedSet.has(`cli:${d.id}`)).length;
    const quizDone = QUIZ_CHALLENGES.filter((q) => completedSet.has(`quiz:${q.id}`)).length;
    const scDone = STUDY_CASES.filter((s) => completedSet.has(`study_case:${s.id}`)).length;
    return [
      { label: 'CCNA 1 Foundations', ...modCount('CCNA 1') },
      { label: 'CCNA 2 Switching, Routing & Wireless', ...modCount('CCNA 2') },
      { label: 'CCNA 3 Security, WAN, VPN & API', ...modCount('CCNA 3') },
      { label: 'Cisco IOS CLI Trainer', done: cliDone, total: CLI_DRILLS.length },
      { label: 'Quiz & Fault Hunt', done: quizDone, total: QUIZ_CHALLENGES.length },
      { label: 'Study Cases (SC-01 sampai SC-05)', done: scDone, total: STUDY_CASES.length },
    ];
  }, [completedSet]);

  if (loading) {
    return (
      <StatePanel
        kind="loading"
        title="Memuat profil pribadi..."
        message="Mengambil data akun, riwayat XP, dan heatmap aktivitas kamu."
      />
    );
  }

  if (!user) {
    return (
      <StatePanel
        kind="empty"
        title="Profil Pribadi Memerlukan Akun"
        message="Masuk atau daftar akun ZuraNet untuk menyimpan profil pribadi, riwayat XP, dan grafik aktivitas antar perangkat."
        action={
          <Link to="/login" className="wb-btn wb-btn-primary">
            Masuk / Daftar Akun
          </Link>
        }
      />
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim() || user?.displayName,
        avatarMotif,
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      });
      setDraftName(null);
      setDraftMotif(null);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ kind: 'ok', text: 'Profil berhasil diperbarui.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof ApiError ? err.message : 'Gagal memperbarui profil.',
      });
    } finally {
      setSaving(false);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify({ user, summary }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zuranet-backup-${user?.username || 'user'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wb-card-featured" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <NetworkAvatar motif={user.avatarMotif} name={user.displayName} size={60} />
            <div>
              <div className="wb-meta-label">Profil pribadi (@{user.username})</div>
              <h1 className="wb-heading-1">{user.displayName}</h1>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                Streak saat ini: {summary.currentStreak} hari / Rekor: {summary.longestStreak} hari / Total: {summary.totalXp} XP
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="wb-btn wb-btn-secondary" onClick={handleExportJson}>
              Ekspor Backup JSON
            </button>
            <button type="button" className="wb-btn wb-btn-secondary" onClick={() => void handleLogout()}>
              Keluar
            </button>
          </div>
        </div>

        <ContributionHeatmap
          heatmap={summary.heatmap}
          activeDays={summary.activeDays}
          totalXp={summary.totalXp}
          todayWib={summary.todayWib}
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="wb-card" style={{ padding: 22 }}>
          <h2 className="wb-heading-2" style={{ marginBottom: 14 }}>
            Penguasaan per Kategori
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {masteryGroups.map((g) => {
              const p = Math.round((g.done / Math.max(1, g.total)) * 100);
              return (
                <div key={g.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 5 }}>
                    <span>{g.label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                      {g.done} / {g.total} ({p}%)
                    </span>
                  </div>
                  <div style={{ height: 7, borderRadius: 4, background: 'var(--bg-recessed)', overflow: 'hidden' }}>
                    <div style={{ width: `${p}%`, height: '100%', background: 'var(--accent)' }} />
                  </div>
                </div>
              );
            })}
          </div>

          <h3 style={{ fontSize: 15, fontWeight: 700, margin: '22px 0 10px' }}>Aktivitas Terbaru</h3>
          {summary.recentActivities.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
              Belum ada aktivitas tercatat. Mulai dari Modul 01 atau VLSM Speed Drill.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {summary.recentActivities.slice(0, 8).map((act, idx) => (
                <li
                  key={`${act.createdAt}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-chip)',
                    background: 'var(--bg-elevated)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12.5,
                  }}
                >
                  <span>
                    {act.date} / {act.itemType}: {act.itemId}
                  </span>
                  <span style={{ color: 'var(--accent)', fontWeight: 600 }}>+{act.xpEarned} XP</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="wb-card" style={{ padding: 22 }}>
          <h2 className="wb-heading-2" style={{ marginBottom: 14 }}>
            Pengaturan Profil &amp; Keamanan
          </h2>

          {feedback && (
            <div
              role={feedback.kind === 'err' ? 'alert' : 'status'}
              style={{
                marginBottom: 14,
                padding: '10px 12px',
                borderRadius: 'var(--radius-btn)',
                background: feedback.kind === 'ok' ? 'var(--accent-soft)' : 'var(--danger-soft)',
                border: `1px solid ${feedback.kind === 'ok' ? 'var(--accent)' : 'var(--danger)'}`,
                color: feedback.kind === 'ok' ? 'var(--accent)' : 'var(--danger)',
                fontSize: 13.5,
              }}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label htmlFor="prof-name" style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                Nama Tampilan
              </label>
              <input
                id="prof-name"
                className="wb-input"
                value={displayName}
                onChange={(e) => setDraftName(e.target.value)}
              />
            </div>

            <div>
              <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
                Lencana Avatar
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setDraftMotif(m.id)}
                    aria-pressed={avatarMotif === m.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: 8,
                      borderRadius: 'var(--radius-btn)',
                      border: `1.5px solid ${avatarMotif === m.id ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      background: avatarMotif === m.id ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <NetworkAvatar motif={m.id} name={displayName || user.displayName} size={32} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
              <label htmlFor="prof-cur-pw" style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                Password Saat Ini (isi hanya jika ingin mengganti password)
              </label>
              <input
                id="prof-cur-pw"
                type="password"
                className="wb-input"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="prof-new-pw" style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                Password Baru
              </label>
              <input
                id="prof-new-pw"
                type="password"
                className="wb-input"
                autoComplete="new-password"
                placeholder="Minimal 6 karakter"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <button type="submit" disabled={saving} className="wb-btn wb-btn-primary">
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
