import type { SettingsMessages } from '../../types';

export const idSettings: SettingsMessages = {
  presets: {
    heading: 'Kecepatan aman',
    ultraSafeName: 'Sangat Aman',
    ultraSafeDesc: 'Jeda acak 3,5 sampai 6,5 detik, istirahat rutin, 150 item per batch.',
    balancedName: 'Normal',
    balancedDesc: 'Jeda acak 2 sampai 4 detik, istirahat rutin, 300 item per batch.',
    customName: 'Kustom',
    customDesc: 'Atur rentang jeda dan batas batch sendiri (minimal tetap 1,5 detik).',
    recommendedTag: 'Disarankan',
    batchCooldownToggle: 'Lanjut otomatis antar-batch (mode ditinggal)',
    batchCooldownDesc:
      'Setelah 1 batch selesai, istirahat acak 10 sampai 15 menit lalu lanjut otomatis hingga maksimal 4 batch.',
    batchCooldownDisabledByUnlimited:
      'Nonaktifkan batas tanpa batas di mode Kustom untuk memakai jeda antar-batch.',
  },
  customForm: {
    minDelayLabel: 'Jeda minimum (detik)',
    maxDelayLabel: 'Jeda maksimum (detik)',
    sessionCapLabel: 'Batas per batch',
    unlimitedCapLabel: 'Tanpa batas (berisiko lebih tinggi)',
    microBreakToggle: 'Istirahat otomatis berkala',
    breakEveryLabel: 'Istirahat tiap (item)',
    breakDurationLabel: 'Durasi istirahat (detik)',
    applyBtn: 'Terapkan pengaturan',
    savedFeedback: 'Pengaturan tersimpan.',
    warningUnlimited:
      'Batas batch dimatikan. Jalankan sesi bertahap agar akun tidak terkena pembatasan.',
    warningAggressive:
      'Jeda di bawah 2 detik meningkatkan risiko Captcha atau pembatasan sementara.',
    warningNoBreak: 'Istirahat berkala dimatikan. Aktifkan kembali untuk daftar besar.',
  },
  whitelist: {
    heading: 'Whitelist kreator',
    toggleShow: 'Atur',
    toggleHide: 'Sembunyikan',
    inputLabel: 'Tambah username kreator yang dilindungi',
    placeholder: '@username atau link profil tiktok.com/@user',
    addBtn: 'Tambah',
    removeAriaPrefix: 'Hapus dari whitelist:',
    emptyDesc: 'Postingan dari kreator di daftar ini selalu dilewati otomatis di ketiga mode.',
    invalidHandle: 'Format username tidak valid. Gunakan huruf, angka, titik, atau garis bawah.',
    duplicateHandle: 'Kreator tersebut sudah ada di whitelist.',
  },
  quietMode: {
    heading: 'Mode ringan & senyap',
    toggleLabel: 'Bisukan tab & jeda video otomatis',
    toggleDesc:
      'Video dibisukan dan dijeda selama proses aktif agar beban CPU, RAM, dan kuota tetap ringan.',
    miniWindowBtn: 'Pisahkan ke jendela mini',
    miniWindowHint:
      'Letakkan jendela mini di belakang jendela kerjamu tanpa me-minimize agar timer tetap stabil.',
    miniWindowSuccess: 'Tab TikTok dipindahkan ke jendela mini.',
  },
};
