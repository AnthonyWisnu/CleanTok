import type { CleanerMessages } from '../../types';

export const idCleaner: CleanerMessages = {
  setup: {
    heading: 'Sebelum memulai',
    stepOpenTikTok: 'Buka tiktok.com di tab ini',
    stepLogin: 'Masuk ke akun TikTok milikmu',
    stepTargetByMode: {
      liked_videos: 'Buka Profil lalu tab Disukai',
      favorites: 'Buka Profil lalu tab Favorit',
      reposts: 'Buka Profil lalu tab Postingan ulang',
    },
    stepCollectionTarget: 'Buka halaman Koleksi yang dipilih',
    doneLabel: 'Siap',
    pendingLabel: 'Belum',
    openTikTokBtn: 'Buka tiktok.com',
    goToTargetBtn: {
      liked_videos: 'Ke tab Disukai',
      favorites: 'Ke tab Favorit',
      reposts: 'Ke tab Postingan ulang',
    },
    goToCollectionBtn: 'Buka koleksi terpilih',
    recheckBtn: 'Periksa ulang',
    keepTabOpenHint:
      'Biarkan jendela TikTok tetap terlihat selama berjalan agar jeda browser tidak melambat.',
  },
  status: {
    loading: 'Menghubungkan ke tab aktif...',
    connectionErrorTitle: 'Belum terhubung ke tab TikTok',
    connectionErrorAction: 'Muat ulang tab tiktok.com lalu klik Periksa ulang.',
    batchCooldownLabel: 'Istirahat antar-batch',
    repostAlreadyCleanNote: 'Tab Postingan ulang sedang kosong di akun ini.',
    labels: {
      IDLE: 'Siap dijalankan',
      CHECKING: 'Memeriksa halaman',
      RUNNING: 'Sedang berjalan',
      BREAKING: 'Istirahat sejenak',
      PAUSED_USER: 'Dijeda',
      PAUSED_CAPTCHA: 'Captcha terdeteksi',
      STOPPED_SESSION_LIMIT: 'Batas sesi tercapai',
      STOPPED_RATE_LIMITED: 'Berhenti otomatis',
      COMPLETED: 'Selesai',
      ERROR: 'Perlu perhatian',
    },
    descriptions: {
      IDLE: 'Pilih fitur dan kecepatan aman di bawah, lalu klik Mulai bersihkan.',
      CHECKING: 'Memeriksa tab aktif, status login, dan daftar postingan...',
      RUNNING: 'Membersihkan satu per satu dengan jeda acak manusiawi.',
      BREAKING: 'Beristirahat singkat agar aktivitas akun tetap wajar.',
      BATCH_COOLDOWN:
        'Istirahat antar-batch aktif agar akun tetap aman sebelum lanjut otomatis ke batch berikutnya.',
      PAUSED_USER: 'Proses dijeda. Klik Lanjutkan kapan saja.',
      PAUSED_CAPTCHA:
        'Selesaikan verifikasi Captcha di halaman TikTok secara manual, lalu klik Lanjutkan.',
      STOPPED_SESSION_LIMIT:
        'Target aman sesi ini sudah tercapai. Istirahatkan akun sejenak sebelum sesi berikutnya.',
      STOPPED_RATE_LIMITED:
        'TikTok membatasi klik beruntun. Proses dihentikan demi keamanan akun; coba lagi dalam 1 sampai 24 jam.',
      COMPLETED: 'Semua postingan pada daftar yang dimuat sudah selesai diperiksa.',
      ERROR: 'Tidak dapat melanjutkan otomatis. Periksa pesan di bawah.',
    },
  },
  errors: {
    NOT_ON_TIKTOK: 'Tab aktif bukan tiktok.com. Buka tiktok.com terlebih dahulu.',
    NOT_LOGGED_IN: 'Akun TikTok belum login. Masuk dulu di tab TikTok.',
    NOT_ON_TARGET_TAB: 'Buka halaman Profil lalu tab target yang dipilih di TikTok.',
    COLLECTION_NOT_FOUND:
      'Halaman koleksi belum dibuka. Pilih koleksi lalu klik Buka koleksi terlebih dahulu.',
    NO_ITEMS_FOUND: 'Tidak ada postingan ditemukan di daftar ini.',
    SELECTOR_NOT_FOUND: 'Tombol aksi TikTok tidak ditemukan. Coba muat ulang halaman tiktok.com.',
    TAB_DISCONNECTED: 'Koneksi ke tab TikTok terputus. Muat ulang halaman lalu coba lagi.',
    UNEXPECTED_ERROR: 'Terjadi kendala tak terduga. Coba muat ulang tab TikTok.',
  },
  controls: {
    start: 'Mulai bersihkan',
    pause: 'Jeda',
    resume: 'Lanjutkan',
    stop: 'Hentikan',
    reset: 'Mulai ulang',
  },
  metrics: {
    heading: 'Progres',
    sessionRemoved: 'Dihapus sesi ini',
    sessionCapSuffix: 'dari {cap}',
    batchCapSuffix: 'dari {cap} (Batch {batch}/{maxBatches})',
    noCapSuffix: 'tanpa batas',
    etaLabel: 'Estimasi sisa sesi',
    etaCalculating: 'Menghitung laju nyata...',
    todayRemoved: 'Hari ini',
    lifetimeRemoved: 'Total fitur ini',
    skipped: 'Dilewati',
    failed: 'Gagal',
  },
};
