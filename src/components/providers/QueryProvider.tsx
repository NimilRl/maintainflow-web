/**
 * @file QueryProvider.tsx
 * @description Application client providers wrapper for TanStack React Query,
 * TooltipProvider, and Sonner toast notifications.
 * The client itself (global mutation error toast, permission self-heal) is built in lib/api/queryClient.ts.
 */
"use client";

import React, { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { createAppQueryClient } from "@/lib/api/queryClient";

export interface ProvidersProps {
  children: React.ReactNode;
}

export function QueryProvider({ children }: ProvidersProps) {
  const [queryClient] = useState(createAppQueryClient);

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
