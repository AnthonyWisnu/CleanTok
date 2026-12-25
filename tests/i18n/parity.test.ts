import { describe, expect, it } from 'vitest';
import { enDictionary, formatTemplate, idDictionary } from '../../src/i18n';

function flattenLeaves(obj: unknown, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  if (!obj || typeof obj !== 'object') {
    return result;
  }
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      result[fullKey] = value;
    } else if (value && typeof value === 'object') {
      Object.assign(result, flattenLeaves(value, fullKey));
    }
  }
  return result;
}

function extractPlaceholders(value: string): string[] {
  return Array.from(value.matchAll(/\{(\w+)\}/g), (m) => m[1]!).sort();
}

describe('i18n bilingual parity and anti-slop copy hygiene', () => {
  it('maintains 100% key parity, matching placeholders, non-empty strings, and zero em dashes', () => {
    const idLeaves = flattenLeaves(idDictionary);
    const enLeaves = flattenLeaves(enDictionary);

    const idKeys = Object.keys(idLeaves).sort();
    const enKeys = Object.keys(enLeaves).sort();
    expect(idKeys).toEqual(enKeys);

    for (const key of idKeys) {
      const idVal = idLeaves[key]!;
      const enVal = enLeaves[key]!;
      expect(idVal.trim().length, `Empty ID value at ${key}`).toBeGreaterThan(0);
      expect(enVal.trim().length, `Empty EN value at ${key}`).toBeGreaterThan(0);
      expect(idVal.includes('\u2014'), `Em dash forbidden in ID at ${key}`).toBe(false);
      expect(enVal.includes('\u2014'), `Em dash forbidden in EN at ${key}`).toBe(false);
      expect(extractPlaceholders(idVal), `Placeholder mismatch at ${key}`).toEqual(
        extractPlaceholders(enVal),
      );
    }

    expect(formatTemplate('Batch {batch}/{maxBatches}', { batch: 2, maxBatches: 4 })).toBe(
      'Batch 2/4',
    );
  });
});
