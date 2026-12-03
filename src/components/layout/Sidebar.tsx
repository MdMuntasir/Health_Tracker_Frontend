import { NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  ClipboardList,
  Dumbbell,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Sparkles,
  Target,
  User as UserIcon,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { useAuth } from "@/providers/AuthProvider";
import { Avatar } from "@/components/ui/Avatar";
import { IconButton } from "@/components/ui/IconButton";

const mainNav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/workouts", label: "Workouts", icon: Dumbbell },
  { to: "/plans", label: "Plans", icon: ClipboardList },
  { to: "/nutrition", label: "Nutrition", icon: Utensils },
  { to: "/metrics", label: "Body Metrics", icon: Activity },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/reminders", label: "Reminders", icon: Bell },
  { to: "/reports", label: "Reports", icon: BarChart3 },
] as const;

const guidanceNav = [
  { to: "/ai/coach", label: "AI Coach", icon: MessageCircle },
  { to: "/ai/planner", label: "AI Planner", icon: Sparkles },
  { to: "/profile", label: "Profile", icon: UserIcon },
] as const;

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
        <HeartPulse className="h-[22px] w-[22px]" strokeWidth={2.2} aria-hidden="true" />
      </span>
      {!compact ? (
        <div className="min-w-0">
          <p className="text-[16px] font-bold leading-tight tracking-[-0.01em] text-ink">Health Tracker</p>
          <p className="mt-0.5 max-w-[128px] text-[11.5px] leading-snug text-muted">Small steps, stronger you</p>
        </div>
      ) : null}
    </div>
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
  end,
  onNavigate,
}: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group flex h-11 items-center gap-3 rounded-xl px-3 text-[14.5px] font-medium transition-colors",
          isActive
            ? "bg-primary-soft text-primary"
            : "text-body hover:bg-[#F5F8F7] hover:text-ink",
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn("h-[18px] w-[18px] shrink-0", isActive ? "text-primary" : "text-[#6F808A]")}
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}

export function Sidebar({ onNavigate, onClose }: { onNavigate?: () => void; onClose?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success("Signed out");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="flex items-center justify-between px-6 pb-6 pt-6">
        <BrandMark />
        {onClose ? (
          <IconButton label="Close navigation" size="sm" onClick={onClose}>
            <X />
          </IconButton>
        ) : null}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-4" aria-label="Main navigation">
        <div className="space-y-1">
          {mainNav.map((item) => (
            <NavItem key={item.to} {...item} onNavigate={onNavigate} />
          ))}
        </div>

        <p className="px-3 pb-2 pt-8 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          Personal Guidance
        </p>
        <div className="space-y-1">
          {guidanceNav.map((item) => (
            <NavItem key={item.to} {...item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      <div className="border-t border-line px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name ?? "Health Tracker"} src={user?.avatar_url} size="md" variant="soft" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-ink">{user?.name ?? "Health Tracker"}</p>
            <p className="truncate text-[11.5px] text-muted">{user?.email ?? ""}</p>
          </div>
          <IconButton label="Log out" size="sm" onClick={handleLogout}>
            <LogOut />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
