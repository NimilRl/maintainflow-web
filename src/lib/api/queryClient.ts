/**
 * @file queryClient.ts
 * @description Builds the app-wide TanStack QueryClient: default query options, the global mutation error
 * toast, and the permission self-heal (a 403 "missing permission" from any query or mutation refetches
 * ["auth","me"] at most once per 30 seconds, with no extra toast).
 */
import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";
import { handleApiError, isHandledByCaller } from "./handleApiError";
import { shouldRetryQuery } from "./retryPolicy";
import { createPermissionSelfHeal } from "./permissionSelfHeal";
import { AUTH_ME_KEY } from "@/features/auth/effectivePermissions";

export function createAppQueryClient(): QueryClient {
  // The client is referenced lazily: the caches are built before it exists.
  // eslint-disable-next-line prefer-const -- assigned once below; needed by the closure
  let client: QueryClient;
  const selfHeal = createPermissionSelfHeal(() => {
    void client.invalidateQueries({ queryKey: AUTH_ME_KEY });
  });

  client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
    },
    queryCache: new QueryCache({
      onError: (error, query) => {
        // /auth/me failing must not trigger a refetch of /auth/me
        if (query.queryKey[0] === AUTH_ME_KEY[0] && query.queryKey[1] === AUTH_ME_KEY[1]) return;
        selfHeal(error);
      },
    }),
    mutationCache: new MutationCache({
      // Global mutation error handler. Hooks that toast their own errors opt out per
      // status via mutation meta { handledStatuses } so the user sees ONE toast.
      onError: (error, _variables, _context, mutation) => {
        selfHeal(error);
        if (isHandledByCaller(error, mutation.meta)) return;
        handleApiError(error);
      },
    }),
  });
  return client;
}
