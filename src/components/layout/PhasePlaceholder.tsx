import { Construction } from "lucide-react";

interface PhasePlaceholderProps {
  title: string;
  note?: string;
}

/**
 * Minimal route stub for pages delivered in later phases.
 * Deliberately not a full page build.
 */
export function PhasePlaceholder({ title, note }: PhasePlaceholderProps) {
  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="rounded-card border border-line bg-surface p-8 shadow-soft sm:p-10">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Construction className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-[20px] font-semibold text-ink">{title}</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          {note ?? "Coming in a later phase."}
        </p>
      </div>
    </div>
  );
}
