import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage, reminderApi } from "@/lib/api";
import {
  buildReminderNotificationContent,
  collectDueReminders,
  deliverReminderNotification,
  markDueAsFired,
  readFiredState,
  REMINDER_CHECK_INTERVAL_MS,
  writeFiredState,
} from "@/lib/notifications";
import type { Reminder, ReminderPayload } from "@/types/api";

/**
 * `["reminders","list"]` powers the Reminders page; `["reminders","active"]` is
 * shared with the Dashboard. Every mutation invalidates the whole `reminders`
 * prefix so both surfaces (and any future filter query) stay converged.
 */
export const reminderKeys = {
  all: ["reminders"] as const,
  list: ["reminders", "list"] as const,
  active: ["reminders", "active"] as const,
};

export function useReminders() {
  return useQuery({
    queryKey: reminderKeys.list,
    queryFn: () => reminderApi.list(),
  });
}

function invalidateReminders(queryClient: QueryClient): void {
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: reminderKeys.all });
  };

  invalidate();
  // DynamoDB reads can lag a write by a moment; a second pass keeps cards,
  // filter counts, and the Dashboard widget converged.
  window.setTimeout(invalidate, 600);
}

export function useCreateReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReminderPayload) => reminderApi.create(payload),
    onSuccess: (reminder) => {
      invalidateReminders(queryClient);
      toast.success("Reminder created", {
        description: reminder.title,
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't create this reminder. Please try again."));
    },
  });
}

export interface UpdateReminderVariables {
  reminderId: string;
  payload: Partial<ReminderPayload>;
}

export function useUpdateReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reminderId, payload }: UpdateReminderVariables) =>
      reminderApi.update(reminderId, payload),
    onSuccess: (reminder) => {
      invalidateReminders(queryClient);
      toast.success("Reminder updated", {
        description: reminder.title,
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't update this reminder. Please try again."));
    },
  });
}

export interface ToggleReminderVariables {
  reminder: Reminder;
  isActive: boolean;
}

export function useToggleReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reminder, isActive }: ToggleReminderVariables) =>
      reminderApi.update(reminder.reminder_id, { is_active: isActive }),
    onMutate: async ({ reminder, isActive }) => {
      await queryClient.cancelQueries({ queryKey: reminderKeys.list });
      const previous = queryClient.getQueryData<Reminder[]>(reminderKeys.list);

      queryClient.setQueryData<Reminder[]>(reminderKeys.list, (current) =>
        current?.map((item) =>
          item.reminder_id === reminder.reminder_id ? { ...item, is_active: isActive } : item,
        ),
      );

      return { previous };
    },
    onError: (error: unknown, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData<Reminder[]>(reminderKeys.list, context.previous);
      }
      toast.error(getErrorMessage(error, "Couldn't update this reminder. Please try again."));
    },
    onSuccess: (_reminder, variables) => {
      toast.success(variables.isActive ? "Reminder resumed" : "Reminder paused", {
        description: variables.reminder.title,
      });
    },
    onSettled: () => {
      invalidateReminders(queryClient);
    },
  });
}

export interface DeleteReminderVariables {
  reminderId: string;
  title: string;
}

export function useDeleteReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reminderId }: DeleteReminderVariables) => reminderApi.remove(reminderId),
    onSuccess: (_result, variables) => {
      invalidateReminders(queryClient);
      toast.success("Reminder deleted", {
        description: variables.title,
      });
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Couldn't delete this reminder. Please try again."));
    },
  });
}

/**
 * Client-side scheduler. The backend sends no notifications and runs no jobs,
 * so while the app is mounted we poll the active list and check reminders on a
 * short local interval. Delivered occurrences are persisted in localStorage so
 * a reminder never fires twice for the same occurrence — even across reloads.
 */
export function useReminderNotifications() {
  const activeQuery = useQuery({
    queryKey: reminderKeys.active,
    queryFn: () => reminderApi.list(true),
    refetchInterval: 30_000,
    staleTime: 30_000,
    meta: { suppressErrorToast: true },
  });

  const activeRef = useRef<Reminder[]>([]);

  useEffect(() => {
    activeRef.current = activeQuery.data ?? [];
  }, [activeQuery.data]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const fired = readFiredState();
      const due = collectDueReminders(activeRef.current, now, fired);
      if (due.length === 0) return;

      for (const item of due) {
        const content = buildReminderNotificationContent(item.reminder, item.key);
        const channel = deliverReminderNotification(item.reminder, item.key);
        if (channel === "in-app") {
          // Graceful fallback when notifications are unsupported/blocked.
          toast.info(`Reminder: ${content.title}`, {
            description: content.body,
            duration: 8000,
          });
        }
      }

      writeFiredState(markDueAsFired(fired, due, now));
    };

    tick();
    const timer = window.setInterval(tick, REMINDER_CHECK_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);
}
