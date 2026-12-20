import React, { useState } from 'react';
import {
  BookOpen,
  Contrast,
  Image as ImageIcon,
  LayoutDashboard,
  ListChecks,
  Menu,
  Mic,
  Moon,
  Settings,
  Shield,
  Sun,
  Volume2,
  X,
  Info,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { AppRoute } from '../types/accessibility';

const WORKSPACE_ROUTES: readonly AppRoute[] = [
  '/dashboard',
  '/read',
  '/captions',
  '/images',
  '/simplify',
  '/key-reading',
  '/settings',
];

interface NavItem {
  route: AppRoute;
  labelKey:
    | 'dashboard'
    | 'read'
    | 'captions'
    | 'images'
    | 'simplify'
    | 'keyReading'
    | 'settings'
    | 'about'
    | 'privacy';
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  shortcut?: string;
}

const WORKSPACE_NAV_ITEMS: NavItem[] = [
  { route: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard, shortcut: 'Alt+2' },
  { route: '/read', labelKey: 'read', icon: Volume2, shortcut: 'Alt+3' },
  { route: '/captions', labelKey: 'captions', icon: Mic, shortcut: 'Alt+4' },
  { route: '/images', labelKey: 'images', icon: ImageIcon, shortcut: 'Alt+5' },
  { route: '/simplify', labelKey: 'simplify', icon: BookOpen, shortcut: 'Alt+6' },
  { route: '/key-reading', labelKey: 'keyReading', icon: ListChecks, shortcut: 'Alt+7' },
  { route: '/settings', labelKey: 'settings', icon: Settings, shortcut: 'Alt+8' },
];

const INFO_NAV_ITEMS: NavItem[] = [
  { route: '/about', labelKey: 'about', icon: Info },
  { route: '/privacy', labelKey: 'privacy', icon: Shield },
];

function RouteLink({
  to,
  children,
  className,
  onClick,
  ariaCurrent,
  dataVariant,
}: {
  to: AppRoute;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  ariaCurrent?: 'page';
  dataVariant?: string;
}) {
  const { navigate } = useAccessibility();
  return (
    <a
      href={to}
      data-variant={dataVariant}
      aria-current={ariaCurrent}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(to);
        onClick?.();
      }}
      className={className}
    >
      {children}
    </a>
  );
}

export function ShellLayout({ children }: { children: React.ReactNode }) {
  const { route, settings, updateSettings, t, announce } = useAccessibility();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isWorkspace = WORKSPACE_ROUTES.includes(route);

  const toggleTheme = () => {
    const next = settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: next });
    announce(`Switched to ${next} mode.`);
  };

  const toggleContrast = () => {
    const next = !settings.highContrast;
    updateSettings({ highContrast: next });
    announce(`High contrast mode ${next ? 'enabled' : 'disabled'}.`);
  };

  const activeLabel = (() => {
    const match = [...WORKSPACE_NAV_ITEMS, ...INFO_NAV_ITEMS].find((item) => item.route === route);
    return match ? t.nav[match.labelKey] : t.nav.home;
  })();

  if (isWorkspace) {
    return (
      <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]">
        <a href="#main-content" className="skip-link">
          {t.common.skipToContent}
        </a>

        {/* Desktop Sidebar */}
        <aside
          aria-label="Workspace navigation"
          className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] sticky top-0 h-screen"
        >
          <div className="h-16 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
            <RouteLink
              to="/"
              dataVariant="button"
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            >
              ACCESSIFY AI
            </RouteLink>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
            <div>
              <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Workspace
              </p>
              <ul className="space-y-1">
                {WORKSPACE_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = route === item.route;
                  return (
                    <li key={item.route}>
                      <RouteLink
                        to={item.route}
                        dataVariant="button"
                        ariaCurrent={isActive ? 'page' : undefined}
                        className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                          <span className="truncate">{t.nav[item.labelKey]}</span>
                        </span>
                      </RouteLink>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Project
              </p>
              <ul className="space-y-1">
                {INFO_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = route === item.route;
                  return (
                    <li key={item.route}>
                      <RouteLink
                        to={item.route}
                        dataVariant="button"
                        ariaCurrent={isActive ? 'page' : undefined}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                        <span>{t.nav[item.labelKey]}</span>
                      </RouteLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>

          {/* Persistent Quick Accessibility Controls */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={settings.theme === 'dark' ? t.common.lightMode : t.common.darkMode}
            >
              <span className="flex items-center gap-2.5">
                {settings.theme === 'dark' ? (
                  <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{settings.theme === 'dark' ? t.common.lightMode : t.common.darkMode}</span>
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">Alt+T</span>
            </button>

            <button
              type="button"
              onClick={toggleContrast}
              aria-pressed={settings.highContrast}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                settings.highContrast
                  ? 'bg-slate-900 text-white dark:bg-yellow-300 dark:text-black'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Contrast className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.common.highContrast}</span>
              </span>
              <span className="font-mono text-xs opacity-75">Alt+C</span>
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <div
              className="fixed inset-0 bg-slate-950/50"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 flex flex-col h-full">
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                <RouteLink
                  to="/"
                  dataVariant="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                >
                  ACCESSIFY AI
                </RouteLink>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {WORKSPACE_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = route === item.route;
                  return (
                    <RouteLink
                      key={item.route}
                      to={item.route}
                      dataVariant="button"
                      ariaCurrent={isActive ? 'page' : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" aria-hidden={true} />
                      <span>{t.nav[item.labelKey]}</span>
                    </RouteLink>
                  );
                })}
                <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  {INFO_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <RouteLink
                        key={item.route}
                        to={item.route}
                        dataVariant="button"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Icon className="w-5 h-5 shrink-0" aria-hidden={true} />
                        <span>{t.nav[item.labelKey]}</span>
                      </RouteLink>
                    );
                  })}
                </div>
              </nav>
              <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
                >
                  {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{settings.theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleContrast}
                  aria-pressed={settings.highContrast}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
                >
                  <Contrast className="w-4 h-4" />
                  <span>Contrast</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace Area */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 sticky top-0 z-30 bg-[#F8FAFC]/95 dark:bg-[#0B1120]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
                <RouteLink
                  to="/dashboard"
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap hidden sm:inline"
                >
                  Workspace
                </RouteLink>
                <span className="text-slate-400 hidden sm:inline" aria-hidden="true">/</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {activeLabel}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => updateSettings({ fontScale: settings.fontScale >= 125 ? 100 : (settings.fontScale === 90 ? 100 : settings.fontScale === 100 ? 112.5 : 125) })}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                aria-label={`Adjust text size. Currently ${settings.fontScale}%`}
              >
                <span>A</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{settings.fontScale}%</span>
              </button>
              <RouteLink
                to="/settings"
                dataVariant="button"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.settings}</span>
              </RouteLink>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 focus:outline-none"
          >
            {children}
          </main>
        </div>
      </div>
    );
  }

  // Public / Marketing Layout (Strict 3-zone Top Bar Contract)
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]">
      <a href="#main-content" className="skip-link">
        {t.common.skipToContent}
      </a>

      <header className="sticky top-0 z-30 h-16 bg-[#F8FAFC]/95 dark:bg-[#0B1120]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <RouteLink
            to="/"
            dataVariant="button"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            ACCESSIFY AI
          </RouteLink>

          {/* Zone 2: Concise single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <RouteLink
              to="/dashboard"
              ariaCurrent={route === '/dashboard' ? 'page' : undefined}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.dashboard}
            </RouteLink>
            <RouteLink
              to="/read"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.read}
            </RouteLink>
            <RouteLink
              to="/captions"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.captions}
            </RouteLink>
            <RouteLink
              to="/about"
              ariaCurrent={route === '/about' ? 'page' : undefined}
              className={`hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                route === '/about' ? 'text-slate-900 dark:text-white font-semibold' : ''
              }`}
            >
              {t.nav.about}
            </RouteLink>
            <RouteLink
              to="/privacy"
              ariaCurrent={route === '/privacy' ? 'page' : undefined}
              className={`hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                route === '/privacy' ? 'text-slate-900 dark:text-white font-semibold' : ''
              }`}
            >
              {t.nav.privacy}
            </RouteLink>
          </nav>

          {/* Zone 3: Single primary action (plus mobile menu button below md) */}
          <div className="flex items-center gap-3 shrink-0">
            <RouteLink
              to="/dashboard"
              dataVariant="button"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.openWorkspace}
            </RouteLink>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-4 space-y-1 shadow-lg"
          >
            {([
              { route: '/dashboard', key: 'dashboard' },
              { route: '/read', key: 'read' },
              { route: '/captions', key: 'captions' },
              { route: '/images', key: 'images' },
              { route: '/simplify', key: 'simplify' },
              { route: '/key-reading', key: 'keyReading' },
              { route: '/settings', key: 'settings' },
              { route: '/about', key: 'about' },
              { route: '/privacy', key: 'privacy' },
            ] as Array<{ route: AppRoute; key: keyof typeof t.nav }>).map(
              (item) => (
                <RouteLink
                  key={item.route}
                  to={item.route}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-base font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t.nav[item.key]}
                </RouteLink>
              )
            )}
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-3">
              <p className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                ACCESSIFY AI
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
                {t.hero.tagline} Built for the TC3 Accessible Everything problem statement with browser-native speech tools and server-side AI assistance.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{settings.theme === 'dark' ? t.common.lightMode : t.common.darkMode}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleContrast}
                  aria-pressed={settings.highContrast}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Contrast className="w-3.5 h-3.5" />
                  <span>{t.common.highContrast}</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Accessibility Tools
              </h2>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <RouteLink to="/read" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.read}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/captions" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.captions}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/images" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.images}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/simplify" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.simplify}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/key-reading" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.keyReading}
                  </RouteLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Platform
              </h2>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <RouteLink to="/dashboard" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.dashboard}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/settings" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.settings}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/about" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.about}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink to="/privacy" className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4">
                    {t.nav.privacy}
                  </RouteLink>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Quick Keys
              </h2>
              <ul className="space-y-1.5 text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                <li>Alt+2 Dashboard</li>
                <li>Alt+3 Read</li>
                <li>Alt+7 Key Reading</li>
                <li>Alt+C Contrast</li>
                <li>Alt+T Theme</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <p>ACCESSIFY AI · Open Accessibility Platform</p>
            <p>Keyboard navigable · Contrast-checked palette · Not independently certified</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
