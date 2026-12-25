import type { HistoryMessages } from '../../types';

export const enHistory: HistoryMessages = {
  logs: {
    heading: 'Local history',
    toggleShow: 'Show',
    toggleHide: 'Hide',
    filterAll: 'All',
    emptyTitle: 'No history yet',
    emptyDesc: 'Processed posts are recorded locally on this device only.',
    emptyFilteredDesc: 'No log entries match this feature filter yet.',
    exportCsv: 'Export CSV',
    exportJson: 'Export JSON',
    clearData: 'Clear local data',
    clearConfirm: 'Delete all local history and statistics?',
    confirmDeleteBtn: 'Yes, delete',
    cancelBtn: 'Cancel',
    itemStatus: {
      removed: 'Removed',
      skipped_whitelisted: 'Protected (whitelist)',
      skipped_already_clean: 'Already clean',
      skipped_unknown_state: 'Skipped (uncertain)',
      skipped_missing: 'Skipped (missing button)',
      failed_snapback: 'Failed (reverted)',
      failed_error: 'Failed',
    },
  },
};
