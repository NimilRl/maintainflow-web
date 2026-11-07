import { useMutation, useQueryClient } from "@tanstack/react-query";
import { customInstance } from "@/lib/api/client";

export function useDashboardRefresh() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      return customInstance<{ message: string; processedDays: number }>({
        url: "/api/v1/dashboard/refresh",
        method: "POST",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

