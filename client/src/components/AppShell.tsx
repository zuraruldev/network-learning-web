import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ZuraNetLogo } from './NetworkIcons';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/belajar', label: 'Belajar', end: false },
  { to: '/latihan', label: 'Latihan', end: false },
  { to: '/study-cases', label: 'Study Cases', end: false },
  { to: '/kamus', label: 'Kamus & CLI', end: false },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, summary, mode, toggleMode } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main-content" className="wb-sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 wb-btn wb-btn-primary">
        Lompat ke konten utama
      </a>

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="wb-container"
          style={{
            minHeight: 62,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                textDecoration: 'none',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: '-0.02em',
              }}
            >
              <ZuraNetLogo size={28} />
              <span>ZuraNet</span>
            </Link>

            <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  style={({ isActive }) => ({
                    display: 'inline-flex',
                    alignItems: 'center',
                    minHeight: 40,
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-btn)',
                    textDecoration: 'none',
                    fontSize: 14,
                    fontWeight: isActive ? 600 : 500,
                    background: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              className="hidden sm:flex items-center gap-3"
              style={{
                padding: '5px 10px',
                borderRadius: 'var(--radius-chip)',
                background: 'var(--bg-recessed)',
                border: '1px solid var(--border-subtle)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
              }}
            >
              <span style={{ color: 'var(--accent-secondary)', fontWeight: 600 }}>
                {summary.currentStreak}d streak
              </span>
              <span style={{ color: 'var(--border-strong)' }}>/</span>
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                {summary.totalXp} XP
              </span>
            </div>

            <button
              type="button"
              onClick={toggleMode}
              className="wb-btn wb-btn-secondary wb-btn-compact"
              aria-label={mode === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            >
              {mode === 'dark' ? 'Light' : 'Dark'}
            </button>

            {user ? (
              <Link
                to="/profil"
                className="wb-btn wb-btn-secondary wb-btn-compact hidden md:inline-flex"
              >
                {user.displayName}
              </Link>
            ) : (
              <Link
                to="/login"
                className="wb-btn wb-btn-primary wb-btn-compact hidden md:inline-flex"
              >
                Masuk
              </Link>
            )}

            <button
              type="button"
              className="wb-btn wb-btn-secondary md:hidden"
              style={{ minHeight: 44, padding: '8px 12px', fontSize: 13 }}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? 'Tutup' : 'Menu'}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Navigasi Mobile"
            className="md:hidden"
            style={{
              background: 'var(--bg-surface)',
              borderTop: '1px solid var(--border-subtle)',
              padding: '12px 16px 16px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: 44,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-btn)',
                    textDecoration: 'none',
                    fontSize: 15,
                    fontWeight: isActive ? 600 : 500,
                    background: isActive ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                    color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}

              <div style={{ height: 1, background: 'var(--border-subtle)', marginBlock: 6 }} />

              {user ? (
                <Link to="/profil" className="wb-btn wb-btn-secondary" style={{ width: '100%' }}>
                  Profil: {user.displayName} ({summary.totalXp} XP)
                </Link>
              ) : (
                <Link to="/login" className="wb-btn wb-btn-primary" style={{ width: '100%' }}>
                  Masuk / Daftar Akun
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="wb-container" style={{ flex: 1, paddingBlock: 'clamp(20px, 3vw, 32px)' }}>
        {children}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
          marginTop: 40,
        }}
      >
        <div
          className="wb-container"
          style={{
            paddingBlock: 20,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 13,
            color: 'var(--text-muted)',
          }}
        >
          <span>ZuraNet Workbench: Persiapan NETCOMP 5.0 UGM (Packet Tracer 9.0.1 &amp; PNETLab)</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            <Link to="/belajar" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Kurikulum</Link>
            <Link to="/latihan" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Arena Latihan</Link>
            <Link to="/kamus" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Kamus Pemula</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
