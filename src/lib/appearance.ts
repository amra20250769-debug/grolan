export type SurfaceStyle = 'glass' | 'clay' | 'transparent' | 'solid' | 'tile';
export type ThemePaletteId =
  | 'aurora'
  | 'ocean'
  | 'matcha'
  | 'sunset'
  | 'berry'
  | 'sand'
  | 'lavender'
  | 'midnight';

export interface AppearanceSettings {
  palette: ThemePaletteId;
  surface: SurfaceStyle;
  accentHex: string;
}

export interface PalettePreset {
  id: ThemePaletteId;
  name: string;
  tagline: string;
  swatch: string;
  backdropOverlay: string;
  defaultAccent: string;
  isDark?: boolean;
  tabBgLight: string;
  tabBgDark: string;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'aurora',
    name: 'Aurora Dream',
    tagline: 'Cream, sky blue & blush mist',
    swatch: 'linear-gradient(135deg, #efe7d5 0%, #dcecfb 48%, #f8d4e6 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 12% 18%, rgba(255,214,170,0.34), transparent 46%), radial-gradient(ellipse at 86% 20%, rgba(162,216,255,0.36), transparent 48%), radial-gradient(ellipse at 70% 88%, rgba(249,179,218,0.34), transparent 48%)',
    defaultAccent: '#18181b',
    tabBgLight: 'rgba(255,255,255,0.72)',
    tabBgDark: 'rgba(30,36,64,0.6)',
  },
  {
    id: 'ocean',
    name: 'Ocean Breeze',
    tagline: 'Sea glass, aqua & crisp foam',
    swatch: 'linear-gradient(135deg, #cbeeff 0%, #7ad0f5 50%, #49a4e6 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 14% 12%, rgba(114,220,255,0.38), transparent 48%), radial-gradient(ellipse at 84% 78%, rgba(56,189,248,0.3), transparent 52%), radial-gradient(ellipse at 50% 45%, rgba(204,251,241,0.35), transparent 54%)',
    defaultAccent: '#0284c7',
    tabBgLight: 'rgba(240,251,255,0.74)',
    tabBgDark: 'rgba(14,42,71,0.65)',
  },
  {
    id: 'matcha',
    name: 'Matcha Garden',
    tagline: 'Sage leaf, oat milk & dew',
    swatch: 'linear-gradient(135deg, #ebf5df 0%, #b5e3b9 52%, #6ec287 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 15% 15%, rgba(187,247,208,0.42), transparent 50%), radial-gradient(ellipse at 85% 80%, rgba(134,239,172,0.28), transparent 50%), radial-gradient(ellipse at 55% 20%, rgba(254,249,195,0.32), transparent 48%)',
    defaultAccent: '#15803d',
    tabBgLight: 'rgba(246,253,246,0.74)',
    tabBgDark: 'rgba(20,52,38,0.64)',
  },
  {
    id: 'sunset',
    name: 'Peach Sunset',
    tagline: 'Apricot glow, coral & warm gold',
    swatch: 'linear-gradient(135deg, #ffebd2 0%, #ffb78f 52%, #f47c8e 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 18% 12%, rgba(255,214,153,0.42), transparent 48%), radial-gradient(ellipse at 86% 24%, rgba(255,154,162,0.36), transparent 50%), radial-gradient(ellipse at 55% 85%, rgba(253,186,116,0.3), transparent 52%)',
    defaultAccent: '#c2410c',
    tabBgLight: 'rgba(255,248,242,0.76)',
    tabBgDark: 'rgba(64,30,36,0.62)',
  },
  {
    id: 'berry',
    name: 'Berry Sorbet',
    tagline: 'Rose quartz, hibiscus & cream',
    swatch: 'linear-gradient(135deg, #ffe4ef 0%, #f9a8d4 52%, #c084fc 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 16% 18%, rgba(251,207,232,0.45), transparent 50%), radial-gradient(ellipse at 84% 72%, rgba(216,180,254,0.38), transparent 50%), radial-gradient(ellipse at 52% 16%, rgba(255,228,230,0.4), transparent 48%)',
    defaultAccent: '#be185d',
    tabBgLight: 'rgba(255,244,249,0.75)',
    tabBgDark: 'rgba(62,24,52,0.64)',
  },
  {
    id: 'sand',
    name: 'Warm Linen',
    tagline: 'Paper, honey oak & soft clay',
    swatch: 'linear-gradient(135deg, #f8f1e5 0%, #e9d8be 52%, #d4b895 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 20% 20%, rgba(254,243,199,0.4), transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(214,211,209,0.34), transparent 50%)',
    defaultAccent: '#78350f',
    tabBgLight: 'rgba(253,249,242,0.78)',
    tabBgDark: 'rgba(48,40,32,0.66)',
  },
  {
    id: 'lavender',
    name: 'Cloud Lavender',
    tagline: 'Periwinkle mist, lilac & iris',
    swatch: 'linear-gradient(135deg, #ece8ff 0%, #c8b8ff 52%, #9db2ff 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 14% 20%, rgba(196,181,253,0.44), transparent 50%), radial-gradient(ellipse at 86% 26%, rgba(165,180,252,0.4), transparent 48%), radial-gradient(ellipse at 60% 86%, rgba(245,208,254,0.34), transparent 50%)',
    defaultAccent: '#6d28d9',
    tabBgLight: 'rgba(247,245,255,0.74)',
    tabBgDark: 'rgba(34,26,64,0.66)',
  },
  {
    id: 'midnight',
    name: 'Velvet Indigo',
    tagline: 'Deep twilight glow & neon gold',
    swatch: 'linear-gradient(135deg, #1d2647 0%, #312e81 55%, #5b21b6 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 18% 18%, rgba(99,102,241,0.32), transparent 50%), radial-gradient(ellipse at 85% 75%, rgba(168,85,247,0.28), transparent 52%), radial-gradient(ellipse at 50% 45%, rgba(56,189,248,0.16), transparent 55%)',
    defaultAccent: '#eab308',
    isDark: true,
    tabBgLight: 'rgba(235,238,255,0.7)',
    tabBgDark: 'rgba(22,27,54,0.74)',
  },
];

export const SURFACE_STYLES: { id: SurfaceStyle; name: string; desc: string }[] = [
  { id: 'glass', name: 'Frosted Glass', desc: 'iOS blur with bright highlights' },
  { id: 'clay', name: 'Soft Clay', desc: 'Plush beveled matte elevation' },
  { id: 'transparent', name: 'Airy Clear', desc: 'Ultra-translucent floating panels' },
  { id: 'solid', name: 'Crisp Solid', desc: 'High-contrast clean matte cards' },
  { id: 'tile', name: 'Glossy Tile', desc: 'Polished tactile ceramic finish' },
];

export const ACCENT_SWATCHES = [
  { name: 'Ink', hex: '#18181b' },
  { name: 'Sunshine', hex: '#eab308' },
  { name: 'Sky', hex: '#2563eb' },
  { name: 'Emerald', hex: '#16a34a' },
  { name: 'Coral', hex: '#ea580c' },
  { name: 'Rose', hex: '#e11d48' },
  { name: 'Violet', hex: '#7c3aed' },
  { name: 'Teal', hex: '#0d9488' },
];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  palette: 'aurora',
  surface: 'glass',
  accentHex: '#18181b',
};

const STORAGE_KEY = 'grolan_appearance_v1';

export function loadAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw);
    const palette = PALETTE_PRESETS.some((p) => p.id === parsed.palette)
      ? parsed.palette
      : DEFAULT_APPEARANCE.palette;
    const surface = SURFACE_STYLES.some((s) => s.id === parsed.surface)
      ? parsed.surface
      : DEFAULT_APPEARANCE.surface;
    const accentHex =
      typeof parsed.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentHex)
        ? parsed.accentHex
        : DEFAULT_APPEARANCE.accentHex;
    return { palette, surface, accentHex };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearance(next: AppearanceSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function applyAppearanceToDom(settings: AppearanceSettings): void {
  const root = document.documentElement;
  root.setAttribute('data-surface', settings.surface);
  root.setAttribute('data-palette', settings.palette);
  root.style.setProperty('--grolan-user-accent', settings.accentHex);
  const preset = PALETTE_PRESETS.find((p) => p.id === settings.palette) || PALETTE_PRESETS[0];
  root.style.setProperty('--grolan-palette-overlay', preset.backdropOverlay);
}

export function getPalettePreset(id: ThemePaletteId): PalettePreset {
  return PALETTE_PRESETS.find((p) => p.id === id) || PALETTE_PRESETS[0];
}
