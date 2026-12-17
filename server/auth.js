import crypto from 'node:crypto';

export const SESSION_COOKIE = 'zuranet_session';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const VALID_MOTIFS = new Set(['router', 'switch', 'packet', 'shield']);

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function createSession(db, userId, now = Date.now()) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(rawToken);
  const expiresAt = now + SESSION_TTL_MS;
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, expiresAt, now);
  return { rawToken, expiresAt };
}

export function readSessionUser(db, rawToken, now = Date.now()) {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const tokenHash = sha256(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_motif, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!row) return null;
  if (row.expires_at <= now) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarMotif: row.avatar_motif,
    createdAt: row.created_at,
  };
}

export function deleteSession(db, rawToken) {
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(rawToken));
}

export function extractClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  // Rely on Express's trust-proxy-aware req.ip (rightmost trusted proxy hop)
  // rather than client-spoofable leftmost X-Forwarded-For entries.
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function setSessionCookie(res, rawToken, isProd) {
  res.cookie(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isProd),
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res, isProd) {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isProd),
    path: '/',
  });
}

export function attachUser(db) {
  return (req, _res, next) => {
    const rawToken = req.cookies?.[SESSION_COOKIE];
    req.user = readSessionUser(db, rawToken);
    next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
  }
  return next();
}

export function createLoginLimiter(maxAttempts = 15, windowMs = 15 * 60 * 1000) {
  const buckets = new Map();
  return {
    check(ip, now = Date.now()) {
      const list = (buckets.get(ip) || []).filter((ts) => ts > now - windowMs);
      buckets.set(ip, list);
      if (list.length >= maxAttempts) return false;
      list.push(now);
      return true;
    },
  };
}
