import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AccessibilitySettings,
  ActivityItem,
  AppRoute,
  BrowserCapabilities,
  HealthResponse,
  TextSpacingMode,
} from '../types/accessibility';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import { detectCapabilities } from '../lib/speech';

const SETTINGS_KEY = 'accessify_settings_v1';
const ACTIVITY_KEY = 'accessify_activity_v1';

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  theme: 'light',
  fontScale: 100,
  textSpacing: 'normal',
  highContrast: false,
  readableFont: false,
  reducedMotion: false,
  enhancedFocus: false,
  language: 'en',
};

const VALID_ROUTES: readonly AppRoute[] = [
  '/',
  '/dashboard',
  '/read',
  '/captions',
  '/images',
  '/simplify',
  '/key-reading',
  '/settings',
  '/about',
  '/privacy',
];

function parseRoute(pathname: string): AppRoute {
  const clean = pathname === '' ? '/' : pathname.replace(/\/+$/, '') || '/';
  if (VALID_ROUTES.includes(clean as AppRoute)) {
    return clean as AppRoute;
  }
  return '/';
}

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      return {
        ...DEFAULT_SETTINGS,
        theme: prefersDark ? 'dark' : 'light',
        reducedMotion: Boolean(prefersReducedMotion),
      };
    }
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    const textSpacing: TextSpacingMode =
      parsed.textSpacing === 'relaxed' || parsed.textSpacing === 'wide'
        ? parsed.textSpacing
        : 'normal';

    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      fontScale: [90, 100, 112.5, 125, 140].includes(Number(parsed.fontScale))
        ? (Number(parsed.fontScale) as AccessibilitySettings['fontScale'])
        : 100,
      textSpacing,
      highContrast: Boolean(parsed.highContrast),
      readableFont: Boolean(parsed.readableFont),
      reducedMotion: Boolean(parsed.reducedMotion),
      enhancedFocus: Boolean(parsed.enhancedFocus),
      language:
        parsed.language === 'es' || parsed.language === 'fr' || parsed.language === 'hi'
          ? parsed.language
          : 'en',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadActivity(): ActivityItem[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

interface PendingTextHandoff {
  target: '/read' | '/simplify' | '/key-reading';
  text: string;
}

interface AccessibilityContextValue {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  sendTextToTool: (target: '/read' | '/simplify' | '/key-reading', text: string) => void;
  consumePendingText: (target: '/read' | '/simplify' | '/key-reading') => string | null;
  settings: AccessibilitySettings;
  updateSettings: (partial: Partial<AccessibilitySettings>) => void;
  resetSettings: () => void;
  t: Translations;
  announce: (message: string) => void;
  activity: ActivityItem[];
  logActivity: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
  clearAllLocalData: () => void;
  clearActivity: () => void;
  capabilities: BrowserCapabilities;
  health: HealthResponse | null;
  healthLoading: boolean;
  refreshHealth: () => Promise<void>;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseRoute(window.location.pathname) : '/'
  );
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings);
  const [activity, setActivity] = useState<ActivityItem[]>(loadActivity);
  const [announcement, setAnnouncement] = useState('');
  const [capabilities, setCapabilities] = useState<BrowserCapabilities>(() => detectCapabilities());
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [pendingHandoff, setPendingHandoff] = useState<PendingTextHandoff | null>(null);

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    window.setTimeout(() => {
      setAnnouncement(message);
    }, 30);
  }, []);

  const navigate = useCallback(
    (to: AppRoute) => {
      if (typeof window !== 'undefined' && window.location.pathname !== to) {
        window.history.pushState({}, '', to);
      }
      setRoute(to);
      window.scrollTo({ top: 0, behavior: settings.reducedMotion ? 'auto' : 'smooth' });
      const main = document.getElementById('main-content');
      if (main) {
        window.setTimeout(() => main.focus({ preventScroll: true }), 40);
      }
    },
    [settings.reducedMotion]
  );

  const sendTextToTool = useCallback(
    (target: '/read' | '/simplify' | '/key-reading', text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setPendingHandoff({ target, text: clean });
      navigate(target);
      announce(`Opened text in ${target.slice(1).replace('-', ' ')}.`);
    },
    [navigate, announce]
  );

  const consumePendingText = useCallback(
    (target: '/read' | '/simplify' | '/key-reading'): string | null => {
      if (pendingHandoff && pendingHandoff.target === target) {
        const text = pendingHandoff.text;
        setPendingHandoff(null);
        return text;
      }
      return null;
    },
    [pendingHandoff]
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    setCapabilities(detectCapabilities());
  }, []);

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const response = await fetch('/api/health');
      if (response.ok) {
        const data = (await response.json()) as HealthResponse;
        setHealth(data);
      } else {
        setHealth(null);
      }
    } catch {
      setHealth(null);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  // Apply global accessibility preferences to <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('high-contrast', settings.highContrast);
    root.classList.toggle('readable-font', settings.readableFont);
    root.classList.toggle('reduce-motion', settings.reducedMotion);
    root.classList.toggle('enhanced-focus', settings.enhancedFocus);
    root.classList.toggle('text-spacing-relaxed', settings.textSpacing === 'relaxed');
    root.classList.toggle('text-spacing-wide', settings.textSpacing === 'wide');
    root.style.fontSize = `${settings.fontScale}%`;
    root.lang = settings.language;

    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota restrictions.
    }
  }, [settings]);

  const updateSettings = useCallback((partial: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    announce('All accessibility settings reset to defaults.');
  }, [announce]);

  const logActivity = useCallback((item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    const entry: ActivityItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setActivity((prev) => {
      const next = [entry, ...prev].slice(0, 12);
      try {
        localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, []);

  const clearActivity = useCallback(() => {
    setActivity([]);
    try {
      localStorage.removeItem(ACTIVITY_KEY);
    } catch {
      // Ignore storage errors.
    }
    announce('Local activity history cleared.');
  }, [announce]);

  const clearAllLocalData = useCallback(() => {
    setActivity([]);
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.removeItem(ACTIVITY_KEY);
      localStorage.removeItem(SETTINGS_KEY);
    } catch {
      // Ignore storage errors.
    }
    announce('All local data and preferences have been cleared.');
  }, [announce]);

  // Global keyboard shortcuts (Alt+1..8, Alt+T theme, Alt+C high contrast)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      const routeMap: Record<string, AppRoute> = {
        '1': '/',
        '2': '/dashboard',
        '3': '/read',
        '4': '/captions',
        '5': '/images',
        '6': '/simplify',
        '7': '/key-reading',
        '8': '/settings',
      };

      if (routeMap[event.key]) {
        event.preventDefault();
        navigate(routeMap[event.key]);
        announce(
          `Navigated to ${routeMap[event.key] === '/' ? 'Home' : routeMap[event.key].slice(1).replace('-', ' ')}`
        );
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 't') {
        event.preventDefault();
        setSettings((prev) => {
          const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
          announce(`Switched to ${nextTheme} mode.`);
          return { ...prev, theme: nextTheme };
        });
      } else if (key === 'c') {
        event.preventDefault();
        setSettings((prev) => {
          const next = !prev.highContrast;
          announce(`High contrast mode ${next ? 'enabled' : 'disabled'}.`);
          return { ...prev, highContrast: next };
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, announce]);

  const value: AccessibilityContextValue = {
    route,
    navigate,
    sendTextToTool,
    consumePendingText,
    settings,
    updateSettings,
    resetSettings,
    t: TRANSLATIONS[settings.language],
    announce,
    activity,
    logActivity,
    clearAllLocalData,
    clearActivity,
    capabilities,
    health,
    healthLoading,
    refreshHealth,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
