import { useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dumbbell, Sparkles } from "lucide-react";
import type { WorkoutAiPayload } from "@/types/api";
import { Button, Field, Select, Textarea } from "@/components/ui";
import { AiTimingHint, PlannerFormShell } from "@/components/ai/PlannerFormShell";

const workoutFormSchema = z.object({
  goal: z
    .string()
    .trim()
    .min(3, "Describe your goal in a few words")
    .max(300, "Keep your goal under 300 characters"),
  fitness_level: z.string().min(1, "Choose your fitness level"),
  recent_activity: z
    .string()
    .trim()
    .min(3, "Add what you've been doing recently")
    .max(1_000, "Keep this under 1,000 characters"),
});

type WorkoutFormValues = z.infer<typeof workoutFormSchema>;

export interface WorkoutPlanFormProps {
  pending: boolean;
  onGenerate: (payload: WorkoutAiPayload) => void;
}

export function WorkoutPlanForm({ pending, onGenerate }: WorkoutPlanFormProps) {
  const formId = useId();
  const goalId = useId();
  const levelId = useId();
  const activityId = useId();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WorkoutFormValues>({
    resolver: zodResolver(workoutFormSchema),
    defaultValues: { goal: "", fitness_level: "", recent_activity: "" },
    mode: "onTouched",
  });

  const onSubmit = (values: WorkoutFormValues) => {
    if (pending) return;
    onGenerate({
      goal: values.goal.trim(),
      fitness_level: values.fitness_level,
      recent_activity: values.recent_activity.trim(),
    });
  };

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate>
      <PlannerFormShell
        icon={<Dumbbell />}
        tone="primary"
        title="Workout brief"
        description="Share your goal, current level, and what you've been doing lately."
        footer={
          <>
            <Button
              type="submit"
              fullWidth
              icon={<Sparkles />}
              loading={pending}
              loadingText="Writing your plan…"
            >
              Generate workout plan
            </Button>
            <AiTimingHint />
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Goal"
            htmlFor={goalId}
            required
            error={errors.goal?.message}
            hint="What do you want this plan to help you achieve?"
          >
            <Textarea
              id={goalId}
              rows={2}
              placeholder="e.g. Build strength and improve posture"
              invalid={Boolean(errors.goal)}
              disabled={pending}
              {...register("goal")}
            />
          </Field>

          <Field label="Fitness level" htmlFor={levelId} required error={errors.fitness_level?.message}>
            <Select
              id={levelId}
              invalid={Boolean(errors.fitness_level)}
              disabled={pending}
              {...register("fitness_level")}
            >
              <option value="">Select your level</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
          </Field>

          <Field
            label="Recent activity"
            htmlFor={activityId}
            required
            error={errors.recent_activity?.message}
            hint="Movement you already do, and how often."
          >
            <Textarea
              id={activityId}
              rows={3}
              placeholder="e.g. Walking 30 minutes daily, two light gym sessions a week"
              invalid={Boolean(errors.recent_activity)}
              disabled={pending}
              {...register("recent_activity")}
            />
          </Field>
        </div>
      </PlannerFormShell>
    </form>
  );
}
