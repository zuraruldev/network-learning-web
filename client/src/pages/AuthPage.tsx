import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { AvatarMotif } from '../lib/api';
import { ApiError } from '../lib/api';
import { NetworkAvatar } from '../components/NetworkIcons';

const MOTIFS: Array<{ id: AvatarMotif; label: string }> = [
  { id: 'router', label: 'Router' },
  { id: 'switch', label: 'Core Switch' },
  { id: 'packet', label: 'Packet Frame' },
  { id: 'shield', label: 'ACL Shield' },
];

export function AuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const { login, register } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [avatarMotif, setAvatarMotif] = useState<AvatarMotif>('router');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim().toLowerCase();
    if (!/^[a-z0-9_-]{3,24}$/.test(cleanUser)) {
      setErrorMsg('Username harus 3 sampai 24 karakter (huruf kecil, angka, _, atau -).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      if (tab === 'login') {
        await login(cleanUser, password);
      } else {
        await register({
          username: cleanUser,
          password,
          displayName: displayName.trim() || cleanUser,
          avatarMotif,
          website,
        });
      }
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal menghubungi server. Coba lagi beberapa saat.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 480, marginInline: 'auto', paddingBlock: 12 }}>
      <div className="wb-card-featured" style={{ padding: 'clamp(20px, 3vw, 28px)' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }} role="tablist" aria-label="Pilih Masuk atau Daftar">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`wb-btn ${tab === 'login' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
            }}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            className={`wb-btn ${tab === 'register' ? 'wb-btn-primary' : 'wb-btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
            }}
          >
            Daftar Akun
          </button>
        </div>

        <h1 className="wb-heading-1" style={{ fontSize: 22, marginBottom: 6 }}>
          {tab === 'login' ? 'Masuk ke ZuraNet' : 'Buat Akun Belajar ZuraNet'}
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {tab === 'login'
            ? 'Progres belajar, streak harian WIB, dan grafik kontribusi Anda tersinkron di semua perangkat.'
            : 'Gratis untuk peserta latihan jaringan. Progres tamu di browser ini akan otomatis digabung setelah mendaftar.'}
        </p>

        {errorMsg && (
          <div
            role="alert"
            style={{
              marginBottom: 16,
              padding: '10px 12px',
              borderRadius: 'var(--radius-btn)',
              background: 'var(--danger-soft)',
              border: '1px solid var(--danger)',
              color: 'var(--danger)',
              fontSize: 13.5,
              fontWeight: 500,
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
          {/* Hidden anti-bot honeypot */}
          <div className="wb-honeypot" aria-hidden="true">
            <label htmlFor="auth-website">Website</label>
            <input
              id="auth-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="auth-username" style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              className="wb-input"
              autoComplete="username"
              placeholder="contoh: zzura"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          {tab === 'register' && (
            <div>
              <label htmlFor="auth-display" style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
                Nama Tampilan
              </label>
              <input
                id="auth-display"
                type="text"
                className="wb-input"
                autoComplete="name"
                placeholder="contoh: Zzura"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="wb-input"
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {tab === 'register' && (
            <div>
              <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
                Pilih Lencana Avatar Jaringan
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                {MOTIFS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAvatarMotif(m.id)}
                    aria-pressed={avatarMotif === m.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: 10,
                      borderRadius: 'var(--radius-btn)',
                      border: `1.5px solid ${avatarMotif === m.id ? 'var(--accent)' : 'var(--border-subtle)'}`,
                      background: avatarMotif === m.id ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    <NetworkAvatar motif={m.id} name={displayName || username || 'Z'} size={36} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button type="submit" disabled={submitting} className="wb-btn wb-btn-primary" style={{ marginTop: 4 }}>
            {submitting
              ? 'Memproses...'
              : tab === 'login'
              ? 'Masuk ke Workbench'
              : 'Buat Akun ZuraNet'}
          </button>
        </form>
      </div>
    </div>
  );
}
