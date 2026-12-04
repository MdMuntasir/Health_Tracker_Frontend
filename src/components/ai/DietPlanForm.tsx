import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Info, Sparkles, UtensilsCrossed } from "lucide-react";
import type { DietAiPayload } from "@/types/api";
import type { DietPrefill } from "@/lib/aiPlanner";
import { cn } from "@/lib/cn";
import { Button, Field, Input } from "@/components/ui";
import { AiTimingHint, PlannerFormShell } from "@/components/ai/PlannerFormShell";

const NUMBER_INPUT_CLASS =
  "h-11 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

function positiveWholeNumber(field: string) {
  return z
    .string()
    .trim()
    .min(1, `Enter ${field}`)
    .refine(
      (value) => {
        const number = Number(value);
        return Number.isFinite(number) && Number.isInteger(number) && number > 0;
      },
      { message: "Enter a whole number above 0" },
    );
}

const dietFormSchema = z.object({
  calorie_goal: positiveWholeNumber("a calorie goal"),
  protein_g: positiveWholeNumber("a protein target"),
  carbs_g: positiveWholeNumber("a carb target"),
  fat_g: positiveWholeNumber("a fat target"),
});

type DietFormValues = z.infer<typeof dietFormSchema>;

function toFormValues(prefill: DietPrefill): DietFormValues {
  return {
    calorie_goal: String(prefill.calorie_goal),
    protein_g: String(prefill.protein_g),
    carbs_g: String(prefill.carbs_g),
    fat_g: String(prefill.fat_g),
  };
}

export interface DietPlanFormProps {
  prefill: DietPrefill;
  /** Loading/error state of the goals query that feeds the calorie prefill. */
  goalState: "pending" | "ready" | "error";
  /** Truthful "today so far" line from the nutrition summary, when available. */
  contextLine: string | null;
  pending: boolean;
  onGenerate: (payload: DietAiPayload) => void;
}

export function DietPlanForm({
  prefill,
  goalState,
  contextLine,
  pending,
  onGenerate,
}: DietPlanFormProps) {
  const formId = useId();
  const calorieId = useId();
  const proteinId = useId();
  const carbsId = useId();
  const fatId = useId();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<DietFormValues>({
    resolver: zodResolver(dietFormSchema),
    defaultValues: toFormValues(prefill),
    mode: "onTouched",
  });

  // Goals load asynchronously. Only overwrite the fields while the user hasn't
  // touched them, so a late response never discards typed values.
  useEffect(() => {
    if (isDirty) return;
    reset(toFormValues(prefill));
  }, [isDirty, prefill.calorie_goal, prefill.protein_g, prefill.carbs_g, prefill.fat_g, reset]);

  const onSubmit = (values: DietFormValues) => {
    if (pending) return;
    onGenerate({
      calorie_goal: Number(values.calorie_goal),
      protein_g: Number(values.protein_g),
      carbs_g: Number(values.carbs_g),
      fat_g: Number(values.fat_g),
    });
  };

  const sourceMessage =
    goalState === "pending"
      ? "Checking your saved goals for a calorie target…"
      : goalState === "error"
        ? "Couldn't load your saved goals — using the suggested defaults for now."
        : prefill.calorieSource === "goal"
          ? "Calories are prefilled from your saved calorie goal. Macro targets use the suggested split (120P / 250C / 65F) — the backend doesn't store macro goals."
          : "No calorie goal saved yet — prefilled with suggested defaults (2,200 kcal · 120P / 250C / 65F). Set a calories goal to personalize the calorie target.";

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate>
      <PlannerFormShell
        icon={<UtensilsCrossed />}
        tone="green"
        title="Nutrition targets"
        description="We prefill what we can from your saved goals — adjust anything you like."
        footer={
          <>
            <Button
              type="submit"
              fullWidth
              icon={<Sparkles />}
              loading={pending}
              loadingText="Building your plan…"
            >
              Generate diet plan
            </Button>
            <AiTimingHint />
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-3.5 py-3">
            <p className="flex items-start gap-2 text-[12px] leading-relaxed text-body">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{sourceMessage}</span>
            </p>
            {contextLine ? (
              <p className="mt-1.5 pl-[22px] text-[11.5px] leading-relaxed text-muted">
                Today&apos;s log: {contextLine}
              </p>
            ) : null}
          </div>

          <Field
            label="Calorie goal"
            htmlFor={calorieId}
            required
            error={errors.calorie_goal?.message}
          >
            <Input
              id={calorieId}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              suffix="kcal"
              invalid={Boolean(errors.calorie_goal)}
              disabled={pending}
              className={NUMBER_INPUT_CLASS}
              {...register("calorie_goal")}
            />
          </Field>

          <div className="grid grid-cols-3 gap-2.5">
            <Field label="Protein" htmlFor={proteinId} required error={errors.protein_g?.message}>
              <Input
                id={proteinId}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                suffix="g"
                invalid={Boolean(errors.protein_g)}
                disabled={pending}
                className={cn(NUMBER_INPUT_CLASS, "pr-9")}
                {...register("protein_g")}
              />
            </Field>
            <Field label="Carbs" htmlFor={carbsId} required error={errors.carbs_g?.message}>
              <Input
                id={carbsId}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                suffix="g"
                invalid={Boolean(errors.carbs_g)}
                disabled={pending}
                className={cn(NUMBER_INPUT_CLASS, "pr-9")}
                {...register("carbs_g")}
              />
            </Field>
            <Field label="Fat" htmlFor={fatId} required error={errors.fat_g?.message}>
              <Input
                id={fatId}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                suffix="g"
                invalid={Boolean(errors.fat_g)}
                disabled={pending}
                className={cn(NUMBER_INPUT_CLASS, "pr-9")}
                {...register("fat_g")}
              />
            </Field>
          </div>
        </div>
      </PlannerFormShell>
    </form>
  );
}
