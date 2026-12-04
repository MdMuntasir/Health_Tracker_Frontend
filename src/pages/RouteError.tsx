import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";
import { AlertTriangle, ArrowLeft, HeartPulse, RefreshCw } from "lucide-react";

function errorCopy(error: unknown): { title: string; detail: string } {
  if (isRouteErrorResponse(error)) {
    return {
      title: `${error.status} ${error.statusText || "Route error"}`,
      detail:
        error.status === 404
          ? "This page doesn't exist. It may have moved or the link may be out of date."
          : "The page couldn't be loaded. Please try again.",
    };
  }
  if (error instanceof Error && error.message) {
    return { title: "This page couldn't load", detail: error.message };
  }
  return {
    title: "This page couldn't load",
    detail: "An unexpected error occurred while loading this route.",
  };
}

/** Router-level fallback for render/loader errors inside a matched route. */
export default function RouteError() {
  const error = useRouteError();
  const copy = errorCopy(error);

  useEffect(() => {
    document.title = "Something went wrong · Health Tracker";
  }, []);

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
      <h1 className="mt-5 text-[26px] font-bold tracking-[-0.02em] text-ink">{copy.title}</h1>
      <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">{copy.detail}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Reload
        </button>
        <Link
          to="/"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
