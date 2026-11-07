import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customInstance } from "@/lib/api/client";
import { unwrapData } from "@/lib/api/unwrap";
import { TechnicianDashboardResponse } from "../types";

export function useTechnicianDashboard(technicianIdOverride?: string) {
  const url = technicianIdOverride
    ? `/api/v1/dashboard/technician?technicianId=${technicianIdOverride}`
    : "/api/v1/dashboard/technician";

  return useQuery<TechnicianDashboardResponse>({
    queryKey: ["dashboard", "technician", technicianIdOverride || "self"],
    queryFn: async () => {
      const res = await customInstance<{ data: TechnicianDashboardResponse }>({
        url,
        method: "GET",
      });
      return unwrapData<TechnicianDashboardResponse>(res);
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useQuickUpdateWorkOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "open" | "in_progress" | "complete" }) => {
      return customInstance({
        url: `/api/v1/work-orders/${id}`,
        method: "PATCH",
        data: { status },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
}

