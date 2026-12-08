import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  isChunkError: boolean;
  message: string;
}

export class ChunkErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, isChunkError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    const msg = error?.message ?? String(error);
    const isChunkError =
      /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(
        msg
      );
    return { hasError: true, isChunkError, message: msg };
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, isChunkError: false, message: '' });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error captured in state for explicit UI recovery
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <section
        role="alert"
        className="mx-auto my-10 max-w-xl rounded-xl border border-amber-500/40 bg-slate-900 p-6 text-slate-100 shadow-lg"
      >
        <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {this.state.isChunkError
            ? '偵測到新版本模組更新 · New deployment bundle detected'
            : '模組載入失敗 · Workspace render error'}
        </div>
        <p className="mt-2 text-xs text-slate-300 leading-relaxed">
          {this.state.isChunkError
            ? '網站剛完成更新，舊分頁快取的模組檔名已失效。請點擊下方重新載入按鈕以獲取最新版計算核心。 / A newer build was deployed and cached module hashes changed. Reload to fetch the latest engine.'
            : this.state.message}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-sky-500/50 bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
        >
          <RefreshCw className="h-3.5 w-3.5" /> 重新載入頁面 / Reload App
        </button>
      </section>
    );
  }
}
