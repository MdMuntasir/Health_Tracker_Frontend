import type { KeyboardEvent, RefObject } from "react";
import { AlertCircle, Send } from "lucide-react";
import { Button, Textarea } from "@/components/ui";

export interface ChatSendNotice {
  message: string;
  /** True when the failed text was put back in the composer. */
  restored: boolean;
}

export interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  pending: boolean;
  disabled?: boolean;
  error?: ChatSendNotice | null;
  textareaRef?: RefObject<HTMLTextAreaElement>;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  pending,
  disabled = false,
  error,
  textareaRef,
}: ChatComposerProps) {
  const canSend = value.trim().length > 0 && !pending && !disabled;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (canSend) onSend();
  };

  return (
    <div className="border-t border-line bg-white p-3 sm:p-4">
      {error ? (
        <div
          role="alert"
          className="mb-2.5 flex items-start gap-2 rounded-xl border border-accent-red/20 bg-accent-red-soft px-3 py-2.5 text-[12px] leading-relaxed text-[#9C3E3E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-red" aria-hidden="true" />
          <span>
            <span className="font-semibold">Message not sent.</span> {error.message}
            {error.restored ? " Your text is back below — press Send to try again." : null}
          </span>
        </div>
      ) : null}

      <div className="focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 flex items-end gap-2 rounded-2xl border border-line bg-white p-2 pl-3 transition-shadow">
        <label htmlFor="coach-message" className="sr-only">
          Message to AI Coach
        </label>
        <Textarea
          id="coach-message"
          ref={textareaRef}
          rows={2}
          value={value}
          maxLength={20000}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask your coach anything…"
          className="min-h-[44px] max-h-40 flex-1 resize-none rounded-lg border-0 bg-transparent px-0 py-2 text-[14px] leading-relaxed focus:border-0 focus:ring-0"
        />
        <Button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          loading={pending}
          loadingText="Sending"
          icon={<Send />}
          aria-label="Send message"
          className="h-10 shrink-0 px-3.5 text-[13px] sm:px-4"
        >
          <span className="hidden sm:inline">Send</span>
        </Button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[10.5px] leading-relaxed text-muted">
        <span>
          <kbd className="rounded border border-line bg-[#F7F9F8] px-1 py-0.5 font-sans text-[10px] text-body">
            Enter
          </kbd>{" "}
          to send · Shift + Enter for a new line
        </span>
        <span>AI can make mistakes — not medical advice.</span>
      </div>
    </div>
  );
}
