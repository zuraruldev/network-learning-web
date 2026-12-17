import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { toWibDateString, computeStreakAndHeatmap } from '../progress.js';

const tempDirs = [];

function makeTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zuranet-prog-'));
  tempDirs.push(dir);
  return path.join(dir, 'test.db');
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('Progress, WIB Streak & Heatmap API', () => {
  it('wib_midnight_rollover_counts_two_consecutive_days', () => {
    const d1 = toWibDateString(new Date('2026-12-17T16:55:00Z'));
    const d2 = toWibDateString(new Date('2026-12-17T17:05:00Z'));
    expect(d1).toBe('2026-12-17');
    expect(d2).toBe('2026-12-18');

    const stats = computeStreakAndHeatmap(
      [
        { activity_date: d1, xp_earned: 40 },
        { activity_date: d2, xp_earned: 50 },
      ],
      '2026-12-18'
    );
    expect(stats.currentStreak).toBe(2);
    expect(stats.longestStreak).toBe(2);
    expect(stats.activeDays).toBe(2);
    expect(stats.totalXp).toBe(90);
    expect(stats.heatmap['2026-12-17']).toEqual({ count: 1, xp: 40 });
    expect(stats.heatmap['2026-12-18']).toEqual({ count: 1, xp: 50 });
  });

  it('broken_streak_resets_current_but_keeps_longest', () => {
    const stats = computeStreakAndHeatmap(
      [
        { activity_date: '2026-12-10', xp_earned: 50 },
        { activity_date: '2026-12-11', xp_earned: 40 },
        { activity_date: '2026-12-12', xp_earned: 30 },
        { activity_date: '2026-12-15', xp_earned: 30 },
      ],
      '2026-12-17'
    );
    expect(stats.currentStreak).toBe(0);
    expect(stats.longestStreak).toBe(3);
    expect(stats.activeDays).toBe(4);
  });

  it('record_awards_full_xp_once_and_practice_xp_on_repeat', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send({
        username: 'learner1',
        password: 'password123',
        displayName: 'Learner 1',
      });

      const first = await agent.post('/api/progress/record').send({
        itemType: 'cli',
        itemId: 'cli-vlan-trunk',
        status: 'completed',
        score: 100,
      });
      expect(first.status).toBe(200);
      expect(first.body.xpEarned).toBe(40);

      const repeat = await agent.post('/api/progress/record').send({
        itemType: 'cli',
        itemId: 'cli-vlan-trunk',
        status: 'completed',
        score: 95,
      });
      expect(repeat.status).toBe(200);
      expect(repeat.body.xpEarned).toBe(10);

      const summary = await agent.get('/api/progress/summary');
      expect(summary.status).toBe(200);
      expect(summary.body.totalXp).toBe(50);
      expect(summary.body.currentStreak).toBe(1);
      const item = summary.body.items.find((i) => i.itemId === 'cli-vlan-trunk');
      expect(item.status).toBe('completed');
      expect(item.bestScore).toBe(100);
      expect(item.attempts).toBe(2);
      const todayKey = toWibDateString(new Date());
      expect(summary.body.heatmap[todayKey].count).toBe(2);
    } finally {
      db.close();
    }
  });

  it('sync_guest_never_downgrades_server_progress', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send({
        username: 'learner2',
        password: 'password123',
        displayName: 'Learner 2',
      });

      await agent.post('/api/progress/record').send({
        itemType: 'module',
        itemId: 'ccna1-osi-packet',
        status: 'completed',
        score: 100,
      });

      const sync = await agent.post('/api/progress/sync-guest').send({
        items: [
          {
            itemType: 'module',
            itemId: 'ccna1-osi-packet',
            status: 'in_progress',
            bestScore: 50,
            attempts: 1,
          },
          {
            itemType: 'quiz',
            itemId: 'quiz-osi-1',
            status: 'completed',
            bestScore: 90,
            attempts: 1,
          },
        ],
      });
      expect(sync.status).toBe(200);

      const summary = await agent.get('/api/progress/summary');
      const mod = summary.body.items.find((i) => i.itemId === 'ccna1-osi-packet');
      const quiz = summary.body.items.find((i) => i.itemId === 'quiz-osi-1');
      expect(mod.status).toBe('completed');
      expect(mod.bestScore).toBe(100);
      expect(quiz.status).toBe('completed');
      expect(quiz.bestScore).toBe(90);
    } finally {
      db.close();
    }
  });

  it('summary_is_private_per_user', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const agentA = request.agent(app);
      await agentA.post('/api/auth/register').send({
        username: 'user_a',
        password: 'password123',
        displayName: 'User A',
      });
      await agentA.post('/api/progress/record').send({
        itemType: 'module',
        itemId: 'ccna1-osi-packet',
        status: 'completed',
        score: 100,
      });

      const agentB = request.agent(app);
      await agentB.post('/api/auth/register').send({
        username: 'user_b',
        password: 'password123',
        displayName: 'User B',
      });
      const resB = await agentB.get('/api/progress/summary');
      expect(resB.status).toBe(200);
      expect(resB.body.items).toEqual([]);
      expect(resB.body.totalXp).toBe(0);
      expect(resB.body.users).toBeUndefined();
    } finally {
      db.close();
    }
  });

  it('merges_study_case_checked_tasks_awards_task_xp_and_blocks_failed_vlsm_xp', async () => {
    const { app, db } = createApp({ dbPath: makeTempDb() });
    try {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send({
        username: 'sc_learner',
        password: 'password123',
        displayName: 'SC Learner',
      });

      // Checking task 1 of SC-01 (in_progress) must award 15 XP and light up heatmap
      const r1 = await agent.post('/api/progress/record').send({
        itemType: 'study_case',
        itemId: 'sc-01',
        status: 'in_progress',
        score: 20,
        metadata: { checked: { 'sc1-t1': true } },
      });
      expect(r1.status).toBe(200);
      expect(r1.body.xpEarned).toBe(15);

      // Syncing guest task 2 must UNION with server task 1, never wiping task 1
      const sync = await agent.post('/api/progress/sync-guest').send({
        items: [
          {
            itemType: 'study_case',
            itemId: 'sc-01',
            status: 'in_progress',
            bestScore: 20,
            attempts: 1,
            metadata: { checked: { 'sc1-t2': true } },
          },
          {
            itemType: 'vlsm',
            itemId: 'vlsm-speed-drill',
            status: 'completed',
            bestScore: 40,
            attempts: 1,
          },
        ],
      });
      expect(sync.status).toBe(200);
      const scItem = sync.body.summary.items.find((i) => i.itemId === 'sc-01');
      expect(scItem.metadata.checked['sc1-t1']).toBe(true);
      expect(scItem.metadata.checked['sc1-t2']).toBe(true);

      // VLSM guest sync with score 40 must NOT be marked completed
      const vlsmItem = sync.body.summary.items.find((i) => i.itemId === 'vlsm-speed-drill');
      expect(vlsmItem.status).toBe('in_progress');

      // Direct failed VLSM POST (score 40 with status completed) must award 0 XP
      const badVlsm = await agent.post('/api/progress/record').send({
        itemType: 'vlsm',
        itemId: 'vlsm-speed-drill',
        status: 'completed',
        score: 40,
      });
      expect(badVlsm.status).toBe(200);
      expect(badVlsm.body.xpEarned).toBe(0);
    } finally {
      db.close();
    }
  });
});
