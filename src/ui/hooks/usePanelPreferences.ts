import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LanguageCode } from '../../core';
import { detectDefaultLanguage, getDictionary, type TranslationDictionary } from '../../i18n';
import type { StorageRepository, ThemeMode } from '../../storage';
import { detectSystemTheme } from '../utils/formatters';

export interface PanelPreferencesState {
  language: LanguageCode;
  theme: ThemeMode;
  t: TranslationDictionary;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

/**
 * Persists and synchronizes Side Panel language (`<html lang>`) and Light/Dark theme
 * (`<html data-theme>`) with CleanTok local storage.
 */
export function usePanelPreferences(repository: StorageRepository): PanelPreferencesState {
  const [language, setLanguageState] = useState<LanguageCode>(() => detectDefaultLanguage());
  const [theme, setThemeState] = useState<ThemeMode>(() => detectSystemTheme());

  const t = useMemo(() => getDictionary(language), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([repository.getLanguage(), repository.getTheme()]).then(
      ([savedLang, savedTheme]) => {
        if (cancelled) {
          return;
        }
        if (savedLang) {
          setLanguageState(savedLang);
        }
        if (savedTheme) {
          setThemeState(savedTheme);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      setLanguageState(lang);
      await repository.saveLanguage(lang);
    },
    [repository],
  );

  const toggleTheme = useCallback(async () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setThemeState(next);
    await repository.saveTheme(next);
  }, [repository, theme]);

  return { language, theme, t, setLanguage, toggleTheme };
}
