import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Cloud,
  Download,
  EyeOff,
  Globe,
  LogOut,
  Palette,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { useAvatar } from '../context/AvatarContext';
import { useGlobalTimer } from '../context/TimerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import { SCENE_OPTIONS } from './illustrations/HeroScene';
import {
  CURRENCY_OPTIONS,
  loadUserPrefs,
  saveUserPrefs,
  TIMEZONE_OPTIONS,
  UserPreferences,
} from '../lib/preferences';
import { SkyMode } from '../types/planner';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  theme: SkyThemeConfig;
  onOpenThemeStudio?: () => void;
}

const SKY_OPTIONS: { key: SkyMode; label: string; desc: string }[] = [
  { key: 'auto', label: 'Auto Sky', desc: 'Follows the Daily Dial' },
  { key: 'dawn', label: 'Dawn Glow', desc: 'Warm peach morning' },
  { key: 'day', label: 'Sunny Day', desc: 'Crisp blue & buttercream' },
  { key: 'golden', label: 'Golden Hour', desc: 'Amber late afternoon' },
  { key: 'twilight', label: 'Twilight', desc: 'Dusk violet & rose' },
  { key: 'night', label: 'Starry Night', desc: 'Deep indigo sky' },
];

type PrefTab = 'general' | 'appearance' | 'timers' | 'data' | 'cloud';

export function PreferencesModal({ open, onClose, theme, onOpenThemeStudio }: PreferencesModalProps) {
  const {
    data,
    user,
    syncing,
    cloudHasData,
    updateSettings,
    signIn,
    signOutUser,
    seedCloudFromLocal,
    showToast,
  } = usePlanner();
  const { setStudioOpen } = useAvatar();
  const { notificationStatus, requestNotificationPermission } = useGlobalTimer();
  const [tab, setTab] = useState<PrefTab>('general');
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadUserPrefs());
  const [confirmClear, setConfirmClear] = useState(false);

  const patchPrefs = (patch: Partial<UserPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveUserPrefs(next);
  };

  const handleExportBackup = () => {
    try {
      const payload: Record<string, string | null> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('grolan')) {
          payload[k] = localStorage.getItem(k);
        }
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `grolan-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exported as JSON');
    } catch {
      showToast('Could not export backup');
    }
  };

  const handleResetAllLocalData = () => {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('grolan')) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
    setConfirmClear(false);
    showToast('Local data reset — reloading fresh workspace');
    window.setTimeout(() => window.location.reload(), 500);
  };

  const TABS: { id: PrefTab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'appearance', label: 'Theme & Sky' },
    { id: 'timers', label: 'Timers & Alerts' },
    { id: 'data', label: 'Privacy & Data' },
    { id: 'cloud', label: 'Cloud Sync' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] bg-black/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            className="sunny-glass rounded-3xl p-5 sm:p-6 max-w-2xl w-full max-h-[88vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold" style={{ color: theme.textPrimary }}>
                Grolan Settings
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl cursor-pointer"
                style={{ color: theme.textMuted }}
                aria-label="Close preferences"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Settings Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors"
                  style={{
                    background: tab === t.id ? theme.accent : theme.subtleBg,
                    color: tab === t.id ? theme.accentText : theme.textSecondary,
                    borderColor: tab === t.id ? theme.accent : theme.subtleBorder,
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'general' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-xs space-y-1 block" style={{ color: theme.textMuted }}>
                    <span>Display name</span>
                    <input
                      type="text"
                      value={data.settings.displayName}
                      onChange={(e) => updateSettings({ displayName: e.target.value.slice(0, 40) })}
                      placeholder="Your name"
                      className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs space-y-1 block" style={{ color: theme.textMuted }}>
                    <span>Word of the year</span>
                    <input
                      type="text"
                      value={data.settings.wordOfYear}
                      onChange={(e) => updateSettings({ wordOfYear: e.target.value.slice(0, 24) })}
                      className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t" style={{ borderColor: theme.subtleBorder }}>
                  <label className="text-xs space-y-1 block" style={{ color: theme.textMuted }}>
                    <span className="inline-flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> Local Timezone</span>
                    <select
                      value={prefs.timezone}
                      onChange={(e) => patchPrefs({ timezone: e.target.value })}
                      className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      {TIMEZONE_OPTIONS.map((tz) => (
                        <option key={tz} value={tz}>{tz}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs space-y-1 block" style={{ color: theme.textMuted }}>
                    <span>Currency</span>
                    <select
                      value={prefs.currency}
                      onChange={(e) => patchPrefs({ currency: e.target.value })}
                      className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs space-y-1 block" style={{ color: theme.textMuted }}>
                    <span>Time Format</span>
                    <select
                      value={prefs.timeFormat}
                      onChange={(e) => patchPrefs({ timeFormat: e.target.value as '12h' | '24h' })}
                      className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="24h">24-hour (14:30)</option>
                      <option value="12h">12-hour (2:30 PM)</option>
                    </select>
                  </label>
                  <label className="text-xs space-y-1 block" style={{ color: theme.textMuted }}>
                    <span>Date Format</span>
                    <select
                      value={prefs.dateFormat}
                      onChange={(e) => patchPrefs({ dateFormat: e.target.value as UserPreferences['dateFormat'] })}
                      className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    </select>
                  </label>
                </div>

                {/* Human Avatar Shortcut */}
                <div className="pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: theme.subtleBorder }}>
                  <div className="flex items-center gap-2.5">
                    <User className="w-4 h-4" style={{ color: theme.accent }} />
                    <div>
                      <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Human Avatar Companion</p>
                      <p className="text-[11px]" style={{ color: theme.textMuted }}>Customize appearance, outfit, hair, accessories &amp; personality</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setStudioOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer shrink-0"
                    style={{ background: theme.accent, color: theme.accentText }}
                  >
                    Customize
                  </button>
                </div>
              </div>
            )}

            {tab === 'appearance' && (
              <div className="space-y-4">
                {onOpenThemeStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenThemeStudio();
                    }}
                    className="w-full py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    style={{ background: theme.accent, color: theme.accentText }}
                  >
                    <Palette className="w-4 h-4" /> Open 12-Theme &amp; Custom Font Studio
                  </button>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-medium" style={{ color: theme.textMuted }}>Hero banner scene</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SCENE_OPTIONS.map((opt) => {
                      const active = data.settings.heroScene === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateSettings({ heroScene: opt.id })}
                          className="rounded-xl py-2 px-2 text-xs font-medium cursor-pointer border"
                          style={{
                            background: active ? theme.accent : theme.subtleBg,
                            color: active ? theme.accentText : theme.textPrimary,
                            borderColor: active ? theme.accent : theme.subtleBorder,
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium" style={{ color: theme.textMuted }}>Ambient sky theme</p>
                  <div className="grid grid-cols-2 gap-2">
                    {SKY_OPTIONS.map((opt) => {
                      const active = data.settings.skyMode === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => updateSettings({ skyMode: opt.key })}
                          className="rounded-2xl p-3 text-left cursor-pointer border"
                          style={{
                            background: active ? theme.accent : theme.subtleBg,
                            color: active ? theme.accentText : theme.textPrimary,
                            borderColor: active ? theme.accent : theme.subtleBorder,
                          }}
                        >
                          <p className="text-xs font-semibold">{opt.label}</p>
                          <p className="text-[11px] opacity-80">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t" style={{ borderColor: theme.subtleBorder }}>
                  <button
                    type="button"
                    onClick={() => patchPrefs({ reducedMotion: !prefs.reducedMotion })}
                    className="px-3.5 py-2.5 rounded-2xl text-xs font-medium border flex items-center justify-between cursor-pointer"
                    style={{ borderColor: theme.subtleBorder, background: theme.subtleBg, color: theme.textPrimary }}
                  >
                    <span>Reduced motion</span>
                    <span className="font-bold">{prefs.reducedMotion ? 'On' : 'Off'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => patchPrefs({ highContrast: !prefs.highContrast })}
                    className="px-3.5 py-2.5 rounded-2xl text-xs font-medium border flex items-center justify-between cursor-pointer"
                    style={{ borderColor: theme.subtleBorder, background: theme.subtleBg, color: theme.textPrimary }}
                  >
                    <span>High contrast</span>
                    <span className="font-bold">{prefs.highContrast ? 'On' : 'Off'}</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'timers' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Gentle chimes &amp; completion sound</p>
                    <p className="text-xs" style={{ color: theme.textMuted }}>Plays softly when timers finish or habits/water are logged</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSettings({ soundEnabled: !data.settings.soundEnabled })}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer sunny-glass-subtle"
                    style={{ color: theme.textPrimary }}
                  >
                    {data.settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    {data.settings.soundEnabled ? 'On' : 'Muted'}
                  </button>
                </div>

                <label className="text-xs space-y-1 block pt-3 border-t" style={{ borderColor: theme.subtleBorder, color: theme.textMuted }}>
                  <span>Default focus timer (minutes)</span>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={prefs.defaultTimerMinutes}
                    onChange={(e) => patchPrefs({ defaultTimerMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 25)) })}
                    className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </label>

                <div className="p-4 rounded-2xl sunny-glass-subtle space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4" style={{ color: theme.accent }} />
                      <span className="text-sm font-medium" style={{ color: theme.textPrimary }}>Browser Notifications</span>
                    </div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold capitalize" style={{ background: theme.accentSoft, color: theme.accent }}>
                      {notificationStatus}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {notificationStatus === 'granted'
                      ? 'Notifications are enabled. Timers will notify you when allowed by your OS/browser.'
                      : notificationStatus === 'denied'
                        ? 'Blocked in browser settings. In-app alerts and smooth chimes will still play.'
                        : notificationStatus === 'unsupported'
                          ? 'This browser environment does not support native notifications. In-app alerts still work.'
                          : 'Enable permission so background timers can alert you even when another tab is open.'}
                  </p>
                  {notificationStatus === 'default' && (
                    <button
                      type="button"
                      onClick={() => void requestNotificationPermission()}
                      className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                      style={{ background: theme.accent, color: theme.accentText }}
                    >
                      Request Notification Permission
                    </button>
                  )}
                </div>
              </div>
            )}

            {tab === 'data' && (
              <div className="space-y-3.5">
                <button
                  type="button"
                  onClick={() => patchPrefs({ privacyBlur: !prefs.privacyBlur })}
                  className="w-full px-4 py-3 rounded-2xl border flex items-center justify-between cursor-pointer"
                  style={{ borderColor: theme.subtleBorder, background: theme.subtleBg }}
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <EyeOff className="w-4 h-4" style={{ color: theme.accent }} />
                    <div>
                      <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Privacy blur for Money amounts</p>
                      <p className="text-[11px]" style={{ color: theme.textMuted }}>Hover over blurred figures to reveal them</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold">{prefs.privacyBlur ? 'On' : 'Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => patchPrefs({ offlineModeOnly: !prefs.offlineModeOnly })}
                  className="w-full px-4 py-3 rounded-2xl border flex items-center justify-between cursor-pointer"
                  style={{ borderColor: theme.subtleBorder, background: theme.subtleBg }}
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <WifiOff className="w-4 h-4" style={{ color: theme.accent }} />
                    <div>
                      <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Offline-first Study &amp; Assistant mode</p>
                      <p className="text-[11px]" style={{ color: theme.textMuted }}>Uses local study coaching, prompts, and timers without calling AI APIs</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold">{prefs.offlineModeOnly ? 'On' : 'Auto'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full px-4 py-3 rounded-2xl border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: theme.subtleBorder, background: theme.subtleBg, color: theme.textPrimary }}
                >
                  <Download className="w-4 h-4" /> Export Full JSON Backup
                </button>

                <div className="pt-3 border-t space-y-2" style={{ borderColor: theme.subtleBorder }}>
                  {!confirmClear ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="w-full px-4 py-2.5 rounded-2xl border border-rose-300 text-rose-600 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" /> Reset All Local Data to Clean Slate
                    </button>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/50 space-y-2 text-center">
                      <p className="text-xs font-medium text-rose-600">Erase all local Grolan data in this browser? Export a backup first if needed.</p>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setConfirmClear(false)} className="flex-1 py-2 rounded-full text-xs border cursor-pointer">Cancel</button>
                        <button type="button" onClick={handleResetAllLocalData} className="flex-1 py-2 rounded-full text-xs font-semibold bg-rose-600 text-white cursor-pointer">Yes, Reset</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'cloud' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4" style={{ color: theme.accent }} />
                  <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Cloud sync &amp; account</p>
                </div>
                {user ? (
                  <div className="sunny-glass-subtle rounded-2xl p-4 space-y-3">
                    <div>
                      <p className="text-sm font-semibold" style={{ color: theme.textPrimary }}>{user.displayName || 'Signed in'}</p>
                      <p className="text-xs truncate" style={{ color: theme.textMuted }}>{user.email}</p>
                    </div>
                    {!cloudHasData && (
                      <button
                        type="button"
                        disabled={syncing}
                        onClick={() => void seedCloudFromLocal()}
                        className="w-full py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-60"
                        style={{ background: theme.accent, color: theme.accentText }}
                      >
                        {syncing ? 'Syncing…' : 'Save Grolan planner to cloud'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="w-full py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer sunny-glass-subtle"
                      style={{ color: theme.textSecondary }}
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign out
                    </button>
                  </div>
                ) : (
                  <div className="sunny-glass-subtle rounded-2xl p-4 space-y-3">
                    <p className="text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                      Grolan saves automatically on this device. Sign in with Google anytime to back up and sync across devices.
                    </p>
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                      style={{ background: theme.accent, color: theme.accentText }}
                    >
                      Sign in with Google
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2 text-[11px] opacity-75">
                  <Sparkles className="w-3.5 h-3.5" /> All preferences are persisted automatically.
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
