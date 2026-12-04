import { useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarDays, Sparkles } from "lucide-react";
import type { InsightsAiPayload } from "@/types/api";
import { formatWeekRange, startOfWeekISO } from "@/lib/dates";
import { isValidISODateString } from "@/lib/aiPlanner";
import { Button, Field, Input } from "@/components/ui";
import { AiTimingHint, PlannerFormShell } from "@/components/ai/PlannerFormShell";

const insightsFormSchema = z.object({
  week_start_date: z
    .string()
    .trim()
    .min(1, "Choose the week you want reviewed")
    .refine(isValidISODateString, {
      // The backend formats this with strptime and throws a 500 on bad input.
      message: "Enter a valid date in YYYY-MM-DD format",
    }),
});

type InsightsFormValues = z.infer<typeof insightsFormSchema>;

export interface InsightsFormProps {
  pending: boolean;
  onGenerate: (payload: InsightsAiPayload) => void;
}

export function InsightsForm({ pending, onGenerate }: InsightsFormProps) {
  const formId = useId();
  const weekId = useId();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<InsightsFormValues>({
    resolver: zodResolver(insightsFormSchema),
    // Monday of the current local week, e.g. 2026-11-30 on 2026-12-04 (D12).
    defaultValues: { week_start_date: startOfWeekISO() },
    mode: "onTouched",
  });

  const weekValue = watch("week_start_date");
  const validWeek = isValidISODateString(weekValue) ? formatWeekRange(weekValue) : null;

  const onSubmit = (values: InsightsFormValues) => {
    if (pending) return;
    onGenerate({ week_start_date: values.week_start_date });
  };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate>
      <PlannerFormShell
        icon={<CalendarDays />}
        tone="violet"
        title="Choose your week"
        description="Pick the Monday that starts the week you want reviewed."
        footer={
          <>
            <Button
              type="submit"
              fullWidth
              icon={<Sparkles />}
              loading={pending}
              loadingText="Reading your week…"
            >
              Generate weekly insights
            </Button>
            <AiTimingHint />
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Week start date"
            htmlFor={weekId}
            required
            error={errors.week_start_date?.message}
            hint={
              validWeek
                ? `Reviewing ${validWeek}. Defaults to this week's Monday — pick another week if you like.`
                : "Defaults to this week's Monday. Use the date picker or YYYY-MM-DD."
            }
          >
            <Input
              id={weekId}
              type="date"
              invalid={Boolean(errors.week_start_date)}
              disabled={pending}
              {...register("week_start_date")}
            />
          </Field>

          <div className="rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-3.5 py-3 text-[12px] leading-relaxed text-body">
            The AI reads the totals you have already logged for this week — movement, meals, sleep,
            and recovery. It can&apos;t see days that haven&apos;t been recorded.
          </div>
        </div>
      </PlannerFormShell>
    </form>
  );
}
