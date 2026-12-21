import { SFEDataStore } from '../types/sfe';
import { createSeedData } from './seedData';

const STORAGE_KEY = 'sfe_command_store_v1';
const SESSION_KEY = 'sfe_command_session_profile_id';
const THEME_KEY = 'sfe_command_theme';

/**
 * Local repository abstraction designed to be swapped directly for a
 * Supabase client service (PostgREST + Auth + RLS) without rewriting UI views.
 */
export const dataService = {
  loadStore(): SFEDataStore {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as SFEDataStore;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.profiles) || !parsed.settings) {
        const seed = createSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch {
      return createSeedData();
    }
  },

  saveStore(store: SFEDataStore): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors in restricted browser environments.
    }
  },

  resetToDemo(): SFEDataStore {
    const seed = createSeedData();
    this.saveStore(seed);
    return seed;
  },

  getSessionProfileId(): string | null {
    try {
      return window.localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  },

  setSessionProfileId(profileId: string | null): void {
    try {
      if (profileId) {
        window.localStorage.setItem(SESSION_KEY, profileId);
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  },

  getTheme(): 'dark' | 'light' {
    try {
      const stored = window.localStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // Ignore
    }
    return 'dark';
  },

  setTheme(theme: 'dark' | 'light'): void {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  exportJson(store: SFEDataStore): string {
    return JSON.stringify(store, null, 2);
  },
};
