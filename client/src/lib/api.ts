export type AvatarMotif = 'router' | 'switch' | 'packet' | 'shield';

export interface UserProfile {
  id: number;
  username: string;
  displayName: string;
  avatarMotif: AvatarMotif;
  createdAt: number;
}

export type ProgressItemType = 'module' | 'cli' | 'quiz' | 'vlsm' | 'study_case';

export interface ProgressItem {
  itemType: ProgressItemType;
  itemId: string;
  status: 'in_progress' | 'completed';
  bestScore: number;
  attempts: number;
  metadata: Record<string, unknown>;
  updatedAt: number;
}

export interface ActivityEntry {
  date: string;
  itemType: ProgressItemType;
  itemId: string;
  xpEarned: number;
  createdAt: number;
}

export interface ProgressSummary {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  todayWib: string;
  heatmap: Record<string, { count: number; xp: number }>;
  items: ProgressItem[];
  recentActivities: ActivityEntry[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || 'Permintaan gagal diproses.', res.status);
  }
  return data as T;
}

export const api = {
  getMe: () => requestJson<{ user: UserProfile | null }>('/api/auth/me'),
  register: (payload: {
    username: string;
    password: string;
    displayName: string;
    avatarMotif: AvatarMotif;
    website?: string;
  }) =>
    requestJson<{ user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { username: string; password: string }) =>
    requestJson<{ user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload: {
    displayName?: string;
    avatarMotif?: AvatarMotif;
    currentPassword?: string;
    newPassword?: string;
  }) =>
    requestJson<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getSummary: () => requestJson<ProgressSummary>('/api/progress/summary'),
  recordProgress: (payload: {
    itemType: ProgressItemType;
    itemId: string;
    status: 'in_progress' | 'completed';
    score?: number;
    metadata?: Record<string, unknown>;
  }) =>
    requestJson<{ xpEarned: number; summary: ProgressSummary }>('/api/progress/record', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  syncGuest: (items: ProgressItem[]) =>
    requestJson<{ syncedCount: number; summary: ProgressSummary }>('/api/progress/sync-guest', {
      method: 'POST',
      body: JSON.stringify({ items }),
    }),
};
