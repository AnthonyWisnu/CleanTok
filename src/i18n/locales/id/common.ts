import type { CommonMessages } from '../../types';

export const idCommon: CommonMessages = {
  app: {
    name: 'CleanTok',
    subtitle: 'Lokal, tanpa password',
    privacyTag: '100% di browser',
  },
  header: {
    languageLabel: 'Pilih bahasa',
    themeToDark: 'Ganti ke mode gelap',
    themeToLight: 'Ganti ke mode terang',
  },
  targets: {
    groupLabel: 'Pilih aktivitas yang ingin dibersihkan',
    lockedHint: 'Hentikan sesi terlebih dahulu untuk mengganti fitur.',
    labels: {
      liked_videos: 'Disukai',
      favorites: 'Favorit',
      reposts: 'Repost',
    },
    tabNames: {
      liked_videos: 'Disukai',
      favorites: 'Favorit',
      reposts: 'Postingan ulang',
    },
  },
  collections: {
    scopeGroupLabel: 'Cakupan pembersihan Favorit',
    allPosts: 'Semua Postingan',
    perCollection: 'Per Koleksi',
    selectPrompt: 'Pilih koleksi yang ingin dibersihkan',
    activePrefix: 'Koleksi aktif:',
    openSelectedBtn: 'Buka koleksi',
    scanBtn: 'Muat ulang daftar',
    emptyNotice:
      'Belum ada koleksi terdeteksi. Buka tab Favorit lalu Koleksi di TikTok, atau buka langsung halaman koleksimu.',
    videoCountSuffix: 'video',
  },
  footer: {
    privacyNote:
      'Berjalan 100% lokal di browser. CleanTok tidak meminta password, tidak mengirim data ke server, dan tidak berafiliasi dengan TikTok atau ByteDance.',
  },
};
