import { describe, expect, it } from 'vitest';
import {
  COLLECTIONS_DISCOVERED_EVENT,
  NETWORK_VERDICT_EVENT,
  WindowNetworkObserver,
  classifyNetworkVerdict,
  type NetworkMutationVerdict,
} from '../../src/dom';

describe('passive 3-in-1 network observer', () => {
  it('classifies Likes, Favorites, and Reposts verdicts accurately without false rejections', () => {
    // Likes: type=0 unlike with status_code=0 succeeds (even when TikTok returns is_digg=1).
    expect(
      classifyNetworkVerdict({
        target: 'liked_videos',
        httpStatus: 200,
        statusCode: 0,
        actionFlag: 0,
        itemId: '100',
        timestamp: 1000,
      }),
    ).toBe('confirmed_removed');
    // Likes safety guard: type=1 is LIKE, must be rejected.
    expect(
      classifyNetworkVerdict({
        target: 'liked_videos',
        httpStatus: 200,
        statusCode: 0,
        actionFlag: 1,
        itemId: '100',
        timestamp: 1000,
      }),
    ).toBe('rejected');

    // Favorites: action=2 is unfavorite, action=1 is favorite.
    expect(
      classifyNetworkVerdict({
        target: 'favorites',
        httpStatus: 200,
        statusCode: 0,
        actionFlag: 2,
        itemId: '200',
        timestamp: 1000,
      }),
    ).toBe('confirmed_removed');
    expect(
      classifyNetworkVerdict({
        target: 'favorites',
        httpStatus: 200,
        statusCode: 0,
        actionFlag: 1,
        itemId: '200',
        timestamp: 1000,
      }),
    ).toBe('rejected');

    // Reposts: /upvote/delete confirms unrepost; /upvote/create is rejected.
    expect(
      classifyNetworkVerdict({
        target: 'reposts',
        httpStatus: 200,
        statusCode: 0,
        isDeleteEndpoint: true,
        itemId: '300',
        timestamp: 1000,
      }),
    ).toBe('confirmed_removed');
    expect(
      classifyNetworkVerdict({
        target: 'reposts',
        httpStatus: 200,
        statusCode: 0,
        isDeleteEndpoint: false,
        itemId: '300',
        timestamp: 1000,
      }),
    ).toBe('rejected');

    // Global safety codes: 2483 captcha, 429 rate-limit, fatal_item_ids match.
    expect(
      classifyNetworkVerdict({
        target: 'favorites',
        httpStatus: 200,
        statusCode: 2483,
        itemId: '200',
        timestamp: 1000,
      }),
    ).toBe('captcha');
    expect(
      classifyNetworkVerdict({
        target: 'reposts',
        httpStatus: 429,
        statusCode: null,
        itemId: '300',
        timestamp: 1000,
      }),
    ).toBe('rate_limited');
    expect(
      classifyNetworkVerdict({
        target: 'liked_videos',
        httpStatus: 200,
        statusCode: 0,
        itemId: '100',
        fatalItemIds: ['100'],
        timestamp: 1000,
      }),
    ).toBe('rejected');
  });

  it('matches verdicts per target and passively caches discovered collections', async () => {
    const observer = new WindowNetworkObserver(window);

    const pending = observer.waitForNextVerdict({
      target: 'favorites',
      expectedItemId: '7486153290074361106',
      sinceTimestamp: 1000,
      timeoutMs: 500,
    });

    const detail: NetworkMutationVerdict = {
      target: 'favorites',
      httpStatus: 200,
      statusCode: 0,
      actionFlag: 2,
      itemId: '7486153290074361106',
      timestamp: 1050,
    };
    window.dispatchEvent(new CustomEvent(NETWORK_VERDICT_EVENT, { detail }));
    expect(await pending).toEqual(detail);

    window.dispatchEvent(
      new CustomEvent(COLLECTIONS_DISCOVERED_EVENT, {
        detail: [
          {
            id: '7084614794250046235',
            name: 'JON',
            url: 'https://www.tiktok.com/@username1380102/collection/JON-7084614794250046235',
            itemCount: 1,
          },
        ],
      }),
    );
    expect(observer.getDiscoveredCollections()).toHaveLength(1);
    expect(observer.getDiscoveredCollections()[0]?.name).toBe('JON');

    observer.dispose();
  });
});
