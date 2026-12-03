import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui";
import { PageActions } from "@/components/layout/PageActions";
import { QuickAddMenu } from "@/components/dashboard/QuickAddMenu";
import {
  CaloriesCard,
  WaterCard,
  WeightCard,
  WorkoutStreakCard,
} from "@/components/dashboard/StatCards";
import { MacrosWeightCard } from "@/components/dashboard/MacrosWeightCard";
import { GoalsProgressCard } from "@/components/dashboard/GoalsProgressCard";
import { RemindersCard } from "@/components/dashboard/RemindersCard";
import { StepsCard } from "@/components/dashboard/StepsCard";
import { AiInsightCard } from "@/components/dashboard/AiInsightCard";
import { useDashboard } from "@/hooks/useDashboard";
import { useAuth } from "@/hooks/useAuth";
import { startOfWeekISO, toISODate } from "@/lib/dates";
import {
  SUGGESTED_WATER_GOAL_ML,
  findGoal,
  getCalorieGoal,
  getFirstName,
  getGreeting,
  hasTrackedToday,
} from "@/lib/dashboard";

export default function Dashboard() {
  const { user } = useAuth();
  const todayDate = useMemo(() => new Date(), []);
  const today = useMemo(() => toISODate(todayDate), [todayDate]);
  const weekStart = useMemo(() => startOfWeekISO(todayDate), [todayDate]);

  const dashboard = useDashboard(today);
  const progress = dashboard.goalsProgress.data;
  const calorieGoal = getCalorieGoal(progress);
  const weightGoal = findGoal(progress, "weight");
  const trackedToday = hasTrackedToday(
    dashboard.summary.data,
    dashboard.nutritionEntries.data,
    dashboard.workouts.data,
    today,
  );

  return (
    <>
      <PageActions>
        <QuickAddMenu />
      </PageActions>

      <div className="space-y-4 sm:space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[23px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[25px]">
              {getGreeting()}, {getFirstName(user?.name)}
            </h2>
            <p className="mt-1 text-[13px] text-body sm:text-[13.5px]">
              Here&apos;s your health snapshot for today.
            </p>
          </div>
          <Badge
            tone={trackedToday ? "green" : "primary"}
            icon={<Sparkles />}
            className="self-start px-3 py-1.5 text-[11.5px]"
          >
            {trackedToday ? "On track today" : "Let's get started"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <WorkoutStreakCard query={dashboard.streak} />
          <CaloriesCard query={dashboard.summary} goal={calorieGoal} />
          <WaterCard query={dashboard.summary} goal={SUGGESTED_WATER_GOAL_ML} />
          <WeightCard
            latestQuery={dashboard.latestMetric}
            metricsQuery={dashboard.metrics}
            goalTarget={weightGoal?.target_value ?? null}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2 xl:row-start-1">
            <MacrosWeightCard
              summaryQuery={dashboard.summary}
              metricsQuery={dashboard.metrics}
              today={todayDate}
              weightGoalTarget={weightGoal?.target_value ?? null}
            />
          </div>

          <div className="space-y-4 xl:col-start-3 xl:row-start-1">
            <GoalsProgressCard query={dashboard.goalsProgress} />
            <RemindersCard query={dashboard.activeReminders} />
          </div>

          <div className="xl:col-span-2 xl:row-start-2">
            <StepsCard query={dashboard.metrics} today={todayDate} />
          </div>

          <div className="xl:col-start-3 xl:row-start-2">
            <AiInsightCard weekStart={weekStart} />
          </div>
        </div>
      </div>
    </>
  );
}
