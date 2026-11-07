import { useQuery } from "@tanstack/react-query";
import { customInstance } from "@/lib/api/client";
import { unwrapData } from "@/lib/api/unwrap";
import { AdminDashboardResponse, DashboardFilterState } from "../types";

export function useAdminDashboard(filters?: Partial<DashboardFilterState>) {
  const queryParams: Record<string, string> = {};
  if (filters?.siteId) queryParams.siteId = filters.siteId;
  if (filters?.startDate) queryParams.startDate = filters.startDate;
  if (filters?.endDate) queryParams.endDate = filters.endDate;

  const queryString = new URLSearchParams(queryParams).toString();
  const url = `/api/v1/dashboard/admin${queryString ? `?${queryString}` : ""}`;

  return useQuery<AdminDashboardResponse>({
    queryKey: ["dashboard", "admin", filters?.siteId, filters?.startDate, filters?.endDate],
    queryFn: async () => {
      const res = await customInstance<{ data: AdminDashboardResponse }>({
        url,
        method: "GET",
      });
      return unwrapData<AdminDashboardResponse>(res);
    },
    staleTime: 60 * 1000, // 60s matching backend cache
    refetchOnWindowFocus: false,
  });
}

