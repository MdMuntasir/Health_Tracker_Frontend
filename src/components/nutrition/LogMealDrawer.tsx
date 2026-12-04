import { useLayoutEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Info } from "lucide-react";
import { useCreateNutritionEntry } from "@/hooks/useNutrition";
import type { NutritionEntry } from "@/types/api";
import { Button, Drawer, Field, Input } from "@/components/ui";

const NUMBER_INPUT_CLASS =
  "h-10 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const nonNegativeNumber = (message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0), {
      message,
    });

const logMealSchema = z
  .object({
    date: z
      .string()
      .min(1, "Choose a date")
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
    label: z.string().trim().max(40, "Keep the label under 40 characters"),
    calories: nonNegativeNumber("Enter 0 or more"),
    water: nonNegativeNumber("Enter 0 or more"),
    protein: nonNegativeNumber("Enter 0 or more"),
    carbs: nonNegativeNumber("Enter 0 or more"),
    fat: nonNegativeNumber("Enter 0 or more"),
  })
  .refine(
    (values) =>
      [values.calories, values.water, values.protein, values.carbs, values.fat].some((value) => {
        const raw = value.trim();
        return raw !== "" && Number(raw) > 0;
      }),
    {
      message: "Add calories, water, or at least one macro value.",
      path: ["root"],
    },
  );

type LogMealFormValues = z.infer<typeof logMealSchema>;

function toNumber(value: string): number {
  const trimmed = value.trim();
  if (trimmed === "") return 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

export interface LogMealDrawerProps {
  open: boolean;
  defaultDate: string;
  onClose: () => void;
  onSaved: (entry: NutritionEntry, label: string) => void;
}

export function LogMealDrawer({ open, defaultDate, onClose, onSaved }: LogMealDrawerProps) {
  const mutation = useCreateNutritionEntry();

  const {
    register,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm<LogMealFormValues>({
    resolver: zodResolver(logMealSchema),
    defaultValues: {
      date: defaultDate,
      label: "",
      calories: "0",
      water: "0",
      protein: "0",
      carbs: "0",
      fat: "0",
    },
    mode: "onChange",
  });

  // Fresh entry every time the drawer opens, dated the day being viewed.
  useLayoutEffect(() => {
    if (!open) return;
    reset({
      date: defaultDate,
      label: "",
      calories: "0",
      water: "0",
      protein: "0",
      carbs: "0",
      fat: "0",
    });
  }, [open, defaultDate, reset]);

  const onSubmit = (values: LogMealFormValues) => {
    const label = values.label.trim();
    mutation.mutate(
      {
        date: values.date,
        calories: toNumber(values.calories),
        protein: toNumber(values.protein),
        carbs: toNumber(values.carbs),
        fat: toNumber(values.fat),
        water_ml: toNumber(values.water),
      },
      {
        onSuccess: (entry) => {
          onSaved(entry, label);
          onClose();
        },
      },
    );
  };

  return (
    <Drawer
      open={open}
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
      title="Log meal"
      description="Add a meal or water entry"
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
            form="log-meal-form"
            icon={<Check />}
            className="flex-1"
            loading={mutation.isPending}
            loadingText="Saving…"
          >
            Save entry
          </Button>
        </>
      }
    >
      <form
        id="log-meal-form"
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => {
          if (errors.root) clearErrors("root");
        }}
        className="space-y-5"
        noValidate
      >
        <Field label="Date" htmlFor="meal-date" required error={errors.date?.message}>
          <Input id="meal-date" type="date" invalid={Boolean(errors.date)} {...register("date")} />
        </Field>

        <Field
          label="Entry label"
          htmlFor="meal-label"
          hint="Session only — the API doesn't store labels, so this won't survive a reload."
          error={errors.label?.message}
        >
          <Input
            id="meal-label"
            placeholder="Dinner"
            invalid={Boolean(errors.label)}
            {...register("label")}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories" htmlFor="meal-calories" error={errors.calories?.message}>
            <Input
              id="meal-calories"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              suffix="kcal"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.calories)}
              {...register("calories")}
            />
          </Field>
          <Field label="Water (optional)" htmlFor="meal-water" error={errors.water?.message}>
            <Input
              id="meal-water"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              suffix="ml"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.water)}
              {...register("water")}
            />
          </Field>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-[#EFF6FC] px-3.5 py-3 text-[12.5px] leading-relaxed text-body">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-blue" aria-hidden="true" />
          <span>For water only, leave macros at 0.</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <Field label="Protein" htmlFor="meal-protein" error={errors.protein?.message}>
            <Input
              id="meal-protein"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              suffix="g"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.protein)}
              {...register("protein")}
            />
          </Field>
          <Field label="Carbs" htmlFor="meal-carbs" error={errors.carbs?.message}>
            <Input
              id="meal-carbs"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              suffix="g"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.carbs)}
              {...register("carbs")}
            />
          </Field>
          <Field label="Fat" htmlFor="meal-fat" error={errors.fat?.message}>
            <Input
              id="meal-fat"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              suffix="g"
              className={NUMBER_INPUT_CLASS}
              invalid={Boolean(errors.fat)}
              {...register("fat")}
            />
          </Field>
        </div>

        {errors.root?.message ? (
          <p className="text-xs font-medium text-accent-red">{errors.root.message}</p>
        ) : null}
      </form>
    </Drawer>
  );
}
