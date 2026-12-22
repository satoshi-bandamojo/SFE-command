import { SFEDataStore } from '../types/sfe';

const THEME_KEY = 'sfe_command_theme';

export const dataService = {
  getTheme(): 'dark' | 'light' {
    try {
      const stored = window.localStorage.getItem(THEME_KEY);
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // Ignore unavailable browser storage.
    }
    return 'dark';
  },

  setTheme(theme: 'dark' | 'light'): void {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore unavailable browser storage.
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
