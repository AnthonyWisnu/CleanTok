import type { TranslationDictionary } from '../../types';
import { enCleaner } from './cleaner';
import { enCommon } from './common';
import { enHistory } from './history';
import { enSettings } from './settings';

export const enDictionary: TranslationDictionary = {
  ...enCommon,
  ...enCleaner,
  ...enSettings,
  ...enHistory,
};
