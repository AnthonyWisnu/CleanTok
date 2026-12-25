/**
 * Element visibility checks shared across DOM inspectors and guards.
 */

export function isElementVisible(element: Element | null): boolean {
  if (!element || !element.isConnected) {
    return false;
  }

  let current: Element | null = element;
  while (current) {
    if (current.hasAttribute('hidden') || current.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    if (current instanceof HTMLElement) {
      const { display, visibility, opacity } = current.style;
      if (display === 'none' || visibility === 'hidden' || opacity === '0') {
        return false;
      }
    }
    const view = current.ownerDocument?.defaultView;
    if (view && typeof view.getComputedStyle === 'function') {
      const computed = view.getComputedStyle(current);
      if (
        computed.display === 'none' ||
        computed.visibility === 'hidden' ||
        computed.opacity === '0'
      ) {
        return false;
      }
    }
    current = current.parentElement;
  }

  // In real browsers (non-jsdom), verify the element actually occupies rendered layout space
  // so collapsed/offscreen background grid duplicates do not shadow active modal controls.
  const userAgent = element.ownerDocument?.defaultView?.navigator?.userAgent ?? '';
  if (!/jsdom/i.test(userAgent) && typeof element.getBoundingClientRect === 'function') {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return false;
    }
  }

  return true;
}
