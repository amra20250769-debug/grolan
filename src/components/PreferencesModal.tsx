import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, X, Cloud, LogOut, Sparkles } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import { SCENE_OPTIONS } from './illustrations/HeroScene';
import { SkyMode } from '../types/planner';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  theme: SkyThemeConfig;
}

const SKY_OPTIONS: { key: SkyMode; label: string; desc: string }[] = [
  { key: 'auto', label: 'Auto Sky', desc: 'Follows the Daily Dial' },
  { key: 'dawn', label: 'Dawn Glow', desc: 'Warm peach morning' },
  { key: 'day', label: 'Sunny Day', desc: 'Crisp blue & buttercream' },
  { key: 'golden', label: 'Golden Hour', desc: 'Amber late afternoon' },
  { key: 'twilight', label: 'Twilight', desc: 'Dusk violet & rose' },
  { key: 'night', label: 'Starry Night', desc: 'Deep indigo sky' },
];

const BUDDY_COLORS = ['#0088a8', '#5aa878', '#8d6bc4', '#d97a54', '#cf628f', '#3b82b6'];

export function PreferencesModal({ open, onClose, theme }: PreferencesModalProps) {
  const {
    data,
    user,
    syncing,
    cloudHasData,
    updateSettings,
    signIn,
    signOutUser,
    seedCloudFromLocal,
  } = usePlanner();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            className="sunny-glass rounded-3xl p-6 max-w-lg w-full max-h-[88vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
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

            {/* Personal Identity */}
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs space-y-1" style={{ color: theme.textMuted }}>
                <span>Display name</span>
                <input
                  type="text"
                  value={data.settings.displayName}
                  onChange={(e) => updateSettings({ displayName: e.target.value.slice(0, 40) })}
                  className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs space-y-1" style={{ color: theme.textMuted }}>
                <span>Word of the year</span>
                <input
                  type="text"
                  value={data.settings.wordOfYear}
                  onChange={(e) => updateSettings({ wordOfYear: e.target.value.slice(0, 24) })}
                  className="sunny-input w-full rounded-xl px-3 py-2 text-sm"
                />
              </label>
            </div>

            {/* Banner Scene Picker */}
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
                      className="rounded-xl py-2 px-2 text-xs font-medium cursor-pointer border transition-all"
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

            {/* Sprout Buddy Avatar Controls */}
            <div className="pt-4 border-t space-y-3" style={{ borderColor: theme.subtleBorder }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" style={{ color: theme.accent }} />
                  <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Sprout Buddy Avatar</p>
                </div>
                <button
                  type="button"
                  onClick={() => updateSettings({ buddyEnabled: !data.settings.buddyEnabled })}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{
                    background: data.settings.buddyEnabled ? theme.accent : theme.subtleBg,
                    color: data.settings.buddyEnabled ? theme.accentText : theme.textSecondary,
                  }}
                >
                  {data.settings.buddyEnabled ? 'On' : 'Hidden'}
                </button>
              </div>

              {data.settings.buddyEnabled && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {BUDDY_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateSettings({ buddyColor: c })}
                        className="w-6 h-6 rounded-full cursor-pointer border-2 transition-transform hover:scale-110"
                        style={{
                          background: c,
                          borderColor: data.settings.buddyColor === c ? theme.textPrimary : 'transparent',
                        }}
                        aria-label={`Buddy color ${c}`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSettings({ buddyRoam: !data.settings.buddyRoam })}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium sunny-glass-subtle cursor-pointer"
                    style={{ color: theme.textPrimary }}
                  >
                    Roaming: {data.settings.buddyRoam ? 'On' : 'Still'}
                  </button>
                </div>
              )}
            </div>

            {/* Sky Mood Selector */}
            <div className="pt-4 border-t space-y-2.5" style={{ borderColor: theme.subtleBorder }}>
              <p className="text-xs font-medium" style={{ color: theme.textMuted }}>Ambient sky theme</p>
              <div className="grid grid-cols-2 gap-2">
                {SKY_OPTIONS.map((opt) => {
                  const active = data.settings.skyMode === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => updateSettings({ skyMode: opt.key })}
                      className="rounded-2xl p-3 text-left transition-all cursor-pointer"
                      style={{
                        background: active ? theme.accent : theme.subtleBg,
                        color: active ? theme.accentText : theme.textPrimary,
                        border: `1px solid ${active ? theme.accent : theme.subtleBorder}`,
                      }}
                    >
                      <p className="text-xs font-semibold">{opt.label}</p>
                      <p className="text-[11px] opacity-80">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chimes Toggle */}
            <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: theme.subtleBorder }}>
              <div>
                <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Gentle chimes</p>
                <p className="text-xs" style={{ color: theme.textMuted }}>Soft sound on tasks, study & water logs</p>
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

            {/* Cloud Sync Account */}
            <div className="pt-4 border-t space-y-3" style={{ borderColor: theme.subtleBorder }}>
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4" style={{ color: theme.accent }} />
                <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>Cloud sync</p>
              </div>

              {user ? (
                <div className="sunny-glass-subtle rounded-2xl p-4 space-y-3">
                  <div>
                    <p className="text-sm font-semibold" style={{ color: theme.textPrimary }}>
                      {user.displayName || 'Signed in'}
                    </p>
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
                    Grolan saves automatically in this browser. Sign in with Google anytime to back up and sync across devices.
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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
