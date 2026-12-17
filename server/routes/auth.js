import express from 'express';
import {
  SESSION_COOKIE,
  VALID_MOTIFS,
  clearSessionCookie,
  createLoginLimiter,
  createSession,
  deleteSession,
  extractClientIp,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from '../auth.js';

const USERNAME_RE = /^[a-z0-9_-]{3,24}$/;
const ONE_HOUR_MS = 60 * 60 * 1000;

export function createAuthRouter(db, config) {
  const router = express.Router();
  const loginLimiter = createLoginLimiter(config.maxLoginAttemptsPerWindow, 15 * 60 * 1000);
  const isProd = config.isProd;

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/register', (req, res) => {
    const { username, password, displayName, avatarMotif, website } = req.body || {};

    if (typeof website === 'string' && website.trim().length > 0) {
      return res.status(400).json({ error: 'Permintaan pendaftaran ditolak.' });
    }

    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!USERNAME_RE.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username harus 3 sampai 24 karakter (huruf kecil, angka, underscore, atau tanda hubung).',
      });
    }

    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const cleanDisplay =
      typeof displayName === 'string' && displayName.trim().length > 0
        ? displayName.trim().slice(0, 40)
        : normalizedUsername;
    const motif = VALID_MOTIFS.has(avatarMotif) ? avatarMotif : 'router';

    const now = Date.now();
    const hourAgo = now - ONE_HOUR_MS;
    const ip = extractClientIp(req);

    const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
    if (totalUsers >= config.maxTotalUsers) {
      return res.status(429).json({
        error: 'Batas pendaftaran akun pada server ini sudah penuh.',
      });
    }

    const globalRecent = db
      .prepare('SELECT COUNT(*) AS c FROM users WHERE created_at >= ?')
      .get(hourAgo).c;
    if (globalRecent >= config.maxRegistrationsPerHour) {
      return res.status(429).json({
        error: 'Batas pendaftaran per jam sementara tercapai. Coba lagi nanti.',
      });
    }

    const ipRecent = db
      .prepare('SELECT COUNT(*) AS c FROM users WHERE created_ip = ? AND created_at >= ?')
      .get(ip, hourAgo).c;
    if (ipRecent >= config.maxRegistrationsPerIpPerHour) {
      return res.status(429).json({
        error: 'Batas pendaftaran dari alamat IP ini per jam sudah tercapai. Coba lagi nanti.',
      });
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(normalizedUsername);
    if (existing) {
      return res.status(409).json({ error: 'Username sudah digunakan.' });
    }

    const passwordHash = hashPassword(password);
    const inserted = db
      .prepare(
        `INSERT INTO users (username, display_name, avatar_motif, password_hash, created_ip, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(normalizedUsername, cleanDisplay, motif, passwordHash, ip, now);

    const userId = Number(inserted.lastInsertRowid);
    const { rawToken } = createSession(db, userId, now);
    setSessionCookie(res, rawToken, isProd);

    return res.status(201).json({
      user: {
        id: userId,
        username: normalizedUsername,
        displayName: cleanDisplay,
        avatarMotif: motif,
        createdAt: now,
      },
    });
  });

  router.post('/login', (req, res) => {
    const ip = extractClientIp(req);
    if (!loginLimiter.check(ip)) {
      return res.status(429).json({
        error: 'Terlalu banyak percobaan login. Tunggu 15 menit lalu coba lagi.',
      });
    }

    const { username, password } = req.body || {};
    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!normalizedUsername || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username dan password wajib diisi.' });
    }

    const row = db
      .prepare(
        'SELECT id, username, display_name, avatar_motif, password_hash, created_at FROM users WHERE username = ?'
      )
      .get(normalizedUsername);

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Username atau password salah.' });
    }

    const { rawToken } = createSession(db, row.id);
    setSessionCookie(res, rawToken, isProd);

    return res.json({
      user: {
        id: row.id,
        username: row.username,
        displayName: row.display_name,
        avatarMotif: row.avatar_motif,
        createdAt: row.created_at,
      },
    });
  });

  router.post('/logout', (req, res) => {
    deleteSession(db, req.cookies?.[SESSION_COOKIE]);
    clearSessionCookie(res, isProd);
    res.json({ ok: true });
  });

  router.patch('/profile', requireAuth, (req, res) => {
    const { displayName, avatarMotif, currentPassword, newPassword } = req.body || {};
    const userRow = db
      .prepare('SELECT id, username, display_name, avatar_motif, password_hash, created_at FROM users WHERE id = ?')
      .get(req.user.id);

    if (!userRow) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }

    let nextDisplay = userRow.display_name;
    let nextMotif = userRow.avatar_motif;
    let nextPasswordHash = userRow.password_hash;

    if (typeof displayName === 'string' && displayName.trim().length > 0) {
      nextDisplay = displayName.trim().slice(0, 40);
    }

    if (typeof avatarMotif === 'string') {
      if (!VALID_MOTIFS.has(avatarMotif)) {
        return res.status(400).json({ error: 'Motif avatar tidak valid.' });
      }
      nextMotif = avatarMotif;
    }

    if (typeof newPassword === 'string' && newPassword.length > 0) {
      if (newPassword.length < 6 || newPassword.length > 128) {
        return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      }
      if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, userRow.password_hash)) {
        return res.status(400).json({ error: 'Password saat ini tidak cocok.' });
      }
      nextPasswordHash = hashPassword(newPassword);
    }

    db.prepare(
      'UPDATE users SET display_name = ?, avatar_motif = ?, password_hash = ? WHERE id = ?'
    ).run(nextDisplay, nextMotif, nextPasswordHash, userRow.id);

    return res.json({
      user: {
        id: userRow.id,
        username: userRow.username,
        displayName: nextDisplay,
        avatarMotif: nextMotif,
        createdAt: userRow.created_at,
      },
    });
  });

  return router;
}
