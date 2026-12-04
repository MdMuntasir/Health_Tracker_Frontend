import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: number;
}

export interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
  variant?: "pill" | "underline";
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
  ariaLabel = "Tabs",
  variant = "pill",
}: TabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = items.findIndex((item) => item.value === value);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();

    const next = items[nextIndex];
    if (!next) return;
    onChange(next.value);
    // Move focus after React applies the new selected state.
    window.requestAnimationFrame(() => {
      const tabs = listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]');
      tabs?.[nextIndex]?.focus();
    });
  };

  if (variant === "underline") {
    return (
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
        className={cn("flex gap-6 border-b border-line", className)}
      >
        {items.map((item) => {
          const active = item.value === value;
          return (
            <button
              key={item.value}
              role="tab"
              type="button"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(item.value)}
              className={cn(
                "-mb-px flex items-center gap-2 border-b-2 px-0.5 pb-3 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
                active ? "border-primary text-primary" : "border-transparent text-body hover:text-ink",
              )}
            >
              {item.icon ? <span className="[&_svg]:h-4 [&_svg]:w-4">{item.icon}</span> : null}
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#EDF2F0] p-1", className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-medium transition-all",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
              active ? "bg-white text-ink shadow-sm" : "text-body hover:text-ink",
            )}
          >
            {item.icon ? <span className="[&_svg]:h-3.5 [&_svg]:w-3.5">{item.icon}</span> : null}
            {item.label}
            {typeof item.count === "number" ? (
              <span className={cn("text-[11px] font-semibold", active ? "text-primary" : "text-muted")}>
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
