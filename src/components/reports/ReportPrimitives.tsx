import { AlertCircle, RotateCcw } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { getErrorMessage } from "@/lib/api";

export function ReportCardError({
  title,
  error,
  onRetry,
  className,
}: {
  title: string;
  error: unknown;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <div
      className={
        className ??
        "flex flex-col items-center justify-center px-6 py-10 text-center"
      }
    >
      <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-red-soft text-accent-red [&_svg]:h-5 [&_svg]:w-5">
        <AlertCircle />
      </div>
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-muted">
        {getErrorMessage(error)}
      </p>
      <Button
        size="sm"
        variant="outline"
        icon={<RotateCcw />}
        onClick={onRetry}
        className="mt-4"
      >
        Try again
      </Button>
    </div>
  );
}

export function ReportChartSkeleton({ height = 250 }: { height?: number }) {
  return (
    <div aria-hidden="true">
      <div className="flex h-[230px] items-end gap-3 px-2 pb-6 pt-4" style={{ height }}>
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton
            key={index}
            className="flex-1 rounded-t-lg"
            style={{ height: `${36 + ((index * 17) % 54)}%` }}
          />
        ))}
      </div>
      <Skeleton className="mx-auto mt-1 h-3 w-40" />
    </div>
  );
}
