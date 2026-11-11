/**
 * @file ExportJobHistoryTable.tsx
 * @description Data Export Center background job queue table.
 * Displays real-time job execution state, progress %, processed record counts,
 * file sizes, RFC 4180 download streams, cancellation, and job purge options.
 */
"use client";

import React from "react";
import {
  Download,
  RotateCw,
  XCircle,
  Trash2,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Ban,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDataExports, type ExportJob } from "../hooks/useDataExports";

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadge(status: ExportJob["status"]) {
  switch (status) {
    case "completed":
      return (
        <Badge
          variant="outline"
          className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1 text-[11px]"
        >
          <CheckCircle2 className="w-3 h-3" /> Completed
        </Badge>
      );
    case "processing":
      return (
        <Badge
          variant="outline"
          className="bg-blue-500/10 text-blue-600 border-blue-500/20 gap-1 text-[11px]"
        >
          <RotateCw className="w-3 h-3 animate-spin" /> Processing
        </Badge>
      );
    case "pending":
      return (
        <Badge
          variant="outline"
          className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1 text-[11px]"
        >
          <Clock className="w-3 h-3" /> Queued
        </Badge>
      );
    case "failed":
      return (
        <Badge
          variant="outline"
          className="bg-destructive/10 text-destructive border-destructive/20 gap-1 text-[11px]"
        >
          <AlertCircle className="w-3 h-3" /> Failed
        </Badge>
      );
    case "cancelled":
      return (
        <Badge
          variant="outline"
          className="bg-muted text-muted-foreground border-border gap-1 text-[11px]"
        >
          <Ban className="w-3 h-3" /> Cancelled
        </Badge>
      );
    case "expired":
      return (
        <Badge
          variant="outline"
          className="bg-orange-500/10 text-orange-600 border-orange-500/20 gap-1 text-[11px]"
        >
          <Clock className="w-3 h-3" /> Expired
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export function ExportJobHistoryTable() {
  const {
    jobs,
    isLoadingJobs,
    isRefetchingJobs,
    refetchJobs,
    downloadJob,
    cancelExportJob,
    isCancellingJob,
    deleteExportJob,
    isDeletingJob,
  } = useDataExports();

  return (
    <div className="space-y-3 pt-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-foreground">Export Job History</h4>
          <p className="text-xs text-muted-foreground">
            Monitor background exports, download completed compliance archives, or manage retention.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => refetchJobs()}
          disabled={isRefetchingJobs}
          className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCw className={`w-3.5 h-3.5 ${isRefetchingJobs ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="rounded-xl border border-border overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="text-xs font-semibold">Dataset</TableHead>
              <TableHead className="text-xs font-semibold min-w-[130px]">Status</TableHead>
              <TableHead className="text-xs font-semibold">Records</TableHead>
              <TableHead className="text-xs font-semibold">Size</TableHead>
              <TableHead className="text-xs font-semibold">Requested By</TableHead>
              <TableHead className="text-xs font-semibold">Date</TableHead>
              <TableHead className="text-xs font-semibold text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingJobs ? (
              <TableRow>
                <TableCell colSpan={7} className="h-28 text-center text-xs text-muted-foreground">
                  Loading export history...
                </TableCell>
              </TableRow>
            ) : jobs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center">
                  <div className="flex flex-col items-center justify-center gap-1.5 text-muted-foreground">
                    <FileSpreadsheet className="w-8 h-8 stroke-[1.25] text-muted-foreground/50" />
                    <span className="text-xs font-medium">No export jobs recorded yet</span>
                    <span className="text-[11px]">Exports started via background processing will appear here.</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              jobs.map((job) => (
                <TableRow key={job.id} className="hover:bg-muted/20">
                  <TableCell className="font-medium text-xs">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-primary shrink-0" />
                      <div>
                        <span className="capitalize block">{job.dataset.replace("-", " ")}</span>
                        <span className="text-[10px] text-muted-foreground font-mono block truncate max-w-[160px]">
                          {job.fileName || job.id.slice(0, 8)}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1.5 py-0.5">
                      {getStatusBadge(job.status)}
                      {(job.status === "processing" || job.status === "pending") && (
                        <div className="space-y-1">
                          <div className="w-28 bg-muted rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-primary h-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, Math.max(0, job.progress || 0))}%`,
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                            <span>{job.progress ? `${job.progress}%` : "0%"}</span>
                            {job.totalRecords > 0 && (
                              <span>
                                {job.processedRecords || 0}/{job.totalRecords}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      {job.status === "failed" && job.errorMessage && (
                        <p
                          className="text-[10px] text-destructive truncate max-w-[180px]"
                          title={job.errorMessage}
                        >
                          {job.errorMessage}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {job.processedRecords
                      ? `${job.processedRecords.toLocaleString()} rows`
                      : job.totalRecords
                        ? `${job.totalRecords.toLocaleString()} rows`
                        : "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatBytes(job.fileSizeBytes)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {job.requestedByName || "System User"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(job.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {job.status === "completed" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadJob(job)}
                          className="h-7 px-2 text-xs gap-1 font-medium cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </Button>
                      )}

                      {(job.status === "pending" || job.status === "processing") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => cancelExportJob(job.id)}
                          disabled={isCancellingJob}
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </Button>
                      )}

                      {(job.status === "completed" ||
                        job.status === "failed" ||
                        job.status === "cancelled" ||
                        job.status === "expired") && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteExportJob(job.id)}
                          disabled={isDeletingJob}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive cursor-pointer"
                          title="Delete export job"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
