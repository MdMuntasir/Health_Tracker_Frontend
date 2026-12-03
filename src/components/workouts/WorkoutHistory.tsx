import { useEffect, useMemo, useRef, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  Dumbbell,
  HeartPulse,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import {
  WORKOUT_PERIOD_LABELS,
  filterWorkoutsByPeriod,
  formatWorkoutCount,
  formatWorkoutDate,
  inferWorkoutCategory,
  sortWorkoutsDesc,
  workoutMeta,
  type WorkoutCategory,
  type WorkoutPeriod,
} from "@/lib/workouts";
import { useDeleteWorkout } from "@/hooks/useWorkouts";
import type { ExerciseLibraryItem, Workout } from "@/types/api";
import {
  Button,
  Card,
  EmptyState,
  FilterChip,
  IconButton,
  IconTile,
  Modal,
  Skeleton,
} from "@/components/ui";

function CategoryTile({ category }: { category: WorkoutCategory }) {
  if (category === "core") {
    return (
      <IconTile tone="violet">
        <Activity aria-hidden="true" />
      </IconTile>
    );
  }
  if (category === "cardio") {
    return (
      <IconTile tone="blue">
        <HeartPulse aria-hidden="true" />
      </IconTile>
    );
  }
  if (category === "strength") {
    return (
      <IconTile tone="primary">
        <Dumbbell aria-hidden="true" />
      </IconTile>
    );
  }
  return (
    <IconTile tone="primary">
      <Dumbbell aria-hidden="true" />
    </IconTile>
  );
}

function WorkoutHistoryItem({
  workout,
  category,
  onRequestDelete,
}: {
  workout: Workout;
  category: WorkoutCategory;
  onRequestDelete: (workout: Workout) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <Card className="flex items-center gap-3.5 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
      <CategoryTile category={category} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold leading-snug text-ink sm:text-[16px]">
          {formatWorkoutDate(workout.date)}
        </p>
        <p className="mt-1 truncate text-[12.5px] text-muted sm:text-[13px]">
          {workoutMeta(workout)}
        </p>
      </div>

      <div ref={menuRef} className="relative shrink-0">
        <IconButton
          label={`Options for ${formatWorkoutDate(workout.date)} workout`}
          size="sm"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((value) => !value)}
        >
          <MoreHorizontal />
        </IconButton>

        {menuOpen ? (
          <div
            role="menu"
            aria-label="Workout actions"
            className="absolute right-0 top-[calc(100%+6px)] z-20 w-44 animate-scale-in rounded-xl border border-line bg-white p-1.5 shadow-lift"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onRequestDelete(workout);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-accent-red transition-colors hover:bg-accent-red-soft focus-visible:bg-accent-red-soft focus-visible:outline-none"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete workout
            </button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <Card key={index} className="flex items-center gap-4 px-4 py-4 sm:px-6 sm:py-5">
          <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-48 max-w-full" />
          </div>
          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
        </Card>
      ))}
    </div>
  );
}

export interface WorkoutHistoryProps {
  query: UseQueryResult<Workout[]>;
  library: ExerciseLibraryItem[] | undefined;
  onLogWorkout: () => void;
}

export function WorkoutHistory({ query, library, onLogWorkout }: WorkoutHistoryProps) {
  const [period, setPeriod] = useState<WorkoutPeriod>("week");
  const [pendingDelete, setPendingDelete] = useState<Workout | null>(null);
  const deleteMutation = useDeleteWorkout();
  const today = useMemo(() => new Date(), []);

  const allWorkouts = useMemo(() => sortWorkoutsDesc(query.data ?? []), [query.data]);
  const visibleWorkouts = useMemo(
    () => filterWorkoutsByPeriod(allWorkouts, period, today),
    [allWorkouts, period, today],
  );

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteMutation.mutate(pendingDelete.workout_id, {
      onSuccess: () => setPendingDelete(null),
    });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
            Workout History
          </h2>
          {query.isPending ? (
            <Skeleton className="mt-2 h-3 w-36" />
          ) : query.isError ? (
            <p className="mt-1.5 text-[13px] text-muted">Your logged sessions will appear here.</p>
          ) : (
            <p className="mt-1.5 text-[13px] text-muted">
              {formatWorkoutCount(allWorkouts.length)}{" "}
              {allWorkouts.length === 1 ? "session" : "sessions"} recorded
            </p>
          )}
        </div>

        <div
          className="flex items-center gap-2 self-start sm:self-auto"
          role="group"
          aria-label="Filter workout history"
        >
          {(Object.keys(WORKOUT_PERIOD_LABELS) as WorkoutPeriod[]).map((value) => (
            <FilterChip
              key={value}
              active={period === value}
              onClick={() => setPeriod(value)}
            >
              {WORKOUT_PERIOD_LABELS[value]}
            </FilterChip>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <HistorySkeleton />
      ) : query.isError ? (
        <Card>
          <EmptyState
            icon={<AlertCircle />}
            title="Couldn't load workout history"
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
      ) : allWorkouts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Dumbbell />}
            title="No workouts yet — log your first session"
            description="Every session adds to your history and your streak."
            action={
              <Button icon={<Plus />} onClick={onLogWorkout}>
                Log workout
              </Button>
            }
            className="py-10"
          />
        </Card>
      ) : visibleWorkouts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Dumbbell />}
            title={`No workouts ${period === "week" ? "this week" : "this month"}`}
            description="Try a different range or log a new session."
            action={
              <Button icon={<Plus />} onClick={onLogWorkout}>
                Log workout
              </Button>
            }
            className="py-9"
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleWorkouts.map((workout) => (
            <WorkoutHistoryItem
              key={workout.workout_id || `${workout.date}-${workout.exercises.length}`}
              workout={workout}
              category={inferWorkoutCategory(workout, library)}
              onRequestDelete={setPendingDelete}
            />
          ))}
        </div>
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setPendingDelete(null);
        }}
        title="Delete workout?"
        description={pendingDelete ? formatWorkoutDate(pendingDelete.date) : undefined}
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
              Delete workout
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-body">
          This permanently removes the session and its exercises. It can&apos;t be undone.
        </p>
      </Modal>
    </section>
  );
}
