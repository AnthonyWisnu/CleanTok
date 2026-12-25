import type { HistoryMessages } from '../../types';

export const idHistory: HistoryMessages = {
  logs: {
    heading: 'Riwayat lokal',
    toggleShow: 'Tampilkan',
    toggleHide: 'Sembunyikan',
    filterAll: 'Semua',
    emptyTitle: 'Belum ada riwayat',
    emptyDesc: 'Postingan yang diproses akan tercatat lokal di perangkat ini.',
    emptyFilteredDesc: 'Belum ada catatan untuk filter fitur ini.',
    exportCsv: 'Ekspor CSV',
    exportJson: 'Ekspor JSON',
    clearData: 'Hapus data lokal',
    clearConfirm: 'Hapus seluruh riwayat dan statistik lokal?',
    confirmDeleteBtn: 'Ya, hapus',
    cancelBtn: 'Batal',
    itemStatus: {
      removed: 'Dihapus',
      skipped_whitelisted: 'Dilindungi (whitelist)',
      skipped_already_clean: 'Sudah bersih',
      skipped_unknown_state: 'Dilewati (status ragu)',
      skipped_missing: 'Dilewati (tombol hilang)',
      failed_snapback: 'Gagal (kembali aktif)',
      failed_error: 'Gagal',
    },
  },
};
