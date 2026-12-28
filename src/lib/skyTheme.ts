import { SkyMode } from '../types/planner';

export type SkyPhase = 'dawn' | 'day' | 'golden' | 'twilight' | 'night';

export interface SkyThemeConfig {
  phase: SkyPhase;
  label: string;
  greeting: string;
  isDark: boolean;
  bgGradient: string;
  orbGlow: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  subtleBg: string;
  subtleBorder: string;
  inputBg: string;
  cardShadow: string;
  cloudColor: string;
  cloudOpacity: number;
  starOpacity: number;
}

export function resolveSkyPhase(hour: number, mode: SkyMode): SkyPhase {
  if (mode !== 'auto') return mode;
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 8.5) return 'dawn';
  if (h >= 8.5 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 19.5) return 'golden';
  if (h >= 19.5 && h < 21.5) return 'twilight';
  return 'night';
}

export const SKY_THEMES: Record<SkyPhase, SkyThemeConfig> = {
  dawn: {
    phase: 'dawn',
    label: 'Dawn Glow',
    greeting: 'Rise softly',
    isDark: false,
    bgGradient: 'linear-gradient(155deg, #fde8d8 0%, #fbd6c8 36%, #e8d9f0 72%, #c9ddf2 100%)',
    orbGlow: 'rgba(255, 179, 128, 0.55)',
    accent: '#c25934',
    accentText: '#ffffff',
    accentSoft: 'rgba(194, 89, 52, 0.13)',
    textPrimary: '#2a1f24',
    textSecondary: '#4d3b43',
    textMuted: '#6d5860',
    cardBg: 'rgba(255, 250, 246, 0.72)',
    cardBorder: 'rgba(255, 255, 255, 0.78)',
    subtleBg: 'rgba(255, 246, 240, 0.52)',
    subtleBorder: 'rgba(116, 77, 68, 0.11)',
    inputBg: 'rgba(255, 255, 255, 0.82)',
    cardShadow: '0 20px 50px -24px rgba(120, 62, 52, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.82)',
    cloudColor: '#fff5ef',
    cloudOpacity: 0.72,
    starOpacity: 0.12,
  },
  day: {
    phase: 'day',
    label: 'Sunny Day',
    greeting: 'Make it bright',
    isDark: false,
    bgGradient: 'linear-gradient(125deg, #efe7d5 0%, #e4eff7 36%, #e7eefb 66%, #f9dce8 100%)',
    orbGlow: 'rgba(255, 224, 92, 0.45)',
    accent: '#18181b',
    accentText: '#ffffff',
    accentSoft: 'rgba(24, 24, 27, 0.08)',
    textPrimary: '#14161a',
    textSecondary: '#474f5e',
    textMuted: '#727b8a',
    cardBg: 'rgba(255, 255, 255, 0.74)',
    cardBorder: 'rgba(255, 255, 255, 0.9)',
    subtleBg: 'rgba(255, 255, 255, 0.54)',
    subtleBorder: 'rgba(20, 22, 26, 0.08)',
    inputBg: 'rgba(255, 255, 255, 0.78)',
    cardShadow: '0 22px 46px -22px rgba(45, 58, 92, 0.2), inset 0 1.5px 0 rgba(255, 255, 255, 0.96)',
    cloudColor: '#ffffff',
    cloudOpacity: 0.42,
    starOpacity: 0,
  },
  golden: {
    phase: 'golden',
    label: 'Golden Hour',
    greeting: 'Savor the light',
    isDark: false,
    bgGradient: 'linear-gradient(155deg, #fce2ae 0%, #f9c79b 42%, #e9b2b8 78%, #d2b6dc 100%)',
    orbGlow: 'rgba(255, 164, 71, 0.58)',
    accent: '#9f4a1c',
    accentText: '#ffffff',
    accentSoft: 'rgba(159, 74, 28, 0.14)',
    textPrimary: '#291c18',
    textSecondary: '#4c352d',
    textMuted: '#6a4f45',
    cardBg: 'rgba(255, 249, 242, 0.68)',
    cardBorder: 'rgba(255, 255, 255, 0.82)',
    subtleBg: 'rgba(255, 245, 234, 0.48)',
    subtleBorder: 'rgba(92, 54, 42, 0.12)',
    inputBg: 'rgba(255, 255, 255, 0.78)',
    cardShadow: '0 22px 48px -22px rgba(124, 62, 24, 0.22), inset 0 1.5px 0 rgba(255, 255, 255, 0.85)',
    cloudColor: '#ffeed9',
    cloudOpacity: 0.68,
    starOpacity: 0.16,
  },
  twilight: {
    phase: 'twilight',
    label: 'Twilight',
    greeting: 'Wind down gently',
    isDark: true,
    bgGradient: 'linear-gradient(160deg, #323c69 0%, #4b4775 40%, #7d5c7f 78%, #b6808a 100%)',
    orbGlow: 'rgba(255, 198, 138, 0.42)',
    accent: '#f5b971',
    accentText: '#1c1824',
    accentSoft: 'rgba(245, 185, 113, 0.2)',
    textPrimary: '#f7f4fb',
    textSecondary: '#e2dceb',
    textMuted: '#c4bbd4',
    cardBg: 'rgba(30, 33, 58, 0.56)',
    cardBorder: 'rgba(255, 255, 255, 0.2)',
    subtleBg: 'rgba(255, 255, 255, 0.08)',
    subtleBorder: 'rgba(255, 255, 255, 0.14)',
    inputBg: 'rgba(20, 23, 44, 0.62)',
    cardShadow: '0 24px 54px -22px rgba(10, 12, 28, 0.54), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
    cloudColor: '#cbb6d6',
    cloudOpacity: 0.22,
    starOpacity: 0.58,
  },
  night: {
    phase: 'night',
    label: 'Starry Night',
    greeting: 'Rest peacefully',
    isDark: true,
    bgGradient: 'linear-gradient(160deg, #0e162c 0%, #172342 46%, #243055 82%, #2f335c 100%)',
    orbGlow: 'rgba(182, 206, 255, 0.35)',
    accent: '#f4c96b',
    accentText: '#121829',
    accentSoft: 'rgba(244, 201, 107, 0.18)',
    textPrimary: '#f3f6fc',
    textSecondary: '#d1daf0',
    textMuted: '#9eaecd',
    cardBg: 'rgba(19, 29, 54, 0.58)',
    cardBorder: 'rgba(192, 212, 255, 0.2)',
    subtleBg: 'rgba(255, 255, 255, 0.07)',
    subtleBorder: 'rgba(192, 212, 255, 0.14)',
    inputBg: 'rgba(12, 20, 40, 0.66)',
    cardShadow: '0 24px 56px -22px rgba(4, 8, 22, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
    cloudColor: '#3b4e7d',
    cloudOpacity: 0.18,
    starOpacity: 0.96,
  },
};

export function isSleepingHour(hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return h < 6 || h >= 20;
}

export function getSkyCssVars(theme: SkyThemeConfig): Record<string, string> {
  return {
    '--sunny-card-bg': theme.cardBg,
    '--sunny-card-border': theme.cardBorder,
    '--sunny-subtle-bg': theme.subtleBg,
    '--sunny-subtle-border': theme.subtleBorder,
    '--sunny-input-bg': theme.inputBg,
    '--sunny-card-shadow': theme.cardShadow,
    '--sunny-text': theme.textPrimary,
    '--sunny-text-secondary': theme.textSecondary,
    '--sunny-muted': theme.textMuted,
    '--sunny-accent': theme.accent,
    '--sunny-accent-text': theme.accentText,
    '--sunny-accent-soft': theme.accentSoft,
  };
}
