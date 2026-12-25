import type { CommonMessages } from '../../types';

export const enCommon: CommonMessages = {
  app: {
    name: 'CleanTok',
    subtitle: 'Local, no password',
    privacyTag: '100% in browser',
  },
  header: {
    languageLabel: 'Select language',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
  },
  targets: {
    groupLabel: 'Choose which activity to clean',
    lockedHint: 'Stop the active session before switching modes.',
    labels: {
      liked_videos: 'Likes',
      favorites: 'Favorites',
      reposts: 'Reposts',
    },
    tabNames: {
      liked_videos: 'Liked',
      favorites: 'Favorites',
      reposts: 'Reposts',
    },
  },
  collections: {
    scopeGroupLabel: 'Favorites cleaning scope',
    allPosts: 'All Posts',
    perCollection: 'By Collection',
    selectPrompt: 'Pick a collection to clean',
    activePrefix: 'Active collection:',
    openSelectedBtn: 'Open collection',
    scanBtn: 'Refresh list',
    emptyNotice:
      'No collections detected yet. Open your Favorites then Collections tab on TikTok, or open a collection page directly.',
    videoCountSuffix: 'videos',
  },
  footer: {
    privacyNote:
      'Runs 100% locally in your browser. CleanTok never asks for passwords, sends no data externally, and is not affiliated with TikTok or ByteDance.',
  },
};
