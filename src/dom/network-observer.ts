import type { CleanerTargetType, CollectionInfo } from '../core/types';

/**
 * Passive, read-only network response observer for TikTok Web 2026 mutations:
 *   - Likes:     POST /api/commit/item/digg/?type=0 (status_code=0, is_digg=1 confirms unlike)
 *   - Favorites: POST /api/item/collect/?action=2   (status_code=0 confirms unfavorite)
 *   - Reposts:   POST /tiktok/v1/upvote/delete      (status_code=0 confirms unrepost)
 *   - Collections (read-only list): GET /api/user/collection_list/
 */

export const NETWORK_VERDICT_EVENT = 'cleantok:network-verdict';
export const COLLECTIONS_DISCOVERED_EVENT = 'cleantok:collections-discovered';

export interface NetworkMutationVerdict {
  target: CleanerTargetType;
  httpStatus: number;
  statusCode: number | null;
  /** `type` query param for digg (0=unlike, 1=like) or `action` for collect (2=unfavorite, 1=favorite). */
  actionFlag?: number | null;
  /** For reposts: true when endpoint was `/upvote/delete`, false if create/publish. */
  isDeleteEndpoint?: boolean;
  statusMsg?: string | null;
  fatalItemIds?: string[];
  itemId: string | null;
  timestamp: number;
}

export type ServerMutationOutcome = 'confirmed_removed' | 'captcha' | 'rate_limited' | 'rejected';

export function classifyNetworkVerdict(verdict: NetworkMutationVerdict): ServerMutationOutcome {
  if (verdict.statusCode === 2483) {
    return 'captcha';
  }
  if (verdict.httpStatus === 429 || verdict.httpStatus === 403) {
    return 'rate_limited';
  }
  if (verdict.httpStatus < 200 || verdict.httpStatus >= 300) {
    return 'rejected';
  }
  if (verdict.statusCode !== null && verdict.statusCode !== 0) {
    return 'rejected';
  }

  // Safety guards against accidentally confirming a re-add mutation.
  if (verdict.target === 'liked_videos' && verdict.actionFlag === 1) {
    return 'rejected';
  }
  if (verdict.target === 'favorites' && verdict.actionFlag === 1) {
    return 'rejected';
  }
  if (verdict.target === 'reposts' && verdict.isDeleteEndpoint === false) {
    return 'rejected';
  }

  if (
    verdict.itemId &&
    Array.isArray(verdict.fatalItemIds) &&
    verdict.fatalItemIds.includes(verdict.itemId)
  ) {
    return 'rejected';
  }

  return 'confirmed_removed';
}

export interface NetworkObserver {
  waitForNextVerdict(options: {
    target: CleanerTargetType;
    expectedItemId?: string | null;
    sinceTimestamp: number;
    timeoutMs: number;
    signal?: AbortSignal;
  }): Promise<NetworkMutationVerdict | null>;
  getDiscoveredCollections(): CollectionInfo[];
  onCollectionsDiscovered?(listener: (collections: CollectionInfo[]) => void): () => void;
  dispose(): void;
}

function isNetworkVerdict(value: unknown): value is NetworkMutationVerdict {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  return (
    (obj.target === 'liked_videos' || obj.target === 'favorites' || obj.target === 'reposts') &&
    typeof obj.httpStatus === 'number' &&
    typeof obj.timestamp === 'number'
  );
}

function isCollectionInfoArray(value: unknown): value is CollectionInfo[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CollectionInfo).id === 'string' &&
        typeof (item as CollectionInfo).name === 'string' &&
        typeof (item as CollectionInfo).url === 'string',
    )
  );
}

export class WindowNetworkObserver implements NetworkObserver {
  private readonly target: EventTarget;
  private readonly buffer: NetworkMutationVerdict[] = [];
  private readonly waiters = new Set<(verdict: NetworkMutationVerdict) => void>();
  private readonly collectionsById = new Map<string, CollectionInfo>();
  private readonly collectionListeners = new Set<(collections: CollectionInfo[]) => void>();
  private readonly verdictListener: EventListener;
  private readonly collectionsListener: EventListener;

  constructor(target: EventTarget = window) {
    this.target = target;
    this.verdictListener = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (!isNetworkVerdict(detail)) {
        return;
      }
      this.buffer.push(detail);
      if (this.buffer.length > 30) {
        this.buffer.shift();
      }
      for (const notify of this.waiters) {
        notify(detail);
      }
    };

    this.collectionsListener = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (!isCollectionInfoArray(detail)) {
        return;
      }
      for (const item of detail) {
        this.collectionsById.set(item.id, item);
      }
      const list = this.getDiscoveredCollections();
      for (const listener of this.collectionListeners) {
        listener(list);
      }
    };

    this.target.addEventListener(NETWORK_VERDICT_EVENT, this.verdictListener);
    this.target.addEventListener(COLLECTIONS_DISCOVERED_EVENT, this.collectionsListener);
  }

  getDiscoveredCollections(): CollectionInfo[] {
    return Array.from(this.collectionsById.values());
  }

  onCollectionsDiscovered(listener: (collections: CollectionInfo[]) => void): () => void {
    this.collectionListeners.add(listener);
    return () => {
      this.collectionListeners.delete(listener);
    };
  }

  waitForNextVerdict(options: {
    target: CleanerTargetType;
    expectedItemId?: string | null;
    sinceTimestamp: number;
    timeoutMs: number;
    signal?: AbortSignal;
  }): Promise<NetworkMutationVerdict | null> {
    const matches = (v: NetworkMutationVerdict) => {
      if (v.target !== options.target || v.timestamp < options.sinceTimestamp) {
        return false;
      }
      if (options.expectedItemId && v.itemId && v.itemId !== options.expectedItemId) {
        return false;
      }
      return true;
    };

    const existing = this.buffer.find(matches);
    if (existing) {
      return Promise.resolve(existing);
    }
    if (options.signal?.aborted) {
      return Promise.resolve(null);
    }

    return new Promise((resolve) => {
      let settled = false;
      const finish = (verdict: NetworkMutationVerdict | null) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        this.waiters.delete(onVerdict);
        options.signal?.removeEventListener('abort', onAbort);
        resolve(verdict);
      };

      const onVerdict = (verdict: NetworkMutationVerdict) => {
        if (matches(verdict)) {
          finish(verdict);
        }
      };
      const onAbort = () => finish(null);
      const timer = setTimeout(() => finish(null), Math.max(0, options.timeoutMs));
      this.waiters.add(onVerdict);
      options.signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  dispose(): void {
    this.target.removeEventListener(NETWORK_VERDICT_EVENT, this.verdictListener);
    this.target.removeEventListener(COLLECTIONS_DISCOVERED_EVENT, this.collectionsListener);
    this.waiters.clear();
    this.collectionListeners.clear();
    this.buffer.length = 0;
  }
}
