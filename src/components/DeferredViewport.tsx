import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Screen-relative intersection, including independently scrolling desktop panes. */
export function isViewportInView(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  let top = Math.max(0, rect.top);
  let left = Math.max(0, rect.left);
  let bottom = Math.min(window.innerHeight, rect.bottom);
  let right = Math.min(window.innerWidth, rect.right);
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const bounds = parent.getBoundingClientRect();
    if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) {
      top = Math.max(top, bounds.top);
      bottom = Math.min(bottom, bounds.bottom);
    }
    if (/(auto|scroll|hidden|clip)/.test(style.overflowX)) {
      left = Math.max(left, bounds.left);
      right = Math.min(right, bounds.right);
    }
  }
  return bottom > top && right > left;
}

interface DeferredViewportProps {
  className: string;
  testId: 'beam-viewport-slot' | 'slab-viewport-slot';
  children: (visible: boolean) => ReactNode;
}

/** No child render (and therefore no lazy import or Canvas) before activation. */
export function DeferredViewport({ className, testId, children }: DeferredViewportProps) {
  const slot = useRef<HTMLDivElement>(null);
  const [activated, setActivated] = useState(false);
  const [inView, setInView] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const element = slot.current;
    if (!element) return;
    const printMedia = window.matchMedia?.('print');
    let isPrinting = printMedia?.matches ?? false;
    let frame = 0;
    const update = (intersects: boolean) => {
      setInView(intersects);
      if (intersects && !isPrinting && document.visibilityState !== 'hidden') setActivated(true);
    };
    const measure = () => update(isViewportInView(element));
    const scheduleMeasure = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    const syncPrint = () => { isPrinting = printMedia?.matches ?? false; setPrinting(isPrinting); measure(); };
    const beforePrint = () => { isPrinting = true; setPrinting(true); };
    const afterPrint = () => { isPrinting = false; setPrinting(false); measure(); };
    const syncPage = () => { setPageVisible(document.visibilityState !== 'hidden'); measure(); };
    setPrinting(isPrinting);
    syncPage(); // Desktop slots already on screen activate immediately after commit.
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(
      ([entry]) => update(entry.isIntersecting && entry.intersectionRatio > 0),
      { root: null, rootMargin: '0px', threshold: 0 },
    );
    observer?.observe(element);
    // Observer already accounts for scroll clipping; measure only in its fallback.
    if (!observer) {
      window.addEventListener('scroll', scheduleMeasure, true);
      window.addEventListener('resize', scheduleMeasure);
    }
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    document.addEventListener('visibilitychange', syncPage);
    printMedia?.addEventListener?.('change', syncPrint);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleMeasure, true);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
      document.removeEventListener('visibilitychange', syncPage);
      printMedia?.removeEventListener?.('change', syncPrint);
    };
  }, []);

  const visible = inView && pageVisible && !printing;
  return (
    <div ref={slot} className={className} data-testid={testId} data-activated={activated} data-visible={visible}>
      {activated ? children(visible) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-center text-xs text-slate-400">
          <p>捲動至此以載入 3D 模型 · Scroll here to load the 3D model</p>
          <button type="button" onClick={() => setActivated(true)}
            className="min-h-[44px] rounded-md border border-sky-700 bg-slate-900 px-3 py-2 text-sky-200 hover:border-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400">
            啟用 3D 視口 · Activate 3D viewport
          </button>
        </div>
      )}
    </div>
  );
}
