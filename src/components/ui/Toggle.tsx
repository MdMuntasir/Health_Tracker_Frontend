import { cn } from "@/lib/cn";

export interface ToggleProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** Accessible name for the switch. */
  label: string;
  className?: string;
  size?: "sm" | "md";
}

export function Toggle({ checked, onCheckedChange, disabled = false, label, className, size = "md" }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200",
        "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
        "disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" ? "h-6 w-11" : "h-5 w-9",
        checked ? "bg-primary" : "bg-[#DFE6E4]",
        className,
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-200",
          size === "md" ? "h-5 w-5" : "h-4 w-4",
          size === "md"
            ? checked
              ? "translate-x-[22px]"
              : "translate-x-0.5"
            : checked
              ? "translate-x-[18px]"
              : "translate-x-0.5",
        )}
      />
    </button>
  );
}
