import { formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/dashboard";

export interface ChartTooltipItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipItem[];
  label?: string | number;
  suffix?: string;
  title?: string;
  /** Use the payload's `date` (YYYY-MM-DD) as the heading when present. */
  useDateHeading?: boolean;
  /** Decimal places for the value; defaults to 1 for kg and 0 otherwise. */
  maximumFractionDigits?: number;
}

/** Card-styled Recharts tooltip shared by Dashboard charts. */
export function ChartTooltip({
  active,
  payload,
  label,
  suffix,
  title,
  useDateHeading = false,
  maximumFractionDigits,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const item = payload[0];
  const rawValue = item?.value;
  const numeric = typeof rawValue === "number" ? rawValue : Number(rawValue ?? 0);
  const dateValue = item?.payload?.date;
  const heading =
    useDateHeading && typeof dateValue === "string"
      ? formatDate(dateValue, "EEE, d MMM")
      : title ?? (typeof label === "string" || typeof label === "number" ? String(label) : "");

  return (
    <div className="min-w-[112px] rounded-xl border border-line bg-white px-3 py-2 shadow-lift">
      {heading ? <p className="text-[11px] font-medium text-muted">{heading}</p> : null}
      <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
        {item?.color ? (
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
        ) : null}
        {formatNumber(
          Number.isFinite(numeric) ? numeric : 0,
          maximumFractionDigits ?? (suffix === "kg" ? 1 : 0),
        )}
        {suffix ? <span className="font-medium text-body">{suffix}</span> : null}
      </p>
    </div>
  );
}
