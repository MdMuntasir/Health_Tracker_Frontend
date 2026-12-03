import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/providers/AuthProvider";

/** Redirect unauthenticated visitors to /login, preserving the intended path. */
export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return children ? <>{children}</> : <Outlet />;
}

/** /login and /register redirect signed-in users to the dashboard. */
export function PublicOnlyRoute({ children }: { children?: ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children ? <>{children}</> : <Outlet />;
}
