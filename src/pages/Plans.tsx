import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Plus, RotateCcw } from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import { draftFromPlan, sortPlans } from "@/lib/plans";
import { usePlans } from "@/hooks/usePlans";
import type { WorkoutPlan } from "@/types/api";
import { PageActions } from "@/components/layout/PageActions";
import { Badge, Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { PlanBuilder } from "@/components/plans/PlanBuilder";
import { SavedPlans } from "@/components/plans/SavedPlans";

interface EditorState {
  mode: "create" | "edit";
  plan: WorkoutPlan | null;
}

function BuilderSkeleton() {
  return (
    <Card className="p-6" aria-hidden="true">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
        <div className="space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
      <div className="mt-6 space-y-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-52" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-7">
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={index} className="h-[140px] rounded-2xl sm:h-[250px]" />
        ))}
      </div>
    </Card>
  );
}

export default function Plans() {
  const plansQuery = usePlans();
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorNonce, setEditorNonce] = useState(0);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const sortedPlans = useMemo(() => sortPlans(plansQuery.data ?? []), [plansQuery.data]);

  // First paint: open the first saved plan, or start a blank plan when the
  // account has none. The guard keeps later "New plan" clicks from being undone.
  useEffect(() => {
    if (editor !== null || !plansQuery.isSuccess) return;
    const first = sortPlans(plansQuery.data ?? [])[0];
    setEditor(first ? { mode: "edit", plan: first } : { mode: "create", plan: null });
  }, [editor, plansQuery.isSuccess, plansQuery.data]);

  const startNewPlan = () => {
    setLastSavedAt(null);
    setEditor({ mode: "create", plan: null });
    setEditorNonce((value) => value + 1);
  };

  const editPlan = (plan: WorkoutPlan) => {
    setLastSavedAt(null);
    setEditor({ mode: "edit", plan });
    setEditorNonce((value) => value + 1);
  };

  const handleSaved = (saved: WorkoutPlan) => {
    setLastSavedAt(new Date());
    setEditor({ mode: "edit", plan: saved });
    setEditorNonce((value) => value + 1);
  };

  const handleDeleted = (deleted: WorkoutPlan) => {
    if (editor?.plan?.plan_id !== deleted.plan_id) return;
    setLastSavedAt(null);
    const remaining = sortedPlans.filter((plan) => plan.plan_id !== deleted.plan_id);
    setEditor(remaining[0] ? { mode: "edit", plan: remaining[0] } : { mode: "create", plan: null });
    setEditorNonce((value) => value + 1);
  };

  const initialDraft = useMemo(() => draftFromPlan(editor?.plan ?? null), [editor?.plan]);
  const builderKey = `${editor?.mode ?? "none"}-${editor?.plan?.plan_id ?? "new"}-${editorNonce}`;

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus />}
          aria-label="New plan"
          onClick={startNewPlan}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">New plan</span>
        </Button>
      </PageActions>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Your weekly plans
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            Keep your training simple, structured, and consistent.
          </p>
        </div>
        <div className="self-start sm:pt-1">
          {plansQuery.isPending ? (
            <Skeleton className="h-7 w-28 rounded-full" />
          ) : (
            <Badge tone="green" icon={<CheckCircle2 />}>
              {sortedPlans.length} saved plans
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:mt-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-5">
        <SavedPlans
          query={plansQuery}
          selectedPlanId={editor?.plan?.plan_id ?? null}
          onEdit={editPlan}
          onNewPlan={startNewPlan}
          onDeleted={handleDeleted}
        />

        <div className="min-w-0">
          {editor ? (
            <PlanBuilder
              key={builderKey}
              plan={editor.plan}
              initialDraft={initialDraft}
              lastSavedAt={lastSavedAt}
              onSaved={handleSaved}
            />
          ) : plansQuery.isError ? (
            <Card>
              <EmptyState
                icon={<AlertCircle />}
                title="Plan builder unavailable"
                description={getErrorMessage(plansQuery.error)}
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<RotateCcw />}
                    onClick={() => void plansQuery.refetch()}
                  >
                    Try again
                  </Button>
                }
                className="py-10"
              />
            </Card>
          ) : (
            <BuilderSkeleton />
          )}
        </div>
      </div>
    </>
  );
}
