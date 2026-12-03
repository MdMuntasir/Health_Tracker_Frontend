import { Badge, Card } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import {
  formatReportValue,
  reportUnit,
  type ReportTrend,
  type ReportValueKind,
} from "@/lib/reports";

export interface ReportStatItem {
  key: string;
  label: string;
  kind: ReportValueKind;
  value: number;
  trend: ReportTrend | null;
}

function trendTone(trend: ReportTrend): BadgeTone {
  if (trend.tone === "good") return "green";
  if (trend.tone === "bad") return "red";
  return "neutral";
}

function statValue(item: ReportStatItem): { value: string; unit: string } {
  const isEmptyAverage = item.kind !== "count" && item.value <= 0;
  if (isEmptyAverage) {
    return { value: "—", unit: "" };
  }
  return {
    value: formatReportValue(item.kind, item.value),
    // The card label already says "Avg Steps"; the reference shows a bare number.
    unit: item.kind === "steps" ? "" : reportUnit(item.kind),
  };
}

function emptyCaption(item: ReportStatItem): string {
  if (item.kind === "count") return item.value === 0 ? "No sessions" : "No prior data";
  return item.value <= 0 ? "No entries in range" : "No prior data";
}

export function ReportStatCards({ items }: { items: ReportStatItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((item) => {
        const display = statValue(item);
        return (
          <Card key={item.key} className="flex min-w-0 flex-col p-4 sm:p-5">
            <p className="min-h-[32px] text-[12px] font-medium leading-snug text-body">
              {item.label}
            </p>

            <p className="mt-2 flex min-w-0 flex-wrap items-baseline gap-x-1">
              <span className="text-[24px] font-bold leading-none tracking-[-0.02em] text-ink sm:text-[26px]">
                {display.value}
              </span>
              {display.unit ? (
                <span className="text-[12px] font-medium text-body">{display.unit}</span>
              ) : null}
            </p>

            <div className="mt-3 min-h-[22px]">
              {item.trend ? (
                <Badge
                  tone={trendTone(item.trend)}
                  className="px-2 py-1 text-[10px] leading-none tracking-[-0.01em]"
                >
                  {item.trend.text}
                </Badge>
              ) : (
                <span className="text-[11px] text-muted">
                  {emptyCaption(item)}
                </span>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
