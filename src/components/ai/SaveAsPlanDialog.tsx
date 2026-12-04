import { Copy, Info } from "lucide-react";
import { Button, Modal } from "@/components/ui";

export interface SaveAsPlanDialogProps {
  open: boolean;
  onClose: () => void;
  /**
   * Copies the AI text and navigates to the structured plan builder. The caller
   * owns the clipboard/toast handling so this dialog never claims a save happened.
   */
  onCopyAndOpen: () => void;
}

/**
 * The AI returns free-form markdown with no machine-readable day/exercise
 * structure, so it can't be imported into `POST /workouts/plans` reliably. This
 * affordance is deliberately truthful: it hands the text to the user and opens
 * the plan builder instead of faking a persisted plan.
 */
export function SaveAsPlanDialog({ open, onClose, onCopyAndOpen }: SaveAsPlanDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Save as plan"
      description="Turn this AI draft into a structured weekly plan."
      size="md"
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="flex-1"
            icon={<Copy />}
            onClick={onCopyAndOpen}
          >
            Copy &amp; open builder
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-[#D7EDE4] bg-[#F1FAF6] px-4 py-3.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-[12.5px] leading-relaxed text-body">
            AI plans are free-form text, so they can&apos;t be mapped into the weekly builder
            automatically. We&apos;ll copy the full plan and take you to the builder — you add the
            exercises and save when it looks right.
          </p>
        </div>

        <ol className="space-y-2.5 text-[13px] leading-relaxed text-body">
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
              1
            </span>
            We copy the whole AI plan to your clipboard.
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
              2
            </span>
            The weekly plan builder opens so you can add the movements.
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
              3
            </span>
            Save the plan there when you&apos;re happy with it.
          </li>
        </ol>

        <p className="text-[11.5px] leading-relaxed text-muted">
          Nothing is saved automatically. If the clipboard is blocked, you can still select and copy
          the plan text directly.
        </p>
      </div>
    </Modal>
  );
}
