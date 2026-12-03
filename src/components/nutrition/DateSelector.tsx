import { ChevronLeft, ChevronRight } from "lucide-react";
import { isTodayISO, shiftISODate } from "@/lib/nutrition";
import { Button, IconButton } from "@/components/ui";

export interface DateSelectorProps {
  date: string;
  today: string;
  onChange: (date: string) => void;
}

/** Local-date selector. Values stay `YYYY-MM-DD`; no UTC math is involved. */
export function DateSelector({ date, today, onChange }: DateSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex h-10 items-center rounded-xl border border-line bg-white shadow-soft">
        <IconButton
          label="Previous day"
          size="sm"
          className="h-10 w-9 rounded-r-none border-r border-line"
          onClick={() => onChange(shiftISODate(date, -1))}
        >
          <ChevronLeft />
        </IconButton>
        <input
          id="nutrition-date"
          type="date"
          aria-label="Nutrition date"
          value={date}
          onChange={(event) => {
            if (event.target.value) onChange(event.target.value);
          }}
          className="h-10 w-[142px] border-0 bg-transparent px-2 text-[13px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary/25"
        />
        <IconButton
          label="Next day"
          size="sm"
          className="h-10 w-9 rounded-l-none border-l border-line"
          onClick={() => onChange(shiftISODate(date, 1))}
        >
          <ChevronRight />
        </IconButton>
      </div>

      {isTodayISO(date, today) ? (
        <span className="inline-flex h-7 items-center rounded-full bg-primary-soft px-3 text-[11.5px] font-semibold text-primary">
          Today
        </span>
      ) : (
        <Button size="sm" variant="outline" onClick={() => onChange(today)}>
          Today
        </Button>
      )}
    </div>
  );
}
