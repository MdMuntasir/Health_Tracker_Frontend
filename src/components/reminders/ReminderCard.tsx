import { Clock, Pencil, Repeat, Trash2 } from "lucide-react";
import { Badge, Card, IconButton, Toggle } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  formatReminderClockChip,
  formatReminderRecurrenceChip,
  getReminderOverdueLabel,
  reminderDescription,
} from "@/lib/reminders";
import { reminderVisual, ReminderTypeTile } from "@/components/reminders/ReminderTypeIcon";
import type { Reminder } from "@/types/api";

export interface ReminderCardProps {
  reminder: Reminder;
  now: Date;
  onEdit: (reminder: Reminder) => void;
  onRequestDelete: (reminder: Reminder) => void;
  onToggle: (reminder: Reminder) => void;
  togglePending?: boolean;
}

export function ReminderCard({
  reminder,
  now,
  onEdit,
  onRequestDelete,
  onToggle,
  togglePending = false,
}: ReminderCardProps) {
  const visual = reminderVisual(reminder.reminder_type);
  const clockChip = formatReminderClockChip(reminder, now);
  const recurrenceChip = formatReminderRecurrenceChip(reminder);
  const overdueLabel = getReminderOverdueLabel(reminder, now);

  return (
    <Card
      className={cn(
        "p-5 transition-opacity duration-200 sm:p-6",
        !reminder.is_active && "opacity-60",
      )}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <ReminderTypeTile type={reminder.reminder_type} className="mt-0.5" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 text-[15px] font-semibold leading-snug text-ink">
              {reminder.title}
            </h3>
            {overdueLabel ? (
              <Badge tone="orange" className="shrink-0 px-2 py-0.5 text-[11px]">
                {overdueLabel}
              </Badge>
            ) : null}
          </div>

          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            {reminderDescription(reminder)}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={visual.badgeTone} icon={<Clock />} className="whitespace-nowrap font-medium">
              {clockChip ?? "No time set"}
            </Badge>
            <Badge tone="neutral" icon={<Repeat />} className="whitespace-nowrap font-medium">
              {recurrenceChip}
            </Badge>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-0.5 sm:flex-row sm:items-center sm:gap-0">
          <Toggle
            checked={reminder.is_active}
            onCheckedChange={() => onToggle(reminder)}
            disabled={togglePending}
            label={`${reminder.is_active ? "Deactivate" : "Activate"} ${reminder.title}`}
          />
          <div className="flex items-center gap-0.5">
            <IconButton
              size="sm"
              label={`Edit ${reminder.title}`}
              onClick={() => onEdit(reminder)}
            >
              <Pencil />
            </IconButton>
            <IconButton
              size="sm"
              variant="danger"
              label={`Delete ${reminder.title}`}
              onClick={() => onRequestDelete(reminder)}
            >
              <Trash2 />
            </IconButton>
          </div>
        </div>
      </div>
    </Card>
  );
}
