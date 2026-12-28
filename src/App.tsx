/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderArchive,
  GraduationCap,
  Grid,
  HeartPulse,
  Home,
  Moon,
  Mountain,
  Palette,
  PenLine,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { AvatarProvider } from './context/AvatarContext';
import { GlobalAvatarCompanion } from './components/avatar/GlobalAvatarCompanion';
import { AvatarStudioModal } from './components/avatar/AvatarStudioModal';
import { ThemeStudioModal } from './components/ThemeStudioModal';
import {
  AppearanceSettings,
  applyAppearanceToDom,
  getPalettePreset,
  loadAppearance,
  saveAppearance,
} from './lib/appearance';
import { SkyBackdrop } from './components/SkyBackdrop';
import { RightPanel } from './components/RightPanel';
import { InteractiveBuddy } from './components/illustrations/InteractiveBuddy';
import { GrolanCornerAvatar, SleepingCatPerch } from './components/illustrations/DashboardMascots';
import { SproutBuddy } from './components/companions/SproutBuddy';
import { QuickAddModal } from './components/QuickAddModal';
import { PreferencesModal } from './components/PreferencesModal';
import { getSkyCssVars, resolveSkyPhase, SKY_THEMES } from './lib/skyTheme';
import { PageId, SkyMode } from './types/planner';
import { TodayPage } from './pages/TodayPage';
import { CalendarPage } from './pages/CalendarPage';
import { PlansPage } from './pages/PlansPage';
import { HealthPage } from './pages/HealthPage';
import { MoneyPage } from './pages/MoneyPage';
import { StudyPage } from './pages/StudyPage';
import { ArchivePage } from './pages/ArchivePage';
import { HelperPage } from './pages/HelperPage';
import { FamilyPage } from './pages/FamilyPage';
import { LibraryPage } from './pages/LibraryPage';
import { YearDotsPage } from './pages/YearDotsPage';
import { JournalPage } from './pages/JournalPage';

const PRIMARY_RAIL: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'today', label: 'Dashboard', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'plans', label: 'Plans', icon: Mountain },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'money', label: 'Money', icon: Wallet },
  { id: 'family', label: 'Family', icon: Users },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'journal', label: 'Journal', icon: PenLine },
];

const EXTRA_SPACES: { id: PageId; label: string; icon: typeof Sprout }[] = [
  { id: 'study', label: 'Study Garden', icon: Sprout },
  { id: 'archive', label: 'Archive Shelf', icon: FolderArchive },
  { id: 'helper', label: 'Study Helper', icon: GraduationCap },
  { id: 'year', label: 'Year Dots', icon: Grid },
];

function formatDatePill(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
  const day = dt.getDate();
  const month = dt.toLocaleDateString('en-US', { month: 'short' });
  return `${weekday} ${day} ${month}`;
}

const SKY_CYCLE: SkyMode[] = ['day', 'golden', 'twilight', 'night', 'dawn'];

function GrolanShell() {
  const { activePage, setActivePage, dialHour, data, toast, todayKey, updateSettings, runQuickAdd } = usePlanner();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearance());
  const [moreOpen, setMoreOpen] = useState(false);
  const [topCommand, setTopCommand] = useState('');

  const skyPhase = resolveSkyPhase(dialHour, data.settings.skyMode);
  const theme = SKY_THEMES[skyPhase];
  const cssVars = getSkyCssVars(theme);
  const palettePreset = getPalettePreset(appearance.palette);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme.isDark);
  }, [theme.isDark]);

  useEffect(() => {
    applyAppearanceToDom(appearance);
    saveAppearance(appearance);
  }, [appearance]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickAddOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleTopSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!topCommand.trim()) return;
    if (runQuickAdd(topCommand)) {
      setTopCommand('');
    }
  };

  const cycleSky = () => {
    const idx = SKY_CYCLE.indexOf(skyPhase);
    const next = SKY_CYCLE[(idx + 1) % SKY_CYCLE.length];
    updateSettings({ skyMode: next });
  };

  const dateLabel = useMemo(() => formatDatePill(todayKey), [todayKey]);
  const isExtraActive = EXTRA_SPACES.some((s) => s.id === activePage);

  return (
    <div
      className="min-h-screen relative transition-colors duration-700"
      style={{ ...cssVars, color: theme.textPrimary } as React.CSSProperties}
    >
      <SkyBackdrop theme={theme} hour={dialHour} />
      {/* User-selected Theme Studio tint mesh */}
      <div
        className="pointer-events-none fixed inset-0 z-[1] transition-all duration-700"
        style={{ backgroundImage: palettePreset.backdropOverlay, opacity: theme.isDark ? 0.52 : 0.9 }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-5 py-3.5 sm:py-4 flex gap-3.5 lg:gap-4 items-stretch min-h-screen">
        {/* Left Vertical Icon Rail (Desktop) with centered collapse/expand arrow */}
        <aside
          className={`hidden md:flex flex-col justify-between shrink-0 sticky top-4 self-start z-50 transition-[width] duration-200 ${
            sidebarExpanded ? 'w-[186px] items-stretch px-1.5' : 'w-[54px] items-center'
          }`}
          style={{ height: 'calc(100vh - 32px)' }}
          aria-label="Primary navigation"
        >
          {/* Centered Collapse / Expand Toggle Arrow */}
          <button
            type="button"
            onClick={() => setSidebarExpanded((v) => !v)}
            title={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className="absolute top-1/2 -translate-y-1/2 -right-3.5 z-[70] w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shadow-lg border transition-transform hover:scale-110 active:scale-95"
            style={{
              background: theme.isDark ? '#1e293b' : '#ffffff',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(226,232,240,0.95)',
              color: theme.textPrimary,
            }}
          >
            {sidebarExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>

          <div className={`flex flex-col gap-2 ${sidebarExpanded ? 'items-stretch' : 'items-center'}`}>
            {/* Corner Sunny Avatar Mark */}
            <button
              type="button"
              onClick={() => setActivePage('today')}
              className={`mb-1.5 rounded-[16px] transition-transform hover:scale-[1.03] active:scale-95 cursor-pointer flex items-center gap-2.5 ${
                sidebarExpanded ? 'px-1.5 py-1' : ''
              }`}
              title="Grolan Home"
              aria-label="Grolan Home"
            >
              <GrolanCornerAvatar className="w-11 h-11 drop-shadow-sm shrink-0" />
              {sidebarExpanded && (
                <span className="text-[17px] font-semibold tracking-tight truncate" style={{ color: theme.textPrimary }}>
                  Grolan
                </span>
              )}
            </button>

            {PRIMARY_RAIL.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActivePage(item.id);
                    setMoreOpen(false);
                  }}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={`${
                    sidebarExpanded ? 'w-full px-3.5 h-10 justify-start gap-2.5' : 'w-11 h-11 justify-center'
                  } rounded-full flex items-center cursor-pointer transition-all hover:scale-[1.03] active:scale-95 ${
                    active ? '' : 'grolan-rail-btn'
                  }`}
                  style={
                    active
                      ? {
                          background: theme.isDark ? '#ffe029' : appearance.accentHex,
                          color: theme.isDark ? '#16181c' : '#ffffff',
                          boxShadow: '0 8px 18px -6px rgba(20,22,28,0.38)',
                        }
                      : { color: theme.textSecondary }
                  }
                >
                  <Icon className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />
                  {sidebarExpanded && <span className="text-[13px] font-medium truncate">{item.label}</span>}
                </button>
              );
            })}

            {/* Extra Grolan Spaces (Study Garden, Archive, Helper, Year Dots) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                title="Study Garden, Archive, Helper & Year Dots"
                aria-label="More Grolan spaces"
                className={`${
                  sidebarExpanded ? 'w-full px-3.5 h-10 justify-start gap-2.5' : 'w-11 h-11 justify-center'
                } rounded-full flex items-center cursor-pointer transition-all hover:scale-[1.03] active:scale-95 ${
                  isExtraActive ? '' : 'grolan-rail-btn'
                }`}
                style={
                  isExtraActive
                    ? {
                        background: theme.isDark ? '#ffe029' : appearance.accentHex,
                        color: theme.isDark ? '#16181c' : '#ffffff',
                      }
                    : { color: theme.textSecondary }
                }
              >
                <Sparkles className="w-[17px] h-[17px] stroke-[1.75] shrink-0" />
                {sidebarExpanded && <span className="text-[13px] font-medium truncate">Study &amp; More</span>}
              </button>

              <AnimatePresence>
                {moreOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-[80]"
                      onClick={() => setMoreOpen(false)}
                      aria-hidden="true"
                    />
                    <motion.div
                      initial={{ opacity: 0, x: -8, scale: 0.94 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -8, scale: 0.94 }}
                      transition={{ duration: 0.16 }}
                      className="absolute left-14 -top-2 z-[95] w-52 rounded-[22px] p-2.5 space-y-1 shadow-2xl border"
                      style={{
                        background: theme.isDark ? 'rgba(20, 26, 46, 0.97)' : 'rgba(255, 255, 255, 0.98)',
                        borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(226, 232, 240, 0.95)',
                        backdropFilter: 'blur(24px)',
                      }}
                    >
                      {EXTRA_SPACES.map((space) => {
                        const SIcon = space.icon;
                        const active = activePage === space.id;
                        return (
                          <button
                            key={space.id}
                            type="button"
                            onClick={() => {
                              setActivePage(space.id);
                              setMoreOpen(false);
                            }}
                            className="w-full px-3.5 py-2.5 rounded-2xl text-[13.5px] font-medium flex items-center gap-2.5 cursor-pointer transition-all hover:scale-[1.01]"
                            style={{
                              background: active
                                ? theme.isDark
                                  ? 'rgba(255,224,41,0.22)'
                                  : '#18181b'
                                : 'transparent',
                              color: active
                                ? theme.isDark
                                  ? '#ffe029'
                                  : '#ffffff'
                                : theme.textPrimary,
                            }}
                          >
                            <SIcon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{space.label}</span>
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Utility Icons */}
          <div className={`flex flex-col gap-2 pb-1 ${sidebarExpanded ? 'items-stretch' : 'items-center'}`}>
            <button
              type="button"
              onClick={() => setThemeStudioOpen(true)}
              title="Theme & Tab Studio"
              aria-label="Theme and Tab Studio"
              className={`${
                sidebarExpanded ? 'w-full px-3.5 h-10 justify-start gap-2.5' : 'w-11 h-11 justify-center'
              } rounded-full grolan-rail-btn flex items-center cursor-pointer transition-transform hover:scale-[1.03]`}
              style={{ color: appearance.accentHex === '#18181b' && theme.isDark ? '#ffe029' : appearance.accentHex }}
            >
              <Palette className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />
              {sidebarExpanded && <span className="text-[13px] font-medium truncate">Themes</span>}
            </button>
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              title="Quick Search & Add (Cmd/Ctrl+K)"
              aria-label="Quick Search and Add"
              className={`${
                sidebarExpanded ? 'w-full px-3.5 h-10 justify-start gap-2.5' : 'w-11 h-11 justify-center'
              } rounded-full grolan-rail-btn flex items-center cursor-pointer transition-transform hover:scale-[1.03]`}
              style={{ color: theme.textSecondary }}
            >
              <Search className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />
              {sidebarExpanded && <span className="text-[13px] font-medium truncate">Quick Find</span>}
            </button>
            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              title="Grolan Settings & Cloud Sync"
              aria-label="Settings and Cloud Sync"
              className={`${
                sidebarExpanded ? 'w-full px-3.5 h-10 justify-start gap-2.5' : 'w-11 h-11 justify-center'
              } rounded-full grolan-rail-btn flex items-center cursor-pointer transition-transform hover:scale-[1.03]`}
              style={{ color: theme.textSecondary }}
            >
              {activePage === 'today' ? (
                <RotateCcw className="w-[17px] h-[17px] stroke-[1.75] shrink-0" />
              ) : (
                <SlidersHorizontal className="w-[17px] h-[17px] stroke-[1.75] shrink-0" />
              )}
              {sidebarExpanded && <span className="text-[13px] font-medium truncate">Settings</span>}
            </button>
          </div>
        </aside>

        {/* Center Main Column */}
        <div className="flex-1 min-w-0 flex flex-col gap-4 pb-20 md:pb-6">
          {/* Top Command Bar matching screenshot */}
          <header className="flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex-1 flex items-center gap-3 min-w-0">
              <form
                onSubmit={handleTopSubmit}
                className="flex-1 max-w-[490px] flex items-center gap-2 rounded-full pl-3.5 pr-1.5 py-1.5"
                style={{
                  background: theme.isDark ? 'rgba(22, 28, 52, 0.72)' : 'rgba(255, 255, 255, 0.56)',
                  border: `1px solid ${theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.86)'}`,
                  backdropFilter: 'blur(18px)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65)',
                }}
              >
                <Plus className="w-4 h-4 shrink-0" style={{ color: theme.textMuted }} />
                <input
                  type="text"
                  value={topCommand}
                  onChange={(e) => setTopCommand(e.target.value)}
                  placeholder={
                    activePage === 'calendar'
                      ? 'Try dentist Friday 3pm'
                      : activePage === 'health'
                        ? 'Try 2 glasses of water'
                        : activePage === 'money'
                          ? 'Try coffee $4.50'
                          : activePage === 'library'
                            ? 'Try read 20 pages'
                            : activePage === 'journal'
                              ? 'Try feeling great today'
                              : 'Try gym 6pm'
                  }
                  aria-label="Quick add command bar"
                  className="flex-1 bg-transparent text-[14px] focus:outline-none min-w-0"
                  style={{ color: theme.textPrimary }}
                />
                <button
                  type="submit"
                  className="px-3.5 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-transform active:scale-95 shrink-0"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.88)',
                    color: theme.textSecondary,
                  }}
                >
                  Enter
                </button>
              </form>

              {(activePage === 'calendar' ||
                activePage === 'health' ||
                activePage === 'money' ||
                activePage === 'library' ||
                activePage === 'journal') && (
                <div className="hidden lg:block -mb-2 shrink-0">
                  <InteractiveBuddy reactions={['Purr~', 'Zzz...', 'Meow!', 'Cozy!']} label="Pet sleeping cat">
                    <SleepingCatPerch className="w-[74px] h-[48px]" />
                  </InteractiveBuddy>
                </div>
              )}
            </div>

            {/* Right top controls: Yellow date pill + Moon/Sun sky toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActivePage('calendar')}
                className="px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap cursor-pointer transition-transform hover:scale-105"
                style={{
                  background: '#ffe029',
                  color: '#18181b',
                  boxShadow: '0 6px 14px -6px rgba(235, 186, 18, 0.55)',
                }}
                title="Open Calendar"
              >
                {dateLabel}
              </button>

              <button
                type="button"
                onClick={cycleSky}
                className="w-10 h-10 rounded-full grolan-rail-btn flex items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95"
                style={{ color: theme.textPrimary }}
                title={`Sky: ${theme.label} (click to switch)`}
                aria-label="Switch sky theme"
              >
                {theme.isDark ? <Sun className="w-[17px] h-[17px]" /> : <Moon className="w-[17px] h-[17px]" />}
              </button>

              <button
                type="button"
                onClick={() => setThemeStudioOpen(true)}
                className="md:hidden w-10 h-10 rounded-full grolan-rail-btn flex items-center justify-center cursor-pointer"
                style={{ color: appearance.accentHex }}
                aria-label="Theme Studio"
              >
                <Palette className="w-[17px] h-[17px]" />
              </button>

              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="md:hidden w-10 h-10 rounded-full grolan-rail-btn flex items-center justify-center cursor-pointer"
                style={{ color: theme.textPrimary }}
                aria-label="Settings"
              >
                <SlidersHorizontal className="w-[17px] h-[17px]" />
              </button>
            </div>
          </header>

          {/* Animated Page Router */}
          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activePage === 'today' && <TodayPage theme={theme} />}
                {activePage === 'calendar' && <CalendarPage theme={theme} />}
                {activePage === 'plans' && <PlansPage theme={theme} />}
                {activePage === 'health' && <HealthPage theme={theme} />}
                {activePage === 'money' && <MoneyPage theme={theme} />}
                {activePage === 'study' && <StudyPage theme={theme} />}
                {activePage === 'archive' && <ArchivePage theme={theme} />}
                {activePage === 'helper' && <HelperPage theme={theme} />}
                {activePage === 'family' && <FamilyPage theme={theme} />}
                {activePage === 'library' && <LibraryPage theme={theme} />}
                {activePage === 'year' && <YearDotsPage theme={theme} />}
                {activePage === 'journal' && <JournalPage theme={theme} />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Persistent Right Sidebar Panel (Desktop XL) */}
        <div className="hidden xl:block w-[296px] shrink-0 sticky top-4 self-start" style={{ minHeight: 'calc(100vh - 32px)' }}>
          <RightPanel theme={theme} />
        </div>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-full px-2 py-1.5 flex items-center justify-around sunny-glass"
        aria-label="Mobile navigation"
      >
        {[
          PRIMARY_RAIL[0],
          PRIMARY_RAIL[1],
          PRIMARY_RAIL[3],
          PRIMARY_RAIL[6],
          EXTRA_SPACES[0],
          PRIMARY_RAIL[7],
        ].map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              aria-label={item.label}
              className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors"
              style={
                active
                  ? { background: theme.isDark ? '#ffe029' : '#16181c', color: theme.isDark ? '#16181c' : '#ffffff' }
                  : { color: theme.textSecondary }
              }
            >
              <Icon className="w-[18px] h-[18px]" />
            </button>
          );
        })}
      </nav>

      {/* Subtle Floating Sprout Buddy Avatar (toggled from Settings) */}
      <SproutBuddy theme={theme} />

      {/* Customizable Human Avatar Companion (global reactive presence) */}
      <GlobalAvatarCompanion theme={theme} />
      <AvatarStudioModal theme={theme} />

      {/* Modals */}
      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} theme={theme} />
      <PreferencesModal open={prefsOpen} onClose={() => setPrefsOpen(false)} theme={theme} />
      <ThemeStudioModal
        open={themeStudioOpen}
        onClose={() => setThemeStudioOpen(false)}
        appearance={appearance}
        onChange={setAppearance}
        theme={theme}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full sunny-glass text-xs font-medium whitespace-nowrap"
            style={{ color: theme.textPrimary }}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <PlannerProvider>
          <AvatarProvider>
            <GrolanShell />
          </AvatarProvider>
        </PlannerProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
