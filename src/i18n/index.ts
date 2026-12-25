import type { LanguageCode } from '../core';
import { enDictionary } from './locales/en';
import { idDictionary } from './locales/id';
import type { TranslationDictionary } from './types';

export const DICTIONARIES: Readonly<Record<LanguageCode, TranslationDictionary>> = {
  id: idDictionary,
  en: enDictionary,
};

export function detectDefaultLanguage(browserLocale?: string): LanguageCode {
  const locale = (
    browserLocale ?? (typeof navigator !== 'undefined' ? navigator.language : '')
  ).toLowerCase();

  return locale.startsWith('id') ? 'id' : 'en';
}

export function getDictionary(language: LanguageCode): TranslationDictionary {
  return DICTIONARIES[language];
}

export function formatTemplate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}

export type { TranslationDictionary } from './types';
export { idDictionary, enDictionary };
