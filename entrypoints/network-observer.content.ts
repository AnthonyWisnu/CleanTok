import type { CleanerTargetType, CollectionInfo } from '../src/core/types';
import {
  COLLECTIONS_DISCOVERED_EVENT,
  NETWORK_VERDICT_EVENT,
  type NetworkMutationVerdict,
} from '../src/dom/network-observer';

const DIGG_URL_PATTERN = /\/commit\/item\/digg\b/i;
const COLLECT_URL_PATTERN = /\/api\/item\/collect\/?(?:\?|$)/i;
const UPVOTE_MUTATION_PATTERN = /\/upvote\/(delete|create|publish)\b/i;
const COLLECTION_LIST_PATTERN = /\/api\/user\/collection_list\/?(?:\?|$)/i;

function classifyObservedUrl(
  url: string,
):
  | { kind: 'mutation'; target: CleanerTargetType; isDeleteEndpoint?: boolean }
  | { kind: 'collections' }
  | null {
  if (DIGG_URL_PATTERN.test(url)) {
    return { kind: 'mutation', target: 'liked_videos' };
  }
  if (COLLECT_URL_PATTERN.test(url)) {
    return { kind: 'mutation', target: 'favorites' };
  }
  const upvoteMatch = UPVOTE_MUTATION_PATTERN.exec(url);
  if (upvoteMatch) {
    return {
      kind: 'mutation',
      target: 'reposts',
      isDeleteEndpoint: upvoteMatch[1]?.toLowerCase() === 'delete',
    };
  }
  if (COLLECTION_LIST_PATTERN.test(url)) {
    return { kind: 'collections' };
  }
  return null;
}

function parseQueryInt(url: string, paramNames: readonly string[]): number | null {
  try {
    const parsed = new URL(url, window.location.origin);
    for (const name of paramNames) {
      const raw = parsed.searchParams.get(name);
      if (raw !== null) {
        const num = Number(raw);
        if (Number.isFinite(num)) {
          return num;
        }
      }
    }
  } catch {
    // Ignore malformed relative URLs.
  }
  return null;
}

function extractItemId(url: string): string | null {
  try {
    const parsed = new URL(url, window.location.origin);
    return (
      parsed.searchParams.get('aweme_id') ??
      parsed.searchParams.get('item_id') ??
      parsed.searchParams.get('itemId')
    );
  } catch {
    return null;
  }
}

function parseNumberField(obj: Record<string, unknown>, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return null;
}

function emitMutationVerdict(
  target: CleanerTargetType,
  httpStatus: number,
  rawUrl: string,
  bodyText: string | null,
  isDeleteEndpoint?: boolean,
): void {
  let statusCode: number | null = null;
  let statusMsg: string | null = null;
  let fatalItemIds: string[] | undefined;

  if (bodyText) {
    try {
      const parsed = JSON.parse(bodyText) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        statusCode = parseNumberField(parsed, ['status_code', 'statusCode']);
        if (typeof parsed.status_msg === 'string' && parsed.status_msg.trim()) {
          statusMsg = parsed.status_msg.trim();
        } else if (typeof parsed.statusMsg === 'string' && parsed.statusMsg.trim()) {
          statusMsg = parsed.statusMsg.trim();
        }
        const extra = parsed.extra as Record<string, unknown> | undefined;
        if (extra && Array.isArray(extra.fatal_item_ids)) {
          const ids = extra.fatal_item_ids
            .map((id) => (typeof id === 'string' || typeof id === 'number' ? String(id) : ''))
            .filter(Boolean);
          if (ids.length > 0) {
            fatalItemIds = ids;
          }
        }
      }
    } catch {
      // Non-JSON response body (e.g. HTML block page or empty 429).
    }
  }

  const actionFlag =
    target === 'liked_videos'
      ? parseQueryInt(rawUrl, ['type'])
      : target === 'favorites'
        ? parseQueryInt(rawUrl, ['action'])
        : null;

  const detail: NetworkMutationVerdict = {
    target,
    httpStatus,
    statusCode,
    ...(actionFlag !== null ? { actionFlag } : {}),
    ...(isDeleteEndpoint !== undefined ? { isDeleteEndpoint } : {}),
    itemId: extractItemId(rawUrl),
    ...(statusMsg ? { statusMsg } : {}),
    ...(fatalItemIds ? { fatalItemIds } : {}),
    timestamp: Date.now(),
  };

  window.dispatchEvent(new CustomEvent<NetworkMutationVerdict>(NETWORK_VERDICT_EVENT, { detail }));
}

function emitCollectionsFromResponse(bodyText: string | null): void {
  if (!bodyText) {
    return;
  }
  try {
    const parsed = JSON.parse(bodyText) as { collectionList?: Array<Record<string, unknown>> };
    if (!Array.isArray(parsed.collectionList)) {
      return;
    }
    const items: CollectionInfo[] = [];
    for (const raw of parsed.collectionList) {
      const id = typeof raw.collectionId === 'string' ? raw.collectionId : '';
      const name = typeof raw.name === 'string' ? raw.name.trim() : '';
      const userName = typeof raw.userName === 'string' ? raw.userName.trim() : '';
      if (!id || !name) {
        continue;
      }
      const total =
        typeof raw.total === 'number'
          ? raw.total
          : typeof raw.total === 'string' && /^\d+$/.test(raw.total)
            ? Number(raw.total)
            : undefined;
      const slug = `${encodeURIComponent(name)}-${id}`;
      const url = userName
        ? `https://www.tiktok.com/@${userName}/collection/${slug}`
        : `${window.location.origin}/collection/${slug}`;
      items.push({ id, name, url, ...(total !== undefined ? { itemCount: total } : {}) });
    }
    if (items.length > 0) {
      window.dispatchEvent(
        new CustomEvent<CollectionInfo[]>(COLLECTIONS_DISCOVERED_EVENT, { detail: items }),
      );
    }
  } catch {
    // Ignore unparseable collection list payloads.
  }
}

function handleObservedResponse(url: string, httpStatus: number, bodyText: string | null): void {
  const match = classifyObservedUrl(url);
  if (!match) {
    return;
  }
  if (match.kind === 'collections') {
    if (httpStatus >= 200 && httpStatus < 300) {
      emitCollectionsFromResponse(bodyText);
    }
    return;
  }
  emitMutationVerdict(match.target, httpStatus, url, bodyText, match.isDeleteEndpoint);
}

function resolveRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

/**
 * Passive, 100% read-only MAIN-world observer scoped strictly to https://www.tiktok.com/*.
 * Never modifies headers, cookies, payloads, or responses.
 */
export default defineContentScript({
  matches: ['https://www.tiktok.com/*'],
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    const marker = '__cleantok_network_observer_installed__';
    const win = window as unknown as Record<string, unknown>;
    if (win[marker]) {
      return;
    }
    win[marker] = true;

    if (typeof window.fetch === 'function') {
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url = resolveRequestUrl(input);
        const response = await originalFetch(input, init);
        if (classifyObservedUrl(url)) {
          try {
            const cloned = response.clone();
            void cloned
              .text()
              .then((text) => handleObservedResponse(url, response.status, text))
              .catch(() => handleObservedResponse(url, response.status, null));
          } catch {
            handleObservedResponse(url, response.status, null);
          }
        }
        return response;
      };
    }

    if (typeof XMLHttpRequest !== 'undefined') {
      const originalOpen = XMLHttpRequest.prototype.open;
      const originalSend = XMLHttpRequest.prototype.send;
      const trackedUrls = new WeakMap<XMLHttpRequest, string>();

      XMLHttpRequest.prototype.open = function (
        method: string,
        url: string | URL,
        async = true,
        username?: string | null,
        password?: string | null,
      ): void {
        const urlStr = typeof url === 'string' ? url : url.href;
        if (classifyObservedUrl(urlStr)) {
          trackedUrls.set(this, urlStr);
        }
        originalOpen.call(
          this,
          method,
          url,
          Boolean(async),
          username ?? undefined,
          password ?? undefined,
        );
      };

      XMLHttpRequest.prototype.send = function (
        body?: Document | XMLHttpRequestBodyInit | null,
      ): void {
        const trackedUrl = trackedUrls.get(this);
        if (trackedUrl) {
          this.addEventListener(
            'loadend',
            () => {
              const text = typeof this.responseText === 'string' ? this.responseText : null;
              handleObservedResponse(trackedUrl, this.status, text);
            },
            { once: true },
          );
        }
        originalSend.call(this, body);
      };
    }
  },
});
