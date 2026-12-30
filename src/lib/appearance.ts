export type SurfaceStyle = 'glass' | 'clay' | 'transparent' | 'solid' | 'tile';

export type ThemePaletteId =
  | 'whimsical'
  | 'fantasy'
  | 'dark'
  | 'minimal'
  | 'dark_fantasy'
  | 'classic'
  | 'ocean'
  | 'mountain'
  | 'academic'
  | 'three_d'
  | 'cyberpunk'
  | 'shadow'
  | 'custom';

export type ThemeFontId = 'outfit' | 'fraunces' | 'jakarta' | 'mono' | 'serif' | 'rounded';
export type ThemeDensity = 'cozy' | 'compact' | 'spacious';
export type ThemeBorderStyle = 'soft' | 'crisp' | 'glow' | 'none' | 'double';

export interface CustomThemeConfig {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  font: ThemeFontId;
  fontSizePx: number;
  radiusPx: number;
  borderStyle: ThemeBorderStyle;
  opacity: number; // 0.3..1
  density: ThemeDensity;
  animations: boolean;
}

export interface AppearanceSettings {
  palette: ThemePaletteId;
  surface: SurfaceStyle;
  accentHex: string;
  font: ThemeFontId;
  fontSizePx: number;
  radiusPx: number;
  borderStyle: ThemeBorderStyle;
  opacity: number;
  density: ThemeDensity;
  animations: boolean;
  savedCustomThemes: CustomThemeConfig[];
}

export interface PalettePreset {
  id: Exclude<ThemePaletteId, 'custom'>;
  name: string;
  tagline: string;
  swatch: string;
  backdropOverlay: string;
  defaultAccent: string;
  defaultSecondary: string;
  defaultSurface: SurfaceStyle;
  defaultFont: ThemeFontId;
  defaultRadius: number;
  defaultBorder: ThemeBorderStyle;
  isDark?: boolean;
  tabBgLight: string;
  tabBgDark: string;
  moodBadge: string;
}

export const THEME_FONTS: { id: ThemeFontId; label: string; css: string }[] = [
  { id: 'outfit', label: 'Outfit (Modern)', css: '"Outfit", "Plus Jakarta Sans", system-ui, sans-serif' },
  { id: 'fraunces', label: 'Fraunces (Editorial)', css: '"Fraunces", Georgia, serif' },
  { id: 'jakarta', label: 'Jakarta (Crisp Sans)', css: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { id: 'serif', label: 'Classic Serif', css: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', label: 'JetBrains Mono', css: '"JetBrains Mono", ui-monospace, monospace' },
  { id: 'rounded', label: 'Playful Rounded', css: '"Fredoka", "Nunito", "Outfit", system-ui, sans-serif' },
];

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'whimsical',
    name: 'Whimsical',
    tagline: 'Pastel clouds, bouncy pills & playful type',
    swatch: 'linear-gradient(135deg, #ffe7f3 0%, #dbeafe 48%, #fef3c7 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 12% 18%, rgba(255,190,220,0.45), transparent 46%), radial-gradient(ellipse at 86% 20%, rgba(162,216,255,0.42), transparent 48%), radial-gradient(ellipse at 65% 88%, rgba(254,240,138,0.4), transparent 48%)',
    defaultAccent: '#ec4899',
    defaultSecondary: '#60a5fa',
    defaultSurface: 'clay',
    defaultFont: 'rounded',
    defaultRadius: 32,
    defaultBorder: 'soft',
    tabBgLight: 'rgba(255,248,252,0.82)',
    tabBgDark: 'rgba(46,28,58,0.72)',
    moodBadge: 'Bouncy & airy',
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    tagline: 'Enchanted parchment, emerald & gilded gold',
    swatch: 'linear-gradient(135deg, #f3e8ff 0%, #bbf7d0 50%, #fde68a 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 14% 12%, rgba(196,181,253,0.42), transparent 50%), radial-gradient(ellipse at 82% 24%, rgba(134,239,172,0.34), transparent 48%), radial-gradient(ellipse at 50% 88%, rgba(253,224,71,0.3), transparent 52%)',
    defaultAccent: '#7c3aed',
    defaultSecondary: '#16a34a',
    defaultSurface: 'tile',
    defaultFont: 'fraunces',
    defaultRadius: 24,
    defaultBorder: 'double',
    tabBgLight: 'rgba(252,248,255,0.82)',
    tabBgDark: 'rgba(34,24,58,0.72)',
    moodBadge: 'Storybook serif',
  },
  {
    id: 'dark',
    name: 'Dark',
    tagline: 'Deep obsidian matte with cool indigo focus',
    swatch: 'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #334155 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 20% 20%, rgba(99,102,241,0.22), transparent 52%), radial-gradient(ellipse at 80% 80%, rgba(56,189,248,0.14), transparent 50%)',
    defaultAccent: '#6366f1',
    defaultSecondary: '#38bdf8',
    defaultSurface: 'solid',
    defaultFont: 'jakarta',
    defaultRadius: 20,
    defaultBorder: 'crisp',
    isDark: true,
    tabBgLight: 'rgba(226,232,240,0.85)',
    tabBgDark: 'rgba(15,23,42,0.85)',
    moodBadge: 'Night clarity',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    tagline: 'Ultra-clean paper, hairline borders & zero clutter',
    swatch: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 60%, #e2e8f0 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 50% 0%, rgba(226,232,240,0.35), transparent 60%)',
    defaultAccent: '#18181b',
    defaultSecondary: '#64748b',
    defaultSurface: 'solid',
    defaultFont: 'jakarta',
    defaultRadius: 14,
    defaultBorder: 'crisp',
    tabBgLight: 'rgba(255,255,255,0.96)',
    tabBgDark: 'rgba(24,24,27,0.88)',
    moodBadge: 'Quiet precision',
  },
  {
    id: 'dark_fantasy',
    name: 'Dark Fantasy',
    tagline: 'Velvet plum, candlelit amber & ornate borders',
    swatch: 'linear-gradient(135deg, #1b0f2e 0%, #3b1c4a 52%, #7c2d12 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 18% 15%, rgba(192,132,252,0.28), transparent 48%), radial-gradient(ellipse at 85% 78%, rgba(245,158,11,0.22), transparent 50%), radial-gradient(ellipse at 50% 50%, rgba(126,34,206,0.2), transparent 58%)',
    defaultAccent: '#f59e0b',
    defaultSecondary: '#c084fc',
    defaultSurface: 'glass',
    defaultFont: 'fraunces',
    defaultRadius: 22,
    defaultBorder: 'double',
    isDark: true,
    tabBgLight: 'rgba(243,232,255,0.75)',
    tabBgDark: 'rgba(28,16,46,0.8)',
    moodBadge: 'Mythic glow',
  },
  {
    id: 'classic',
    name: 'Classic',
    tagline: 'Warm cream linen, navy ink & timeless editorial',
    swatch: 'linear-gradient(135deg, #faf6ee 0%, #eadfcd 55%, #d6c3a5 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 15% 20%, rgba(254,243,199,0.45), transparent 50%), radial-gradient(ellipse at 82% 80%, rgba(214,211,209,0.36), transparent 52%)',
    defaultAccent: '#1e3a5f',
    defaultSecondary: '#92400e',
    defaultSurface: 'solid',
    defaultFont: 'serif',
    defaultRadius: 16,
    defaultBorder: 'double',
    tabBgLight: 'rgba(253,249,242,0.9)',
    tabBgDark: 'rgba(42,36,28,0.82)',
    moodBadge: 'Timeless print',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    tagline: 'Sea glass, deep aqua & luminous foam waves',
    swatch: 'linear-gradient(135deg, #e0f2fe 0%, #7dd3fc 50%, #0284c7 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 14% 12%, rgba(114,220,255,0.42), transparent 48%), radial-gradient(ellipse at 84% 78%, rgba(14,165,233,0.3), transparent 52%), radial-gradient(ellipse at 50% 45%, rgba(204,251,241,0.36), transparent 54%)',
    defaultAccent: '#0284c7',
    defaultSecondary: '#14b8a6',
    defaultSurface: 'glass',
    defaultFont: 'outfit',
    defaultRadius: 28,
    defaultBorder: 'soft',
    tabBgLight: 'rgba(240,251,255,0.78)',
    tabBgDark: 'rgba(12,42,68,0.72)',
    moodBadge: 'Fluid coastal',
  },
  {
    id: 'mountain',
    name: 'Mountain',
    tagline: 'Alpine mist, pine green & crisp granite',
    swatch: 'linear-gradient(135deg, #ecfdf5 0%, #a7f3d0 45%, #cbd5e1 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 18% 18%, rgba(167,243,208,0.38), transparent 48%), radial-gradient(ellipse at 84% 25%, rgba(148,163,184,0.28), transparent 50%), radial-gradient(ellipse at 50% 85%, rgba(110,231,183,0.24), transparent 52%)',
    defaultAccent: '#047857',
    defaultSecondary: '#475569',
    defaultSurface: 'tile',
    defaultFont: 'outfit',
    defaultRadius: 22,
    defaultBorder: 'crisp',
    tabBgLight: 'rgba(246,253,249,0.82)',
    tabBgDark: 'rgba(18,40,34,0.74)',
    moodBadge: 'Calm summit',
  },
  {
    id: 'academic',
    name: 'Academic',
    tagline: 'Library oxblood, ivory ledger & scholarly serif',
    swatch: 'linear-gradient(135deg, #f8f4ec 0%, #e7decb 52%, #9f1239 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 14% 16%, rgba(254,240,138,0.28), transparent 46%), radial-gradient(ellipse at 86% 80%, rgba(159,18,57,0.12), transparent 52%)',
    defaultAccent: '#881337',
    defaultSecondary: '#1e3a8a',
    defaultSurface: 'solid',
    defaultFont: 'fraunces',
    defaultRadius: 12,
    defaultBorder: 'double',
    tabBgLight: 'rgba(252,248,240,0.9)',
    tabBgDark: 'rgba(42,24,28,0.82)',
    moodBadge: 'Study ledger',
  },
  {
    id: 'three_d',
    name: '3D Tactile',
    tagline: 'Sculpted clay depth, plush bevels & bold lift',
    swatch: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 48%, #fbcfe8 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 16% 18%, rgba(165,180,252,0.42), transparent 48%), radial-gradient(ellipse at 84% 78%, rgba(244,114,182,0.28), transparent 52%)',
    defaultAccent: '#4f46e5',
    defaultSecondary: '#ec4899',
    defaultSurface: 'clay',
    defaultFont: 'outfit',
    defaultRadius: 30,
    defaultBorder: 'soft',
    tabBgLight: 'rgba(248,250,255,0.86)',
    tabBgDark: 'rgba(30,36,68,0.82)',
    moodBadge: 'Sculpted pop',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    tagline: 'Neon magenta, electric cyan & crisp mono UI',
    swatch: 'linear-gradient(135deg, #09091a 0%, #2e1065 50%, #06b6d4 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 12% 18%, rgba(236,72,153,0.34), transparent 46%), radial-gradient(ellipse at 88% 76%, rgba(6,182,212,0.34), transparent 48%), radial-gradient(ellipse at 50% 45%, rgba(139,92,246,0.22), transparent 54%)',
    defaultAccent: '#06b6d4',
    defaultSecondary: '#ec4899',
    defaultSurface: 'transparent',
    defaultFont: 'mono',
    defaultRadius: 8,
    defaultBorder: 'glow',
    isDark: true,
    tabBgLight: 'rgba(224,242,254,0.8)',
    tabBgDark: 'rgba(12,12,32,0.84)',
    moodBadge: 'Neon HUD',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    tagline: 'Charcoal monochrome, silver rim & stark contrast',
    swatch: 'linear-gradient(135deg, #0a0a0a 0%, #262626 55%, #525252 100%)',
    backdropOverlay: 'radial-gradient(ellipse at 50% 0%, rgba(163,163,163,0.16), transparent 56%), radial-gradient(ellipse at 80% 90%, rgba(64,64,64,0.28), transparent 50%)',
    defaultAccent: '#e5e5e5',
    defaultSecondary: '#737373',
    defaultSurface: 'solid',
    defaultFont: 'mono',
    defaultRadius: 16,
    defaultBorder: 'crisp',
    isDark: true,
    tabBgLight: 'rgba(245,245,245,0.85)',
    tabBgDark: 'rgba(18,18,18,0.9)',
    moodBadge: 'Noir focus',
  },
];

export const SURFACE_STYLES: { id: SurfaceStyle; name: string; desc: string }[] = [
  { id: 'glass', name: 'Frosted Glass', desc: 'iOS blur with bright highlights' },
  { id: 'clay', name: 'Soft Clay', desc: 'Plush 3D beveled elevation' },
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
  { name: 'Cyan', hex: '#06b6d4' },
];

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  palette: 'whimsical',
  surface: 'glass',
  accentHex: '#18181b',
  font: 'outfit',
  fontSizePx: 15,
  radiusPx: 26,
  borderStyle: 'soft',
  opacity: 0.78,
  density: 'cozy',
  animations: true,
  savedCustomThemes: [],
};

const STORAGE_KEY = 'grolan_appearance_v2';

export function loadAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    const validPalette =
      parsed.palette === 'custom' || PALETTE_PRESETS.some((p) => p.id === parsed.palette)
        ? (parsed.palette as ThemePaletteId)
        : DEFAULT_APPEARANCE.palette;
    const validSurface = SURFACE_STYLES.some((s) => s.id === parsed.surface)
      ? (parsed.surface as SurfaceStyle)
      : DEFAULT_APPEARANCE.surface;
    const validFont = THEME_FONTS.some((f) => f.id === parsed.font)
      ? (parsed.font as ThemeFontId)
      : DEFAULT_APPEARANCE.font;
    return {
      palette: validPalette,
      surface: validSurface,
      accentHex: typeof parsed.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentHex) ? parsed.accentHex : DEFAULT_APPEARANCE.accentHex,
      font: validFont,
      fontSizePx: Math.max(12, Math.min(19, Number(parsed.fontSizePx) || DEFAULT_APPEARANCE.fontSizePx)),
      radiusPx: Math.max(4, Math.min(36, Number(parsed.radiusPx) || DEFAULT_APPEARANCE.radiusPx)),
      borderStyle: ['soft', 'crisp', 'glow', 'none', 'double'].includes(String(parsed.borderStyle))
        ? (parsed.borderStyle as ThemeBorderStyle)
        : DEFAULT_APPEARANCE.borderStyle,
      opacity: Math.max(0.25, Math.min(1, Number(parsed.opacity) || DEFAULT_APPEARANCE.opacity)),
      density: ['cozy', 'compact', 'spacious'].includes(String(parsed.density)) ? (parsed.density as ThemeDensity) : 'cozy',
      animations: parsed.animations !== false,
      savedCustomThemes: Array.isArray(parsed.savedCustomThemes) ? parsed.savedCustomThemes : [],
    };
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
  root.setAttribute('data-border-style', settings.borderStyle);
  root.setAttribute('data-density', settings.density);
  root.setAttribute('data-animations', settings.animations ? 'on' : 'off');
  const fontObj = THEME_FONTS.find((f) => f.id === settings.font) || THEME_FONTS[0];
  root.style.setProperty('--grolan-user-accent', settings.accentHex);
  root.style.setProperty('--grolan-font-active', fontObj.css);
  root.style.setProperty('--grolan-font-size', `${settings.fontSizePx}px`);
  root.style.setProperty('--grolan-radius', `${settings.radiusPx}px`);
  root.style.setProperty('--grolan-card-opacity', String(settings.opacity));
  const preset = PALETTE_PRESETS.find((p) => p.id === settings.palette) || PALETTE_PRESETS[0];
  root.style.setProperty('--grolan-palette-overlay', preset.backdropOverlay);
}

export function getPalettePreset(id: ThemePaletteId): PalettePreset {
  return PALETTE_PRESETS.find((p) => p.id === id) || PALETTE_PRESETS[0];
}
