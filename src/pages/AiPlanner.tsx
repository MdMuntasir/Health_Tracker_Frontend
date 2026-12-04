import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Dumbbell, Sparkles, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/api";
import {
  PLANNER_TAB_META,
  PLANNER_TAB_ORDER,
  buildDietPrefill,
  copyTextToClipboard,
  isValidISODateString,
  nutritionContextLine,
  type PlannerTab,
} from "@/lib/aiPlanner";
import { toISODate } from "@/lib/dates";
import {
  useDietPlanGeneration,
  useInsightsGeneration,
  useWorkoutPlanGeneration,
} from "@/hooks/useAiPlanner";
import { useGoalProgress } from "@/hooks/useGoals";
import { useNutritionSummary } from "@/hooks/useNutrition";
import { Badge, Tabs, type TabItem } from "@/components/ui";
import { AiResultPanel } from "@/components/ai/AiResultPanel";
import { DietPlanForm } from "@/components/ai/DietPlanForm";
import { InsightsForm } from "@/components/ai/InsightsForm";
import { SaveAsPlanDialog } from "@/components/ai/SaveAsPlanDialog";
import { WorkoutPlanForm } from "@/components/ai/WorkoutPlanForm";
import type { DietAiPayload, InsightsAiPayload, WorkoutAiPayload } from "@/types/api";

const TAB_ICONS: Record<PlannerTab, ReactNode> = {
  workout: <Dumbbell />,
  diet: <UtensilsCrossed />,
  insights: <Sparkles />,
};

const TAB_ITEMS: TabItem<PlannerTab>[] = PLANNER_TAB_ORDER.map((tab) => ({
  value: tab,
  label: PLANNER_TAB_META[tab].label,
  icon: TAB_ICONS[tab],
}));

function trimmedResult(result: string | undefined): string {
  return result?.trim() ?? "";
}

export default function AiPlanner() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<PlannerTab>("workout");
  const [saveAsPlanOpen, setSaveAsPlanOpen] = useState(false);
  const [workoutGeneratedAt, setWorkoutGeneratedAt] = useState<number | undefined>();
  const [dietGeneratedAt, setDietGeneratedAt] = useState<number | undefined>();
  const [insightsGeneratedAt, setInsightsGeneratedAt] = useState<number | undefined>();

  const workoutMutation = useWorkoutPlanGeneration();
  const dietMutation = useDietPlanGeneration();
  const insightsMutation = useInsightsGeneration();

  const goalsQuery = useGoalProgress();
  const today = toISODate();
  const summaryQuery = useNutritionSummary(today);

  const dietPrefill = useMemo(() => buildDietPrefill(goalsQuery.data), [goalsQuery.data]);
  const contextLine = useMemo(
    () => nutritionContextLine(summaryQuery.data),
    [summaryQuery.data],
  );

  const goalState: "pending" | "ready" | "error" = goalsQuery.isPending
    ? "pending"
    : goalsQuery.isError
      ? "error"
      : "ready";

  const workoutResult = trimmedResult(workoutMutation.data?.result);
  const dietResult = trimmedResult(dietMutation.data?.result);
  const insightsResult = trimmedResult(insightsMutation.data?.result);

  const workoutError = workoutMutation.isError
    ? getErrorMessage(workoutMutation.error, "The AI service didn't respond. Please try again.")
    : workoutMutation.isSuccess && workoutResult.length === 0
      ? "The AI returned an empty plan. Please try again."
      : null;

  const dietError = dietMutation.isError
    ? getErrorMessage(dietMutation.error, "The AI service didn't respond. Please try again.")
    : dietMutation.isSuccess && dietResult.length === 0
      ? "The AI returned an empty plan. Please try again."
      : null;

  const insightsError = insightsMutation.isError
    ? getErrorMessage(insightsMutation.error, "The AI service didn't respond. Please try again.")
    : insightsMutation.isSuccess && insightsResult.length === 0
      ? "The AI returned an empty plan. Please try again."
      : null;

  const generateWorkout = (payload: WorkoutAiPayload) => {
    if (workoutMutation.isPending) return;
    workoutMutation.mutate(payload, { onSuccess: () => setWorkoutGeneratedAt(Date.now()) });
  };

  const generateDiet = (payload: DietAiPayload) => {
    if (dietMutation.isPending) return;
    dietMutation.mutate(payload, { onSuccess: () => setDietGeneratedAt(Date.now()) });
  };

  const generateInsights = (payload: InsightsAiPayload) => {
    if (insightsMutation.isPending) return;
    // Belt-and-braces: the form validates this too, but the backend 500s on a
    // malformed date, so never let an invalid value reach the network.
    if (!isValidISODateString(payload.week_start_date)) {
      toast.error("Choose a valid week", {
        description: "Use a real date in YYYY-MM-DD format before generating insights.",
      });
      return;
    }
    insightsMutation.mutate(payload, { onSuccess: () => setInsightsGeneratedAt(Date.now()) });
  };

  const regenerateWorkout = () => {
    if (!workoutMutation.variables) return;
    workoutMutation.mutate(workoutMutation.variables, {
      onSuccess: () => setWorkoutGeneratedAt(Date.now()),
    });
  };

  const regenerateDiet = () => {
    if (!dietMutation.variables) return;
    dietMutation.mutate(dietMutation.variables, {
      onSuccess: () => setDietGeneratedAt(Date.now()),
    });
  };

  const regenerateInsights = () => {
    if (!insightsMutation.variables) return;
    insightsMutation.mutate(insightsMutation.variables, {
      onSuccess: () => setInsightsGeneratedAt(Date.now()),
    });
  };

  const copyResult = async (text: string, label: string) => {
    const copied = await copyTextToClipboard(text);
    if (copied) {
      toast.success(`${label} copied`, { description: "Paste it wherever you need it." });
    } else {
      toast.error("Couldn't copy automatically", {
        description: "Select the text in the panel and copy it manually.",
      });
    }
  };

  const copyWorkoutAndOpenBuilder = async () => {
    const copied = await copyTextToClipboard(workoutResult);
    if (!copied) {
      toast.error("Couldn't copy the plan", {
        description: "Select the text in the panel and copy it manually, then open Plans.",
      });
      return;
    }
    setSaveAsPlanOpen(false);
    toast.success("Plan copied", {
      description: "Opening the plan builder — add the exercises and save when it looks right.",
    });
    navigate("/plans");
  };

  return (
    <>
      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              Plan with a little help
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Generate a workout, a diet day, or a read on your week. Nothing runs until you ask.
            </p>
          </div>
          <Badge tone="primary" icon={<Sparkles />} className="self-start sm:mt-0.5">
            3 AI generators
          </Badge>
        </div>

        <Tabs
          items={TAB_ITEMS}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="AI planner generators"
          className="w-full sm:w-auto [&>button]:flex-1 [&>button]:whitespace-nowrap [&>button]:px-1.5 [&>button]:text-[12px] sm:[&>button]:flex-none sm:[&>button]:px-3.5 sm:[&>button]:text-[13px] [&>button>span]:hidden sm:[&>button>span]:inline-flex"
        />

        {PLANNER_TAB_ORDER.map((tab) => (
          <div
            key={tab}
            className={cn(
              "grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:gap-5",
              activeTab !== tab && "hidden",
            )}
          >
            <div className="min-w-0">
              {tab === "workout" ? (
                <WorkoutPlanForm pending={workoutMutation.isPending} onGenerate={generateWorkout} />
              ) : null}
              {tab === "diet" ? (
                <DietPlanForm
                  prefill={dietPrefill}
                  goalState={goalState}
                  contextLine={contextLine}
                  pending={dietMutation.isPending}
                  onGenerate={generateDiet}
                />
              ) : null}
              {tab === "insights" ? (
                <InsightsForm
                  pending={insightsMutation.isPending}
                  onGenerate={generateInsights}
                />
              ) : null}
            </div>

            <div className="min-w-0">
              {tab === "workout" ? (
                <AiResultPanel
                  tab="workout"
                  result={workoutResult}
                  isPending={workoutMutation.isPending}
                  error={workoutError}
                  generatedAt={workoutGeneratedAt}
                  onCopy={() => void copyResult(workoutResult, "Workout plan")}
                  onRegenerate={regenerateWorkout}
                  onSaveAsPlan={() => setSaveAsPlanOpen(true)}
                />
              ) : null}
              {tab === "diet" ? (
                <AiResultPanel
                  tab="diet"
                  result={dietResult}
                  isPending={dietMutation.isPending}
                  error={dietError}
                  generatedAt={dietGeneratedAt}
                  onCopy={() => void copyResult(dietResult, "Diet plan")}
                  onRegenerate={regenerateDiet}
                />
              ) : null}
              {tab === "insights" ? (
                <AiResultPanel
                  tab="insights"
                  result={insightsResult}
                  isPending={insightsMutation.isPending}
                  error={insightsError}
                  generatedAt={insightsGeneratedAt}
                  onCopy={() => void copyResult(insightsResult, "Weekly insights")}
                  onRegenerate={regenerateInsights}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <SaveAsPlanDialog
        open={saveAsPlanOpen}
        onClose={() => setSaveAsPlanOpen(false)}
        onCopyAndOpen={() => void copyWorkoutAndOpenBuilder()}
      />
    </>
  );
}
