import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { openDatabase } from './db.js';
import { attachUser } from './auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createProgressRouter } from './routes/progress.js';

export function resolveConfig(overrides = {}) {
  return {
    isProd: process.env.NODE_ENV === 'production',
    maxRegistrationsPerHour: Number(process.env.MAX_REGISTRATIONS_PER_HOUR || 10),
    maxRegistrationsPerIpPerHour: Number(process.env.MAX_REGISTRATIONS_PER_IP_PER_HOUR || 3),
    maxTotalUsers: Number(process.env.MAX_TOTAL_USERS || 200),
    maxLoginAttemptsPerWindow: Number(process.env.MAX_LOGIN_ATTEMPTS || 15),
    staticDir: path.resolve('client/dist'),
    ...overrides,
  };
}

export function createApp({ dbPath, config: configOverrides = {} } = {}) {
  const config = resolveConfig(configOverrides);
  const resolvedDbPath = dbPath || process.env.DB_PATH || path.resolve('server/data/zuranet.db');
  const db = openDatabase(resolvedDbPath);

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use(attachUser(db));

  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', db: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(db, config));
  app.use('/api/progress', createProgressRouter(db));

  if (config.staticDir && fs.existsSync(path.join(config.staticDir, 'index.html'))) {
    app.use(express.static(config.staticDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(config.staticDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[zuranet]', err);
    res.status(500).json({ error: 'Terjadi kesalahan internal server.' });
  });

  return { app, db, config };
}
