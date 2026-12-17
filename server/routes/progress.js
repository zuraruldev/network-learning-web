import express from 'express';
import { requireAuth } from '../auth.js';
import { getProgressSummary, recordProgress, syncGuestItems } from '../progress.js';

export function createProgressRouter(db) {
  const router = express.Router();

  router.use(requireAuth);

  router.get('/summary', (req, res) => {
    const summary = getProgressSummary(db, req.user.id);
    res.json(summary);
  });

  router.post('/record', (req, res) => {
    try {
      const result = recordProgress(db, req.user.id, req.body);
      const summary = getProgressSummary(db, req.user.id);
      res.json({ ...result, summary });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Gagal mencatat progres.' });
    }
  });

  router.post('/sync-guest', (req, res) => {
    const { items } = req.body || {};
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'Format data progres tamu tidak valid.' });
    }
    const syncedCount = syncGuestItems(db, req.user.id, items);
    const summary = getProgressSummary(db, req.user.id);
    return res.json({ syncedCount, summary });
  });

  return router;
}
