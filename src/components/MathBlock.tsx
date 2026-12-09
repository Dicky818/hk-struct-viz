import { useMemo } from 'react';
import katex from 'katex';

interface MathBlockProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathBlock({ latex, displayMode = false, className = '' }: MathBlockProps) {
  // Ctrl-P cannot await lazy KaTeX. Off-screen/print-only workings must contain
  // complete formulas synchronously, including in server-rendered markup.
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  // React escapes exceptional raw TeX instead of treating it as HTML.
  if (html === null) return <span className={className}>{latex}</span>;

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
