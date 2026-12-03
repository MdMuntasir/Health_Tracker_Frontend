import { useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { useNotificationPermission } from "@/lib/notifications";
import { cn } from "@/lib/cn";

/**
 * Small, opt-in notification status row. Permission is never requested on page
 * load — only from this explicit action, so a declined prompt is never forced.
 */
export function NotificationHint({ className }: { className?: string }) {
  const { permission, supported, request } = useNotificationPermission();
  const [requesting, setRequesting] = useState(false);

  const enable = async () => {
    setRequesting(true);
    const next = await request();
    setRequesting(false);

    if (next === "granted") {
      toast.success("Notifications enabled", {
        description: "Browser alerts will appear while Health Tracker is open.",
      });
      return;
    }

    toast.info("Notifications weren't enabled", {
      description:
        next === "denied"
          ? "In-app nudges will still appear while this tab is open."
          : "You can turn them on later from this page.",
    });
  };

  if (!supported) {
    return (
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3",
          className,
        )}
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F1] text-body">
          <BellOff className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="text-[12px] leading-relaxed text-muted">
          This browser can&apos;t show notifications. In-app nudges still appear while this tab is
          open.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 sm:flex-row sm:items-center sm:gap-3",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          {permission === "granted" ? (
            <BellRing className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bell className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
        <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-muted">
          {permission === "granted"
            ? "Browser notifications are on while Health Tracker is open. The server doesn't send push notifications."
            : permission === "denied"
              ? "Browser notifications are blocked. In-app nudges still appear while this tab is open. The server doesn't send push notifications."
              : "Nudges are checked while this tab is open. The server doesn't send push notifications."}
        </p>
      </div>
      {permission === "default" ? (
        <Button
          size="sm"
          variant="outline"
          icon={<Bell />}
          loading={requesting}
          loadingText="Requesting…"
          onClick={() => void enable()}
          className="w-full shrink-0 sm:w-auto"
        >
          Enable notifications
        </Button>
      ) : null}
    </div>
  );
}
