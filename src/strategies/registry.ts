import type { CleanerTargetType } from '../core';
import { FavoritesStrategy } from './favorites';
import { LikedVideosStrategy } from './liked-videos';
import { RepostsStrategy } from './reposts';
import type { CleanerStrategy, StrategyOptions } from './types';

/**
 * Plug-and-play registry of all CleanTok cleaning strategies.
 * Adding a new cleaning target requires implementing one thin strategy class and registering it here.
 */
export function createStrategyRegistry(
  options: StrategyOptions = {},
): Record<CleanerTargetType, CleanerStrategy> {
  return {
    liked_videos: new LikedVideosStrategy(options),
    favorites: new FavoritesStrategy(options),
    reposts: new RepostsStrategy(options),
  };
}
