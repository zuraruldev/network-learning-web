import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  type AvatarMotif,
  type ProgressItemType,
  type ProgressSummary,
  type UserProfile,
} from '../lib/api';
import {
  clearGuestStore,
  loadGuestRaw,
  recordGuestActivity,
  summarizeGuest,
} from '../lib/guestStore';
import type { TrackId } from '../data/types';

export type ThemeMode = 'dark' | 'light';

interface AppContextValue {
  user: UserProfile | null;
  summary: ProgressSummary;
  loading: boolean;
  error: string | null;
  mode: ThemeMode;
  toggleMode: () => void;
  track: TrackId;
  setTrack: (next: TrackId) => void;
  recordActivity: (payload: {
    itemType: ProgressItemType;
    itemId: string;
    status: 'in_progress' | 'completed';
    score?: number;
    metadata?: Record<string, unknown>;
  }) => Promise<{ xpEarned: number }>;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: {
    username: string;
    password: string;
    displayName: string;
    avatarMotif: AvatarMotif;
    website?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (payload: {
    displayName?: string;
    avatarMotif?: AvatarMotif;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
  refreshSummary: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function readInitialMode(): ThemeMode {
  try {
    const saved = localStorage.getItem('zuranet_theme_mode');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Default dark workbench
  }
  return 'dark';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [summary, setSummary] = useState<ProgressSummary>(() => summarizeGuest());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ThemeMode>(readInitialMode);
  const [track, setTrack] = useState<TrackId>('penyisihan');

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', mode);
    try {
      localStorage.setItem('zuranet_theme_mode', mode);
    } catch {
      // Ignore restricted storage
    }
  }, [mode]);

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const mergeGuestIfAny = useCallback(async () => {
    const guest = loadGuestRaw();
    if (guest.items.length > 0) {
      try {
        const synced = await api.syncGuest(guest.items);
        clearGuestStore();
        setSummary(synced.summary);
        return;
      } catch {
        // Keep local guest progress intact to retry on next refreshSummary
      }
    }
    const remote = await api.getSummary();
    setSummary(remote);
  }, []);

  const refreshSummary = useCallback(async () => {
    setError(null);
    try {
      const me = await api.getMe();
      setUser(me.user);
      if (me.user) {
        await mergeGuestIfAny();
      } else {
        setSummary(summarizeGuest());
      }
    } catch {
      setUser(null);
      setSummary(summarizeGuest());
    } finally {
      setLoading(false);
    }
  }, [mergeGuestIfAny]);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await api.login({ username, password });
      setUser(res.user);
      try {
        await mergeGuestIfAny();
      } catch {
        // Session cookie is already established; refreshSummary will retry sync
      }
    },
    [mergeGuestIfAny]
  );

  const register = useCallback(
    async (payload: {
      username: string;
      password: string;
      displayName: string;
      avatarMotif: AvatarMotif;
      website?: string;
    }) => {
      const res = await api.register(payload);
      setUser(res.user);
      try {
        await mergeGuestIfAny();
      } catch {
        // Session cookie is already established; refreshSummary will retry sync
      }
    },
    [mergeGuestIfAny]
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setSummary(summarizeGuest());
  }, []);

  const updateProfile = useCallback(
    async (payload: {
      displayName?: string;
      avatarMotif?: AvatarMotif;
      currentPassword?: string;
      newPassword?: string;
    }) => {
      const res = await api.updateProfile(payload);
      setUser(res.user);
    },
    []
  );

  const recordActivity = useCallback(
    async (payload: {
      itemType: ProgressItemType;
      itemId: string;
      status: 'in_progress' | 'completed';
      score?: number;
      metadata?: Record<string, unknown>;
    }) => {
      if (user) {
        const res = await api.recordProgress(payload);
        setSummary(res.summary);
        return { xpEarned: res.xpEarned };
      }
      const localRes = recordGuestActivity(payload);
      setSummary(localRes.summary);
      return { xpEarned: localRes.xpEarned };
    },
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        summary,
        loading,
        error,
        mode,
        toggleMode,
        track,
        setTrack,
        recordActivity,
        login,
        register,
        logout,
        updateProfile,
        refreshSummary,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
