import { useEffect, useState, type FormEvent } from "react";
import { Check, Lightbulb, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  PLAN_DAY_SHORT,
  createDraftExercise,
  draftExerciseTotal,
  draftToPayload,
  formatRelativeSaved,
  type DraftDay,
  type DraftExercise,
  type PlanDraft,
  type PlanDayName,
} from "@/lib/plans";
import { useCreatePlan, useUpdatePlan } from "@/hooks/usePlans";
import type { ExerciseInput, WorkoutPlan, WorkoutPlanPayload } from "@/types/api";
import { Button, Card, Field, Input } from "@/components/ui";
import { AddExerciseModal } from "@/components/plans/AddExerciseModal";

function exerciseMeta(exercise: DraftExercise): string {
  const base = `${exercise.sets} × ${exercise.reps}`;
  return exercise.weight.trim() === "" ? base : `${base} · ${exercise.weight.trim()} kg`;
}

function DayColumn({
  day,
  onAddExercise,
  onRemoveExercise,
}: {
  day: DraftDay;
  onAddExercise: (day: PlanDayName) => void;
  onRemoveExercise: (day: PlanDayName, exerciseId: string) => void;
}) {
  const count = day.exercises.length;
  return (
    <div
      className={cn(
        "flex min-h-[140px] flex-col rounded-2xl border p-1.5 sm:min-h-[250px]",
        count > 0 ? "border-primary/20 bg-primary-soft/25" : "border-line bg-[#FAFCFB]",
      )}
    >
      <div className="px-1 pb-2">
        <p className="text-[13px] font-semibold leading-tight text-ink">{PLAN_DAY_SHORT[day.day_of_week]}</p>
        <p className="mt-0.5 text-[10.5px] text-muted">
          {count === 0 ? "Rest day" : `${count} ${count === 1 ? "exercise" : "exercises"}`}
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        {day.exercises.map((exercise) => (
          <div
            key={exercise.id}
            className="relative rounded-xl border border-line bg-white px-1.5 py-2 pr-4 shadow-sm"
          >
            <p className="break-words text-[11px] font-semibold leading-snug text-ink">{exercise.name}</p>
            <p className="mt-1 break-words text-[10px] leading-snug text-muted">
              {exerciseMeta(exercise)}
            </p>
            <button
              type="button"
              aria-label={`Remove ${exercise.name} from ${day.day_of_week}`}
              onClick={() => onRemoveExercise(day.day_of_week, exercise.id)}
              className="absolute right-0.5 top-1 inline-flex h-4 w-4 items-center justify-center rounded-md text-muted transition-colors hover:bg-accent-red-soft hover:text-accent-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-red/20"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        ))}

        <button
          type="button"
          aria-label={`Add exercise to ${day.day_of_week}`}
          onClick={() => onAddExercise(day.day_of_week)}
          className="mt-auto flex min-h-[38px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-[#BFD6CC] bg-white/60 px-1.5 py-2 text-[10.5px] font-semibold leading-tight text-primary transition-colors hover:border-primary/50 hover:bg-primary-soft/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add exercise
        </button>
      </div>
    </div>
  );
}

export interface PlanBuilderProps {
  plan: WorkoutPlan | null;
  initialDraft: PlanDraft;
  lastSavedAt: Date | null;
  onSaved: (plan: WorkoutPlan, mode: "create" | "edit") => void;
}

export function PlanBuilder({ plan, initialDraft, lastSavedAt, onSaved }: PlanBuilderProps) {
  const [draft, setDraft] = useState<PlanDraft>(() => initialDraft);
  const [errors, setErrors] = useState<{ name?: string; exercises?: string }>({});
  const [addDay, setAddDay] = useState<PlanDayName | null>(null);
  const [now, setNow] = useState(() => new Date());

  const createMutation = useCreatePlan();
  const updateMutation = useUpdatePlan();
  const saving = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!lastSavedAt) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [lastSavedAt]);

  const updateName = (name: string) => {
    setDraft((previous) => ({ ...previous, name }));
    if (errors.name) setErrors((previous) => ({ ...previous, name: undefined }));
  };

  const updateWeekStart = (weekStart: string) => {
    setDraft((previous) => ({ ...previous, week_start: weekStart }));
  };

  const addExercise = (day: PlanDayName, exercise: ExerciseInput) => {
    setDraft((previous) => ({
      ...previous,
      days: previous.days.map((entry) =>
        entry.day_of_week === day
          ? {
              ...entry,
              exercises: [
                ...entry.exercises,
                createDraftExercise({
                  name: exercise.name,
                  sets: exercise.sets,
                  reps: exercise.reps,
                  weight: exercise.weight ?? null,
                }),
              ],
            }
          : entry,
      ),
    }));
    if (errors.exercises) setErrors((previous) => ({ ...previous, exercises: undefined }));
  };

  const removeExercise = (day: PlanDayName, exerciseId: string) => {
    setDraft((previous) => ({
      ...previous,
      days: previous.days.map((entry) =>
        entry.day_of_week === day
          ? { ...entry, exercises: entry.exercises.filter((exercise) => exercise.id !== exerciseId) }
          : entry,
      ),
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const nextErrors: { name?: string; exercises?: string } = {};
    if (draft.name.trim() === "") nextErrors.name = "Plan name is required";
    if (draftExerciseTotal(draft) === 0) {
      nextErrors.exercises = "Add at least one exercise to save this plan.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: WorkoutPlanPayload = draftToPayload(draft, {
      clearWeekStart: Boolean(plan?.week_start) && draft.week_start === "",
    });

    if (plan) {
      updateMutation.mutate(
        { planId: plan.plan_id, payload },
        { onSuccess: (saved) => onSaved(saved, "edit") },
      );
    } else {
      createMutation.mutate(payload, { onSuccess: (saved) => onSaved(saved, "create") });
    }
  };

  return (
    <Card className="overflow-hidden">
      <form onSubmit={handleSubmit} noValidate className="flex h-full flex-col">
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
            <Field label="Plan name" htmlFor="plan-name" required error={errors.name}>
              <Input
                id="plan-name"
                placeholder="e.g. Push / Pull / Legs"
                value={draft.name}
                onChange={(event) => updateName(event.target.value)}
                invalid={Boolean(errors.name)}
                autoComplete="off"
              />
            </Field>
            <Field label="Week start" htmlFor="plan-week-start">
              <Input
                id="plan-week-start"
                type="date"
                value={draft.week_start}
                onChange={(event) => updateWeekStart(event.target.value)}
              />
            </Field>
          </div>

          <div className="mt-5">
            <h2 className="text-[18px] font-bold leading-tight tracking-[-0.01em] text-ink">
              Weekly schedule
            </h2>
            <p className="mt-1 text-[13px] text-muted">Tap a day to shape your week</p>
          </div>

          <div className="mt-4 sm:overflow-x-auto sm:pb-1">
            <div className="grid grid-cols-1 gap-2 sm:min-w-0 sm:grid-cols-7 sm:gap-1">
              {draft.days.map((day) => (
                <DayColumn
                  key={day.day_of_week}
                  day={day}
                  onAddExercise={setAddDay}
                  onRemoveExercise={removeExercise}
                />
              ))}
            </div>
          </div>

          {errors.exercises ? (
            <p className="mt-2 text-xs font-medium text-accent-red">{errors.exercises}</p>
          ) : null}
        </div>

        <div className="mt-auto flex flex-col gap-3 border-t border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="flex items-start gap-2 text-[12px] leading-relaxed text-body sm:max-w-[46%]">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent-orange" aria-hidden="true" />
            Rest days are part of the plan, not a pause from it.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-3">
            {lastSavedAt ? (
              <span className="text-[12px] text-muted">
                Last saved {formatRelativeSaved(lastSavedAt, now)}
              </span>
            ) : null}
            <Button
              type="submit"
              icon={<Check />}
              loading={saving}
              loadingText="Saving…"
              className="h-11 w-full sm:w-auto"
            >
              {plan ? "Save changes" : "Save plan"}
            </Button>
          </div>
        </div>
      </form>

      <AddExerciseModal
        open={addDay !== null}
        day={addDay}
        onClose={() => setAddDay(null)}
        onAdd={addExercise}
      />
    </Card>
  );
}
