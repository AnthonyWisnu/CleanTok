import type {
  CleanerErrorCode,
  CleanerState,
  CleanerTargetType,
  ItemActionStatus,
  LanguageCode,
} from '../core';

export type SupportedLocale = LanguageCode;

export interface CommonMessages {
  app: {
    name: string;
    subtitle: string;
    privacyTag: string;
  };
  header: {
    languageLabel: string;
    themeToDark: string;
    themeToLight: string;
  };
  targets: {
    groupLabel: string;
    lockedHint: string;
    labels: Record<CleanerTargetType, string>;
    tabNames: Record<CleanerTargetType, string>;
  };
  collections: {
    scopeGroupLabel: string;
    allPosts: string;
    perCollection: string;
    selectPrompt: string;
    activePrefix: string;
    openSelectedBtn: string;
    scanBtn: string;
    emptyNotice: string;
    videoCountSuffix: string;
  };
  footer: {
    privacyNote: string;
  };
}

export interface CleanerMessages {
  setup: {
    heading: string;
    stepOpenTikTok: string;
    stepLogin: string;
    stepTargetByMode: Record<CleanerTargetType, string>;
    stepCollectionTarget: string;
    doneLabel: string;
    pendingLabel: string;
    openTikTokBtn: string;
    goToTargetBtn: Record<CleanerTargetType, string>;
    goToCollectionBtn: string;
    recheckBtn: string;
    keepTabOpenHint: string;
  };
  status: {
    loading: string;
    connectionErrorTitle: string;
    connectionErrorAction: string;
    batchCooldownLabel: string;
    repostAlreadyCleanNote: string;
    labels: Record<CleanerState, string>;
    descriptions: {
      IDLE: string;
      CHECKING: string;
      RUNNING: string;
      BREAKING: string;
      BATCH_COOLDOWN: string;
      PAUSED_USER: string;
      PAUSED_CAPTCHA: string;
      STOPPED_SESSION_LIMIT: string;
      STOPPED_RATE_LIMITED: string;
      COMPLETED: string;
      ERROR: string;
    };
  };
  errors: Record<CleanerErrorCode, string>;
  controls: {
    start: string;
    pause: string;
    resume: string;
    stop: string;
    reset: string;
  };
  metrics: {
    heading: string;
    sessionRemoved: string;
    sessionCapSuffix: string;
    batchCapSuffix: string;
    noCapSuffix: string;
    etaLabel: string;
    etaCalculating: string;
    todayRemoved: string;
    lifetimeRemoved: string;
    skipped: string;
    failed: string;
  };
}

export interface SettingsMessages {
  presets: {
    heading: string;
    ultraSafeName: string;
    ultraSafeDesc: string;
    balancedName: string;
    balancedDesc: string;
    customName: string;
    customDesc: string;
    recommendedTag: string;
    batchCooldownToggle: string;
    batchCooldownDesc: string;
    batchCooldownDisabledByUnlimited: string;
  };
  customForm: {
    minDelayLabel: string;
    maxDelayLabel: string;
    sessionCapLabel: string;
    unlimitedCapLabel: string;
    microBreakToggle: string;
    breakEveryLabel: string;
    breakDurationLabel: string;
    applyBtn: string;
    savedFeedback: string;
    warningUnlimited: string;
    warningAggressive: string;
    warningNoBreak: string;
  };
  whitelist: {
    heading: string;
    toggleShow: string;
    toggleHide: string;
    inputLabel: string;
    placeholder: string;
    addBtn: string;
    removeAriaPrefix: string;
    emptyDesc: string;
    invalidHandle: string;
    duplicateHandle: string;
  };
  quietMode: {
    heading: string;
    toggleLabel: string;
    toggleDesc: string;
    miniWindowBtn: string;
    miniWindowHint: string;
    miniWindowSuccess: string;
  };
}

export interface HistoryMessages {
  logs: {
    heading: string;
    toggleShow: string;
    toggleHide: string;
    filterAll: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyFilteredDesc: string;
    exportCsv: string;
    exportJson: string;
    clearData: string;
    clearConfirm: string;
    confirmDeleteBtn: string;
    cancelBtn: string;
    itemStatus: Record<ItemActionStatus, string>;
  };
}

export type TranslationDictionary = CommonMessages &
  CleanerMessages &
  SettingsMessages &
  HistoryMessages;
