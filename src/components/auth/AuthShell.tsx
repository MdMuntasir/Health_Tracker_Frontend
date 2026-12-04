import { useEffect, type ReactNode } from "react";
import { HeartPulse } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Centered, on-brand auth surface used by Login and Register. */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  useEffect(() => {
    document.title = `${title} · Health Tracker`;
  }, [title]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl"
      />
      <div className="relative w-full max-w-[430px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-primary text-white shadow-sm">
            <HeartPulse className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <p className="mt-3 text-[17px] font-bold tracking-[-0.01em] text-ink">Health Tracker</p>
          <p className="mt-0.5 text-[12px] text-muted">Small steps, stronger you</p>
        </div>

        <div className="rounded-panel border border-line bg-white p-6 shadow-soft sm:p-8">
          <h1 className="text-[24px] font-bold leading-tight tracking-[-0.015em] text-ink">{title}</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        {footer ? <div className="mt-6 text-center text-[13px] text-body">{footer}</div> : null}
        <p className="mt-8 text-center text-[11px] text-muted">
          Your health data stays yours. Sign in on any device to pick up where you left off.
        </p>
      </div>
    </div>
  );
}
