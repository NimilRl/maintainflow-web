/**
 * @file QueryProvider.tsx
 * @description Application client providers wrapper for TanStack React Query,
 * TooltipProvider, and Sonner toast notifications.
 * Sets a global mutation onError that maps ApiErrors to toast messages.
 */
"use client";

import React, { useState } from "react";
import { QueryClient, QueryClientProvider, MutationCache } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { handleApiError, isHandledByCaller } from "@/lib/api/handleApiError";
import { shouldRetryQuery } from "@/lib/api/retryPolicy";

export interface ProvidersProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: shouldRetryQuery,
            refetchOnWindowFocus: false,
          },
        },
        mutationCache: new MutationCache({
          // Global mutation error handler. Hooks that toast their own errors opt out per
          // status via mutation meta { handledStatuses } so the user sees ONE toast.
          onError: (error, _variables, _context, mutation) => {
            if (isHandledByCaller(error, mutation.meta)) return;
            handleApiError(error);
          },
        }),
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {children}
        <Toaster position="top-right" richColors />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default QueryProvider;
