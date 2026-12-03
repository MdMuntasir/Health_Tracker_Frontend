import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { PageActions } from "@/components/layout/PageActions";
import { Button } from "@/components/ui";
import { StreakCards } from "@/components/workouts/StreakCards";
import { WorkoutHistory } from "@/components/workouts/WorkoutHistory";
import { LogWorkoutDrawer } from "@/components/workouts/LogWorkoutDrawer";
import { useExerciseLibrary, useWorkoutHistory, useWorkoutStreak } from "@/hooks/useWorkouts";

export default function Workouts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const streak = useWorkoutStreak();
  const workouts = useWorkoutHistory();
  const library = useExerciseLibrary();

  const openFromQuery = searchParams.get("new") === "1";

  // Dashboard Quick Add contract: /workouts?new=1 opens the drawer, then the
  // flag is removed so a reload/back navigation doesn't reopen it.
  useEffect(() => {
    if (!openFromQuery) return;
    setDrawerOpen(true);
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("new");
        return next;
      },
      { replace: true },
    );
  }, [openFromQuery, setSearchParams]);

  const openDrawer = () => setDrawerOpen(true);

  return (
    <>
      <PageActions>
        <Button
          icon={<Plus />}
          aria-label="Log workout"
          onClick={openDrawer}
          className="h-10 px-3 sm:h-11 sm:px-4"
        >
          <span className="hidden sm:inline">Log workout</span>
        </Button>
      </PageActions>

      <div className="space-y-5 sm:space-y-6">
        <StreakCards query={streak} />
        <WorkoutHistory
          query={workouts}
          library={library.data}
          onLogWorkout={openDrawer}
        />
      </div>

      <LogWorkoutDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
