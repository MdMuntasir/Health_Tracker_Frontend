import { useMemo, useState } from "react";
import { AlertCircle, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { getErrorMessage } from "@/lib/api";
import { useExerciseLibrary } from "@/hooks/useWorkouts";
import type { BadgeTone } from "@/components/ui";
import { Badge, Button, FilterChip, Input, Modal, Select, Skeleton } from "@/components/ui";
import type { ExerciseLibraryItem } from "@/types/api";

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

export interface ExercisePickerProps {
  open: boolean;
  onClose: () => void;
  /** Called when the user taps a library result. The parent owns the form update. */
  onSelect: (exercise: ExerciseLibraryItem) => void;
  title?: string;
  description?: string;
}

/**
 * Shared exercise library picker. Used by the Log workout drawer today and by
 * the plan editor in 3B. The library query is cached for the whole session, so
 * opening this modal repeatedly never refetches it.
 */
export function ExercisePicker({
  open,
  onClose,
  onSelect,
  title = "Add exercise",
  description = "Search the library, then tap an exercise to add it.",
}: ExercisePickerProps) {
  const library = useExerciseLibrary();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [muscleGroup, setMuscleGroup] = useState("");

  const muscleGroups = useMemo(() => {
    const unique = new Set<string>();
    for (const item of library.data ?? []) {
      if (item.muscle_group) unique.add(item.muscle_group);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [library.data]);

  const results = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (library.data ?? []).filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (muscleGroup && item.muscle_group !== muscleGroup) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.muscle_group.toLowerCase().includes(query) ||
        item.equipment.toLowerCase().includes(query)
      );
    });
  }, [library.data, search, category, muscleGroup]);

  const handleSelect = (exercise: ExerciseLibraryItem) => {
    onSelect(exercise);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="md">
      <div className="space-y-4 pb-1">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_170px]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search exercises"
              aria-label="Search exercises"
              className="pl-9"
              autoFocus
            />
          </div>
          <Select
            value={muscleGroup}
            onChange={(event) => setMuscleGroup(event.target.value)}
            aria-label="Filter by muscle group"
          >
            <option value="">All muscle groups</option>
            {muscleGroups.map((group) => (
              <option key={group} value={group}>
                {humanize(group)}
              </option>
            ))}
          </Select>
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
          <div className="-mx-1 max-h-[340px] space-y-1 overflow-y-auto px-1">
            {results.map((item) => (
              <button
                key={item.exercise_id}
                type="button"
                onClick={() => handleSelect(item)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition-colors",
                  "hover:border-line hover:bg-canvas focus-visible:border-primary focus-visible:bg-primary-soft/40 focus-visible:outline-none",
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
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
