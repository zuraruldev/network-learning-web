import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';

const tempDirs = [];

function makeTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zuranet-auth-'));
  tempDirs.push(dir);
  return path.join(dir, 'test.db');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('Auth & Anti-Bot API', () => {
  it('health_returns_ok', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', db: 'ok' });
    } finally {
      db.close();
    }
  });

  it('register_login_me_profile_logout_flow', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const agent = request.agent(app);

      const reg = await agent.post('/api/auth/register').send({
        username: 'Zzura',
        password: 'netcomp27',
        displayName: 'Zzura',
        avatarMotif: 'router',
      });
      expect(reg.status).toBe(201);
      expect(reg.body.user.username).toBe('zzura');
      expect(reg.body.user.password_hash).toBeUndefined();
      expect(reg.headers['set-cookie']?.some((c) => c.includes('HttpOnly'))).toBe(true);

      const me1 = await agent.get('/api/auth/me');
      expect(me1.status).toBe(200);
      expect(me1.body.user.displayName).toBe('Zzura');
      expect(me1.body.user.avatarMotif).toBe('router');

      const upd = await agent.patch('/api/auth/profile').send({
        displayName: 'Zura NetOps',
        avatarMotif: 'switch',
      });
      expect(upd.status).toBe(200);
      expect(upd.body.user.displayName).toBe('Zura NetOps');
      expect(upd.body.user.avatarMotif).toBe('switch');

      const out = await agent.post('/api/auth/logout');
      expect(out.status).toBe(200);

      const me2 = await agent.get('/api/auth/me');
      expect(me2.status).toBe(200);
      expect(me2.body.user).toBeNull();

      const badLogin = await agent.post('/api/auth/login').send({
        username: 'zzura',
        password: 'wrongpassword',
      });
      expect(badLogin.status).toBe(401);

      const okLogin = await agent.post('/api/auth/login').send({
        username: 'zzura',
        password: 'netcomp27',
      });
      expect(okLogin.status).toBe(200);
      expect(okLogin.body.user.displayName).toBe('Zura NetOps');
    } finally {
      db.close();
    }
  });

  it('rejects_honeypot_submission', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const res = await request(app).post('/api/auth/register').send({
        username: 'botuser',
        password: 'botpassword',
        displayName: 'Bot',
        website: 'http://spam.test',
      });
      expect(res.status).toBe(400);
      const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
      expect(count).toBe(0);
    } finally {
      db.close();
    }
  });

  it('enforces_global_hourly_cap_across_app_restart', async () => {
    const dbPath = makeTempDb();
    const first = createApp({
      dbPath,
      config: { maxRegistrationsPerHour: 2, maxRegistrationsPerIpPerHour: 10 },
    });
    try {
      const r1 = await request(first.app)
        .post('/api/auth/register')
        .set('X-Forwarded-For', '198.51.100.1')
        .send({ username: 'user_one', password: 'password123', displayName: 'One' });
      expect(r1.status).toBe(201);

      const r2 = await request(first.app)
        .post('/api/auth/register')
        .set('X-Forwarded-For', '198.51.100.2')
        .send({ username: 'user_two', password: 'password123', displayName: 'Two' });
      expect(r2.status).toBe(201);
    } finally {
      first.db.close();
    }

    const restarted = createApp({
      dbPath,
      config: { maxRegistrationsPerHour: 2, maxRegistrationsPerIpPerHour: 10 },
    });
    try {
      const r3 = await request(restarted.app)
        .post('/api/auth/register')
        .set('X-Forwarded-For', '198.51.100.3')
        .send({ username: 'user_three', password: 'password123', displayName: 'Three' });
      expect(r3.status).toBe(429);
      expect(r3.body.error).toMatch(/batas pendaftaran/i);
    } finally {
      restarted.db.close();
    }
  });

  it('enforces_per_ip_hourly_cap_and_total_user_cap', async () => {
    const { app, db } = createApp({
      dbPath: makeTempDb(),
      config: {
        maxRegistrationsPerHour: 10,
        maxRegistrationsPerIpPerHour: 1,
        maxTotalUsers: 2,
      },
    });
    try {
      const r1 = await request(app)
        .post('/api/auth/register')
        .set('CF-Connecting-IP', '203.0.113.10')
        .send({ username: 'alpha_1', password: 'password123', displayName: 'Alpha' });
      expect(r1.status).toBe(201);

      const sameIp = await request(app)
        .post('/api/auth/register')
        .set('CF-Connecting-IP', '203.0.113.10')
        .send({ username: 'alpha_2', password: 'password123', displayName: 'Alpha 2' });
      expect(sameIp.status).toBe(429);

      const r2 = await request(app)
        .post('/api/auth/register')
        .set('CF-Connecting-IP', '203.0.113.11')
        .send({ username: 'beta_1', password: 'password123', displayName: 'Beta' });
      expect(r2.status).toBe(201);

      const overTotal = await request(app)
        .post('/api/auth/register')
        .set('CF-Connecting-IP', '203.0.113.12')
        .send({ username: 'gamma_1', password: 'password123', displayName: 'Gamma' });
      expect(overTotal.status).toBe(429);
    } finally {
      db.close();
    }
  });

  it('uses_rightmost_proxy_ip_ignoring_client_spoofed_xff_prefix', async () => {
    const { app, db } = createApp({
      dbPath: makeTempDb(),
      config: { maxRegistrationsPerHour: 10, maxRegistrationsPerIpPerHour: 1 },
    });
    try {
      const r1 = await request(app)
        .post('/api/auth/register')
        .set('X-Forwarded-For', '1.1.1.1, 198.51.100.77')
        .send({ username: 'xff_one', password: 'password123', displayName: 'One' });
      expect(r1.status).toBe(201);

      const spoofed = await request(app)
        .post('/api/auth/register')
        .set('X-Forwarded-For', '2.2.2.2, 198.51.100.77')
        .send({ username: 'xff_two', password: 'password123', displayName: 'Two' });
      expect(spoofed.status).toBe(429);
    } finally {
      db.close();
    }
  });
});
