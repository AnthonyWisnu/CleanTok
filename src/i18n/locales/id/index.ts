import type { TranslationDictionary } from '../../types';
import { idCleaner } from './cleaner';
import { idCommon } from './common';
import { idHistory } from './history';
import { idSettings } from './settings';

export const idDictionary: TranslationDictionary = {
  ...idCommon,
  ...idCleaner,
  ...idSettings,
  ...idHistory,
};
