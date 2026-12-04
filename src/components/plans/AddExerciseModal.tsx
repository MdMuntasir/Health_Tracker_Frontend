import { useLayoutEffect, useMemo, useState } from "react";
import { AlertCircle, Plus, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/api";
import { PLAN_DAY_SHORT, type PlanDayName } from "@/lib/plans";
import { useExerciseLibrary } from "@/hooks/useWorkouts";
import type { ExerciseInput, ExerciseLibraryItem } from "@/types/api";
import type { BadgeTone } from "@/components/ui";
import { Badge, Button, FilterChip, Input, Modal, Skeleton } from "@/components/ui";

type CategoryFilter = "all" | "strength" | "core" | "cardio";

const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "strength", label: "Strength" },
  { value: "core", label: "Core" },
  { value: "cardio", label: "Cardio" },
];

const CATEGORY_TONES: Record<string, BadgeTone> = {
  strength: "primary",
  core: "violet",
  cardio: "blue",
};

function categoryTone(category: string): BadgeTone {
  return CATEGORY_TONES[category] ?? "neutral";
}

function humanize(value: string): string {
  return value
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");
}

const NUMBER_INPUT_CLASS =
  "h-11 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

interface FieldErrors {
  sets?: string;
  reps?: string;
  weight?: string;
}

function validatePositiveInteger(value: string): number | null {
  const parsed = Number(value);
  if (value.trim() === "" || !Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export interface AddExerciseModalProps {
  open: boolean;
  day: PlanDayName | null;
  onClose: () => void;
  onAdd: (day: PlanDayName, exercise: ExerciseInput) => void;
}

/**
 * Plan-specific version of the shared exercise picker: it reuses the same
 * cached library query (`useExerciseLibrary`) and search/category patterns,
 * but collects Sets / Reps / Weight before the exercise is added to the day.
 */
export function AddExerciseModal({ open, day, onClose, onAdd }: AddExerciseModalProps) {
  const library = useExerciseLibrary();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [selected, setSelected] = useState<ExerciseLibraryItem | null>(null);
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("10");
  const [weight, setWeight] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  useLayoutEffect(() => {
    if (!open) return;
    setSearch("");
    setCategory("all");
    setSelected(null);
    setSets("3");
    setReps("10");
    setWeight("");
    setErrors({});
  }, [open, day]);

  const results = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (library.data ?? []).filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.muscle_group.toLowerCase().includes(query) ||
        item.equipment.toLowerCase().includes(query)
      );
    });
  }, [library.data, search, category]);

  const dayShort = day ? PLAN_DAY_SHORT[day] : "";
  const canAdd = selected !== null && day !== null;

  const clearError = (field: keyof FieldErrors) => {
    setErrors((previous) => (previous[field] ? { ...previous, [field]: undefined } : previous));
  };

  const handleAdd = () => {
    if (!day || !selected) return;

    const nextErrors: FieldErrors = {};
    const parsedSets = validatePositiveInteger(sets);
    const parsedReps = validatePositiveInteger(reps);
    if (parsedSets === null) nextErrors.sets = "Enter a whole number above 0";
    if (parsedReps === null) nextErrors.reps = "Enter a whole number above 0";

    let parsedWeight: number | undefined;
    if (weight.trim() !== "") {
      const value = Number(weight);
      if (!Number.isFinite(value) || value <= 0) {
        nextErrors.weight = "Enter a weight above 0";
      } else {
        parsedWeight = value;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (parsedSets === null || parsedReps === null) return;

    onAdd(day, {
      name: selected.name,
      sets: parsedSets,
      reps: parsedReps,
      // Optional weight is omitted entirely when the field is blank.
      ...(parsedWeight !== undefined ? { weight: parsedWeight } : {}),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add exercise"
      description={day ? `Adding to ${dayShort}` : undefined}
      size="md"
    >
      <div className="space-y-4 pb-1">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search library"
            aria-label="Search exercise library"
            className="pl-9"
            autoFocus
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          {CATEGORY_FILTERS.map((filter) => (
            <FilterChip
              key={filter.value}
              active={category === filter.value}
              onClick={() => setCategory(filter.value)}
            >
              {filter.label}
            </FilterChip>
          ))}
        </div>

        {library.isPending ? (
          <div className="space-y-2" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 rounded-xl border border-line px-3 py-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ) : library.isError ? (
          <div className="rounded-xl bg-accent-red-soft px-4 py-4 text-[13px] text-[#C33F3F]">
            <p className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              Couldn&apos;t load the exercise library
            </p>
            <p className="mt-1 text-[12px]">{getErrorMessage(library.error)}</p>
            <Button
              size="sm"
              variant="outline"
              icon={<RotateCcw />}
              onClick={() => void library.refetch()}
              className="mt-3"
            >
              Try again
            </Button>
          </div>
        ) : results.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#D5DFDB] bg-[#FAFCFB] px-4 py-8 text-center text-[13px] text-muted">
            No exercises match your filters.
          </p>
        ) : (
          <div className="-mx-1 max-h-[290px] space-y-1 overflow-y-auto px-1">
            {results.map((item) => {
              const isSelected = selected?.exercise_id === item.exercise_id;
              return (
                <button
                  key={item.exercise_id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(item)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                    isSelected
                      ? "border-primary/30 bg-primary-soft/50"
                      : "border-transparent hover:border-line hover:bg-canvas focus-visible:border-primary focus-visible:bg-primary-soft/40",
                    "focus-visible:outline-none",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-ink">{item.name}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-muted">
                      {humanize(item.muscle_group)} · {humanize(item.equipment)}
                    </span>
                  </span>
                  <Badge tone={categoryTone(item.category)} className="shrink-0 capitalize">
                    {item.category}
                  </Badge>
                </button>
              );
            })}
          </div>
        )}

        <div className="border-t border-line pt-4">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div>
              <label htmlFor="plan-add-sets" className="mb-1 block text-[12px] font-medium text-body">
                Sets
              </label>
              <Input
                id="plan-add-sets"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                className={NUMBER_INPUT_CLASS}
                invalid={Boolean(errors.sets)}
                value={sets}
                onChange={(event) => {
                  setSets(event.target.value);
                  clearError("sets");
                }}
              />
              {errors.sets ? (
                <p className="mt-1 text-[11px] font-medium text-accent-red">{errors.sets}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="plan-add-reps" className="mb-1 block text-[12px] font-medium text-body">
                Reps
              </label>
              <Input
                id="plan-add-reps"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                className={NUMBER_INPUT_CLASS}
                invalid={Boolean(errors.reps)}
                value={reps}
                onChange={(event) => {
                  setReps(event.target.value);
                  clearError("reps");
                }}
              />
              {errors.reps ? (
                <p className="mt-1 text-[11px] font-medium text-accent-red">{errors.reps}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="plan-add-weight" className="mb-1 block text-[12px] font-medium text-body">
                Weight kg
              </label>
              <Input
                id="plan-add-weight"
                type="number"
                min={0}
                step={0.5}
                inputMode="decimal"
                placeholder="Optional"
                className={NUMBER_INPUT_CLASS}
                invalid={Boolean(errors.weight)}
                value={weight}
                onChange={(event) => {
                  setWeight(event.target.value);
                  clearError("weight");
                }}
              />
              {errors.weight ? (
                <p className="mt-1 text-[11px] font-medium text-accent-red">{errors.weight}</p>
              ) : null}
            </div>
          </div>

          <Button
            fullWidth
            size="lg"
            icon={<Plus />}
            className="mt-4"
            onClick={handleAdd}
            disabled={!canAdd}
          >
            Add to {dayShort}
          </Button>
          {!selected ? (
            <p className="mt-2 text-center text-[12px] text-muted">
              Pick an exercise from the library to continue.
            </p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
