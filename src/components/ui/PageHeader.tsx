import type { ReactNode } from "react";
import { Menu } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatHeaderDate } from "@/lib/dates";
import { IconButton } from "@/components/ui/IconButton";

export interface PageHeaderProps {
  title: string;
  tagline?: string;
  actions?: ReactNode;
  avatar?: ReactNode;
  onOpenMenu?: () => void;
  showMenuButton?: boolean;
  className?: string;
}

/** The white content header used on every page: title, dated tagline, action, avatar. */
export function PageHeader({
  title,
  tagline,
  actions,
  avatar,
  onOpenMenu,
  showMenuButton = false,
  className,
}: PageHeaderProps) {
  const subtitle = tagline ? `${formatHeaderDate()} · ${tagline}` : formatHeaderDate();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:h-[84px] sm:px-6 lg:px-8",
        className,
      )}
    >
      {showMenuButton ? (
        <IconButton label="Open navigation" onClick={onOpenMenu} className="lg:hidden">
          <Menu />
        </IconButton>
      ) : null}

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[21px] font-bold leading-tight tracking-[-0.015em] text-ink sm:text-[26px]">
          {title}
        </h1>
        <p className="mt-0.5 truncate text-[12px] text-muted sm:mt-1 sm:text-[13px]">{subtitle}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        {avatar}
      </div>
    </header>
  );
}
