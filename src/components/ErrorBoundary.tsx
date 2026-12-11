import { Component, ContextType, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { I18nContext, localeManager } from '../i18n';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ParsedOperationError {
  error: string;
  operationType: string;
  path?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  rawErrorMessage: string;
  parsedOperation: ParsedOperationError | null;
  localeRevision: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static contextType = I18nContext;
  declare context: ContextType<typeof I18nContext>;

  private unsubscribeLocale: (() => void) | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      rawErrorMessage: '',
      parsedOperation: null,
      localeRevision: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    let parsedOperation: ParsedOperationError | null = null;
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error && parsed.operationType) {
        parsedOperation = {
          error: parsed.error,
          operationType: parsed.operationType,
          path: parsed.path,
        };
      }
    } catch {
      // Plain error message
    }
    return {
      hasError: true,
      rawErrorMessage: error.message || '',
      parsedOperation,
    };
  }

  componentDidMount(): void {
    this.unsubscribeLocale = localeManager.subscribe(() => {
      this.setState((prev) => ({ localeRevision: prev.localeRevision + 1 }));
    });
  }

  componentWillUnmount(): void {
    this.unsubscribeLocale?.();
    this.unsubscribeLocale = null;
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Dompet Detective ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      rawErrorMessage: '',
      parsedOperation: null,
    });
  };

  render() {
    if (this.state.hasError) {
      const managerSnapshot = localeManager.getSnapshot();
      const i18n =
        this.context && this.context !== managerSnapshot
          ? this.context
          : managerSnapshot;
      const { t, tr, dir } = i18n;

      const displayMessage = this.state.parsedOperation
        ? tr(t.errorBoundary.operationError, {
            operation: this.state.parsedOperation.operationType.toUpperCase(),
            path: this.state.parsedOperation.path ?? t.errorBoundary.unknownPath,
            error: this.state.parsedOperation.error,
          })
        : this.state.rawErrorMessage || t.errorBoundary.fallbackMessage;

      return (
        <div
          role="alert"
          dir={dir}
          className="min-h-screen bg-slate-50 dark:bg-[#0B1528] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#132242] border border-rose-200 dark:border-rose-800 p-6 shadow-md space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-[#0F1E3D] dark:text-white">
                  {t.app.name}
                </h1>
                <p className="text-xs text-rose-600 dark:text-rose-300 font-semibold">
                  {t.errorBoundary.title}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed break-words bg-slate-50 dark:bg-[#0B1528] rounded-2xl p-3 border border-slate-200 dark:border-slate-800">
              {displayMessage}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F1E3D] dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.errorBoundary.tryAgain}</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                {t.errorBoundary.reloadApp}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
