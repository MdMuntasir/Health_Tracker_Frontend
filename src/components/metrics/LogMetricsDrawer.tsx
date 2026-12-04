import { useLayoutEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Activity, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCreateMetric } from "@/hooks/useMetrics";
import {
  SLEEP_QUALITY_OPTIONS,
  buildMetricPayload,
  computeEstimatedBmi,
  formatMetricValue,
} from "@/lib/metrics";
import type { SleepQuality } from "@/types/api";
import { Button, Drawer, Field, Input, SegmentedControl } from "@/components/ui";

const NUMBER_INPUT_CLASS =
  "h-10 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const optionalNonNegative = (message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0), {
      message,
    });

const optionalHeight = z
  .string()
  .trim()
  .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0), {
    message: "Enter a height greater than 0",
  });

const optionalWholeNumber = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (Number.isFinite(Number(value)) && Number(value) >= 0 && Number.isInteger(Number(value))),
    { message: "Enter a whole number" },
  );

const logMetricsSchema = z.object({
  date: z
    .string()
    .min(1, "Choose a date")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
  weight: optionalNonNegative("Enter 0 or more"),
  height: optionalHeight,
  sleepHours: optionalNonNegative("Enter 0 or more"),
  sleepQuality: z.enum(["poor", "fair", "good", "excellent"]),
  steps: optionalWholeNumber,
});

type LogMetricsFormValues = z.infer<typeof logMetricsSchema>;

function toOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function defaultValues(date: string): LogMetricsFormValues {
  return {
    date,
    weight: "",
    height: "",
    sleepHours: "",
    sleepQuality: "good",
    steps: "",
  };
}

export interface LogMetricsDrawerProps {
  open: boolean;
  defaultDate: string;
  onClose: () => void;
}

export function LogMetricsDrawer({ open, defaultDate, onClose }: LogMetricsDrawerProps) {
  const { user } = useAuth();
  const mutation = useCreateMetric();
  const profileHeight = user?.height_cm ?? null;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<LogMetricsFormValues>({
    resolver: zodResolver(logMetricsSchema),
    defaultValues: defaultValues(defaultDate),
    mode: "onChange",
  });

  useLayoutEffect(() => {
    if (!open) return;
    reset(defaultValues(defaultDate));
  }, [open, defaultDate, reset]);

  const weightInput = watch("weight");
  const heightInput = watch("height");
  const sleepQuality = watch("sleepQuality");

  const weight = toOptionalNumber(weightInput);
  const enteredHeight = toOptionalNumber(heightInput);
  const effectiveHeight = enteredHeight ?? profileHeight;
  const estimatedBmi = computeEstimatedBmi(weight, effectiveHeight);
  const usesProfileHeight = enteredHeight === null && profileHeight !== null;

  const onSubmit = (values: LogMetricsFormValues) => {
    const payload = buildMetricPayload(values.date, {
      weight: toOptionalNumber(values.weight),
      height: toOptionalNumber(values.height),
      sleepHours: toOptionalNumber(values.sleepHours),
      sleepQuality: values.sleepQuality,
      steps: toOptionalNumber(values.steps),
    });

    mutation.mutate(payload, {
      onSuccess: () => onClose(),
    });
  };

  return (
    <Drawer
      open={open}
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
      title="Log metrics"
      description="Keep your progress history current"
      footer={
        <>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="log-metrics-form"
            icon={<Check />}
            className="flex-1"
            loading={mutation.isPending}
            loadingText="Saving…"
          >
            Save
          </Button>
        </>
      }
    >
      <form
        id="log-metrics-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        <Field label="Date" htmlFor="metrics-date" required error={errors.date?.message}>
          <Input
            id="metrics-date"
            type="date"
            invalid={Boolean(errors.date)}
            {...register("date")}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Weight" htmlFor="metrics-weight" error={errors.weight?.message}>
            <Input
              id="metrics-weight"
              type="number"
              min={0}
              step="0.1"
              inputMode="decimal"
              suffix="kg"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.weight)}
              {...register("weight")}
            />
          </Field>
          <Field
            label="Height"
            htmlFor="metrics-height"
            hint="Leave blank to use your profile height."
            error={errors.height?.message}
          >
            <Input
              id="metrics-height"
              type="number"
              min={0}
              step="0.1"
              inputMode="decimal"
              suffix="cm"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.height)}
              {...register("height")}
            />
          </Field>
        </div>

        <Field label="Sleep hours" htmlFor="metrics-sleep" error={errors.sleepHours?.message}>
          <Input
            id="metrics-sleep"
            type="number"
            min={0}
            step="0.1"
            inputMode="decimal"
            suffix="h"
            className={NUMBER_INPUT_CLASS}
            invalid={Boolean(errors.sleepHours)}
            {...register("sleepHours")}
          />
        </Field>

        <Field label="Sleep quality">
          <SegmentedControl
            options={SLEEP_QUALITY_OPTIONS}
            value={sleepQuality}
            onChange={(value: SleepQuality) =>
              setValue("sleepQuality", value, { shouldValidate: true })
            }
            size="sm"
            fullWidth
            ariaLabel="Sleep quality"
            className="[&>button]:flex-1 [&>button]:px-1.5"
          />
        </Field>

        <Field label="Steps" htmlFor="metrics-steps" error={errors.steps?.message}>
          <Input
            id="metrics-steps"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            suffix="steps"
            className={NUMBER_INPUT_CLASS}
            invalid={Boolean(errors.steps)}
            {...register("steps")}
          />
        </Field>

        <div className="rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-4 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-body">Estimated BMI</p>
              <p className="mt-1 text-[27px] font-bold leading-none tracking-[-0.02em] text-primary">
                {estimatedBmi === null ? "—" : formatMetricValue(estimatedBmi, 1)}
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-muted">
                {estimatedBmi === null
                  ? "Add weight and a height to estimate BMI."
                  : usesProfileHeight
                    ? "Calculated with your profile height."
                    : "Calculated with the height above."}
              </p>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
