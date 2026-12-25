import { COMMON_SELECTORS, queryAllFirstMatch, queryFirstMatching } from './selectors';
import { isElementVisible } from './visibility';

const CAPTCHA_TEXT_PATTERNS = [
  /verify to continue/i,
  /drag the slider/i,
  /select two objects/i,
  /fit the puzzle/i,
  /verifikasi untuk melanjutkan/i,
  /geser.*puzzle/i,
  /seret.*penggeser/i,
];

const RATE_LIMIT_TOAST_PATTERNS = [
  /tapping too fast/i,
  /too fast/i,
  /take a break/i,
  /try again later/i,
  /temporarily blocked/i,
  /action.*blocked/i,
  /terlalu cepat/i,
  /coba lagi nanti/i,
  /dibatasi sementara/i,
  /istirahat sejenak/i,
];

export function isInsidePhotoCarousel(element: Element): boolean {
  const aria = element.getAttribute('aria-label') ?? '';
  if (/(photo|slide|image|foto|gambar)/i.test(aria)) {
    return true;
  }
  for (const selector of COMMON_SELECTORS.photoCarouselAncestors) {
    try {
      if (element.closest(selector)) {
        return true;
      }
    } catch {
      // Ignore unsupported selector syntax.
    }
  }
  return false;
}

export function findNextVideoButton(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(doc, COMMON_SELECTORS.nextVideoButton, (el) => {
    if (!isElementVisible(el)) {
      return false;
    }
    if (
      (el instanceof HTMLButtonElement && el.disabled) ||
      el.getAttribute('aria-disabled') === 'true' ||
      el.hasAttribute('disabled')
    ) {
      return false;
    }
    return !isInsidePhotoCarousel(el);
  });
}

export function detectCaptcha(doc: Document = document): boolean {
  const overlay = queryFirstMatching(doc, COMMON_SELECTORS.captchaOverlay, isElementVisible);
  if (overlay) {
    return true;
  }

  const dialogs = Array.from(doc.querySelectorAll('[role="dialog"]'));
  for (const dialog of dialogs) {
    if (!isElementVisible(dialog)) {
      continue;
    }
    const text = dialog.textContent ?? '';
    if (CAPTCHA_TEXT_PATTERNS.some((pattern) => pattern.test(text))) {
      return true;
    }
  }

  return false;
}

export function detectRateLimitToast(doc: Document = document): boolean {
  const toasts = queryAllFirstMatch(doc, COMMON_SELECTORS.toastAlert);
  for (const toast of toasts) {
    if (!isElementVisible(toast)) {
      continue;
    }
    const text = toast.textContent ?? '';
    if (RATE_LIMIT_TOAST_PATTERNS.some((pattern) => pattern.test(text))) {
      return true;
    }
  }
  return false;
}
