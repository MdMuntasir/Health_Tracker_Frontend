import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { getPageMeta } from "@/lib/routes";
import { useAuth } from "@/providers/AuthProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { PageActionsProvider, PageActionsSlot } from "@/components/layout/PageActions";
import { useReminderNotifications } from "@/hooks/useReminders";
import { usePrefetchExerciseLibrary } from "@/hooks/useWorkouts";

export function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const meta = getPageMeta(location.pathname);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Reminders are client-scheduled only (the backend sends nothing). This runs
  // while any authenticated page is open and persists fired occurrences.
  useReminderNotifications();
  usePrefetchExerciseLibrary();

  useEffect(() => {
    document.title =
      meta.title === "Health Tracker" ? "Health Tracker" : `${meta.title} · Health Tracker`;
  }, [meta.title]);

  return (
    <PageActionsProvider>
      <div className="min-h-screen bg-canvas">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-sidebar border-r border-line bg-white lg:block">
          <Sidebar />
        </aside>

        <div className="flex min-h-screen flex-col lg:pl-sidebar">
          <PageHeader
            title={meta.title}
            tagline={meta.tagline}
            showMenuButton
            onOpenMenu={() => setMobileOpen(true)}
            actions={<PageActionsSlot />}
            avatar={
              <Avatar
                name={user?.name ?? "Health Tracker"}
                src={user?.avatar_url}
                size="md"
                variant="solid"
                className="h-9 w-9"
              />
            }
          />
          <main className="mx-auto w-full max-w-content flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
            <Outlet />
          </main>
        </div>

        <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
      </div>
    </PageActionsProvider>
  );
}
