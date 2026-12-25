import type { SettingsMessages } from '../../types';

export const enSettings: SettingsMessages = {
  presets: {
    heading: 'Safety pace',
    ultraSafeName: 'Ultra Safe',
    ultraSafeDesc: '3.5 to 6.5s random delay, regular breaks, 150 items per batch.',
    balancedName: 'Balanced',
    balancedDesc: '2 to 4s random delay, regular breaks, 300 items per batch.',
    customName: 'Custom',
    customDesc: 'Set your own delay range and batch cap (1.5s minimum floor applies).',
    recommendedTag: 'Recommended',
    batchCooldownToggle: 'Auto-continue between batches (unattended)',
    batchCooldownDesc:
      'After each batch finishes, rest for a randomized 10 to 15 minutes and continue up to 4 batches max.',
    batchCooldownDisabledByUnlimited:
      'Turn off Unlimited cap in Custom mode to enable multi-batch cooldown.',
  },
  customForm: {
    minDelayLabel: 'Minimum delay (seconds)',
    maxDelayLabel: 'Maximum delay (seconds)',
    sessionCapLabel: 'Items per batch',
    unlimitedCapLabel: 'Unlimited (higher account risk)',
    microBreakToggle: 'Automatic periodic breaks',
    breakEveryLabel: 'Break every (items)',
    breakDurationLabel: 'Break duration (seconds)',
    applyBtn: 'Apply settings',
    savedFeedback: 'Settings saved.',
    warningUnlimited: 'Batch cap is disabled. Run in staged sessions to reduce rate-limit risk.',
    warningAggressive:
      'Delays under 2 seconds increase the chance of Captchas or temporary limits.',
    warningNoBreak: 'Periodic breaks are off. Keep breaks on for large lists.',
  },
  whitelist: {
    heading: 'Creator whitelist',
    toggleShow: 'Manage',
    toggleHide: 'Hide',
    inputLabel: 'Add protected creator username',
    placeholder: '@username or tiktok.com/@user link',
    addBtn: 'Add',
    removeAriaPrefix: 'Remove from whitelist:',
    emptyDesc: 'Posts from creators listed here are automatically skipped across all three modes.',
    invalidHandle: 'Invalid username format. Use letters, numbers, dots, or underscores.',
    duplicateHandle: 'That creator is already in your whitelist.',
  },
  quietMode: {
    heading: 'Quiet & light mode',
    toggleLabel: 'Auto-mute tab & pause videos',
    toggleDesc:
      'Videos stay paused and muted while cleaning to keep CPU, RAM, and bandwidth usage low.',
    miniWindowBtn: 'Move to mini window',
    miniWindowHint:
      'Keep the mini window behind your main work window without minimizing it so timers stay steady.',
    miniWindowSuccess: 'Moved the TikTok tab into a mini window.',
  },
};
