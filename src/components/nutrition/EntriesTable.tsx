import { useMemo, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { AlertCircle, Droplet, Plus, RotateCcw, Trash2, Utensils } from "lucide-react";
import { getErrorMessage } from "@/lib/api";
import {
  formatEntryDateHeading,
  formatNutritionValue,
  getEntryLabel,
  isWaterOnlyEntry,
  isTodayISO,
  sortNutritionEntries,
} from "@/lib/nutrition";
import { useDeleteNutritionEntry } from "@/hooks/useNutrition";
import type { NutritionEntry } from "@/types/api";
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  IconTile,
  Modal,
  Skeleton,
} from "@/components/ui";

function EntriesSkeleton() {
  return (
    <div className="space-y-1 px-6 pb-4" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="hidden h-3.5 w-16 sm:block" />
          <Skeleton className="hidden h-3.5 w-12 sm:block" />
          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

function EntryDeleteButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <IconButton label={`Delete ${label}`} size="sm" variant="danger" onClick={onClick}>
      <Trash2 />
    </IconButton>
  );
}

const numberCellClass = "whitespace-nowrap px-4 py-4 text-left text-[13.5px] font-medium text-body";
const headCellClass = "whitespace-nowrap px-4 py-3 text-left text-[12px] font-medium text-muted";

export interface EntriesTableProps {
  query: UseQueryResult<NutritionEntry[]>;
  date: string;
  sessionLabels: Record<string, string>;
  recentIds: string[];
  onLogMeal: () => void;
  onAddWater: () => void;
}

export function EntriesTable({
  query,
  date,
  sessionLabels,
  recentIds,
  onLogMeal,
  onAddWater,
}: EntriesTableProps) {
  const [pendingDelete, setPendingDelete] = useState<{ entry: NutritionEntry; label: string } | null>(
    null,
  );
  const deleteMutation = useDeleteNutritionEntry();

  const sorted = useMemo(
    () => sortNutritionEntries(query.data ?? [], recentIds),
    [query.data, recentIds],
  );

  const labels = useMemo(() => {
    let entryNumber = 0;
    return sorted.map((entry) => {
      if (!isWaterOnlyEntry(entry)) entryNumber += 1;
      return getEntryLabel(entry, entryNumber, sessionLabels);
    });
  }, [sorted, sessionLabels]);

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteMutation.mutate(
      { entryId: pendingDelete.entry.entry_id, date: pendingDelete.entry.date },
      { onSuccess: () => setPendingDelete(null) },
    );
  };

  const title = isTodayISO(date) ? "Today's Entries" : "Entries";

  return (
    <Card className="overflow-hidden">
      <div className="px-6 pb-4 pt-6">
        <h3 className="text-[17px] font-semibold leading-tight text-ink">{title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Everything logged for {formatEntryDateHeading(date)}
        </p>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
          Times aren&apos;t stored by the API — rows use entry labels instead.
        </p>
      </div>

      {query.isPending ? (
        <EntriesSkeleton />
      ) : query.isError ? (
        <EmptyState
          icon={<AlertCircle />}
          title="Couldn't load entries"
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
          className="border-t border-line py-9"
        />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Utensils />}
          title="No entries for this day"
          description="Log a meal or add water to see this day's totals."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button icon={<Plus />} onClick={onLogMeal}>
                Log meal
              </Button>
              <Button variant="outline" icon={<Droplet />} onClick={onAddWater}>
                Add water
              </Button>
            </div>
          }
          className="border-t border-line py-9"
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr className="border-y border-line bg-[#F5F9FA]">
                  <th scope="col" className={`${headCellClass} pl-6`}>
                    Time or label
                  </th>
                  <th scope="col" className={headCellClass}>
                    Calories
                  </th>
                  <th scope="col" className={headCellClass}>
                    Protein
                  </th>
                  <th scope="col" className={headCellClass}>
                    Carbs
                  </th>
                  <th scope="col" className={headCellClass}>
                    Fat
                  </th>
                  <th scope="col" className={headCellClass}>
                    Water
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sorted.map((entry, index) => {
                  const label = labels[index];
                  const waterOnly = isWaterOnlyEntry(entry);
                  return (
                    <tr key={entry.entry_id || `${entry.date}-${index}`} className="bg-white">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <IconTile tone={waterOnly ? "blue" : "primary"} size="sm">
                            {waterOnly ? (
                              <Droplet aria-hidden="true" />
                            ) : (
                              <Utensils aria-hidden="true" />
                            )}
                          </IconTile>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-ink">{label}</p>
                            <p className="mt-0.5 text-[11.5px] text-muted">
                              {waterOnly ? "Water only" : "Meal entry"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={numberCellClass}>
                        {formatNutritionValue(entry.calories)} <span className="text-muted">kcal</span>
                      </td>
                      <td className={numberCellClass}>
                        {formatNutritionValue(entry.protein)} <span className="text-muted">g</span>
                      </td>
                      <td className={numberCellClass}>
                        {formatNutritionValue(entry.carbs)} <span className="text-muted">g</span>
                      </td>
                      <td className={numberCellClass}>
                        {formatNutritionValue(entry.fat)} <span className="text-muted">g</span>
                      </td>
                      <td className={numberCellClass}>
                        {formatNutritionValue(entry.water_ml)} <span className="text-muted">ml</span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <EntryDeleteButton
                          label={label}
                          onClick={() => setPendingDelete({ entry, label })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line border-t border-line md:hidden">
            {sorted.map((entry, index) => {
              const label = labels[index];
              const waterOnly = isWaterOnlyEntry(entry);
              const values: Array<[string, string]> = [
                ["Calories", `${formatNutritionValue(entry.calories)} kcal`],
                ["Protein", `${formatNutritionValue(entry.protein)} g`],
                ["Carbs", `${formatNutritionValue(entry.carbs)} g`],
                ["Fat", `${formatNutritionValue(entry.fat)} g`],
                ["Water", `${formatNutritionValue(entry.water_ml)} ml`],
              ];
              return (
                <div key={entry.entry_id || `${entry.date}-${index}`} className="px-4 py-4">
                  <div className="flex items-start gap-3">
                    <IconTile tone={waterOnly ? "blue" : "primary"} size="sm">
                      {waterOnly ? <Droplet aria-hidden="true" /> : <Utensils aria-hidden="true" />}
                    </IconTile>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-ink">{label}</p>
                          <p className="mt-0.5 text-[11.5px] text-muted">
                            {waterOnly ? "Water only" : "Meal entry"}
                          </p>
                        </div>
                        <EntryDeleteButton
                          label={label}
                          onClick={() => setPendingDelete({ entry, label })}
                        />
                      </div>
                      <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-5">
                        {values.map(([statLabel, statValue]) => (
                          <div key={statLabel} className="min-w-0">
                            <dt className="text-[9.5px] font-semibold uppercase tracking-[0.02em] text-muted">
                              {statLabel}
                            </dt>
                            <dd className="mt-0.5 whitespace-nowrap text-[12px] font-semibold text-ink">
                              {statValue}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setPendingDelete(null);
        }}
        title="Delete entry?"
        description={
          pendingDelete
            ? `${pendingDelete.label} · ${formatEntryDateHeading(pendingDelete.entry.date)}`
            : undefined
        }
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
              Delete entry
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-body">
          This permanently removes the entry and updates the day&apos;s totals. It can&apos;t be
          undone.
        </p>
      </Modal>
    </Card>
  );
}
