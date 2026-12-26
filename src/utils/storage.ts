import type { AppSettings, DeckProgress, StudyDeck } from '../types';

const DECKS_KEY = 'on_de_cuong_decks_v1';
const PROGRESS_KEY = 'on_de_cuong_progress_v1';
const SETTINGS_KEY = 'on_de_cuong_settings_v1';
const ACTIVE_DECK_KEY = 'on_de_cuong_active_deck_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  themeMode: 'light',
  surfaceTheme: 'default',
  accentPreset: 'ocean',
  customAccentHex: '#2563eb',
  backdropPreset: 'none',
  customBackdropIcons: '❄️ 🎄 ⭐ ✨',
  cardBlur: true,
  cardBlurStrength: 55,
  reduceEffects: false,
  soundEnabled: true,
  soundVolume: 0.7,
  geminiApiKey: '',
  geminiModel: 'auto',
  pomodoroFocusMin: 25,
  pomodoroBreakMin: 5,
  streakDays: 1,
  lastStudyDate: new Date().toISOString().slice(0, 10),
  totalStudyMinutes: 0,
};

export function createEmptyProgress(): DeckProgress {
  return {
    attempts: {},
    mistakeIds: [],
    srs: {},
    examHistory: [],
  };
}

export function loadDecks(fallbackDeck: StudyDeck): StudyDeck[] {
  try {
    const raw = localStorage.getItem(DECKS_KEY);
    if (!raw) return [fallbackDeck];
    const parsed = JSON.parse(raw) as StudyDeck[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [fallbackDeck];
    return parsed;
  } catch {
    return [fallbackDeck];
  }
}

export function saveDecks(decks: StudyDeck[]): void {
  try {
    localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAllProgress(): Record<string, DeckProgress> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, DeckProgress>;
  } catch {
    return {};
  }
}

export function saveAllProgress(progress: Record<string, DeckProgress>): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
    // Auto-migrate deprecated Gemini model IDs to 'auto'
    if (merged.geminiModel === 'gemini-2.5-pro' || merged.geminiModel === 'gemini-2.0-flash') {
      merged.geminiModel = 'auto';
    }

    // Update streak automatically when opening on a new day
    const today = new Date().toISOString().slice(0, 10);
    if (merged.lastStudyDate !== today) {
      const prevDate = new Date(merged.lastStudyDate);
      const currDate = new Date(today);
      const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        merged.streakDays += 1;
      } else if (diffDays > 1) {
        merged.streakDays = 1;
      }
      merged.lastStudyDate = today;
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadActiveDeckId(fallbackId: string): string {
  return localStorage.getItem(ACTIVE_DECK_KEY) || fallbackId;
}

export function saveActiveDeckId(id: string): void {
  localStorage.setItem(ACTIVE_DECK_KEY, id);
}
