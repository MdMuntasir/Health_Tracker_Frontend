import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Bell,
  BellOff,
  Dumbbell,
  Droplets,
  Moon,
  Utensils,
} from "lucide-react";
import type { Reminder } from "@/types/api";
import {
  reminderTimeLabel,
  reminderTypeLabel,
  sortRemindersByTime,
} from "@/lib/dashboard";
import { EmptyState, IconTile, SectionHeader, Toggle, type IconTileTone } from "@/components/ui";
import { CardError, SectionCardSkeleton } from "@/components/dashboard/DashboardPrimitives";

function reminderVisual(type: string): {
  icon: typeof Bell;
  tone: IconTileTone;
} {
  switch (type.toLowerCase()) {
    case "water":
      return { icon: Droplets, tone: "blue" };
    case "nutrition":
    case "meal":
    case "food":
      return { icon: Utensils, tone: "orange" };
    case "sleep":
      return { icon: Moon, tone: "violet" };
    case "workout":
    case "exercise":
      return { icon: Dumbbell, tone: "orange" };
    default:
      return { icon: Bell, tone: "slate" };
  }
}

function ReminderRow({ reminder }: { reminder: Reminder }) {
  const visual = reminderVisual(reminder.reminder_type);
  const Icon = visual.icon;
  const time = reminderTimeLabel(reminder.remind_at);
  const typeLabel = reminderTypeLabel(reminder.reminder_type);

  return (
    <div className="flex items-center gap-3 py-3.5">
      <IconTile tone={visual.tone} size="md" className="h-10 w-10 rounded-xl">
        <Icon aria-hidden="true" />
      </IconTile>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">{reminder.title}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-muted">
          {time ? `${time} · ${typeLabel}` : `No time set · ${typeLabel}`}
        </p>
      </div>
      <Toggle
        checked={reminder.is_active}
        disabled
        label={`${reminder.title} (read-only summary — manage it on Reminders)`}
        className="!opacity-100"
      />
    </div>
  );
}

export function RemindersCard({ query }: { query: UseQueryResult<Reminder[]> }) {
  if (query.isPending) return <SectionCardSkeleton rows={3} />;

  const reminders = query.data ? sortRemindersByTime(query.data) : [];
  const visible = reminders.slice(0, 5);

  return (
    <div className="rounded-card border border-line bg-surface p-6 shadow-soft">
      <SectionHeader
        title="Today's Reminders"
        action={<Bell className="h-4 w-4 text-muted" aria-hidden="true" />}
      />

      {query.isError ? (
        <CardError label="reminders" error={query.error} onRetry={() => void query.refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<BellOff />}
          title="No active reminders"
          description="Add a gentle nudge for the habits that matter."
          action={
            <Link
              to="/reminders"
              className="inline-flex h-9 items-center rounded-[10px] border border-line bg-white px-3.5 text-[13px] font-medium text-ink hover:border-[#D3DDD9] hover:bg-[#FAFCFB]"
            >
              Set a reminder
            </Link>
          }
          className="py-8"
        />
      ) : (
        <>
          <div className="mt-3 divide-y divide-line">
            {visible.map((reminder) => (
              <ReminderRow key={reminder.reminder_id} reminder={reminder} />
            ))}
          </div>
          {reminders.length > visible.length ? (
            <Link
              to="/reminders"
              className="mt-2 inline-block text-[12px] font-semibold text-primary hover:underline"
            >
              View all {reminders.length} reminders
            </Link>
          ) : null}
        </>
      )}
    </div>
  );
}
