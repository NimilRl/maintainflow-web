"use client";

import {
  useReportsControllerGetKpis,
  useReportsControllerGetPmCompliance,
  useReportsControllerGetTechnicianProductivity,
  useReportsControllerGetCostSummary,
} from "@/lib/api/generated/reports/reports";
import { unwrapArray, unwrapData } from "@/lib/api/unwrap";

export function useReports(params?: {
  siteId?: string;
  startDate?: string;
  endDate?: string;
}) {
  const kpisQuery = useReportsControllerGetKpis(params ?? {});
  const pmComplianceQuery = useReportsControllerGetPmCompliance(params ?? {});
  const productivityQuery = useReportsControllerGetTechnicianProductivity(params ?? {});
  const costSummaryQuery = useReportsControllerGetCostSummary(params ?? {});

  return {
    kpis: unwrapData(kpisQuery.data),
    isLoadingKpis: kpisQuery.isLoading,

    pmCompliance: unwrapData(pmComplianceQuery.data),
    isLoadingPmCompliance: pmComplianceQuery.isLoading,

    technicianProductivity: unwrapArray(productivityQuery.data),
    isLoadingProductivity: productivityQuery.isLoading,

    costSummary: unwrapData(costSummaryQuery.data),
    isLoadingCostSummary: costSummaryQuery.isLoading,

    isLoading:
      kpisQuery.isLoading ||
      pmComplianceQuery.isLoading ||
      productivityQuery.isLoading ||
      costSummaryQuery.isLoading,
    isError:
      kpisQuery.isError ||
      pmComplianceQuery.isError ||
      productivityQuery.isError ||
      costSummaryQuery.isError,
  };
}

export default useReports;
