import { useLayoutEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check } from "lucide-react";
import { useCreateReminder, useUpdateReminder } from "@/hooks/useReminders";
import {
  RECURRENCE_OPTIONS,
  REMINDER_TYPE_OPTIONS,
  buildRemindAt,
  defaultReminderDateTime,
  normalizeRecurrencePattern,
  normalizeReminderType,
  splitReminderDateTime,
} from "@/lib/reminders";
import type { Reminder, ReminderPayload } from "@/types/api";
import { Button, Drawer, Field, Input, Select, Textarea, Toggle } from "@/components/ui";

const FORM_ID = "reminder-form";
const TITLE_MAX = 120;
const MESSAGE_MAX = 500;

const reminderFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Add a reminder title")
      .max(TITLE_MAX, `Keep the title under ${TITLE_MAX} characters`),
    reminderType: z.enum(["workout", "water", "nutrition", "sleep", "custom"]),
    message: z.string().trim().max(MESSAGE_MAX, `Keep the message under ${MESSAGE_MAX} characters`),
    date: z.string(),
    time: z.string(),
    recurring: z.boolean(),
    recurrencePattern: z.enum(["daily", "weekly", "weekdays", "custom"]),
    isActive: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const hasDate = values.date.trim().length > 0;
    const hasTime = values.time.trim().length > 0;

    if (hasDate !== hasTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasDate ? "time" : "date"],
        message: "Choose both a date and a time.",
      });
    }

    if (hasDate && !/^\d{4}-\d{2}-\d{2}$/.test(values.date)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["date"],
        message: "Use a valid date.",
      });
    }

    if (hasTime && !/^\d{2}:\d{2}$/.test(values.time)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["time"],
        message: "Use a valid time.",
      });
    }

    if (values.recurring && !values.recurrencePattern) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recurrencePattern"],
        message: "Choose a recurrence pattern.",
      });
    }
  });

type ReminderFormValues = z.infer<typeof reminderFormSchema>;

function formValuesFor(reminder: Reminder | null): ReminderFormValues {
  const parts = reminder
    ? splitReminderDateTime(reminder.remind_at)
    : defaultReminderDateTime();

  return {
    title: reminder?.title ?? "",
    reminderType: reminder ? normalizeReminderType(reminder.reminder_type) : "workout",
    message: reminder?.message ?? "",
    date: parts.date,
    time: parts.time,
    // A new habit reminder defaults to recurring in the reference drawer; the
    // user can switch it off. Edits always reflect the stored value.
    recurring: reminder ? reminder.recurring : true,
    recurrencePattern: normalizeRecurrencePattern(reminder?.recurrence_pattern) ?? "daily",
    isActive: reminder ? reminder.is_active : true,
  };
}

export interface ReminderDrawerProps {
  open: boolean;
  /** Null means create; otherwise the reminder being edited. */
  reminder: Reminder | null;
  onClose: () => void;
}

export function ReminderDrawer({ open, reminder, onClose }: ReminderDrawerProps) {
  const isEdit = reminder !== null;
  const createReminder = useCreateReminder();
  const updateReminder = useUpdateReminder();
  const pending = createReminder.isPending || updateReminder.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: formValuesFor(reminder),
    mode: "onChange",
  });

  useLayoutEffect(() => {
    if (!open) return;
    reset(formValuesFor(reminder));
  }, [open, reminder, reset]);

  const recurring = watch("recurring");
  const isActive = watch("isActive");
  const dateValue = watch("date");
  const timeValue = watch("time");
  const unscheduled = dateValue.trim() === "" && timeValue.trim() === "";

  const handleClose = () => {
    if (!pending) onClose();
  };

  const onSubmit = (values: ReminderFormValues) => {
    if (pending) return;

    const payload: ReminderPayload = {
      title: values.title.trim(),
      reminder_type: values.reminderType,
      message: values.message.trim(),
      // Local wall-clock shape only: YYYY-MM-DDTHH:mm (no seconds, no zone).
      remind_at: buildRemindAt(values.date, values.time),
      recurring: values.recurring,
      recurrence_pattern: values.recurring ? values.recurrencePattern : "",
      is_active: values.isActive,
    };

    if (isEdit && reminder) {
      updateReminder.mutate(
        { reminderId: reminder.reminder_id, payload },
        { onSuccess: onClose },
      );
    } else {
      createReminder.mutate(payload, { onSuccess: onClose });
    }
  };

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title={isEdit ? "Edit reminder" : "New reminder"}
      description={
        isEdit
          ? "Update this gentle nudge."
          : "Create a gentle nudge for your routine."
      }
      footer={
        <>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={handleClose}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            className="flex-1"
            icon={<Check />}
            loading={pending}
            loadingText="Saving…"
          >
            Save reminder
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        <Field label="Title" htmlFor="reminder-title" required error={errors.title?.message}>
          <Input
            id="reminder-title"
            placeholder="Evening strength workout"
            invalid={Boolean(errors.title)}
            autoFocus
            {...register("title")}
          />
        </Field>

        <Field label="Type" htmlFor="reminder-type">
          <Select id="reminder-type" {...register("reminderType")}>
            {REMINDER_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Message (optional)" htmlFor="reminder-message" error={errors.message?.message}>
          <Textarea
            id="reminder-message"
            rows={4}
            placeholder="Keep your 12-day streak alive with today's Push session."
            invalid={Boolean(errors.message)}
            {...register("message")}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" htmlFor="reminder-date" error={errors.date?.message}>
            <Input
              id="reminder-date"
              type="date"
              invalid={Boolean(errors.date)}
              {...register("date")}
            />
          </Field>
          <Field label="Time" htmlFor="reminder-time" error={errors.time?.message}>
            <Input
              id="reminder-time"
              type="time"
              invalid={Boolean(errors.time)}
              {...register("time")}
            />
          </Field>
        </div>
        {unscheduled ? (
          <p className="-mt-2 text-[11.5px] leading-relaxed text-muted">
            Both fields are blank, so this reminder won&apos;t be scheduled.
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink">Recurring</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
              Repeat this reminder automatically
            </p>
          </div>
          <Toggle
            checked={recurring}
            onCheckedChange={(checked) =>
              setValue("recurring", checked, { shouldValidate: true })
            }
            label="Recurring"
          />
        </div>

        {recurring ? (
          <Field
            label="Recurrence pattern"
            htmlFor="reminder-pattern"
            error={errors.recurrencePattern?.message}
          >
            <Select id="reminder-pattern" {...register("recurrencePattern")}>
              {RECURRENCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}

        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink">Active</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
              Show this reminder in your day
            </p>
          </div>
          <Toggle
            checked={isActive}
            onCheckedChange={(checked) =>
              setValue("isActive", checked, { shouldValidate: true })
            }
            label="Active"
          />
        </div>
      </form>
    </Drawer>
  );
}
