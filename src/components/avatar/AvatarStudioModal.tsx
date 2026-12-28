import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Palette,
  RotateCcw,
  Shirt,
  Shuffle,
  Smile,
  Sparkles,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { useAvatar } from '../../context/AvatarContext';
import { SkyThemeConfig } from '../../lib/skyTheme';
import {
  ACCESSORY_OPTIONS,
  AccessoryId,
  AVATAR_BG_SWATCHES,
  AVATAR_PRESETS,
  BLUSH_COLORS,
  BlushStyle,
  BottomStyle,
  EYE_COLORS,
  EyebrowStyle,
  EyeStyle,
  FaceShape,
  GARMENT_COLORS,
  HAIR_COLORS,
  HairStyle,
  LIP_COLORS,
  ShoeStyle,
  SKIN_TONES,
  TopStyle,
} from '../../types/avatar';
import { HumanAvatar } from './HumanAvatar';

type StudioTab = 'face' | 'hair' | 'eyes' | 'outfit' | 'accessories' | 'voice';

const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Short' },
  { id: 'wavy', label: 'Wavy' },
  { id: 'bob', label: 'Bob' },
  { id: 'long', label: 'Long' },
  { id: 'bun', label: 'High Bun' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'curly', label: 'Curly' },
  { id: 'afro', label: 'Afro' },
  { id: 'braids', label: 'Braids' },
  { id: 'wolfcut', label: 'Wolf Cut' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'fade', label: 'Fade' },
];

const FACE_SHAPES: { id: FaceShape; label: string }[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Round' },
  { id: 'heart', label: 'Heart' },
  { id: 'square', label: 'Square' },
  { id: 'soft', label: 'Soft' },
];

const EYE_STYLES: { id: EyeStyle; label: string }[] = [
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'happy', label: 'Happy' },
  { id: 'calm', label: 'Calm' },
  { id: 'almond', label: 'Almond' },
  { id: 'wink', label: 'Wink' },
];

const BROW_STYLES: { id: EyebrowStyle; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'soft', label: 'Soft' },
  { id: 'arched', label: 'Arched' },
  { id: 'bold', label: 'Bold' },
  { id: 'straight', label: 'Straight' },
];

const BLUSH_STYLES: { id: BlushStyle; label: string }[] = [
  { id: 'none', label: 'Natural' },
  { id: 'rosy', label: 'Rosy' },
  { id: 'sunkissed', label: 'Sun-kissed' },
  { id: 'glam', label: 'Glam' },
  { id: 'freckles', label: 'Freckles' },
  { id: 'heart', label: 'Heart' },
];

const TOP_STYLES: { id: TopStyle; label: string }[] = [
  { id: 'tee', label: 'T-Shirt' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'sweater', label: 'Sweater' },
  { id: 'blazer', label: 'Blazer' },
  { id: 'cardigan', label: 'Cardigan' },
  { id: 'tank', label: 'Tank' },
  { id: 'dress', label: 'Dress' },
  { id: 'sundress', label: 'Sundress' },
];

const BOTTOM_STYLES: { id: BottomStyle; label: string }[] = [
  { id: 'jeans', label: 'Jeans' },
  { id: 'joggers', label: 'Joggers' },
  { id: 'wideLeg', label: 'Wide Leg' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'skirt', label: 'Skirt' },
  { id: 'pleated', label: 'Pleated' },
];

const SHOE_STYLES: { id: ShoeStyle; label: string }[] = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'highTops', label: 'High-Tops' },
  { id: 'boots', label: 'Boots' },
  { id: 'loafers', label: 'Loafers' },
  { id: 'sandals', label: 'Sandals' },
];

function SwatchRow({
  colors,
  value,
  onSelect,
}: {
  colors: string[];
  value: string;
  onSelect: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => {
        const active = value.toLowerCase() === c.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            onClick={() => onSelect(c)}
            className="w-7 h-7 rounded-full cursor-pointer transition-transform hover:scale-110 flex items-center justify-center border"
            style={{
              background: c,
              borderColor: active ? '#18181b' : 'rgba(255,255,255,0.65)',
              boxShadow: active ? '0 0 0 2px #ffffff, 0 0 0 4px #18181b' : '0 2px 6px rgba(0,0,0,0.14)',
            }}
            aria-label={`Color ${c}`}
          >
            {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
          </button>
        );
      })}
    </div>
  );
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function AvatarStudioModal({ theme }: { theme: SkyThemeConfig }) {
  const { config, updateConfig, resetConfig, studioOpen, setStudioOpen, speak, triggerReaction } = useAvatar();
  const [tab, setTab] = useState<StudioTab>('face');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!studioOpen || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices().slice(0, 28));
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }, [studioOpen]);

  const toggleAccessory = (id: AccessoryId) => {
    const exists = config.accessories.includes(id);
    updateConfig({
      accessories: exists
        ? config.accessories.filter((a) => a !== id)
        : [...config.accessories, id],
    });
  };

  const randomize = () => {
    const randAcc = ACCESSORY_OPTIONS.filter(() => Math.random() < 0.28).slice(0, 3).map((a) => a.id);
    updateConfig({
      skinTone: pick(SKIN_TONES),
      faceShape: pick(FACE_SHAPES).id,
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(HAIR_COLORS),
      eyeStyle: pick(EYE_STYLES).id,
      eyeColor: pick(EYE_COLORS),
      eyebrowStyle: pick(BROW_STYLES).id,
      blushStyle: pick(BLUSH_STYLES).id,
      blushColor: pick(BLUSH_COLORS),
      lipColor: pick(LIP_COLORS),
      topStyle: pick(TOP_STYLES).id,
      topColor: pick(GARMENT_COLORS),
      bottomStyle: pick(BOTTOM_STYLES).id,
      bottomColor: pick(GARMENT_COLORS),
      shoeStyle: pick(SHOE_STYLES).id,
      shoeColor: pick(GARMENT_COLORS),
      accessories: randAcc,
      bgColor: pick(AVATAR_BG_SWATCHES),
    });
  };

  const tabs: { id: StudioTab; label: string; icon: typeof User }[] = [
    { id: 'face', label: 'Face', icon: User },
    { id: 'hair', label: 'Hair', icon: Palette },
    { id: 'eyes', label: 'Makeup', icon: Smile },
    { id: 'outfit', label: 'Outfit', icon: Shirt },
    { id: 'accessories', label: 'Extras', icon: Sparkles },
    { id: 'voice', label: 'Voice', icon: Volume2 },
  ];

  return (
    <AnimatePresence>
      {studioOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setStudioOpen(false)}
          className="fixed inset-0 z-[95] bg-black/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] rounded-[32px] overflow-hidden shadow-2xl border flex flex-col md:flex-row"
            style={{
              background: theme.isDark ? 'rgba(17, 23, 42, 0.97)' : 'rgba(255, 255, 255, 0.96)',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : '#ffffff',
              color: theme.textPrimary,
            }}
          >
            {/* Left Live Preview Stage */}
            <div
              className="md:w-[300px] shrink-0 p-6 flex flex-col items-center justify-between gap-4 relative"
              style={{ background: config.bgColor }}
            >
              <div className="w-full flex items-center justify-between">
                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white/80 text-slate-800 shadow-sm">
                  Avatar Studio
                </span>
                <button
                  type="button"
                  onClick={randomize}
                  className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-white/90 text-slate-900 flex items-center gap-1 cursor-pointer shadow hover:scale-105 transition-transform"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Shuffle
                </button>
              </div>

              <div className="py-2 flex items-center justify-center">
                <HumanAvatar config={config} size={156} fullBody reaction="wave" />
              </div>

              <div className="w-full space-y-2">
                <input
                  type="text"
                  value={config.name}
                  onChange={(e) => updateConfig({ name: e.target.value.slice(0, 20) })}
                  placeholder="Your avatar name"
                  className="w-full rounded-full px-4 py-2 text-[13px] font-medium text-center bg-white/85 text-slate-900 focus:outline-none shadow-sm"
                />
                <div className="flex flex-wrap justify-center gap-1.5">
                  {AVATAR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => updateConfig(p.config)}
                      className="px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-white/75 text-slate-800 hover:bg-white cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Customizer Panel */}
            <div className="flex-1 flex flex-col min-h-0 max-h-[60vh] md:max-h-[90vh]">
              <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3 border-b" style={{ borderColor: theme.subtleBorder }}>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {tabs.map((t) => {
                    const Icon = t.icon;
                    const active = tab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className="px-3 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all"
                        style={
                          active
                            ? { background: theme.isDark ? '#ffe029' : '#18181b', color: theme.isDark ? '#18181b' : '#ffffff' }
                            : { background: theme.subtleBg, color: theme.textSecondary }
                        }
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setStudioOpen(false)}
                  aria-label="Close studio"
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {tab === 'face' && (
                  <>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Skin Tone</p>
                      <SwatchRow colors={SKIN_TONES} value={config.skinTone} onSelect={(skinTone) => updateConfig({ skinTone })} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Face Shape</p>
                      <div className="flex flex-wrap gap-2">
                        {FACE_SHAPES.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => updateConfig({ faceShape: f.id })}
                            className="px-3.5 py-2 rounded-2xl text-[12.5px] font-medium cursor-pointer"
                            style={config.faceShape === f.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Backdrop Aura</p>
                      <div className="flex flex-wrap gap-2">
                        {AVATAR_BG_SWATCHES.map((bg) => (
                          <button
                            key={bg}
                            type="button"
                            onClick={() => updateConfig({ bgColor: bg })}
                            className="w-9 h-9 rounded-2xl cursor-pointer border-2"
                            style={{ background: bg, borderColor: config.bgColor === bg ? '#18181b' : 'rgba(255,255,255,0.6)' }}
                          />
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {tab === 'hair' && (
                  <>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Hair Style</p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {HAIR_STYLES.map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => updateConfig({ hairStyle: h.id })}
                            className="px-3 py-2 rounded-2xl text-[12.5px] font-medium cursor-pointer"
                            style={config.hairStyle === h.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {h.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Hair Color</p>
                      <SwatchRow colors={HAIR_COLORS} value={config.hairColor} onSelect={(hairColor) => updateConfig({ hairColor })} />
                    </div>
                  </>
                )}

                {tab === 'eyes' && (
                  <>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Eye Shape</p>
                      <div className="flex flex-wrap gap-2">
                        {EYE_STYLES.map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => updateConfig({ eyeStyle: e.id })}
                            className="px-3.5 py-2 rounded-2xl text-[12.5px] font-medium cursor-pointer"
                            style={config.eyeStyle === e.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {e.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Eye Color</p>
                      <SwatchRow colors={EYE_COLORS} value={config.eyeColor} onSelect={(eyeColor) => updateConfig({ eyeColor })} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Eyebrows</p>
                      <div className="flex flex-wrap gap-2">
                        {BROW_STYLES.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => updateConfig({ eyebrowStyle: b.id })}
                            className="px-3 py-1.5 rounded-2xl text-[12px] font-medium cursor-pointer"
                            style={config.eyebrowStyle === b.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Makeup &amp; Blush</p>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {BLUSH_STYLES.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => updateConfig({ blushStyle: b.id })}
                            className="px-3 py-1.5 rounded-2xl text-[12px] font-medium cursor-pointer"
                            style={config.blushStyle === b.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                      <SwatchRow colors={BLUSH_COLORS} value={config.blushColor} onSelect={(blushColor) => updateConfig({ blushColor })} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Lip Tint</p>
                      <SwatchRow colors={LIP_COLORS} value={config.lipColor} onSelect={(lipColor) => updateConfig({ lipColor })} />
                    </div>
                  </>
                )}

                {tab === 'outfit' && (
                  <>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Top / Dress</p>
                      <div className="grid grid-cols-4 gap-2 mb-2">
                        {TOP_STYLES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => updateConfig({ topStyle: t.id })}
                            className="px-2.5 py-2 rounded-2xl text-[12px] font-medium cursor-pointer"
                            style={config.topStyle === t.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      <SwatchRow colors={GARMENT_COLORS} value={config.topColor} onSelect={(topColor) => updateConfig({ topColor })} />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Bottoms / Pants</p>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-2">
                        {BOTTOM_STYLES.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => updateConfig({ bottomStyle: b.id })}
                            className="px-2.5 py-2 rounded-2xl text-[11.5px] font-medium cursor-pointer"
                            style={config.bottomStyle === b.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                      <SwatchRow colors={GARMENT_COLORS} value={config.bottomColor} onSelect={(bottomColor) => updateConfig({ bottomColor })} />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Shoes</p>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {SHOE_STYLES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => updateConfig({ shoeStyle: s.id })}
                            className="px-3 py-1.5 rounded-2xl text-[12px] font-medium cursor-pointer"
                            style={config.shoeStyle === s.id ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                      <SwatchRow colors={GARMENT_COLORS} value={config.shoeColor} onSelect={(shoeColor) => updateConfig({ shoeColor })} />
                    </div>
                  </>
                )}

                {tab === 'accessories' && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                      Mix &amp; Match Accessories (multi-select)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ACCESSORY_OPTIONS.map((acc) => {
                        const active = config.accessories.includes(acc.id);
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => toggleAccessory(acc.id)}
                            className="px-3.5 py-2.5 rounded-2xl text-[12.5px] font-medium flex items-center justify-between cursor-pointer"
                            style={active ? { background: '#18181b', color: '#fff' } : { background: theme.subtleBg, color: theme.textPrimary }}
                          >
                            <span>{acc.label}</span>
                            {active && <Check className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === 'voice' && (
                  <div className="space-y-4">
                    <label className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer" style={{ background: theme.subtleBg }}>
                      <div>
                        <p className="text-[13.5px] font-medium">Speak reactions out loud</p>
                        <p className="text-[11.5px]" style={{ color: theme.textMuted }}>Your avatar announces actions &amp; wins with your chosen voice.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={config.voiceEnabled}
                        onChange={(e) => updateConfig({ voiceEnabled: e.target.checked })}
                        className="w-5 h-5 accent-indigo-600 cursor-pointer"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>Voice</p>
                      <select
                        value={config.voiceName}
                        onChange={(e) => updateConfig({ voiceName: e.target.value })}
                        className="sunny-input w-full rounded-2xl px-3.5 py-2.5 text-[13px]"
                      >
                        <option value="">System Default Voice</option>
                        {voices.map((v) => (
                          <option key={v.name} value={v.name}>
                            {v.name} ({v.lang})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="space-y-1 block">
                        <span className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                          Pitch: {config.voicePitch.toFixed(2)}
                        </span>
                        <input
                          type="range"
                          min="0.6"
                          max="1.6"
                          step="0.05"
                          value={config.voicePitch}
                          onChange={(e) => updateConfig({ voicePitch: Number(e.target.value) })}
                          className="w-full accent-indigo-600"
                        />
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                          Speed: {config.voiceRate.toFixed(2)}x
                        </span>
                        <input
                          type="range"
                          min="0.75"
                          max="1.4"
                          step="0.05"
                          value={config.voiceRate}
                          onChange={(e) => updateConfig({ voiceRate: Number(e.target.value) })}
                          className="w-full accent-indigo-600"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (config.voiceEnabled) speak(`Hi! I'm ${config.name}, ready to crush today!`);
                        triggerReaction('cheer', `Hi! I'm ${config.name}!`);
                      }}
                      className="px-4 py-2 rounded-full text-[12.5px] font-medium bg-indigo-600 text-white cursor-pointer flex items-center gap-1.5"
                    >
                      <Volume2 className="w-4 h-4" />
                      Preview Voice
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-5 py-3.5 border-t" style={{ borderColor: theme.subtleBorder }}>
                <button
                  type="button"
                  onClick={resetConfig}
                  className="px-3.5 py-2 rounded-full text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioOpen(false);
                    triggerReaction('celebrate', `Loving the new look!`);
                  }}
                  className="px-6 py-2 rounded-full text-[13px] font-medium cursor-pointer"
                  style={{ background: theme.isDark ? '#ffe029' : '#18181b', color: theme.isDark ? '#18181b' : '#ffffff' }}
                >
                  Save Avatar
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
