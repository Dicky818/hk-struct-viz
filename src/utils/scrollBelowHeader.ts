function findScrollableAncestor(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Scroll `el` cleanly below the sticky top app header without mutating
 * `window.location.hash` (preserving `#state=` share links).
 */
export function scrollElementBelowHeader(el: HTMLElement | null, extraGapPx = 10): void {
  if (!el) return;
  const scrollParent = findScrollableAncestor(el);
  const rect = el.getBoundingClientRect();

  if (scrollParent) {
    const parentRect = scrollParent.getBoundingClientRect();
    const targetTop = scrollParent.scrollTop + (rect.top - parentRect.top) - extraGapPx;
    scrollParent.scrollTo({ top: Math.max(0, targetTop), behavior: 'auto' });
    return;
  }

  const header = document.querySelector<HTMLElement>('header.sticky');
  const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
  const targetY = window.scrollY + rect.top - headerBottom - extraGapPx;
  window.scrollTo({ top: Math.max(0, targetY), behavior: 'auto' });
}
