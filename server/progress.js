export const VALID_ITEM_TYPES = new Set(['module', 'cli', 'quiz', 'vlsm', 'study_case']);
export const FIRST_XP = {
  module: 50,
  cli: 40,
  quiz: 30,
  vlsm: 30,
  study_case: 15,
};
export const REPEAT_PRACTICE_XP = 10;

const wibFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toWibDateString(date = new Date()) {
  return wibFormatter.format(date);
}

function shiftIsoDate(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function computeStreakAndHeatmap(logs, todayWib = toWibDateString()) {
  const heatmap = {};
  let totalXp = 0;

  for (const row of logs) {
    const dateKey = row.activity_date;
    const xp = Number(row.xp_earned) || 0;
    totalXp += xp;
    if (!heatmap[dateKey]) {
      heatmap[dateKey] = { count: 0, xp: 0 };
    }
    heatmap[dateKey].count += 1;
    heatmap[dateKey].xp += xp;
  }

  const uniqueDates = Object.keys(heatmap).sort();
  const activeDays = uniqueDates.length;

  let longestStreak = 0;
  let running = 0;
  let prev = null;
  for (const d of uniqueDates) {
    if (prev && shiftIsoDate(prev, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prev = d;
  }

  let currentStreak = 0;
  const yesterdayWib = shiftIsoDate(todayWib, -1);
  let cursor = heatmap[todayWib] ? todayWib : heatmap[yesterdayWib] ? yesterdayWib : null;
  while (cursor && heatmap[cursor]) {
    currentStreak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  return { totalXp, currentStreak, longestStreak, activeDays, heatmap };
}

function extractTrueKeys(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.keys(obj).filter((k) => Boolean(obj[k]));
}

export function recordProgress(db, userId, payload, now = new Date()) {
  const { itemType, itemId, status = 'completed', score = 0, metadata = {} } = payload || {};
  if (!VALID_ITEM_TYPES.has(itemType)) {
    throw new Error('Jenis item progres tidak valid.');
  }
  const cleanId = typeof itemId === 'string' ? itemId.trim().slice(0, 80) : '';
  if (!cleanId) {
    throw new Error('ID item progres wajib diisi.');
  }

  const numericScore = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const requestedStatus = status === 'completed' ? 'completed' : 'in_progress';
  const effectiveCompleted =
    requestedStatus === 'completed' && (itemType !== 'vlsm' || numericScore >= 80);
  const nowMs = now.getTime();
  const incomingMeta = metadata && typeof metadata === 'object' ? metadata : {};

  const existing = db
    .prepare('SELECT status, best_score, attempts, metadata_json FROM user_progress WHERE user_id = ? AND item_type = ? AND item_id = ?')
    .get(userId, itemType, cleanId);

  const existingMeta = existing ? safeParseJson(existing.metadata_json) : {};
  const wasCompleted = existing?.status === 'completed';
  const nextStatus = wasCompleted || effectiveCompleted ? 'completed' : 'in_progress';
  const nextBestScore = Math.max(existing?.best_score || 0, numericScore);
  const nextAttempts = (existing?.attempts || 0) + 1;

  let finalMeta = incomingMeta;
  let xpEarned = 0;

  if (itemType === 'study_case' && incomingMeta.checked && typeof incomingMeta.checked === 'object') {
    const prevChecked =
      existingMeta.checked && typeof existingMeta.checked === 'object' ? existingMeta.checked : {};
    const mergedChecked = { ...prevChecked, ...incomingMeta.checked };
    const prevAwarded = Array.isArray(existingMeta.awardedTaskIds)
      ? existingMeta.awardedTaskIds.map(String)
      : extractTrueKeys(prevChecked);
    const awardedSet = new Set(prevAwarded);
    const newlyChecked = extractTrueKeys(mergedChecked).filter((k) => !awardedSet.has(k));
    for (const k of newlyChecked) awardedSet.add(k);

    if (newlyChecked.length > 0) {
      xpEarned = (FIRST_XP.study_case || 15) * newlyChecked.length;
    } else if (!wasCompleted && effectiveCompleted) {
      xpEarned = FIRST_XP.study_case || 15;
    }
    finalMeta = {
      ...existingMeta,
      ...incomingMeta,
      checked: mergedChecked,
      awardedTaskIds: Array.from(awardedSet),
    };
  } else if (!wasCompleted && effectiveCompleted) {
    xpEarned = FIRST_XP[itemType] || 20;
  } else if (effectiveCompleted) {
    xpEarned = REPEAT_PRACTICE_XP;
  }

  const metaJson = JSON.stringify(finalMeta);

  if (existing) {
    db.prepare(
      `UPDATE user_progress
       SET status = ?, best_score = ?, attempts = ?, metadata_json = ?, updated_at = ?
       WHERE user_id = ? AND item_type = ? AND item_id = ?`
    ).run(nextStatus, nextBestScore, nextAttempts, metaJson, nowMs, userId, itemType, cleanId);
  } else {
    db.prepare(
      `INSERT INTO user_progress (user_id, item_type, item_id, status, best_score, attempts, metadata_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(userId, itemType, cleanId, nextStatus, nextBestScore, 1, metaJson, nowMs);
  }

  const activityDate = toWibDateString(now);
  if (xpEarned > 0 || effectiveCompleted) {
    db.prepare(
      `INSERT INTO activity_logs (user_id, activity_date, item_type, item_id, xp_earned, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(userId, activityDate, itemType, cleanId, xpEarned, nowMs);
  }

  return {
    itemType,
    itemId: cleanId,
    status: nextStatus,
    bestScore: nextBestScore,
    attempts: nextAttempts,
    xpEarned,
    activityDate,
  };
}

export function syncGuestItems(db, userId, items = [], now = new Date()) {
  if (!Array.isArray(items)) return 0;
  const bounded = items.slice(0, 100);
  const nowMs = now.getTime();
  const activityDate = toWibDateString(now);
  let synced = 0;

  db.exec('BEGIN');
  try {
    for (const raw of bounded) {
      if (!raw || !VALID_ITEM_TYPES.has(raw.itemType)) continue;
      const cleanId = typeof raw.itemId === 'string' ? raw.itemId.trim().slice(0, 80) : '';
      if (!cleanId) continue;

      const guestScore = Math.max(0, Math.min(100, Math.round(Number(raw.bestScore ?? raw.score) || 0)));
      const guestCompleted =
        raw.status === 'completed' && (raw.itemType !== 'vlsm' || guestScore >= 80);
      const guestAttempts = Math.max(1, Math.round(Number(raw.attempts) || 1));
      const guestMeta = raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {};

      const existing = db
        .prepare('SELECT status, best_score, attempts, metadata_json FROM user_progress WHERE user_id = ? AND item_type = ? AND item_id = ?')
        .get(userId, raw.itemType, cleanId);

      if (existing) {
        const existingMeta = safeParseJson(existing.metadata_json);
        const mergedStatus = existing.status === 'completed' || guestCompleted ? 'completed' : 'in_progress';
        const mergedScore = Math.max(existing.best_score, guestScore);
        const mergedAttempts = Math.max(existing.attempts, guestAttempts);
        const newlyCompleted = existing.status !== 'completed' && guestCompleted;

        let mergedMetaObj = existing.status === 'completed' ? existingMeta : guestMeta;
        let syncXp = 0;

        if (raw.itemType === 'study_case') {
          const prevChecked =
            existingMeta.checked && typeof existingMeta.checked === 'object' ? existingMeta.checked : {};
          const guestChecked =
            guestMeta.checked && typeof guestMeta.checked === 'object' ? guestMeta.checked : {};
          const unionChecked = { ...prevChecked };
          for (const [k, v] of Object.entries(guestChecked)) {
            if (v) unionChecked[k] = true;
            else if (!(k in unionChecked)) unionChecked[k] = false;
          }
          const prevAwarded = Array.isArray(existingMeta.awardedTaskIds)
            ? existingMeta.awardedTaskIds.map(String)
            : extractTrueKeys(prevChecked);
          const awardedSet = new Set(prevAwarded);
          const newlyChecked = extractTrueKeys(unionChecked).filter((k) => !awardedSet.has(k));
          for (const k of newlyChecked) awardedSet.add(k);
          syncXp = newlyChecked.length * (FIRST_XP.study_case || 15);
          mergedMetaObj = {
            ...existingMeta,
            ...guestMeta,
            checked: unionChecked,
            awardedTaskIds: Array.from(awardedSet),
          };
        } else if (newlyCompleted) {
          syncXp = FIRST_XP[raw.itemType] || 20;
        }

        const mergedMeta = JSON.stringify(mergedMetaObj);

        db.prepare(
          `UPDATE user_progress
           SET status = ?, best_score = ?, attempts = ?, metadata_json = ?, updated_at = ?
           WHERE user_id = ? AND item_type = ? AND item_id = ?`
        ).run(mergedStatus, mergedScore, mergedAttempts, mergedMeta, nowMs, userId, raw.itemType, cleanId);

        if (syncXp > 0 || newlyCompleted) {
          db.prepare(
            `INSERT INTO activity_logs (user_id, activity_date, item_type, item_id, xp_earned, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).run(userId, activityDate, raw.itemType, cleanId, syncXp, nowMs);
        }
      } else {
        const status = guestCompleted ? 'completed' : 'in_progress';
        let insertMetaObj = guestMeta;
        let syncXp = guestCompleted ? FIRST_XP[raw.itemType] || 20 : 0;

        if (raw.itemType === 'study_case' && guestMeta.checked && typeof guestMeta.checked === 'object') {
          const checkedKeys = extractTrueKeys(guestMeta.checked);
          insertMetaObj = {
            ...guestMeta,
            awardedTaskIds: checkedKeys,
          };
          if (checkedKeys.length > 0) {
            syncXp = checkedKeys.length * (FIRST_XP.study_case || 15);
          }
        }

        db.prepare(
          `INSERT INTO user_progress (user_id, item_type, item_id, status, best_score, attempts, metadata_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(userId, raw.itemType, cleanId, status, guestScore, guestAttempts, JSON.stringify(insertMetaObj), nowMs);

        if (syncXp > 0 || guestCompleted) {
          db.prepare(
            `INSERT INTO activity_logs (user_id, activity_date, item_type, item_id, xp_earned, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          ).run(userId, activityDate, raw.itemType, cleanId, syncXp, nowMs);
        }
      }
      synced += 1;
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return synced;
}

export function getProgressSummary(db, userId, now = new Date()) {
  const rows = db
    .prepare(
      `SELECT item_type, item_id, status, best_score, attempts, metadata_json, updated_at
       FROM user_progress
       WHERE user_id = ?
       ORDER BY updated_at DESC`
    )
    .all(userId);

  const logs = db
    .prepare(
      `SELECT activity_date, item_type, item_id, xp_earned, created_at
       FROM activity_logs
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(userId);

  const todayWib = toWibDateString(now);
  const stats = computeStreakAndHeatmap(logs, todayWib);

  return {
    ...stats,
    todayWib,
    items: rows.map((r) => ({
      itemType: r.item_type,
      itemId: r.item_id,
      status: r.status,
      bestScore: r.best_score,
      attempts: r.attempts,
      metadata: safeParseJson(r.metadata_json),
      updatedAt: r.updated_at,
    })),
    recentActivities: logs.slice(0, 20).map((l) => ({
      date: l.activity_date,
      itemType: l.item_type,
      itemId: l.item_id,
      xpEarned: l.xp_earned,
      createdAt: l.created_at,
    })),
  };
}

function safeParseJson(text) {
  try {
    return JSON.parse(text || '{}');
  } catch {
    return {};
  }
}
