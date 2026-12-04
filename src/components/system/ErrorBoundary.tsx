import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, HeartPulse, RefreshCw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Last-resort boundary for render errors that escape the router. Route-level
 * errors are handled by the router's `errorElement` (see `RouteError`); this
 * keeps the whole app from going blank if a provider or shell throws.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[Health Tracker] Unhandled UI error", error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-center">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
            <HeartPulse className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-bold text-ink">Health Tracker</span>
        </div>

        <span className="mt-10 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-red-soft text-accent-red">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-[26px] font-bold tracking-[-0.02em] text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
          The app hit an unexpected error. Your saved data is safe — reload to try again.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reload app
          </button>
          <a
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
          >
            Go to dashboard
          </a>
        </div>
        {import.meta.env.DEV && this.state.error.message ? (
          <pre className="mt-6 max-w-lg overflow-auto rounded-xl border border-line bg-white p-4 text-left text-[11px] leading-relaxed text-body">
            {this.state.error.message}
          </pre>
        ) : null}
      </div>
    );
  }
}
