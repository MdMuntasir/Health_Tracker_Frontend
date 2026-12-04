import { useLayoutEffect, useId, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { GOAL_TYPE_META, GOAL_TYPE_ORDER, goalInputValue } from "@/lib/goals";
import { useCreateGoal, useUpdateGoal } from "@/hooks/useGoals";
import type { GoalProgress, GoalType } from "@/types/api";
import { Button, Field, Input, Modal } from "@/components/ui";
import { GoalTypeIcon } from "@/components/goals/GoalTypeIcon";

const NUMBER_INPUT_CLASS =
  "h-11 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export interface GoalDialogProps {
  open: boolean;
  /** Present for the edit variant; null means create. */
  goal: GoalProgress | null;
  onClose: () => void;
}

export function GoalDialog({ open, goal, onClose }: GoalDialogProps) {
  const isEdit = goal !== null;
  const formId = useId();
  const inputId = useId();

  const [type, setType] = useState<GoalType>("weight");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);

  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const pending = createGoal.isPending || updateGoal.isPending;

  useLayoutEffect(() => {
    if (!open) return;
    setType(goal?.type ?? "weight");
    setTarget(goal ? goalInputValue(goal.target_value) : "");
    setError(null);
  }, [open, goal]);

  const meta = GOAL_TYPE_META[type];

  const handleClose = () => {
    if (!pending) onClose();
  };

  const handleSubmit = () => {
    if (pending) return;
    const value = Number(target);
    let nextError: string | null = null;

    if (target.trim() === "" || !Number.isFinite(value) || value <= 0) {
      nextError = "Enter a target above 0.";
    } else if (meta.integer && !Number.isInteger(value)) {
      nextError = `Enter a whole number of ${meta.unit === "steps" ? "steps" : meta.unit} above 0.`;
    }

    setError(nextError);
    if (nextError) return;

    if (isEdit && goal) {
      updateGoal.mutate({ goalId: goal.goal_id, targetValue: value }, { onSuccess: onClose });
    } else {
      createGoal.mutate({ type, targetValue: value }, { onSuccess: onClose });
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? "Edit target" : "Create goal"}
      description={
        isEdit
          ? `Set a new target for your ${GOAL_TYPE_META[type].label.toLowerCase()} goal.`
          : "Choose a target that keeps you moving."
      }
      size="md"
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
            form={formId}
            className="flex-1"
            icon={<Check />}
            loading={pending}
            loadingText={isEdit ? "Saving…" : "Creating…"}
          >
            {isEdit ? "Save target" : "Create goal"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="space-y-5 pb-1"
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink">Goal type</p>
          <div
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            role="radiogroup"
            aria-label="Goal type"
          >
            {GOAL_TYPE_ORDER.map((option) => {
              const optionMeta = GOAL_TYPE_META[option];
              const selected = type === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={optionMeta.label}
                  disabled={isEdit}
                  onClick={() => {
                    setType(option);
                    setError(null);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-xl border px-2 py-4 text-[12.5px] font-semibold transition-colors",
                    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
                    selected
                      ? "border-primary/35 bg-primary-soft text-primary shadow-sm"
                      : "border-line bg-white text-ink hover:border-[#D3DDD9] hover:bg-[#FAFCFB]",
                    isEdit && "cursor-not-allowed disabled:opacity-100",
                    isEdit && !selected && "opacity-45",
                  )}
                >
                  <GoalTypeIcon type={option} className="h-[22px] w-[22px]" />
                  {optionMeta.label}
                </button>
              );
            })}
          </div>
          {isEdit ? (
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              Goal type can&apos;t be changed. Create a new goal to track a different metric.
            </p>
          ) : null}
        </div>

        <Field
          label="Target value"
          htmlFor={inputId}
          hint="You can edit this target anytime."
          error={error ?? undefined}
        >
          <Input
            id={inputId}
            type="number"
            min={0}
            step={meta.integer ? 1 : 0.1}
            inputMode={meta.integer ? "numeric" : "decimal"}
            value={target}
            onChange={(event) => {
              setTarget(event.target.value);
              if (error) setError(null);
            }}
            placeholder={meta.placeholder}
            suffix={meta.unit}
            invalid={Boolean(error)}
            className={NUMBER_INPUT_CLASS}
            autoFocus
          />
        </Field>
      </form>
    </Modal>
  );
}
