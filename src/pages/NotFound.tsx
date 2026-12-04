import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, HeartPulse } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

export default function NotFound() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = "Page not found · Health Tracker";
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-center">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
          <HeartPulse className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-[15px] font-bold text-ink">Health Tracker</span>
      </div>

      <span className="mt-10 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.18em] text-muted">404</p>
      <h1 className="mt-2 text-[28px] font-bold tracking-[-0.02em] text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
        The page you were looking for may have moved, or the link may be out of date.
      </p>
      <Link
        to={isAuthenticated ? "/" : "/login"}
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-dark"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {isAuthenticated ? "Back to dashboard" : "Go to sign in"}
      </Link>
    </div>
  );
}
