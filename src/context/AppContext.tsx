import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Locale } from '../i18n/translations';
import { FEATURES, isRouteEnabled } from '../config/features';

export type UserRole = 'student' | 'teacher' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  classLevel?: 11 | 12;
  schoolName?: string;
  isDemo: boolean;
}

export type AppRoute =
  | 'home'
  | 'curriculum'
  | 'atomlab'
  | 'moleculex'
  | 'reactionverse'
  | 'chemlab360'
  | 'chemgraph'
  | 'chemquest'
  | 'workspace'
  | 'chemmentor';

export interface HealthState {
  geminiConfigured: boolean;
  storageMode: string;
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  route: AppRoute;
  navigate: (r: AppRoute, opts?: { classLevel?: 11 | 12; unitId?: string }) => void;
  selectedClass: 11 | 12;
  setSelectedClass: (cls: 11 | 12) => void;
  selectedUnitId: string | null;
  setSelectedUnitId: (id: string | null) => void;
  user: AuthUser | null;
  token: string | null;
  demoAccounts: AuthUser[];
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  registerAccount: (payload: {
    email: string;
    fullName: string;
    password: string;
    role: 'student' | 'teacher';
    classLevel?: 11 | 12;
    schoolName?: string;
  }) => Promise<void>;
  loginDemo: (userId: string) => Promise<void>;
  logout: () => void;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  health: HealthState;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useState<Locale>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedClass, setSelectedClass] = useState<11 | 12>(12);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);

  // Session held strictly in React memory (never localStorage/sessionStorage)
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<AuthUser[]>([]);
  const [authModalOpen, setAuthModalOpenState] = useState(false);
  const [health, setHealth] = useState<HealthState>({
    geminiConfigured: false,
    storageMode: 'local-persistent',
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setAuthModalOpen = useCallback((open: boolean) => {
    setAuthModalOpenState(FEATURES.auth ? open : false);
  }, []);

  const navigate = useCallback((r: AppRoute, opts?: { classLevel?: 11 | 12; unitId?: string }) => {
    if (!isRouteEnabled(r)) return;
    if (opts?.classLevel) setSelectedClass(opts.classLevel);
    if (opts?.unitId !== undefined) setSelectedUnitId(opts.unitId);
    setRoute(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data.ok === 'boolean') {
          setHealth({
            geminiConfigured: Boolean(data.geminiConfigured),
            storageMode: String(data.storageMode ?? 'local-persistent'),
          });
        }
      })
      .catch(() => {});

    fetch('/api/auth/demo-accounts')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.accounts)) {
          setDemoAccounts(data.accounts);
        }
      })
      .catch(() => {});
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, init: RequestInit = {}): Promise<T> => {
      const headers = new Headers(init.headers ?? {});
      if (!headers.has('Content-Type') && init.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  const loginWithPassword = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed.');
    setToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
  }, []);

  const registerAccount = useCallback(
    async (payload: {
      email: string;
      fullName: string;
      password: string;
      role: 'student' | 'teacher';
      classLevel?: 11 | 12;
      schoolName?: string;
    }) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      setToken(data.token);
      setUser(data.user);
      setAuthModalOpen(false);
    },
    []
  );

  const loginDemo = useCallback(async (userId: string) => {
    const res = await fetch('/api/auth/demo-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Demo login failed.');
    setToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        theme,
        toggleTheme,
        route,
        navigate,
        selectedClass,
        setSelectedClass,
        selectedUnitId,
        setSelectedUnitId,
        user,
        token,
        demoAccounts,
        authModalOpen,
        setAuthModalOpen,
        loginWithPassword,
        registerAccount,
        loginDemo,
        logout,
        apiFetch,
        health,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
