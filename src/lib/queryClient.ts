import { QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, getErrorMessage } from "@/lib/api";

declare module "@tanstack/react-query" {
  interface Register {
    queryMeta: {
      /** Skip the global error toast for expected errors (e.g. empty metrics). */
      suppressErrorToast?: boolean;
    };
    mutationMeta: {
      suppressErrorToast?: boolean;
    };
  }
}

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && [400, 401, 403, 404, 422].includes(error.status)) return false;
  return failureCount < 1;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.meta?.suppressErrorToast) return;
      if (error instanceof ApiError && error.isUnauthorized) return;
      toast.error(getErrorMessage(error));
    },
  }),
});
