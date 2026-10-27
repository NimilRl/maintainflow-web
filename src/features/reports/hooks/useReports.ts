"use client";

import {
  useReportsControllerGetKpis,
  useReportsControllerGetPmCompliance,
  useReportsControllerGetTechnicianProductivity,
  useReportsControllerGetCostSummary,
} from "@/lib/api/generated/reports/reports";
import type {
  ReportsControllerGetPmComplianceParams,
  ReportsControllerGetTechnicianProductivityParams,
  ReportsControllerGetCostSummaryParams,
  ReportsControllerGetKpisParams,
  PmComplianceReportResponseDto,
  TechnicianProductivityResponseDto,
  CostSummaryReportResponseDto,
} from "@/lib/api/generated/model";
import { unwrapData } from "@/lib/api/unwrap";

// The API answers { data: T, request_id } (no `status` field): read it with the shared helper.
function extractData<T>(raw: unknown): T | null {
  if (raw === null || raw === undefined) return null;
  return unwrapData<T>(raw);
}

export function useReports(params?: {
  kpis?: ReportsControllerGetKpisParams;
  pmCompliance?: ReportsControllerGetPmComplianceParams;
  technicianProductivity?: ReportsControllerGetTechnicianProductivityParams;
  costSummary?: ReportsControllerGetCostSummaryParams;
}) {
  const kpisQuery = useReportsControllerGetKpis(params?.kpis);
  const pmComplianceQuery = useReportsControllerGetPmCompliance(params?.pmCompliance);
  const techProductivityQuery = useReportsControllerGetTechnicianProductivity(
    params?.technicianProductivity
  );
  const costSummaryQuery = useReportsControllerGetCostSummary(params?.costSummary);

  return {
    kpis: extractData(kpisQuery.data),
    isLoadingKpis: kpisQuery.isLoading,
    isErrorKpis: kpisQuery.isError,

    pmCompliance: extractData<PmComplianceReportResponseDto>(pmComplianceQuery.data),
    isLoadingPmCompliance: pmComplianceQuery.isLoading,
    isErrorPmCompliance: pmComplianceQuery.isError,

    techProductivity: extractData<TechnicianProductivityResponseDto>(techProductivityQuery.data),
    isLoadingTechProductivity: techProductivityQuery.isLoading,
    isErrorTechProductivity: techProductivityQuery.isError,

    costSummary: extractData<CostSummaryReportResponseDto>(costSummaryQuery.data),
    isLoadingCostSummary: costSummaryQuery.isLoading,
    isErrorCostSummary: costSummaryQuery.isError,

    refetch: () => {
      kpisQuery.refetch();
      pmComplianceQuery.refetch();
      techProductivityQuery.refetch();
      costSummaryQuery.refetch();
    },
  };
}

export default useReports;
