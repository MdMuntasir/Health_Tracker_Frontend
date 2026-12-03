import type { HTMLAttributes, ReactNode } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/api";
import { Button, EmptyState, Skeleton } from "@/components/ui";

export const STAT_CARD_CLASS =
  "flex h-full min-h-[170px] flex-col rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6";

export function DashboardCard({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cn("rounded-card border border-line bg-surface p-6 shadow-soft", className)} {...props}>
      {children}
    </div>
  );
}

interface CardErrorProps {
  label: string;
  error: unknown;
  onRetry: () => void;
  compact?: boolean;
}

/** Local error state so each card fails independently of the rest of the page. */
export function CardError({ label, error, onRetry, compact = false }: CardErrorProps) {
  if (compact) {
    return (
      <div className="mt-4 rounded-xl bg-accent-red-soft px-3 py-2.5 text-[12px] leading-snug text-[#C33F3F]">
        <p className="flex items-center gap-1.5 font-semibold">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Couldn&apos;t load {label}
        </p>
        <p className="mt-0.5 line-clamp-2 text-[11.5px] text-[#B04A4A]">{getErrorMessage(error)}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-1.5 inline-flex items-center gap-1 font-semibold underline underline-offset-2"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  return (
    <EmptyState
      icon={<AlertCircle />}
      title={`Couldn't load ${label}`}
      description={getErrorMessage(error)}
      action={
        <Button size="sm" variant="outline" icon={<RotateCcw />} onClick={onRetry}>
          Try again
        </Button>
      }
      className="py-8"
    />
  );
}

/** Skeleton with the same outer geometry as a Dashboard stat card. */
export function StatCardSkeleton() {
  return (
    <div className={STAT_CARD_CLASS} aria-hidden="true">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-9 rounded-[10px]" />
      </div>
      <Skeleton className="mt-4 h-8 w-28" />
      <Skeleton className="mt-3 h-3 w-32" />
      <Skeleton className="mt-auto h-1.5 w-full" />
    </div>
  );
}

export function SectionCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <DashboardCard aria-hidden="true">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <div className="mt-5 space-y-5">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 w-20" />
            </div>
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-2.5 w-10" />
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}
