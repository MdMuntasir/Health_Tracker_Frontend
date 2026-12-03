import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { PageActions } from "@/components/layout/PageActions";
import { Button } from "@/components/ui";
import { DateSelector } from "@/components/nutrition/DateSelector";
import { NutritionSummaryCards } from "@/components/nutrition/NutritionSummaryCards";
import { MacroSplitCard } from "@/components/nutrition/MacroSplitCard";
import { EntriesTable } from "@/components/nutrition/EntriesTable";
import { LogMealDrawer } from "@/components/nutrition/LogMealDrawer";
import {
  useNutritionEntries,
  useNutritionGoals,
  useNutritionSummary,
  useQuickAddWater,
} from "@/hooks/useNutrition";
import { getCalorieGoal } from "@/lib/dashboard";
import { WATER_QUICK_ADD_ML } from "@/lib/nutrition";
import { toISODate } from "@/lib/dates";
import type { NutritionEntry } from "@/types/api";

export default function Nutrition() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = useMemo(() => toISODate(), []);
  const [date, setDate] = useState(today);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessionLabels, setSessionLabels] = useState<Record<string, string>>({});
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const waterHandled = useRef(false);

  const summary = useNutritionSummary(date);
  const entries = useNutritionEntries(date);
  const goals = useNutritionGoals();
  const calorieGoal = getCalorieGoal(goals.data);
  const quickAddWater = useQuickAddWater();

  const newFlag = searchParams.get("new") === "1";
  const waterFlag = searchParams.get("water") === "1";

  // Dashboard Quick Add: /nutrition?new=1 opens the drawer and cleans the flag.
  useEffect(() => {
    if (!newFlag) return;
    setDrawerOpen(true);
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("new");
        return next;
      },
      { replace: true },
    );
  }, [newFlag, setSearchParams]);

  // Dashboard Quick Add: /nutrition?water=1 adds 250 ml to today. The ref guard
  // keeps React StrictMode's double effect from creating two entries.
  useEffect(() => {
    if (!waterFlag) {
      waterHandled.current = false;
      return;
    }
    if (waterHandled.current) return;
    waterHandled.current = true;
    setDate(today);
    quickAddWater.mutate(
      { date: today, amountMl: WATER_QUICK_ADD_ML },
      {
        onSuccess: (entry) => {
          setRecentIds((previous) => [entry.entry_id, ...previous]);
        },
      },
    );
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("water");
        return next;
      },
      { replace: true },
    );
  }, [waterFlag, today, quickAddWater.mutate, setSearchParams]);

  const addWaterForSelectedDate = () => {
    quickAddWater.mutate(
      { date, amountMl: WATER_QUICK_ADD_ML },
      {
        onSuccess: (entry) => {
          setRecentIds((previous) => [entry.entry_id, ...previous]);
        },
      },
    );
  };

  const handleSaved = (entry: NutritionEntry, label: string) => {
    setDate(entry.date);
    if (label) {
      setSessionLabels((previous) => ({ ...previous, [entry.entry_id]: label }));
    }
    setRecentIds((previous) => [entry.entry_id, ...previous.filter((id) => id !== entry.entry_id)]);
  };

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus />}
          aria-label="Log meal"
          onClick={() => setDrawerOpen(true)}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">Log meal</span>
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              Daily nutrition
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              A clear view of what is powering you today.
            </p>
          </div>
          <div className="self-start">
            <DateSelector date={date} today={today} onChange={setDate} />
          </div>
        </div>

        <NutritionSummaryCards
          query={summary}
          calorieGoal={calorieGoal}
          onQuickAddWater={addWaterForSelectedDate}
          waterPending={quickAddWater.isPending}
        />

        <MacroSplitCard query={summary} calorieGoal={calorieGoal.target} />

        <EntriesTable
          query={entries}
          date={date}
          sessionLabels={sessionLabels}
          recentIds={recentIds}
          onLogMeal={() => setDrawerOpen(true)}
          onAddWater={addWaterForSelectedDate}
        />
      </div>

      <LogMealDrawer
        open={drawerOpen}
        defaultDate={date}
        onClose={() => setDrawerOpen(false)}
        onSaved={handleSaved}
      />
    </>
  );
}
