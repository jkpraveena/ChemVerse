import React, { useState } from 'react';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useApp, type AppRoute } from '../context/AppContext';
import { t } from '../i18n/translations';
import { FEATURES, isRouteEnabled } from '../config/features';
import { Button } from './ui/Primitives';

const TOP_NAV: Array<{ route: AppRoute; labelEn: string; labelTa: string }> = [
  { route: 'home', labelEn: 'Overview', labelTa: 'முகப்பு' },
  { route: 'curriculum', labelEn: 'Curriculum', labelTa: 'பாடத்திட்டம்' },
  { route: 'chemlab360', labelEn: 'Virtual Labs', labelTa: 'ஆய்வகங்கள்' },
  { route: 'chemquest', labelEn: 'ChemQuest', labelTa: 'வினா வங்கி' },
  { route: 'workspace', labelEn: 'Workspace', labelTa: 'பணியிடம்' },
];

const MODULE_RIBBON: Array<{ route: AppRoute; labelEn: string; labelTa: string }> = [
  { route: 'atomlab', labelEn: 'AtomLab', labelTa: 'AtomLab' },
  { route: 'moleculex', labelEn: 'MoleculeX 3D', labelTa: 'MoleculeX 3D' },
  { route: 'reactionverse', labelEn: 'ReactionVerse', labelTa: 'ReactionVerse' },
  { route: 'chemlab360', labelEn: 'ChemLab 360', labelTa: 'ChemLab 360' },
  { route: 'chemgraph', labelEn: 'ChemGraph', labelTa: 'ChemGraph' },
  { route: 'chemquest', labelEn: 'ChemQuest', labelTa: 'ChemQuest' },
  { route: 'chemmentor', labelEn: 'ChemMentor AI', labelTa: 'ChemMentor AI' },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { locale, setLocale, theme, toggleTheme, route, navigate, user, setAuthModalOpen, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090E1A] dark:text-slate-100">
      {/* Zone-Contract 3-Part Top Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-[#0B1120]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            ChemVerse
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {TOP_NAV.map((item) => {
              const enabled = isRouteEnabled(item.route);
              const active =
                enabled &&
                (route === item.route ||
                  (item.route === 'chemlab360' &&
                    ['atomlab', 'moleculex', 'reactionverse', 'chemlab360', 'chemgraph', 'chemmentor'].includes(route)));
              return (
                <button
                  key={item.route}
                  type="button"
                  disabled={!enabled}
                  title={!enabled ? 'Coming soon' : undefined}
                  onClick={() => enabled && navigate(item.route)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    !enabled
                      ? 'border-transparent text-slate-400 dark:text-slate-600 cursor-not-allowed'
                      : active
                        ? 'border-indigo-700 text-slate-950 dark:border-cyan-400 dark:text-white cursor-pointer'
                        : 'border-transparent hover:text-slate-950 dark:hover:text-white cursor-pointer'
                  }`}
                >
                  {locale === 'ta' ? item.labelTa : item.labelEn}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <Button
                size="sm"
                variant="primary"
                disabled={!FEATURES.workspace}
                title={!FEATURES.workspace ? 'Coming soon' : undefined}
                onClick={() => navigate('workspace')}
              >
                {user.role === 'teacher'
                  ? locale === 'ta'
                    ? 'ஆசிரியர் பணிமனை'
                    : 'Teacher Studio'
                  : user.role === 'admin'
                    ? 'Admin Console'
                    : locale === 'ta'
                      ? 'மாணவர் பணியிடம்'
                      : 'My Classroom'}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="primary"
                disabled={!FEATURES.auth}
                title={!FEATURES.auth ? 'Coming soon' : undefined}
                onClick={() => setAuthModalOpen(true)}
              >
                {t('signIn', locale)}
              </Button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 dark:border-slate-800 dark:bg-slate-900">
            {TOP_NAV.map((item) => {
              const enabled = isRouteEnabled(item.route);
              return (
                <button
                  key={item.route}
                  type="button"
                  disabled={!enabled}
                  title={!enabled ? 'Coming soon' : undefined}
                  onClick={() => {
                    if (!enabled) return;
                    navigate(item.route);
                    setMobileMenuOpen(false);
                  }}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
                    enabled
                      ? 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer'
                      : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                  }`}
                >
                  {locale === 'ta' ? item.labelTa : item.labelEn}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Workspace Utility & Module Switcher Bar (below header) */}
      <div className="no-print border-b border-slate-200 bg-slate-100/70 dark:border-slate-800/80 dark:bg-slate-900/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto py-0.5">
            {MODULE_RIBBON.map((mod) => {
              const enabled = isRouteEnabled(mod.route);
              const active = enabled && route === mod.route;
              return (
                <button
                  key={mod.route}
                  type="button"
                  disabled={!enabled}
                  title={!enabled ? 'Coming soon' : undefined}
                  onClick={() => enabled && navigate(mod.route)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    !enabled
                      ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-60'
                      : active
                        ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-800 dark:text-cyan-300 cursor-pointer'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100 cursor-pointer'
                  }`}
                >
                  {locale === 'ta' ? mod.labelTa : mod.labelEn}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 mr-2">
                <span className="truncate max-w-[180px] font-medium">{user.fullName}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={logout}
                  className="underline decoration-slate-400 underline-offset-2 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  {t('signOut', locale)}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLocale(locale === 'en' ? 'ta' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Switch language between English and Tamil"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{locale === 'en' ? 'தமிழ்' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle Light and Dark theme"
            >
              {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      {/* Quiet Editorial Footer */}
      <footer className="no-print border-t border-slate-200 bg-white py-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            ChemVerse · Class 11 &amp; 12 Bilingual Chemistry
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span>IUPAC</span>
            <span aria-hidden="true">·</span>
            <span>NIST ASD</span>
            <span aria-hidden="true">·</span>
            <span>PubChem</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
