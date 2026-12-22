import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import type { AppSettings, ThemePreference, UserPublic } from '../types/crm.ts';

interface AuthContextValue {
  user: UserPublic | null;
  settings: AppSettings | null;
  loading: boolean;
  theme: ThemePreference;
  currency: string;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string; title?: string; phone?: string }) => Promise<void>;
  loginDemo: () => Promise<void>;
  logout: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  applyTheme: (theme: ThemePreference) => void;
  setUser: (user: UserPublic) => void;
  setSettings: (settings: AppSettings) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEFAULT_THEME: ThemePreference = 'ivory';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [theme, setTheme] = useState<ThemePreference>(DEFAULT_THEME);
  const [loading, setLoading] = useState(true);

  const applyTheme = useCallback((next: ThemePreference) => {
    setTheme(next);
    const root = document.documentElement;
    if (next === 'forest-dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest<{ settings: AppSettings }>('/api/crm/settings');
      setSettings(data.settings);
      applyTheme(data.settings.theme);
    } catch {
      // ignore if signed out
    }
  }, [applyTheme]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<{ user: UserPublic; token?: string }>('/api/auth/me');
        if (!active) return;
        if (res.token) setAuthToken(res.token);
        setUser(res.user);
        try {
          const s = await apiRequest<{ settings: AppSettings }>('/api/crm/settings');
          if (!active) return;
          setSettings(s.settings);
          applyTheme(s.settings.theme);
        } catch {
          // ignore
        }
      } catch {
        if (active) {
          setAuthToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyTheme]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<{ user: UserPublic; token?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.token) setAuthToken(res.token);
      setUser(res.user);
      await refreshSettings();
    },
    [refreshSettings],
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; title?: string; phone?: string }) => {
      const res = await apiRequest<{ user: UserPublic; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.token) setAuthToken(res.token);
      setUser(res.user);
      await refreshSettings();
    },
    [refreshSettings],
  );

  const loginDemo = useCallback(async () => {
    const res = await apiRequest<{ user: UserPublic; token?: string }>('/api/auth/demo', {
      method: 'POST',
    });
    if (res.token) setAuthToken(res.token);
    setUser(res.user);
    await refreshSettings();
  }, [refreshSettings]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        loading,
        theme,
        currency: settings?.currency ?? 'USD',
        login,
        register,
        loginDemo,
        logout,
        refreshSettings,
        applyTheme,
        setUser,
        setSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
