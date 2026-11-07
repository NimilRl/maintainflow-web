import { useQuery } from "@tanstack/react-query";
import { customInstance } from "@/lib/api/client";
import { unwrapData } from "@/lib/api/unwrap";
import { ManagerDashboardResponse, DashboardFilterState } from "../types";

export function useManagerDashboard(filters?: Partial<DashboardFilterState>) {
  const queryParams: Record<string, string> = {};
  if (filters?.siteId) queryParams.siteId = filters.siteId;
  if (filters?.startDate) queryParams.startDate = filters.startDate;
  if (filters?.endDate) queryParams.endDate = filters.endDate;

  const queryString = new URLSearchParams(queryParams).toString();
  const url = `/api/v1/dashboard/manager${queryString ? `?${queryString}` : ""}`;

  return useQuery<ManagerDashboardResponse>({
    queryKey: ["dashboard", "manager", filters?.siteId, filters?.startDate, filters?.endDate],
    queryFn: async () => {
      const res = await customInstance<{ data: ManagerDashboardResponse }>({
        url,
        method: "GET",
      });
      return unwrapData<ManagerDashboardResponse>(res);
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

