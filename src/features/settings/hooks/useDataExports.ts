/**
 * @file useDataExports.ts
 * @description Data Export Center API hooks and streaming services.
 * Implements Mode 1 (Direct Chunked CSV Stream) and Mode 2 (Background BullMQ Job Lifecycle)
 * according to backend specifications:
 *
 * Mode 1:
 *   - GET /api/v1/export/:dataset (Direct chunked CSV stream <50k rows with UTF-8 BOM)
 *
 * Mode 2:
 *   - POST   /api/v1/exports            (Creates BullMQ background job)
 *   - GET    /api/v1/exports            (Paginated export jobs list)
 *   - GET    /api/v1/exports/:id        (Real-time status, progress %, record counts, download URL)
 *   - GET    /api/v1/exports/:id/download (RFC 4180 completed CSV stream from storage)
 *   - POST   /api/v1/exports/:id/cancel (Aborts active export & purges partial scratch files)
 *   - DELETE /api/v1/exports/:id        (Deletes job record & removes storage file)
 */
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import customInstance, { buildUrl, unwrapData, unwrapArray } from "@/lib/api/client";
import { useAuthStore } from "@/stores/authStore";

export type ExportDataset =
  | "work-orders"
  | "assets"
  | "locations"
  | "parts"
  | "vendors"
  | "meters"
  | string;

export type ExportJobStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled"
  | "expired";

export interface ExportFilters {
  siteId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  categoryId?: string;
}

export interface ExportJob {
  id: string;
  tenantId: string;
  requestedById: string;
  requestedByName?: string;
  dataset: string;
  format: string;
  filters?: ExportFilters;
  status: ExportJobStatus;
  progress: number;
  processedRecords: number;
  totalRecords: number;
  fileSizeBytes?: number | null;
  fileName?: string | null;
  errorMessage?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  downloadUrl?: string | null;
}

export interface ExportJobsListResponse {
  data: ExportJob[];
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Downloads a file from an authenticated endpoint or presigned URL.
 * Handles UTF-8 BOM, Content-Disposition headers, and browser download triggers.
 */
export async function downloadExportFile(url: string, fallbackFilename: string): Promise<void> {
  const { accessToken } = useAuthStore.getState();
  const fullUrl = url.startsWith("http") ? url : buildUrl(url);

  const isSameOriginOrApi =
    !url.startsWith("http") ||
    url.includes("eliteserver.tail46b86c.ts.net") ||
    url.includes("localhost");

  const res = await fetch(fullUrl, {
    headers: {
      ...(accessToken && isSameOriginOrApi
        ? { Authorization: `Bearer ${accessToken}` }
        : {}),
    },
  });

  if (!res.ok) {
    let errMessage = `Download failed with HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as { message?: string };
      if (errJson?.message) errMessage = errJson.message;
    } catch {
      // Keep default message if not JSON
    }
    throw new Error(errMessage);
  }

  let filename = fallbackFilename;
  const disposition = res.headers.get("content-disposition");
  if (disposition && disposition.includes("filename=")) {
    const match = disposition.match(/filename="?([^";]+)"?/);
    if (match && match[1]) filename = match[1];
  }

  if (typeof window !== "undefined" && typeof window.URL?.createObjectURL === "function") {
    const blob = await res.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(objectUrl);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Standalone API Client Functions (Mode 1 & Mode 2)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Mode 1: Direct chunked CSV stream for datasets under 50k records with UTF-8 BOM.
 * GET /api/v1/export/:dataset
 */
export async function streamDatasetExport(
  dataset: ExportDataset,
  filters?: ExportFilters,
  fallbackFilename?: string,
): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.siteId) params.append("siteId", filters.siteId);
  if (filters?.startDate) params.append("startDate", filters.startDate);
  if (filters?.endDate) params.append("endDate", filters.endDate);
  if (filters?.status) params.append("status", filters.status);
  if (filters?.categoryId) params.append("categoryId", filters.categoryId);

  const qs = params.toString() ? `?${params.toString()}` : "";
  const endpoint = `/api/v1/export/${dataset}${qs}`;
  const filename =
    fallbackFilename || `${dataset}-export-${new Date().toISOString().split("T")[0]}.csv`;

  await downloadExportFile(endpoint, filename);
}

/**
 * Mode 2: Creates background export job, enqueues to BullMQ worker, and returns job ID.
 * POST /api/v1/exports
 */
export async function createExportJobApi(params: {
  dataset: ExportDataset;
  format?: string;
  filters?: ExportFilters;
}): Promise<ExportJob> {
  const response = await customInstance<{ data: ExportJob } | ExportJob>({
    url: "/api/v1/exports",
    method: "POST",
    data: {
      dataset: params.dataset,
      format: params.format || "csv",
      filters: params.filters,
    },
  });
  return unwrapData<ExportJob>(response);
}

/**
 * Mode 2: Paginated list of export jobs for the current organization.
 * GET /api/v1/exports
 */
export async function fetchExportJobsApi(params?: {
  page?: number;
  limit?: number;
}): Promise<ExportJobsListResponse> {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append("page", String(params.page));
  if (params?.limit) queryParams.append("limit", String(params.limit));
  const qs = queryParams.toString() ? `?${queryParams.toString()}` : "";

  const response = await customInstance<ExportJobsListResponse | ExportJob[]>({
    url: `/api/v1/exports${qs}`,
    method: "GET",
  });

  const jobs = unwrapArray<ExportJob>(response);
  const meta =
    response && typeof response === "object" && "meta" in response
      ? (response as ExportJobsListResponse).meta
      : {
          total: jobs.length,
          page: params?.page ?? 1,
          limit: params?.limit ?? (jobs.length || 25),
          totalPages: 1,
        };

  return { data: jobs, meta };
}

/**
 * Mode 2: Real-time status, progress percentage, record counts, and download URL.
 * GET /api/v1/exports/:id
 */
export async function fetchExportJobApi(jobId: string): Promise<ExportJob> {
  const response = await customInstance<{ data: ExportJob } | ExportJob>({
    url: `/api/v1/exports/${jobId}`,
    method: "GET",
  });
  return unwrapData<ExportJob>(response);
}

/**
 * Mode 2: Streams the completed CSV file from private storage with RFC 4180 headers.
 * GET /api/v1/exports/:id/download
 */
export async function downloadExportJobFile(job: {
  id: string;
  dataset: string;
  fileName?: string | null;
  downloadUrl?: string | null;
}): Promise<void> {
  const downloadUrl = job.downloadUrl || `/api/v1/exports/${job.id}/download`;
  const filename = job.fileName || `${job.dataset}-export-${job.id.slice(0, 8)}.csv`;
  await downloadExportFile(downloadUrl, filename);
}

/**
 * Mode 2: Aborts active background export and purges partial scratch files.
 * POST /api/v1/exports/:id/cancel
 */
export async function cancelExportJobApi(jobId: string): Promise<ExportJob> {
  const response = await customInstance<{ data: ExportJob } | ExportJob>({
    url: `/api/v1/exports/${jobId}/cancel`,
    method: "POST",
  });
  return unwrapData<ExportJob>(response);
}

/**
 * Mode 2: Deletes job record and removes file from S3/MinIO.
 * DELETE /api/v1/exports/:id
 */
export async function deleteExportJobApi(jobId: string): Promise<{ success: boolean }> {
  return customInstance<{ success: boolean }>({
    url: `/api/v1/exports/${jobId}`,
    method: "DELETE",
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// React Query Hooks
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Hook to poll and inspect an individual background export job in real-time.
 * Polling active when job is in "pending" or "processing" status.
 */
export function useExportJob(jobId?: string | null) {
  return useQuery({
    queryKey: ["export-job", jobId],
    queryFn: async () => {
      if (!jobId) return null;
      return fetchExportJobApi(jobId);
    },
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const job = query.state.data;
      if (!job) return false;
      const isActive = job.status === "pending" || job.status === "processing";
      return isActive ? 2000 : false;
    },
  });
}

/**
 * Central hook for managing the Data Export Center.
 * Handles job list polling, background queuing, cancellation, deletion, and stream downloads.
 */
export function useDataExports() {
  const queryClient = useQueryClient();

  // 1. Query background export jobs with smart polling for active tasks
  const jobsQuery = useQuery({
    queryKey: ["export-jobs"],
    queryFn: async () => {
      return fetchExportJobsApi();
    },
    refetchInterval: (query) => {
      const jobs = query.state.data?.data;
      const hasActive = jobs?.some(
        (j) => j.status === "pending" || j.status === "processing",
      );
      return hasActive ? 3000 : false;
    },
  });

  // 2. Mutation: Create background export job
  const createJobMutation = useMutation({
    mutationFn: async ({
      dataset,
      format = "csv",
      filters,
    }: {
      dataset: ExportDataset;
      format?: string;
      filters?: ExportFilters;
    }) => {
      return createExportJobApi({ dataset, format, filters });
    },
    onSuccess: (job) => {
      queryClient.invalidateQueries({ queryKey: ["export-jobs"] });
      toast.success(
        `Export job queued for ${job.dataset}. Processing in background.`,
      );
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error ? err.message : "Failed to create export job.";
      toast.error(message);
    },
  });

  // 3. Mutation: Cancel export job
  const cancelJobMutation = useMutation({
    mutationFn: async (jobId: string) => {
      return cancelExportJobApi(jobId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["export-jobs"] });
      toast.success("Export job cancelled.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error ? err.message : "Failed to cancel export job.";
      toast.error(message);
    },
  });

  // 4. Mutation: Delete export job
  const deleteJobMutation = useMutation({
    mutationFn: async (jobId: string) => {
      return deleteExportJobApi(jobId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["export-jobs"] });
      toast.success("Export job deleted.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error ? err.message : "Failed to delete export job.";
      toast.error(message);
    },
  });

  // 5. Direct Streaming Download (Mode 1)
  const downloadDirect = async (
    dataset: ExportDataset,
    filters?: ExportFilters,
  ) => {
    try {
      toast.info(`Streaming ${dataset} CSV export...`);
      await streamDatasetExport(dataset, filters);
      toast.success(`Download completed: ${dataset} export.`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Direct export failed.";
      toast.error(message);
      throw err;
    }
  };

  // 6. Mode 2: Download completed export job file
  const downloadJob = async (job: ExportJob) => {
    try {
      toast.info(`Downloading ${job.dataset} archive...`);
      await downloadExportJobFile(job);
      toast.success(`Download completed: ${job.fileName || `${job.dataset}-export.csv`}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Job download failed.";
      toast.error(message);
      throw err;
    }
  };

  return {
    jobs: jobsQuery.data?.data || [],
    meta: jobsQuery.data?.meta,
    isLoadingJobs: jobsQuery.isLoading,
    isRefetchingJobs: jobsQuery.isRefetching,
    refetchJobs: jobsQuery.refetch,
    createExportJob: createJobMutation.mutateAsync,
    isCreatingJob: createJobMutation.isPending,
    cancelExportJob: cancelJobMutation.mutateAsync,
    isCancellingJob: cancelJobMutation.isPending,
    deleteExportJob: deleteJobMutation.mutateAsync,
    isDeletingJob: deleteJobMutation.isPending,
    downloadDirect,
    downloadJob,
  };
}
