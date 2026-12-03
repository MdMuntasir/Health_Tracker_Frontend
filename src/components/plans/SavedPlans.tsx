import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUpRight,
  ClipboardList,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import { sortPlans } from "@/lib/plans";
import { useDeletePlan } from "@/hooks/usePlans";
import type { WorkoutPlan } from "@/types/api";
import { Button, Card, EmptyState, Modal, Skeleton } from "@/components/ui";
import { accentForIndex, PlanCard } from "@/components/plans/PlanCard";

function PlansSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <Card key={index} className="px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-8 w-8 rounded-lg" />
          </div>
          <Skeleton className="mt-4 h-3 w-32" />
          <div className="mt-3 flex gap-1.5">
            {Array.from({ length: 7 }).map((__, bar) => (
              <Skeleton key={bar} className="h-1.5 flex-1 rounded-full" />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}

function AiPlannerPromo() {
  return (
    <div className="rounded-card border border-dashed border-[#D5DFDB] bg-[#FAFCFB] px-4 py-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold leading-snug text-ink">Need a fresh routine?</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            Ask AI Planner to build one for you.
          </p>
        </div>
      </div>
      <Link
        to="/ai/planner"
        className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-primary transition-colors hover:text-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
      >
        Create with AI
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export interface SavedPlansProps {
  query: UseQueryResult<WorkoutPlan[]>;
  selectedPlanId: string | null;
  onEdit: (plan: WorkoutPlan) => void;
  onNewPlan: () => void;
  onDeleted: (plan: WorkoutPlan) => void;
}

export function SavedPlans({
  query,
  selectedPlanId,
  onEdit,
  onNewPlan,
  onDeleted,
}: SavedPlansProps) {
  const [manageMode, setManageMode] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<WorkoutPlan | null>(null);
  const deleteMutation = useDeletePlan();

  const plans = useMemo(() => sortPlans(query.data ?? []), [query.data]);

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const plan = pendingDelete;
    deleteMutation.mutate(plan.plan_id, {
      onSuccess: () => {
        setPendingDelete(null);
        onDeleted(plan);
      },
    });
  };

  return (
    <section aria-labelledby="saved-plans-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3
          id="saved-plans-heading"
          className="text-[17px] font-bold leading-tight tracking-[-0.01em] text-ink"
        >
          Saved plans
        </h3>
        {!query.isPending && !query.isError && plans.length > 0 ? (
          <button
            type="button"
            onClick={() => setManageMode((value) => !value)}
            aria-pressed={manageMode}
            className="text-[13px] font-semibold text-primary transition-colors hover:text-primary-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
          >
            {manageMode ? "Done" : "Manage"}
          </button>
        ) : null}
      </div>

      {query.isPending ? (
        <PlansSkeleton />
      ) : query.isError ? (
        <Card>
          <EmptyState
            icon={<AlertCircle />}
            title="Couldn't load your plans"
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
      ) : plans.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ClipboardList />}
            title="No plans yet"
            description="Create your first weekly plan and shape each day around your training."
            action={
              <Button icon={<Plus />} onClick={onNewPlan}>
                Create a plan
              </Button>
            }
            className="py-9"
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {plans.map((plan, index) => (
            <PlanCard
              key={plan.plan_id || `${plan.name}-${index}`}
              plan={plan}
              accent={accentForIndex(index)}
              selected={selectedPlanId === plan.plan_id}
              manageMode={manageMode}
              onEdit={onEdit}
              onRequestDelete={setPendingDelete}
            />
          ))}
        </div>
      )}

      <AiPlannerPromo />

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setPendingDelete(null);
        }}
        title="Delete plan?"
        description={pendingDelete?.name}
        footer={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setPendingDelete(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              icon={<Trash2 />}
              onClick={confirmDelete}
              loading={deleteMutation.isPending}
              loadingText="Deleting…"
            >
              Delete plan
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-body">
          This permanently removes the weekly plan and every exercise on it. It can&apos;t be undone.
        </p>
      </Modal>
    </section>
  );
}
