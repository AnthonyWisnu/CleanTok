/**
 * Lightweight media guard for TikTok Web pages.
 * Silences and pauses all <video> elements during active cleaning sessions.
 */

export interface QuietMediaGuard {
  activate(): void;
  deactivate(): void;
  isActive(): boolean;
}

export class QuietMediaController implements QuietMediaGuard {
  private readonly doc: Document;
  private active = false;
  private observer: MutationObserver | null = null;
  private readonly trackedVideos = new Map<HTMLVideoElement, () => void>();

  constructor(doc: Document = document) {
    this.doc = doc;
  }

  isActive(): boolean {
    return this.active;
  }

  activate(): void {
    if (this.active) {
      return;
    }
    this.active = true;

    for (const video of Array.from(this.doc.querySelectorAll('video'))) {
      this.silenceVideo(video);
    }

    const root = this.doc.body ?? this.doc.documentElement;
    if (root && typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver((mutations) => {
        if (!this.active) {
          return;
        }
        for (const mutation of mutations) {
          for (const node of mutation.addedNodes) {
            if (!(node instanceof Element)) {
              continue;
            }
            if (node.tagName === 'VIDEO') {
              this.silenceVideo(node as HTMLVideoElement);
            } else {
              for (const video of node.querySelectorAll('video')) {
                this.silenceVideo(video);
              }
            }
          }
        }
      });

      this.observer.observe(root, { childList: true, subtree: true });
    }
  }

  deactivate(): void {
    if (!this.active) {
      return;
    }
    this.active = false;

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    for (const [video, onPlay] of this.trackedVideos.entries()) {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('playing', onPlay);
    }
    this.trackedVideos.clear();
  }

  private silenceVideo(video: HTMLVideoElement): void {
    const enforce = () => {
      if (!this.active) {
        return;
      }
      video.muted = true;
      video.autoplay = false;
      try {
        video.pause();
      } catch {
        // Ignore media pause exceptions in headless/jsdom environments.
      }
    };

    enforce();

    if (!this.trackedVideos.has(video)) {
      video.addEventListener('play', enforce);
      video.addEventListener('playing', enforce);
      this.trackedVideos.set(video, enforce);
    }
  }
}
