import { describe, expect, it } from 'vitest';
import { isCreatorWhitelisted, normalizeCreatorHandle, sanitizeWhitelist } from '../../src/core';

describe('creator whitelist helpers', () => {
  it('normalizes handles from plain text, @handle, and full TikTok profile URLs', () => {
    expect(normalizeCreatorHandle('  @Creator.Name_01  ')).toBe('creator.name_01');
    expect(normalizeCreatorHandle('@@DoubleAt')).toBe('doubleat');
    expect(normalizeCreatorHandle('https://www.tiktok.com/@MyCreator/video/123456789')).toBe(
      'mycreator',
    );
    expect(normalizeCreatorHandle('tiktok.com/@Indo_Creator?lang=id')).toBe('indo_creator');
    expect(normalizeCreatorHandle('   ')).toBeNull();
    expect(normalizeCreatorHandle('bad handle with spaces')).toBeNull();
    expect(normalizeCreatorHandle(null)).toBeNull();
  });

  it('deduplicates, normalizes, and caps whitelist entries while preserving order', () => {
    const clean = sanitizeWhitelist(
      [
        '@Alpha',
        'beta_2',
        'ALPHA',
        'https://www.tiktok.com/@gamma.id',
        'invalid name!',
        42,
        'delta',
      ],
      3,
    );
    expect(clean).toEqual(['alpha', 'beta_2', 'gamma.id']);
  });

  it('matches creators case-insensitively regardless of leading @', () => {
    const whitelist = ['creator_one', 'friend.two'];
    expect(isCreatorWhitelisted('@Creator_One', whitelist)).toBe(true);
    expect(isCreatorWhitelisted('FRIEND.TWO', whitelist)).toBe(true);
    expect(isCreatorWhitelisted('@someone_else', whitelist)).toBe(false);
    expect(isCreatorWhitelisted(undefined, whitelist)).toBe(false);
    expect(isCreatorWhitelisted('@creator_one', [])).toBe(false);
  });
});
