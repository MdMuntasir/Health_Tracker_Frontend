import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton, SegmentedControl } from "@/components/ui";
import type { ReportPeriod, ReportRange } from "@/lib/reports";

const PERIOD_OPTIONS: Array<{ value: ReportPeriod; label: string }> = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function ReportToolbar({
  range,
  onPeriodChange,
  onShift,
}: {
  range: ReportRange;
  onPeriodChange: (period: ReportPeriod) => void;
  onShift: (offset: number) => void;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
          {range.heading}
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          A calm view of your consistency and energy.
        </p>
      </div>

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
        <SegmentedControl
          options={PERIOD_OPTIONS}
          value={range.period}
          onChange={onPeriodChange}
          ariaLabel="Report period"
          fullWidth
          className="sm:w-auto"
        />

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <IconButton
            label={`Previous ${range.period === "weekly" ? "week" : "month"}`}
            variant="outline"
            className="h-9 w-9 rounded-full"
            onClick={() => onShift(-1)}
          >
            <ChevronLeft />
          </IconButton>

          <div className="flex h-9 min-w-0 flex-1 items-center justify-center rounded-xl border border-line bg-white px-3 text-center text-[12px] font-semibold text-ink sm:min-w-[204px] sm:text-[13px]">
            <span className="truncate">{range.label}</span>
          </div>

          <IconButton
            label={`Next ${range.period === "weekly" ? "week" : "month"}`}
            variant="outline"
            className="h-9 w-9 rounded-full"
            onClick={() => onShift(1)}
          >
            <ChevronRight />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
