import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute, PublicOnlyRoute } from "@/components/auth/ProtectedRoute";
import RouteError from "@/pages/RouteError";

const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Workouts = lazy(() => import("@/pages/Workouts"));
const Plans = lazy(() => import("@/pages/Plans"));
const Nutrition = lazy(() => import("@/pages/Nutrition"));
const Metrics = lazy(() => import("@/pages/Metrics"));
const Goals = lazy(() => import("@/pages/Goals"));
const Reminders = lazy(() => import("@/pages/Reminders"));
const Reports = lazy(() => import("@/pages/Reports"));
const AiCoach = lazy(() => import("@/pages/AiCoach"));
const AiPlanner = lazy(() => import("@/pages/AiPlanner"));
const Profile = lazy(() => import("@/pages/Profile"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading page" />
    </div>
  );
}

function withSuspense(element: ReactNode): ReactNode {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <PublicOnlyRoute>{withSuspense(<Login />)}</PublicOnlyRoute>,
    errorElement: <RouteError />,
  },
  {
    path: "/register",
    element: <PublicOnlyRoute>{withSuspense(<Register />)}</PublicOnlyRoute>,
    errorElement: <RouteError />,
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: withSuspense(<Dashboard />) },
          { path: "workouts", element: withSuspense(<Workouts />) },
          { path: "plans", element: withSuspense(<Plans />) },
          { path: "nutrition", element: withSuspense(<Nutrition />) },
          { path: "metrics", element: withSuspense(<Metrics />) },
          { path: "goals", element: withSuspense(<Goals />) },
          { path: "reminders", element: withSuspense(<Reminders />) },
          { path: "reports", element: withSuspense(<Reports />) },
          { path: "ai/coach", element: withSuspense(<AiCoach />) },
          { path: "ai/planner", element: withSuspense(<AiPlanner />) },
          { path: "profile", element: withSuspense(<Profile />) },
        ],
      },
    ],
  },
  {
    path: "*",
    element: withSuspense(<NotFound />),
    errorElement: <RouteError />,
  },
]);
