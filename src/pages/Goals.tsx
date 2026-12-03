import { useMemo, useState } from "react";
import { AlertCircle, Plus, RotateCcw, Target, Trash2 } from "lucide-react";
import { PageActions } from "@/components/layout/PageActions";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  SkeletonCard,
} from "@/components/ui";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalDialog } from "@/components/goals/GoalDialog";
import { GoalExplainer } from "@/components/goals/GoalExplainer";
import { useDeleteGoal, useGoalProgress } from "@/hooks/useGoals";
import { countGoalStatus, GOAL_TYPE_META, sortGoals } from "@/lib/goals";
import { formatGoalNumber } from "@/lib/dashboard";
import { getErrorMessage } from "@/lib/api";
import type { GoalProgress } from "@/types/api";

export default function Goals() {
  const goalsQuery = useGoalProgress();
  const deleteGoal = useDeleteGoal();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalProgress | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GoalProgress | null>(null);

  const goals = useMemo(() => sortGoals(goalsQuery.data ?? []), [goalsQuery.data]);
  const status = countGoalStatus(goals);

  const openCreate = () => {
    setEditingGoal(null);
    setDialogOpen(true);
  };

  const openEdit = (goal: GoalProgress) => {
    setEditingGoal(goal);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingGoal(null);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteGoal.mutate(pendingDelete.goal_id, {
      onSuccess: () => setPendingDelete(null),
    });
  };

  const pendingDeleteMeta = pendingDelete ? GOAL_TYPE_META[pendingDelete.type] : null;

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus />}
          aria-label="New goal"
          onClick={openCreate}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">New goal</span>
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              Your goals
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              A little progress each day adds up.
            </p>
          </div>
          {!goalsQuery.isPending && !goalsQuery.isError && goals.length > 0 ? (
            <Badge tone="primary" icon={<Target />} className="self-start sm:mt-0.5">
              {status.active} active · {status.reached} reached
            </Badge>
          ) : null}
        </div>

        {goalsQuery.isPending ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonCard key={index} className="h-full" />
            ))}
          </div>
        ) : goalsQuery.isError ? (
          <Card>
            <EmptyState
              icon={<AlertCircle />}
              title="Couldn't load your goals"
              description={getErrorMessage(goalsQuery.error)}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  icon={<RotateCcw />}
                  onClick={() => void goalsQuery.refetch()}
                >
                  Try again
                </Button>
              }
              className="py-10"
            />
          </Card>
        ) : goals.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Target />}
              title="No goals yet."
              description="Set your first goal."
              action={
                <Button icon={<Plus />} onClick={openCreate}>
                  Create a goal
                </Button>
              }
              className="py-12"
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {goals.map((goal) => (
              <GoalCard
                key={goal.goal_id}
                goal={goal}
                onEdit={openEdit}
                onRequestDelete={setPendingDelete}
              />
            ))}
          </div>
        )}

        <GoalExplainer />
      </div>

      <GoalDialog open={dialogOpen} goal={editingGoal} onClose={closeDialog} />

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleteGoal.isPending) setPendingDelete(null);
        }}
        title="Delete goal?"
        description={
          pendingDelete && pendingDeleteMeta
            ? `${pendingDeleteMeta.label} goal · target ${formatGoalNumber(
                pendingDelete.type,
                pendingDelete.target_value,
              )} ${pendingDeleteMeta.unit}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setPendingDelete(null)}
              disabled={deleteGoal.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              icon={<Trash2 />}
              onClick={confirmDelete}
              loading={deleteGoal.isPending}
              loadingText="Deleting…"
            >
              Delete goal
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-body">
          This permanently removes the goal and its progress. It can&apos;t be undone.
        </p>
      </Modal>
    </>
  );
}
