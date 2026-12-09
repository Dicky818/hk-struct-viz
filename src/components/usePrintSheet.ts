import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/** A native print dialog takes its snapshot before a deferred React update.
 * Build the complete sheet synchronously for Ctrl+P, window.print(), and print
 * media emulation. No lazy modules, timers or async formatting on this path.
 * SSR still emits a complete sheet, including when JavaScript isn't executed.
 */
export function usePrintSheet() {
  const [printing, setPrinting] = useState(() => typeof window === 'undefined' || !!window.matchMedia?.('print').matches);
  useLayoutEffect(() => {
    const media = window.matchMedia?.('print');
    // Chromium can emit media=false between beforeprint and pagination, then
    // media=true again. Dropping the sheet in that gap gives it one blank page
    // for pagination, even if its contents reappear by the first paint.
    let nativePrint = false;
    const before = () => { nativePrint = true; flushSync(() => setPrinting(true)); };
    const after = () => { nativePrint = false; flushSync(() => setPrinting(false)); };
    const change = (event: MediaQueryListEvent) => {
      if (!nativePrint) flushSync(() => setPrinting(event.matches));
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    media?.addEventListener('change', change);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
      media?.removeEventListener('change', change);
    };
  }, []);
  return printing;
}
