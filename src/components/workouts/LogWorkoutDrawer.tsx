import { useLayoutEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Plus, Trash2 } from "lucide-react";
import { toISODate } from "@/lib/dates";
import { exerciseCountLabel } from "@/lib/workouts";
import { useLogWorkout } from "@/hooks/useWorkouts";
import type { ExerciseInput } from "@/types/api";
import { Badge, Button, Drawer, Field, IconButton, Input } from "@/components/ui";
import { ExercisePicker } from "@/components/workouts/ExercisePicker";

const exerciseSchema = z.object({
  name: z.string().trim().min(1, "Exercise name is required"),
  sets: z
    .number({ invalid_type_error: "Enter sets" })
    .int("Use a whole number")
    .positive("Must be more than 0"),
  reps: z
    .number({ invalid_type_error: "Enter reps" })
    .int("Use a whole number")
    .positive("Must be more than 0"),
  weight: z
    .string()
    .trim()
    .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0), {
      message: "Enter a weight above 0",
    }),
});

const logWorkoutSchema = z.object({
  date: z
    .string()
    .min(1, "Choose a date")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
  exercises: z.array(exerciseSchema).min(1, "Add at least one exercise with a name"),
});

type LogWorkoutFormValues = z.infer<typeof logWorkoutSchema>;

function createExercise(): LogWorkoutFormValues["exercises"][number] {
  return { name: "", sets: 3, reps: 10, weight: "" };
}

function buildPayload(values: LogWorkoutFormValues): { date: string; exercises: ExerciseInput[] } {
  const exercises: ExerciseInput[] = values.exercises.map((exercise) => {
    const weight = exercise.weight.trim() === "" ? null : Number(exercise.weight);
    return {
      name: exercise.name.trim(),
      sets: exercise.sets,
      reps: exercise.reps,
      // Weight is optional and must be omitted — never sent as null/0.
      ...(weight !== null && Number.isFinite(weight) && weight > 0 ? { weight } : {}),
    };
  });
  return { date: values.date, exercises };
}

const NUMBER_INPUT_CLASS =
  "h-10 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export interface LogWorkoutDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function LogWorkoutDrawer({ open, onClose }: LogWorkoutDrawerProps) {
  const mutation = useLogWorkout();
  const [pickerOpen, setPickerOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<LogWorkoutFormValues>({
    resolver: zodResolver(logWorkoutSchema),
    defaultValues: { date: toISODate(), exercises: [createExercise()] },
    mode: "onSubmit",
  });

  const { fields, append, remove } = useFieldArray({ control, name: "exercises" });

  // Every time the drawer opens, start a fresh session dated today.
  useLayoutEffect(() => {
    if (!open) return;
    reset({ date: toISODate(), exercises: [createExercise()] });
    setPickerOpen(false);
  }, [open, reset]);

  const handleClose = () => {
    // Escape/backdrop reaches both overlays; close the topmost one first.
    if (pickerOpen) {
      setPickerOpen(false);
      return;
    }
    onClose();
  };

  const handleSelectExercise = (exerciseName: string) => {
    const exercises = getValues("exercises");
    const emptyIndex = exercises.findIndex((exercise) => exercise.name.trim() === "");
    if (emptyIndex >= 0) {
      setValue(`exercises.${emptyIndex}.name`, exerciseName, {
        shouldDirty: true,
        shouldValidate: true,
      });
      return;
    }
    append({ ...createExercise(), name: exerciseName });
  };

  const onSubmit = (values: LogWorkoutFormValues) => {
    mutation.mutate(buildPayload(values), {
      onSuccess: () => {
        reset({ date: toISODate(), exercises: [createExercise()] });
        handleClose();
      },
    });
  };

  const arrayError = Array.isArray(errors.exercises) ? undefined : errors.exercises?.message;

  return (
    <>
      <Drawer
        open={open}
        onClose={handleClose}
        title="Log workout"
        description="Record your progress for today"
        footer={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={handleClose}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="log-workout-form"
              icon={<Check />}
              className="flex-1"
              loading={mutation.isPending}
              loadingText="Saving…"
            >
              Save workout
            </Button>
          </>
        }
      >
        <form id="log-workout-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Field label="Date" htmlFor="workout-date" required error={errors.date?.message}>
            <Input
              id="workout-date"
              type="date"
              invalid={Boolean(errors.date)}
              {...register("date")}
            />
          </Field>

          <div className="h-px bg-line" />

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-[17px] font-semibold leading-tight text-ink">Exercises</h3>
                <p className="mt-1 text-[13px] text-muted">Add sets, reps, and weight</p>
              </div>
              <Badge tone="primary" className="shrink-0">
                {exerciseCountLabel(fields.length)}
              </Badge>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => {
                const exerciseErrors = errors.exercises?.[index];
                return (
                  <div
                    key={field.id}
                    className="rounded-2xl border border-[#E1EAEF] bg-[#F8FBFC] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[13px] font-semibold text-ink">Exercise{index + 1}</p>
                      <IconButton
                        label={`Remove exercise ${index + 1}`}
                        size="sm"
                        variant="danger"
                        onClick={() => remove(index)}
                        disabled={mutation.isPending}
                      >
                        <Trash2 />
                      </IconButton>
                    </div>

                    <div className="mt-2">
                      <Input
                        placeholder="Exercise name"
                        aria-label={`Exercise ${index + 1} name`}
                        invalid={Boolean(exerciseErrors?.name)}
                        {...register(`exercises.${index}.name`)}
                      />
                      {exerciseErrors?.name?.message ? (
                        <p className="mt-1 text-xs font-medium text-accent-red">
                          {exerciseErrors.name.message}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
                      <div>
                        <label
                          htmlFor={`exercise-${field.id}-sets`}
                          className="mb-1 block text-[12px] font-medium text-body"
                        >
                          Sets
                        </label>
                        <Input
                          id={`exercise-${field.id}-sets`}
                          type="number"
                          min={1}
                          step={1}
                          inputMode="numeric"
                          className={NUMBER_INPUT_CLASS}
                          invalid={Boolean(exerciseErrors?.sets)}
                          {...register(`exercises.${index}.sets`, { valueAsNumber: true })}
                        />
                        {exerciseErrors?.sets?.message ? (
                          <p className="mt-1 text-[11px] font-medium text-accent-red">
                            {exerciseErrors.sets.message}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor={`exercise-${field.id}-reps`}
                          className="mb-1 block text-[12px] font-medium text-body"
                        >
                          Reps
                        </label>
                        <Input
                          id={`exercise-${field.id}-reps`}
                          type="number"
                          min={1}
                          step={1}
                          inputMode="numeric"
                          className={NUMBER_INPUT_CLASS}
                          invalid={Boolean(exerciseErrors?.reps)}
                          {...register(`exercises.${index}.reps`, { valueAsNumber: true })}
                        />
                        {exerciseErrors?.reps?.message ? (
                          <p className="mt-1 text-[11px] font-medium text-accent-red">
                            {exerciseErrors.reps.message}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor={`exercise-${field.id}-weight`}
                          className="mb-1 block text-[12px] font-medium text-body"
                        >
                          Weight kg
                        </label>
                        <Input
                          id={`exercise-${field.id}-weight`}
                          type="number"
                          min={0}
                          step={0.5}
                          inputMode="decimal"
                          placeholder="Optional"
                          className={NUMBER_INPUT_CLASS}
                          invalid={Boolean(exerciseErrors?.weight)}
                          {...register(`exercises.${index}.weight`)}
                        />
                        {exerciseErrors?.weight?.message ? (
                          <p className="mt-1 text-[11px] font-medium text-accent-red">
                            {exerciseErrors.weight.message}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {arrayError ? <p className="text-xs font-medium text-accent-red">{arrayError}</p> : null}

            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C9D8D2] bg-white text-[13px] font-semibold text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add exercise
            </button>
          </div>
        </form>
      </Drawer>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(exercise) => handleSelectExercise(exercise.name)}
      />
    </>
  );
}
