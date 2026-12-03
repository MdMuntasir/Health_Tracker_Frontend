import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid = false, rows = 4, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(
        "w-full resize-none rounded-xl border bg-white px-3.5 py-3 text-sm leading-relaxed text-ink transition placeholder:text-muted/80",
        "focus:outline-none focus:ring-4",
        "disabled:cursor-not-allowed disabled:bg-[#F7F9F8] disabled:text-muted",
        invalid
          ? "border-accent-red focus:border-accent-red focus:ring-accent-red/10"
          : "border-line focus:border-primary focus:ring-primary/10",
        className,
      )}
      {...props}
    />
  );
});
