import type { ActivityEntry, ProgressItem, ProgressItemType, ProgressSummary } from './api';

const STORAGE_KEY = 'zuranet_guest_progress_v1';

const FIRST_XP: Record<ProgressItemType, number> = {
  module: 50,
  cli: 40,
  quiz: 30,
  vlsm: 30,
  study_case: 15,
};

interface GuestStorePayload {
  items: ProgressItem[];
  activities: ActivityEntry[];
}

export function getTodayWib(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function shiftIsoDate(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function loadGuestRaw(): GuestStorePayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [], activities: [] };
    const parsed = JSON.parse(raw) as Partial<GuestStorePayload>;
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    return { items: [], activities: [] };
  }
}

export function clearGuestStore(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore restricted storage environments
  }
}

export function summarizeGuest(now = new Date()): ProgressSummary {
  const { items, activities } = loadGuestRaw();
  const todayWib = getTodayWib(now);
  const heatmap: Record<string, { count: number; xp: number }> = {};
  let totalXp = 0;

  for (const act of activities) {
    totalXp += act.xpEarned;
    if (!heatmap[act.date]) heatmap[act.date] = { count: 0, xp: 0 };
    heatmap[act.date].count += 1;
    heatmap[act.date].xp += act.xpEarned;
  }

  const uniqueDates = Object.keys(heatmap).sort();
  let longestStreak = 0;
  let running = 0;
  let prev: string | null = null;
  for (const d of uniqueDates) {
    running = prev && shiftIsoDate(prev, 1) === d ? running + 1 : 1;
    if (running > longestStreak) longestStreak = running;
    prev = d;
  }

  let currentStreak = 0;
  const yesterday = shiftIsoDate(todayWib, -1);
  let cursor: string | null = heatmap[todayWib] ? todayWib : heatmap[yesterday] ? yesterday : null;
  while (cursor && heatmap[cursor]) {
    currentStreak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  return {
    totalXp,
    currentStreak,
    longestStreak,
    activeDays: uniqueDates.length,
    todayWib,
    heatmap,
    items,
    recentActivities: activities.slice(0, 20),
  };
}

export function recordGuestActivity(payload: {
  itemType: ProgressItemType;
  itemId: string;
  status: 'in_progress' | 'completed';
  score?: number;
  metadata?: Record<string, unknown>;
}): { xpEarned: number; summary: ProgressSummary } {
  const store = loadGuestRaw();
  const score = Math.max(0, Math.min(100, Math.round(Number(payload.score) || 0)));
  const effectiveCompleted =
    payload.status === 'completed' && (payload.itemType !== 'vlsm' || score >= 80);
  const now = Date.now();
  const date = getTodayWib(new Date(now));

  const idx = store.items.findIndex(
    (i) => i.itemType === payload.itemType && i.itemId === payload.itemId
  );
  const existing = idx >= 0 ? store.items[idx] : null;
  const wasCompleted = existing?.status === 'completed';
  const existingMeta = (existing?.metadata || {}) as Record<string, unknown>;
  const incomingMeta = payload.metadata || {};

  let xpEarned = 0;
  let mergedMetadata: Record<string, unknown> = payload.metadata || existing?.metadata || {};

  if (
    payload.itemType === 'study_case' &&
    incomingMeta.checked &&
    typeof incomingMeta.checked === 'object'
  ) {
    const prevChecked = (
      existingMeta.checked && typeof existingMeta.checked === 'object' ? existingMeta.checked : {}
    ) as Record<string, boolean>;
    const mergedChecked = { ...prevChecked, ...(incomingMeta.checked as Record<string, boolean>) };
    const prevAwarded = Array.isArray(existingMeta.awardedTaskIds)
      ? existingMeta.awardedTaskIds.map(String)
      : Object.keys(prevChecked).filter((k) => Boolean(prevChecked[k]));
    const awardedSet = new Set(prevAwarded);
    const newlyChecked = Object.keys(mergedChecked).filter(
      (k) => Boolean(mergedChecked[k]) && !awardedSet.has(k)
    );
    for (const k of newlyChecked) awardedSet.add(k);

    if (newlyChecked.length > 0) {
      xpEarned = FIRST_XP.study_case * newlyChecked.length;
    } else if (!wasCompleted && effectiveCompleted) {
      xpEarned = FIRST_XP.study_case;
    }
    mergedMetadata = {
      ...existingMeta,
      ...incomingMeta,
      checked: mergedChecked,
      awardedTaskIds: Array.from(awardedSet),
    };
  } else if (!wasCompleted && effectiveCompleted) {
    xpEarned = FIRST_XP[payload.itemType];
  } else if (effectiveCompleted) {
    xpEarned = 10;
  }

  const updated: ProgressItem = {
    itemType: payload.itemType,
    itemId: payload.itemId,
    status: wasCompleted || effectiveCompleted ? 'completed' : 'in_progress',
    bestScore: Math.max(existing?.bestScore || 0, score),
    attempts: (existing?.attempts || 0) + 1,
    metadata: mergedMetadata,
    updatedAt: now,
  };

  if (idx >= 0) {
    store.items[idx] = updated;
  } else {
    store.items.unshift(updated);
  }

  if (xpEarned > 0 || effectiveCompleted) {
    store.activities.unshift({
      date,
      itemType: payload.itemType,
      itemId: payload.itemId,
      xpEarned,
      createdAt: now,
    });
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota issues
  }

  return { xpEarned, summary: summarizeGuest(new Date(now)) };
}
