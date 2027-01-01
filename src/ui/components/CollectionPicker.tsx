import type { CollectionInfo, FavoritesScope } from '../../core';
import type { TranslationDictionary } from '../../i18n';
import { CheckMarkIcon, FolderIcon } from './Icons';

interface CollectionPickerProps {
  t: TranslationDictionary;
  scope: FavoritesScope;
  availableCollections: readonly CollectionInfo[];
  activeCollection: CollectionInfo | null;
  locked: boolean;
  onSelectScope: (scope: FavoritesScope) => void;
  onOpenCollection: (collection?: CollectionInfo | null) => void;
  onScanCollections: () => void;
}

export function CollectionPicker({
  t,
  scope,
  availableCollections,
  activeCollection,
  locked,
  onSelectScope,
  onOpenCollection,
  onScanCollections,
}: CollectionPickerProps) {
  const isCollectionMode = scope.mode === 'collection';
  const effectiveCollection = isCollectionMode
    ? ((scope.collectionId
        ? availableCollections.find((item) => item.id === scope.collectionId)
        : undefined) ??
      activeCollection ??
      availableCollections[0] ??
      null)
    : null;
  const selectedId = isCollectionMode ? (scope.collectionId ?? effectiveCollection?.id) : undefined;

  const handleSelectCollection = (collection: CollectionInfo): void => {
    if (locked) {
      return;
    }
    onSelectScope({
      mode: 'collection',
      collectionId: collection.id,
      collectionName: collection.name,
      collectionUrl: collection.url,
    });
  };

  const handleSwitchToCollectionMode = (): void => {
    if (locked) {
      return;
    }
    const defaultCol = activeCollection ?? availableCollections[0];
    if (defaultCol) {
      handleSelectCollection(defaultCol);
    } else {
      onSelectScope({ mode: 'collection' });
    }
  };

  const hasSelectedCollection =
    isCollectionMode && Boolean(scope.collectionUrl || effectiveCollection);
  const alreadyOnSelectedCollection =
    Boolean(activeCollection) &&
    isCollectionMode &&
    (!selectedId || selectedId === activeCollection?.id);

  return (
    <section
      aria-label={t.collections.scopeGroupLabel}
      className="rounded-lg bg-[var(--ct-inset)] p-2.5"
    >
      <div
        role="group"
        aria-label={t.collections.scopeGroupLabel}
        className="grid grid-cols-2 gap-1.5"
      >
        <button
          type="button"
          aria-pressed={!isCollectionMode}
          disabled={locked}
          onClick={() => onSelectScope({ mode: 'all_posts' })}
          className={`min-h-[44px] rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 ${
            !isCollectionMode
              ? 'border-[var(--ct-accent)] bg-[var(--ct-accent-tint)] font-semibold text-[var(--ct-accent)]'
              : 'border-[var(--ct-border-strong)] bg-[var(--ct-surface)] text-[var(--ct-ink)] hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)] disabled:opacity-50'
          }`}
        >
          {t.collections.allPosts}
        </button>

        <button
          type="button"
          aria-pressed={isCollectionMode}
          disabled={locked}
          onClick={handleSwitchToCollectionMode}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 ${
            isCollectionMode
              ? 'border-[var(--ct-accent)] bg-[var(--ct-accent-tint)] font-semibold text-[var(--ct-accent)]'
              : 'border-[var(--ct-border-strong)] bg-[var(--ct-surface)] text-[var(--ct-ink)] hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)] disabled:opacity-50'
          }`}
        >
          <FolderIcon size={14} />
          <span className="truncate">{t.collections.perCollection}</span>
        </button>
      </div>

      {isCollectionMode ? (
        <div className="mt-2.5 space-y-2">
          {activeCollection ? (
            <p className="text-xs text-[var(--ct-ink)]">
              <span className="text-[var(--ct-ink-muted)]">{t.collections.activePrefix} </span>
              <span className="font-semibold">{activeCollection.name}</span>
              {typeof activeCollection.itemCount === 'number' ? (
                <span className="text-[var(--ct-ink-muted)]">
                  {' '}
                  ({activeCollection.itemCount} {t.collections.videoCountSuffix})
                </span>
              ) : null}
            </p>
          ) : null}

          {availableCollections.length > 0 ? (
            <div className="space-y-1">
              <p className="text-xs text-[var(--ct-ink-muted)]">{t.collections.selectPrompt}</p>
              <div className="divide-y divide-[var(--ct-border)] overflow-hidden rounded-md border border-[var(--ct-border)] bg-[var(--ct-surface)]">
                {availableCollections.map((collection) => {
                  const isSelected = selectedId === collection.id;
                  return (
                    <button
                      key={collection.id}
                      type="button"
                      disabled={locked}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectCollection(collection)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-2.5 text-left text-xs transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[var(--ct-accent-tint)] font-semibold text-[var(--ct-accent)]'
                          : 'text-[var(--ct-ink)] hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)] disabled:opacity-50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FolderIcon size={14} className="shrink-0" />
                        <span className="truncate">{collection.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 tabular-nums">
                        {typeof collection.itemCount === 'number' ? (
                          <span className="text-[11px] opacity-85">
                            {collection.itemCount} {t.collections.videoCountSuffix}
                          </span>
                        ) : null}
                        {isSelected ? <CheckMarkIcon size={13} /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : !activeCollection ? (
            <p className="text-xs leading-relaxed text-[var(--ct-ink-muted)]">
              {t.collections.emptyNotice}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-1.5">
            {hasSelectedCollection && !alreadyOnSelectedCollection ? (
              <button
                type="button"
                disabled={locked}
                onClick={() => onOpenCollection(effectiveCollection)}
                className="ct-btn-secondary min-h-[44px] flex-1 rounded-md px-2.5 text-xs font-medium"
              >
                {t.collections.openSelectedBtn}
              </button>
            ) : null}
            <button
              type="button"
              disabled={locked}
              onClick={onScanCollections}
              className="ct-btn-secondary min-h-[44px] flex-1 rounded-md px-2.5 text-xs font-medium"
            >
              {t.collections.scanBtn}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
