export interface PageMeta {
  title: string;
  tagline: string;
}

/** Exact page titles and reference taglines used by the shared content header. */
export const PAGE_META: Record<string, PageMeta> = {
  "/": { title: "Dashboard", tagline: "Your daily health snapshot" },
  "/workouts": { title: "Workouts", tagline: "Build strength through consistency" },
  "/plans": { title: "Workout Plans", tagline: "Plan your week with intention" },
  "/nutrition": { title: "Nutrition", tagline: "Fuel your best day" },
  "/metrics": { title: "Body Metrics", tagline: "Understand your progress over time" },
  "/goals": { title: "Goals", tagline: "Keep your next milestone in sight" },
  "/reminders": { title: "Reminders", tagline: "Stay gently on track" },
  "/reports": { title: "Reports", tagline: "See the bigger picture" },
  "/ai/coach": { title: "AI Coach", tagline: "Talk through your health, one step at a time" },
  "/ai/planner": { title: "AI Planner", tagline: "Turn your goals into a plan" },
  "/profile": { title: "Profile", tagline: "Keep your details up to date" },
};

export function getPageMeta(pathname: string): PageMeta {
  const exact = PAGE_META[pathname];
  if (exact) return exact;

  const match = Object.keys(PAGE_META)
    .filter((path) => path !== "/" && pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0];

  return match ? PAGE_META[match] : { title: "Health Tracker", tagline: "Small steps, stronger you" };
}
