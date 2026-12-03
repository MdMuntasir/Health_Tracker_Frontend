import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { AlertCircle, Beef, Droplet, Nut, Plus, RotateCcw, Wheat } from "lucide-react";
import type { CalorieGoalInfo } from "@/lib/dashboard";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  NUTRITION_MACRO_GOALS,
  NUTRITION_WATER_GOAL_ML,
  SUGGESTED_GOAL_LABEL,
  formatNutritionValue,
  nutritionPercent,
} from "@/lib/nutrition";
import type { NutritionSummary } from "@/types/api";
import {
  Button,
  Card,
  EmptyState,
  IconTile,
  ProgressBar,
  ProgressRing,
  Skeleton,
} from "@/components/ui";

const SUMMARY_CARD_CLASS =
  "flex h-full min-h-[178px] flex-col rounded-card border border-line bg-surface p-5 shadow-soft sm:p-6";

function SuggestedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full bg-[#EEF2F1] px-2 py-0.5 text-[10px] font-semibold text-body",
        className,
      )}
    >
      {SUGGESTED_GOAL_LABEL}
    </span>
  );
}

function SummaryLabel({ children }: { children: string }) {
  return <p className="text-[13px] font-medium text-body">{children}</p>;
}

function SummaryValue({
  value,
  unit,
  className,
}: {
  value: number;
  unit: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline gap-1", className)}>
      <span className="text-[29px] font-bold leading-none tracking-[-0.02em] text-ink">
        {formatNutritionValue(value)}
      </span>
      <span className="text-[14px] font-medium text-body">{unit}</span>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className={SUMMARY_CARD_CLASS} aria-hidden="true">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-9 w-9 rounded-[10px]" />
      </div>
      <Skeleton className="mt-4 h-8 w-24" />
      <Skeleton className="mt-3 h-3 w-28" />
      <Skeleton className="mt-auto h-1.5 w-full" />
    </div>
  );
}

function CaloriesCard({
  used,
  goal,
}: {
  used: number;
  goal: CalorieGoalInfo;
}) {
  const pct = nutritionPercent(used, goal.target);

  return (
    <div className={SUMMARY_CARD_CLASS}>
      <div className="flex items-start justify-between gap-3">
        <SummaryLabel>Calories</SummaryLabel>
        <ProgressRing
          value={used}
          max={goal.target}
          size={58}
          stroke={6}
          tone="orange"
          trackColor="#F6E3D1"
          ariaLabel={`${pct}% of daily calorie goal`}
        >
          <span className="text-[10.5px] font-bold text-accent-orange">{pct}%</span>
        </ProgressRing>
      </div>

      <div className="mt-3">
        <span className="text-[29px] font-bold leading-none tracking-[-0.02em] text-ink">
          {formatNutritionValue(used)}
        </span>
      </div>
      <p className="mt-2 text-[12px] leading-snug text-muted">
        of {formatNutritionValue(goal.target)} kcal
      </p>

      <div className="mt-auto pt-5">
        {goal.suggested ? <SuggestedBadge /> : null}
        <ProgressBar
          value={used}
          max={goal.target}
          tone="orange"
          size="sm"
          className={goal.suggested ? "mt-2.5" : undefined}
          trackClassName="bg-accent-orange-soft"
          ariaLabel={`${pct}% of daily calorie goal`}
        />
      </div>
    </div>
  );
}

function MacroCard({
  label,
  used,
  goal,
  tone,
  icon,
  trackClassName,
}: {
  label: string;
  used: number;
  goal: number;
  tone: "primary" | "green" | "violet";
  icon: ReactNode;
  trackClassName: string;
}) {
  const pct = nutritionPercent(used, goal);

  return (
    <div className={SUMMARY_CARD_CLASS}>
      <div className="flex items-start justify-between gap-3">
        <SummaryLabel>{label}</SummaryLabel>
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <SummaryValue value={used} unit="g" />
        <IconTile tone={tone} size="sm" aria-hidden="true">
          {icon}
        </IconTile>
      </div>
      <p className="mt-2 text-[12px] leading-snug text-muted">
        of {formatNutritionValue(goal)} g goal
      </p>

      <div className="mt-auto pt-5">
        <SuggestedBadge />
        <ProgressBar
          value={used}
          max={goal}
          tone={tone}
          size="sm"
          className="mt-2.5"
          trackClassName={trackClassName}
          ariaLabel={`${label} ${pct}% of suggested goal`}
        />
      </div>
    </div>
  );
}

function WaterCard({
  used,
  onQuickAdd,
  pending,
}: {
  used: number;
  onQuickAdd: () => void;
  pending: boolean;
}) {
  const pct = nutritionPercent(used, NUTRITION_WATER_GOAL_ML);

  return (
    <div className={`${SUMMARY_CARD_CLASS} border-[#DCE8FB] bg-[#F5F9FF]`}>
      <div className="flex items-start justify-between gap-3">
        <SummaryLabel>Water</SummaryLabel>
        <IconTile tone="blue" size="sm" aria-hidden="true">
          <Droplet />
        </IconTile>
      </div>

      <div className="mt-3">
        <SummaryValue value={used} unit="ml" />
      </div>
      <p className="mt-2 text-[12px] leading-snug text-muted">
        of {formatNutritionValue(NUTRITION_WATER_GOAL_ML)} ml goal
      </p>

      <div className="mt-auto pt-5">
        <SuggestedBadge />
        <ProgressBar
          value={used}
          max={NUTRITION_WATER_GOAL_ML}
          tone="blue"
          size="sm"
          className="mt-2.5"
          trackClassName="bg-accent-blue-soft"
          ariaLabel={`${pct}% of suggested water goal`}
        />
      </div>

      <div className="pt-4">
        <Button
          size="sm"
          variant="ghost"
          icon={<Plus />}
          onClick={onQuickAdd}
          loading={pending}
          loadingText="Adding…"
          aria-label="Add 250 ml of water"
          className="h-7 px-1.5 text-[12.5px] font-semibold text-accent-blue hover:bg-accent-blue-soft"
        >
          + 250 ml
        </Button>
      </div>
    </div>
  );
}

export interface NutritionSummaryCardsProps {
  query: UseQueryResult<NutritionSummary>;
  calorieGoal: CalorieGoalInfo;
  onQuickAddWater: () => void;
  waterPending: boolean;
}

export function NutritionSummaryCards({
  query,
  calorieGoal,
  onQuickAddWater,
  waterPending,
}: NutritionSummaryCardsProps) {
  if (query.isPending) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <SummarySkeleton key={index} />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load nutrition"
          description={getErrorMessage(query.error)}
          action={
            <Button
              size="sm"
              variant="outline"
              icon={<RotateCcw />}
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          }
          className="py-9"
        />
      </Card>
    );
  }

  const summary = query.data;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <CaloriesCard used={summary.calories} goal={calorieGoal} />
      <MacroCard
        label="Protein"
        used={summary.protein}
        goal={NUTRITION_MACRO_GOALS.protein}
        tone="primary"
        icon={<Beef />}
        trackClassName="bg-primary-soft"
      />
      <MacroCard
        label="Carbs"
        used={summary.carbs}
        goal={NUTRITION_MACRO_GOALS.carbs}
        tone="green"
        icon={<Wheat />}
        trackClassName="bg-accent-green-soft"
      />
      <MacroCard
        label="Fat"
        used={summary.fat}
        goal={NUTRITION_MACRO_GOALS.fat}
        tone="violet"
        icon={<Nut />}
        trackClassName="bg-accent-violet-soft"
      />
      <WaterCard used={summary.water_ml} onQuickAdd={onQuickAddWater} pending={waterPending} />
    </div>
  );
}
