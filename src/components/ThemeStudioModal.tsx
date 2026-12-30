import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Palette, Plus, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  AppearanceSettings,
  CustomThemeConfig,
  DEFAULT_APPEARANCE,
  PALETTE_PRESETS,
  SURFACE_STYLES,
  SurfaceStyle,
  THEME_FONTS,
  ThemeBorderStyle,
  ThemeDensity,
} from '../lib/appearance';
import { SkyThemeConfig } from '../lib/skyTheme';

interface ThemeStudioModalProps {
  open: boolean;
  onClose: () => void;
  appearance: AppearanceSettings;
  onChange: (next: AppearanceSettings) => void;
  theme: SkyThemeConfig;
}

function SurfaceMiniPreview({ styleId, accentHex, isDark }: { styleId: SurfaceStyle; accentHex: string; isDark: boolean }) {
  const baseClass =
    styleId === 'glass'
      ? isDark
        ? 'bg-white/15 border border-white/30 backdrop-blur-md shadow-md'
        : 'bg-white/65 border border-white/90 backdrop-blur-md shadow-md'
      : styleId === 'clay'
        ? isDark
          ? 'bg-slate-800/90 border border-white/20 shadow-[0_8px_16px_-6px_rgba(0,0,0,0.6),inset_0_3px_6px_rgba(255,255,255,0.18)]'
          : 'bg-[#f4f6fc] border border-white shadow-[0_10px_18px_-8px_rgba(40,52,92,0.28),inset_0_3px_8px_rgba(255,255,255,0.95)]'
        : styleId === 'transparent'
          ? 'bg-white/15 border border-white/45 backdrop-blur-sm'
          : styleId === 'solid'
            ? isDark
              ? 'bg-[#1a2238] border border-white/15 shadow-sm'
              : 'bg-white border border-slate-200 shadow-sm'
            : isDark
              ? 'bg-gradient-to-br from-white/25 to-white/5 border border-white/35 shadow-lg'
              : 'bg-gradient-to-br from-white/95 via-white/75 to-slate-100/75 border border-white shadow-md';

  return (
    <div className="h-10 rounded-2xl p-1.5 flex items-center" style={{ background: 'linear-gradient(135deg, #bae6fd 0%, #f5d0fe 55%, #fef08a 100%)' }}>
      <div className={`w-full h-full rounded-xl px-2 flex items-center gap-1.5 ${baseClass}`}>
        <span className="w-3 h-3 rounded-full shrink-0" style={{ background: accentHex }} />
        <span className={`h-1.5 flex-1 rounded-full ${isDark ? 'bg-white/55' : 'bg-slate-700/35'}`} />
        <span className={`h-1.5 w-4 rounded-full ${isDark ? 'bg-white/30' : 'bg-slate-700/20'}`} />
      </div>
    </div>
  );
}

export function ThemeStudioModal({ open, onClose, appearance, onChange, theme }: ThemeStudioModalProps) {
  const [customName, setCustomName] = useState('');

  const handleSaveCustomTheme = () => {
    const name = customName.trim() || `My Theme ${appearance.savedCustomThemes.length + 1}`;
    const entry: CustomThemeConfig = {
      name,
      primary: appearance.accentHex,
      secondary: '#6366f1',
      accent: appearance.accentHex,
      background: '#f8fafc',
      font: appearance.font,
      fontSizePx: appearance.fontSizePx,
      radiusPx: appearance.radiusPx,
      borderStyle: appearance.borderStyle,
      opacity: appearance.opacity,
      density: appearance.density,
      animations: appearance.animations,
    };
    onChange({
      ...appearance,
      savedCustomThemes: [entry, ...appearance.savedCustomThemes].slice(0, 12),
    });
    setCustomName('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-[28px] p-5 sm:p-7 space-y-6 shadow-2xl border"
            style={{
              background: theme.isDark ? 'rgba(18, 24, 44, 0.96)' : 'rgba(255, 255, 255, 0.96)',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.95)',
              color: theme.textPrimary,
              backdropFilter: 'blur(30px)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[22px] font-medium flex items-center gap-2">
                  <Palette className="w-5 h-5" style={{ color: appearance.accentHex }} />
                  Theme &amp; Custom Studio (12 Themes)
                </h2>
                <p className="text-[12.5px] mt-0.5" style={{ color: theme.textMuted }}>
                  Each theme transforms fonts, borders, shadows, radii, density, surfaces, and animations.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onChange(DEFAULT_APPEARANCE)}
                  className="px-3 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close theme studio"
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 12 Distinct Theme Identities */}
            <div className="space-y-2.5">
              <p className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                12 Complete Theme Identities
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {PALETTE_PRESETS.map((preset) => {
                  const active = appearance.palette === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...appearance,
                          palette: preset.id,
                          accentHex: preset.defaultAccent,
                          surface: preset.defaultSurface,
                          font: preset.defaultFont,
                          radiusPx: preset.defaultRadius,
                          borderStyle: preset.defaultBorder,
                        })
                      }
                      className="text-left p-2 rounded-2xl border-2 cursor-pointer transition-all hover:-translate-y-0.5"
                      style={{
                        borderColor: active ? preset.defaultAccent : theme.subtleBorder,
                        background: theme.subtleBg,
                      }}
                    >
                      <div className="h-11 rounded-xl relative shadow-inner flex items-end p-1.5" style={{ background: preset.swatch }}>
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-black/45 text-white">
                          {preset.moodBadge}
                        </span>
                        {active && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shadow">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] font-semibold mt-1.5 truncate">{preset.name}</p>
                      <p className="text-[10px] truncate" style={{ color: theme.textMuted }}>{preset.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Surface Styles */}
            <div className="space-y-2">
              <p className="text-[11.5px] font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                <Sparkles className="w-3.5 h-3.5" /> Card &amp; Tab Surface
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {SURFACE_STYLES.map((st) => {
                  const active = appearance.surface === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onChange({ ...appearance, surface: st.id })}
                      className="text-left p-2 rounded-2xl border-2 cursor-pointer"
                      style={{
                        borderColor: active ? appearance.accentHex : theme.subtleBorder,
                        background: theme.subtleBg,
                      }}
                    >
                      <SurfaceMiniPreview styleId={st.id} accentHex={appearance.accentHex} isDark={theme.isDark} />
                      <p className="text-[11.5px] font-medium mt-1.5 truncate">{st.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography, Corners, Borders, Density & Motion */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t" style={{ borderColor: theme.subtleBorder }}>
              <label className="text-xs space-y-1.5 block">
                <span className="font-semibold" style={{ color: theme.textMuted }}>Font Family</span>
                <select
                  value={appearance.font}
                  onChange={(e) => onChange({ ...appearance, font: e.target.value as AppearanceSettings['font'] })}
                  className="sunny-input w-full rounded-xl px-3 py-2 text-xs"
                >
                  {THEME_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </label>

              <label className="text-xs space-y-1.5 block">
                <span className="font-semibold" style={{ color: theme.textMuted }}>Font Size ({appearance.fontSizePx}px)</span>
                <input
                  type="range"
                  min={12}
                  max={19}
                  value={appearance.fontSizePx}
                  onChange={(e) => onChange({ ...appearance, fontSizePx: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </label>

              <label className="text-xs space-y-1.5 block">
                <span className="font-semibold" style={{ color: theme.textMuted }}>Card Roundedness ({appearance.radiusPx}px)</span>
                <input
                  type="range"
                  min={4}
                  max={36}
                  value={appearance.radiusPx}
                  onChange={(e) => onChange({ ...appearance, radiusPx: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </label>

              <div className="text-xs space-y-1.5">
                <span className="font-semibold block" style={{ color: theme.textMuted }}>Border Style</span>
                <div className="flex flex-wrap gap-1.5">
                  {(['soft', 'crisp', 'double', 'glow', 'none'] as ThemeBorderStyle[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => onChange({ ...appearance, borderStyle: b })}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium capitalize cursor-pointer border"
                      style={{
                        background: appearance.borderStyle === b ? appearance.accentHex : theme.subtleBg,
                        color: appearance.borderStyle === b ? '#fff' : theme.textSecondary,
                        borderColor: appearance.borderStyle === b ? appearance.accentHex : theme.subtleBorder,
                      }}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-xs space-y-1.5">
                <span className="font-semibold block" style={{ color: theme.textMuted }}>Layout Density</span>
                <div className="flex gap-1.5">
                  {(['compact', 'cozy', 'spacious'] as ThemeDensity[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onChange({ ...appearance, density: d })}
                      className="flex-1 py-1.5 rounded-full text-[11px] font-medium capitalize cursor-pointer border"
                      style={{
                        background: appearance.density === d ? appearance.accentHex : theme.subtleBg,
                        color: appearance.density === d ? '#fff' : theme.textSecondary,
                        borderColor: appearance.density === d ? appearance.accentHex : theme.subtleBorder,
                      }}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-4">
                <span className="font-semibold" style={{ color: theme.textMuted }}>Animations &amp; Motion</span>
                <button
                  type="button"
                  onClick={() => onChange({ ...appearance, animations: !appearance.animations })}
                  className="px-3.5 py-1.5 rounded-full font-semibold cursor-pointer"
                  style={{
                    background: appearance.animations ? appearance.accentHex : theme.subtleBg,
                    color: appearance.animations ? '#fff' : theme.textSecondary,
                  }}
                >
                  {appearance.animations ? 'On' : 'Reduced'}
                </button>
              </div>
            </div>

            {/* Accent Color */}
            <div className="space-y-2">
              <p className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Tab &amp; Accent Color
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((sw) => {
                  const active = appearance.accentHex.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => onChange({ ...appearance, accentHex: sw.hex })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer border"
                      style={{
                        borderColor: active ? sw.hex : theme.subtleBorder,
                        background: active ? sw.hex : theme.subtleBg,
                        color: active ? '#fff' : theme.textPrimary,
                      }}
                    >
                      <span className="w-3 h-3 rounded-full border border-white/60" style={{ background: sw.hex }} />
                      {sw.name}
                    </button>
                  );
                })}
                <label className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer border" style={{ borderColor: theme.subtleBorder, background: theme.subtleBg }}>
                  <input
                    type="color"
                    value={appearance.accentHex}
                    onChange={(e) => onChange({ ...appearance, accentHex: e.target.value })}
                    className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
                  />
                  Custom
                </label>
              </div>
            </div>

            {/* Save & Manage Custom Themes */}
            <div className="pt-3 border-t space-y-2.5" style={{ borderColor: theme.subtleBorder }}>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Saved Custom Themes
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Name your current custom look..."
                  className="sunny-input flex-1 rounded-full px-3.5 py-2 text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomTheme}
                  className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  style={{ background: appearance.accentHex, color: '#fff' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Save Theme
                </button>
              </div>
              {appearance.savedCustomThemes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {appearance.savedCustomThemes.map((ct, idx) => (
                    <div
                      key={`${ct.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-xs border"
                      style={{ borderColor: theme.subtleBorder, background: theme.subtleBg }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...appearance,
                            palette: 'custom',
                            accentHex: ct.accent,
                            font: ct.font,
                            fontSizePx: ct.fontSizePx,
                            radiusPx: ct.radiusPx,
                            borderStyle: ct.borderStyle,
                            opacity: ct.opacity,
                            density: ct.density,
                            animations: ct.animations,
                          })
                        }
                        className="flex items-center gap-1.5 cursor-pointer font-medium"
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: ct.accent }} />
                        {ct.name}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...appearance,
                            savedCustomThemes: appearance.savedCustomThemes.filter((_, i) => i !== idx),
                          })
                        }
                        className="w-5 h-5 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                        aria-label={`Delete ${ct.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
