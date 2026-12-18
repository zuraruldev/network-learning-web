import React from 'react';

export function StatePanel({
  kind,
  title,
  message,
  action,
}: {
  kind: 'loading' | 'empty' | 'error';
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  const borderColor =
    kind === 'error'
      ? 'var(--danger)'
      : kind === 'loading'
      ? 'var(--accent-secondary)'
      : 'var(--border-strong)';

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className="wb-card"
      style={{
        padding: 24,
        borderColor,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        alignItems: 'flex-start',
      }}
    >
      <span
        className="wb-meta-label"
        style={{ color: kind === 'error' ? 'var(--danger)' : 'var(--accent-secondary)' }}
      >
        {kind === 'loading' ? 'MEMUAT DATA' : kind === 'error' ? 'TERJADI KENDALA' : 'BELUM ADA DATA'}
      </span>
      <h2 className="wb-heading-2">{title}</h2>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, maxWidth: '58ch' }}>
        {message}
      </p>
      {action && <div style={{ marginTop: 4 }}>{action}</div>}
    </div>
  );
}
