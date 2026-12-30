export interface UserPreferences {
  timezone: string;
  timeFormat: '12h' | '24h';
  dateFormat: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  currency: string;
  language: string;
  defaultTimerMinutes: number;
  notificationsEnabled: boolean;
  offlineModeOnly: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  privacyBlur: boolean;
  showRightPanel: boolean;
}

export const DEFAULT_USER_PREFS: UserPreferences = {
  timezone: 'Asia/Colombo',
  timeFormat: '24h',
  dateFormat: 'YYYY-MM-DD',
  currency: 'USD',
  language: 'English',
  defaultTimerMinutes: 25,
  notificationsEnabled: true,
  offlineModeOnly: false,
  reducedMotion: false,
  highContrast: false,
  privacyBlur: false,
  showRightPanel: true,
};

export const USER_PREFS_KEY = 'grolan_user_prefs_v1';

export const TIMEZONE_OPTIONS = [
  'Asia/Colombo',
  'UTC',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
];

export const CURRENCY_OPTIONS = ['USD', 'LKR', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD'];

export function loadUserPrefs(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_USER_PREFS;
  try {
    const raw = localStorage.getItem(USER_PREFS_KEY);
    if (!raw) return DEFAULT_USER_PREFS;
    return { ...DEFAULT_USER_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_PREFS;
  }
}

export function saveUserPrefs(next: UserPreferences): void {
  try {
    localStorage.setItem(USER_PREFS_KEY, JSON.stringify(next));
    const root = document.documentElement;
    root.setAttribute('data-contrast', next.highContrast ? 'high' : 'normal');
    root.setAttribute('data-privacy-blur', next.privacyBlur ? 'on' : 'off');
    root.setAttribute('data-reduced-motion', next.reducedMotion ? 'on' : 'off');
    window.dispatchEvent(new CustomEvent('grolan-prefs-changed', { detail: next }));
  } catch {
    // ignore storage errors
  }
}

export function getCurrencySymbol(currency: string): string {
  switch (currency) {
    case 'LKR':
      return 'Rs ';
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    case 'INR':
      return '₹';
    case 'JPY':
      return '¥';
    default:
      return '$';
  }
}
