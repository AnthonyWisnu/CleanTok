import { describe, expect, it } from 'vitest';
import { extractCollectionId, extractPostId, getCanonicalPostKey } from '../../src/core';

describe('post-id and collection URL helpers', () => {
  it('extracts canonical numeric Post IDs from /video/ and /photo/ URLs', () => {
    expect(
      extractPostId('https://www.tiktok.com/@user/video/7581234567890123456?is_from_webapp=1'),
    ).toBe('7581234567890123456');
    expect(extractPostId('https://www.tiktok.com/@creator.id/photo/7609876543210987654/')).toBe(
      '7609876543210987654',
    );
    expect(extractPostId('https://www.tiktok.com/@username1380102')).toBeNull();
    expect(extractPostId(null)).toBeNull();
  });

  it('extracts collection IDs from /collection/ URLs', () => {
    expect(
      extractCollectionId(
        'https://www.tiktok.com/@user/collection/Koleksi%201-7321987654321098765',
      ),
    ).toBe('7321987654321098765');
    expect(extractCollectionId('https://www.tiktok.com/@user/collection/Resep%20Harian')).toBe(
      'Resep Harian',
    );
    expect(extractCollectionId('https://www.tiktok.com/@user')).toBeNull();
  });

  it('deduplicates tracking params into a stable canonical post key', () => {
    const a = getCanonicalPostKey(
      'https://www.tiktok.com/@creator/video/7581234567890123456?lang=id-ID',
    );
    const b = getCanonicalPostKey(
      'https://www.tiktok.com/@creator/video/7581234567890123456?sender_device=pc',
    );
    expect(a).toBe('post:7581234567890123456');
    expect(a).toBe(b);
  });
});
