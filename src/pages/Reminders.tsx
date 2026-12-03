import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Bell, BellOff, Plus, RotateCcw, Trash2 } from "lucide-react";
import { PageActions } from "@/components/layout/PageActions";
import {
  Button,
  Card,
  EmptyState,
  FilterChip,
  Modal,
  Skeleton,
} from "@/components/ui";
import { NotificationHint } from "@/components/reminders/NotificationHint";
import { ReminderCard } from "@/components/reminders/ReminderCard";
import { ReminderDrawer } from "@/components/reminders/ReminderDrawer";
import {
  useDeleteReminder,
  useReminders,
  useToggleReminder,
} from "@/hooks/useReminders";
import { getErrorMessage } from "@/lib/api";
import {
  countReminders,
  filterReminders,
  sortReminders,
  type ReminderFilter,
} from "@/lib/reminders";
import type { Reminder } from "@/types/api";

function ReminderSkeleton() {
  return (
    <Card className="p-5 sm:p-6" aria-hidden="true">
      <div className="flex items-start gap-3 sm:gap-4">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-3">
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-3 w-3/4 max-w-full" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Reminders() {
  const remindersQuery = useReminders();
  const toggleReminder = useToggleReminder();
  const deleteReminder = useDeleteReminder();

  const [filter, setFilter] = useState<ReminderFilter>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Reminder | null>(null);

  // Keeps "Today", "Due…" and next-up chips current without a refetch.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const reminders = useMemo(() => sortReminders(remindersQuery.data ?? []), [remindersQuery.data]);
  const counts = countReminders(reminders);
  const visible = useMemo(() => filterReminders(reminders, filter), [reminders, filter]);

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (reminder: Reminder) => {
    setEditing(reminder);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditing(null);
  };

  const handleToggle = (reminder: Reminder) => {
    toggleReminder.mutate({ reminder, isActive: !reminder.is_active });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteReminder.mutate(
      { reminderId: pendingDelete.reminder_id, title: pendingDelete.title },
      { onSuccess: () => setPendingDelete(null) },
    );
  };

  const filteredEmptyCopy =
    filter === "active"
      ? {
          title: "No active reminders",
          description: "All of your reminders are currently paused.",
        }
      : {
          title: "No inactive reminders",
          description: "Everything on this list is currently active.",
        };

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus />}
          aria-label="New reminder"
          onClick={openCreate}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">New reminder</span>
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              Your reminders
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Simple nudges for the habits that matter.
            </p>
          </div>
          <NotificationHint className="lg:max-w-[460px]" />
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter reminders"
        >
          <FilterChip
            active={filter === "all"}
            count={counts.all}
            onClick={() => setFilter("all")}
          >
            All
          </FilterChip>
          <FilterChip
            active={filter === "active"}
            count={counts.active}
            onClick={() => setFilter("active")}
          >
            Active
          </FilterChip>
          <FilterChip
            active={filter === "inactive"}
            count={counts.inactive}
            onClick={() => setFilter("inactive")}
          >
            Inactive
          </FilterChip>
        </div>

        {remindersQuery.isPending ? (
          <div className="space-y-3 sm:space-y-4" aria-busy="true" aria-label="Loading reminders">
            {Array.from({ length: 3 }).map((_, index) => (
              <ReminderSkeleton key={index} />
            ))}
          </div>
        ) : remindersQuery.isError ? (
          <Card>
            <EmptyState
              icon={<AlertCircle />}
              title="Couldn't load your reminders"
              description={getErrorMessage(remindersQuery.error)}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  icon={<RotateCcw />}
                  onClick={() => void remindersQuery.refetch()}
                >
                  Try again
                </Button>
              }
              className="py-10"
            />
          </Card>
        ) : reminders.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Bell />}
              title="No reminders yet."
              description="Create a gentle nudge for the habits that matter."
              action={
                <Button icon={<Plus />} onClick={openCreate}>
                  New reminder
                </Button>
              }
              className="py-12"
            />
          </Card>
        ) : visible.length === 0 ? (
          <Card>
            <EmptyState
              icon={<BellOff />}
              title={filteredEmptyCopy.title}
              description={filteredEmptyCopy.description}
              action={
                <Button size="sm" variant="outline" onClick={() => setFilter("all")}>
                  Show all reminders
                </Button>
              }
              className="py-10"
            />
          </Card>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {visible.map((reminder) => (
              <ReminderCard
                key={reminder.reminder_id}
                reminder={reminder}
                now={now}
                onEdit={openEdit}
                onRequestDelete={setPendingDelete}
                onToggle={handleToggle}
                togglePending={
                  toggleReminder.isPending &&
                  toggleReminder.variables?.reminder.reminder_id === reminder.reminder_id
                }
              />
            ))}
          </div>
        )}
      </div>

      <ReminderDrawer open={drawerOpen} reminder={editing} onClose={closeDrawer} />

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deleteReminder.isPending) setPendingDelete(null);
        }}
        title="Delete reminder?"
        description={pendingDelete?.title}
        footer={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setPendingDelete(null)}
              disabled={deleteReminder.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              icon={<Trash2 />}
              onClick={confirmDelete}
              loading={deleteReminder.isPending}
              loadingText="Deleting…"
            >
              Delete reminder
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-body">
          This permanently removes the reminder. It can&apos;t be undone.
        </p>
      </Modal>
    </>
  );
}
