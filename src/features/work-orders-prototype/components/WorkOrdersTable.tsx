/**
 * @file WorkOrdersTable.tsx
 * @description Advanced manufacturing-grade work order table with sorting, multi-select,
 * bulk assignment, bulk priority, quick status actions, CSV export, and pagination.
 */
"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, isPast, parseISO } from "date-fns";
import {
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
  Copy,
  ArrowUpDown,
  Download,
  UserCheck,
  AlertCircle,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { PrototypeWorkOrder, PrototypeWorkOrderStatus } from "../types";
import { WorkOrderStatusBadge } from "./WorkOrderStatusBadge";
import { WorkOrderPriorityBadge } from "./WorkOrderPriorityBadge";
import { BulkAssignDialog } from "./BulkAssignDialog";
import { BulkPriorityDialog } from "./BulkPriorityDialog";
import { WorkOrderDeleteDialog } from "./WorkOrderDeleteDialog";
import { WorkOrderDuplicateDialog } from "./WorkOrderDuplicateDialog";
import { StatusTransitionDialog } from "./StatusTransitionDialog";
import { TechnicianCompletionDialog } from "./TechnicianCompletionDialog";
import { SupervisorReviewDialog } from "./SupervisorReviewDialog";
import { usePrototypeStore } from "../store/prototypeStore";

export interface WorkOrdersTableProps {
  workOrders: PrototypeWorkOrder[];
  onRefresh?: () => void;
}

type SortField =
  | "woNumber"
  | "title"
  | "assetName"
  | "location"
  | "priority"
  | "status"
  | "dueDate"
  | "createdDate";

export function WorkOrdersTable({ workOrders }: WorkOrdersTableProps) {
  const router = useRouter();
  const { transitionStatus, exportCsv } = usePrototypeStore();

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Sorting state
  const [sortField, setSortField] = useState<SortField>("createdDate");
  const [sortAsc, setSortAsc] = useState(false);

  // Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Dialog states
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkPriorityOpen, setBulkPriorityOpen] = useState(false);
  const [deletingWo, setDeletingWo] = useState<PrototypeWorkOrder | null>(null);
  const [duplicatingWo, setDuplicatingWo] = useState<PrototypeWorkOrder | null>(null);

  // Status transition dialogs
  const [transitionWo, setTransitionWo] = useState<PrototypeWorkOrder | null>(null);
  const [targetStatus, setTargetStatus] = useState<PrototypeWorkOrderStatus | null>(null);
  const [completionWo, setCompletionWo] = useState<PrototypeWorkOrder | null>(null);
  const [reviewWo, setReviewWo] = useState<PrototypeWorkOrder | null>(null);

  // Priority ranking for sorting
  const priorityRank: Record<string, number> = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  // Sort work orders
  const sortedWorkOrders = useMemo(() => {
    return [...workOrders].sort((a, b) => {
      let comparison = 0;
      if (sortField === "priority") {
        comparison = (priorityRank[a.priority] || 0) - (priorityRank[b.priority] || 0);
      } else if (sortField === "dueDate" || sortField === "createdDate") {
        comparison = new Date(a[sortField] || 0).getTime() - new Date(b[sortField] || 0).getTime();
      } else {
        const valA = (a[sortField] || "").toLowerCase();
        const valB = (b[sortField] || "").toLowerCase();
        comparison = valA.localeCompare(valB);
      }
      return sortAsc ? comparison : -comparison;
    });
  }, [workOrders, sortField, sortAsc]);

  // Paginated work orders
  const totalPages = Math.max(1, Math.ceil(sortedWorkOrders.length / pageSize));
  const paginatedWorkOrders = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sortedWorkOrders.slice(start, start + pageSize);
  }, [sortedWorkOrders, page, pageSize]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(paginatedWorkOrders.map((wo) => wo.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const allOnPageSelected =
    paginatedWorkOrders.length > 0 &&
    paginatedWorkOrders.every((wo) => selectedIds.includes(wo.id));

  return (
    <div className="space-y-3">
      {/* Bulk Actions floating / sticky bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-primary/40 bg-primary/10 text-foreground animate-in fade-in duration-150">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground font-mono text-[11px]">
              {selectedIds.length}
            </span>
            <span>records selected</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkAssignOpen(true)}
              className="h-7 text-xs bg-card border-border hover:bg-muted"
            >
              <UserCheck className="w-3.5 h-3.5 mr-1" />
              Assign Technicians
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkPriorityOpen(true)}
              className="h-7 text-xs bg-card border-border hover:bg-muted"
            >
              <AlertCircle className="w-3.5 h-3.5 mr-1" />
              Set Priority
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => exportCsv(selectedIds)}
              className="h-7 text-xs bg-card border-border hover:bg-muted"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Export Selected CSV
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds([])}
              className="h-7 text-xs text-muted-foreground hover:text-foreground"
            >
              Deselect
            </Button>
          </div>
        </div>
      )}

      {/* Main Table */}
      <div className="rounded-md border border-border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto scroll-thin">
          <Table>
            <TableHeader className="bg-muted/70">
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="w-10 px-3">
                  <Checkbox
                    checked={allOnPageSelected}
                    onCheckedChange={(c) => handleSelectAll(Boolean(c))}
                    aria-label="Select all on this page"
                  />
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("woNumber")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground w-[125px]"
                >
                  <div className="flex items-center gap-1">
                    <span>WO #</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("title")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground min-w-[200px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Title</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("assetName")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground min-w-[150px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Asset / Equipment</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead className="text-xs font-semibold text-muted-foreground min-w-[130px]">
                  Location & Line
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("priority")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground w-[100px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Priority</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead className="text-xs font-semibold text-muted-foreground w-[100px]">
                  Work Type
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("status")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground w-[130px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Status</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead className="text-xs font-semibold text-muted-foreground min-w-[140px]">
                  Assigned
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("dueDate")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground w-[120px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Due Date</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead
                  onClick={() => toggleSort("createdDate")}
                  className="cursor-pointer select-none text-xs font-semibold text-muted-foreground hover:text-foreground w-[100px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Created</span>
                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                  </div>
                </TableHead>

                <TableHead className="w-12 text-right pr-3">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {paginatedWorkOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={12} className="h-32 text-center text-muted-foreground text-sm">
                    No matching manufacturing work orders found. Try adjusting your filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedWorkOrders.map((wo) => {
                  const isSelected = selectedIds.includes(wo.id);

                  let isOverdue = false;
                  try {
                    isOverdue =
                      wo.status !== "closed" &&
                      wo.status !== "cancelled" &&
                      isPast(parseISO(wo.dueDate));
                  } catch {
                    isOverdue = false;
                  }

                  return (
                    <TableRow
                      key={wo.id}
                      data-state={isSelected ? "selected" : undefined}
                      className={cn(
                        "group border-border-subtle hover:bg-muted/40 transition-colors cursor-pointer",
                        isSelected && "bg-primary/5"
                      )}
                      onClick={(e) => {
                        // Prevent navigation if clicking interactive elements
                        const target = e.target as HTMLElement;
                        if (
                          target.closest("button") ||
                          target.closest("input") ||
                          target.closest("a") ||
                          target.closest("[role='menuitem']")
                        ) {
                          return;
                        }
                        router.push(`/prototype/work-orders/${wo.id}`);
                      }}
                    >
                      {/* Select checkbox */}
                      <TableCell className="px-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleSelect(wo.id)}
                          aria-label={`Select ${wo.woNumber}`}
                        />
                      </TableCell>

                      {/* WO # */}
                      <TableCell className="font-mono text-xs font-bold">
                        <Link
                          href={`/prototype/work-orders/${wo.id}`}
                          className="text-primary hover:underline"
                        >
                          {wo.woNumber}
                        </Link>
                      </TableCell>

                      {/* Title */}
                      <TableCell className="max-w-[260px]">
                        <div className="font-medium text-xs sm:text-sm text-foreground line-clamp-1">
                          {wo.title}
                        </div>
                        {wo.isProductionStopped && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-danger mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse" />
                            Production Stopped
                          </span>
                        )}
                      </TableCell>

                      {/* Asset / Equipment */}
                      <TableCell>
                        <div className="text-xs font-medium text-foreground line-clamp-1">
                          {wo.assetName}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          {wo.assetNumber}
                        </div>
                      </TableCell>

                      {/* Location & Production Line */}
                      <TableCell>
                        <div className="text-xs text-foreground line-clamp-1">{wo.location}</div>
                        <div className="text-[11px] text-muted-foreground line-clamp-1">
                          {wo.productionLine}
                        </div>
                      </TableCell>

                      {/* Priority */}
                      <TableCell>
                        <WorkOrderPriorityBadge priority={wo.priority} />
                      </TableCell>

                      {/* Work Type */}
                      <TableCell>
                        <span className="text-xs capitalize font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded">
                          {wo.workType}
                        </span>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <WorkOrderStatusBadge status={wo.status} />
                      </TableCell>

                      {/* Assigned Technicians */}
                      <TableCell>
                        {wo.assignedTechnicians.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">Unassigned</span>
                        ) : (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <div className="flex -space-x-1.5">
                              {wo.assignedTechnicians.slice(0, 3).map((tech) => (
                                <Avatar
                                  key={tech.id}
                                  className="w-5 h-5 border border-card ring-1 ring-border text-[9px] font-bold"
                                >
                                  <AvatarFallback className="bg-primary/20 text-primary">
                                    {tech.name[0]}
                                  </AvatarFallback>
                                </Avatar>
                              ))}
                            </div>
                            <span className="text-xs text-foreground line-clamp-1 max-w-[100px]">
                              {wo.assignedTechnicians.map((t) => t.name.split(" ")[0]).join(", ")}
                            </span>
                          </div>
                        )}
                      </TableCell>

                      {/* Due Date */}
                      <TableCell className="font-mono tabular-nums text-xs">
                        <span
                          className={cn(
                            isOverdue
                              ? "text-danger font-semibold flex items-center gap-1"
                              : "text-muted-foreground"
                          )}
                        >
                          {isOverdue && <AlertTriangle className="w-3 h-3 shrink-0" />}
                          {format(parseISO(wo.dueDate), "MMM dd")}
                        </span>
                      </TableCell>

                      {/* Created Date */}
                      <TableCell className="font-mono tabular-nums text-xs text-muted-foreground">
                        {format(parseISO(wo.createdDate), "MMM dd")}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right pr-2" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            className="inline-flex items-center justify-center h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                            aria-label="Actions"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44 bg-card border-border">
                            <DropdownMenuLabel className="text-xs">Work Order Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                              onClick={() => router.push(`/prototype/work-orders/${wo.id}`)}
                              className="text-xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => router.push(`/prototype/work-orders/${wo.id}/edit`)}
                              className="text-xs cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                              Edit Record
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDuplicatingWo(wo)}
                              className="text-xs cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                              Duplicate
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />
                            <DropdownMenuLabel className="text-[11px] text-muted-foreground font-semibold">
                              Quick Workflow
                            </DropdownMenuLabel>

                            {/* Status transitions based on current state */}
                            {(wo.status === "open" || wo.status === "assigned" || wo.status === "reopened") && (
                              <DropdownMenuItem
                                onClick={() =>
                                  transitionStatus(wo.id, "in_progress", {
                                    reason: "Quick start from table",
                                    performedBy: "Marcus Vance",
                                  })
                                }
                                className="text-xs text-progress cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 mr-2" />
                                Start Work
                              </DropdownMenuItem>
                            )}

                            {wo.status === "in_progress" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setTransitionWo(wo);
                                    setTargetStatus("on_hold");
                                  }}
                                  className="text-xs text-warning cursor-pointer"
                                >
                                  <Pause className="w-3.5 h-3.5 mr-2" />
                                  Put on Hold...
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setCompletionWo(wo)}
                                  className="text-xs text-teal-600 dark:text-teal-400 font-semibold cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-2" />
                                  Complete Work...
                                </DropdownMenuItem>
                              </>
                            )}

                            {wo.status === "on_hold" && (
                              <DropdownMenuItem
                                onClick={() =>
                                  transitionStatus(wo.id, "in_progress", {
                                    reason: "Resumed work from hold",
                                    performedBy: "Marcus Vance",
                                  })
                                }
                                className="text-xs text-progress cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 mr-2" />
                                Resume Work
                              </DropdownMenuItem>
                            )}

                            {wo.status === "completed_pending_review" && (
                              <DropdownMenuItem
                                onClick={() => setReviewWo(wo)}
                                className="text-xs text-success font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-2" />
                                Supervisor Review...
                              </DropdownMenuItem>
                            )}

                            {wo.status === "closed" && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setTransitionWo(wo);
                                  setTargetStatus("reopened");
                                }}
                                className="text-xs text-amber-600 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5 mr-2" />
                                Reopen Work Order...
                              </DropdownMenuItem>
                            )}

                            {wo.status !== "closed" && wo.status !== "cancelled" && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setTransitionWo(wo);
                                  setTargetStatus("cancelled");
                                }}
                                className="text-xs text-muted-foreground cursor-pointer"
                              >
                                Cancel Work Order...
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeletingWo(wo)}
                              className="text-xs text-danger focus:text-danger cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1 text-xs">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportCsv()}
            className="h-8 text-xs border-border bg-card hover:bg-muted"
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            Export CSV
          </Button>

          <span className="text-muted-foreground">
            Total: <strong className="text-foreground">{sortedWorkOrders.length}</strong> records
          </span>
        </div>

        {/* Page navigation */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 text-xs bg-card border border-border rounded px-1.5 font-mono"
            >
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>

          <div className="flex items-center gap-1 text-muted-foreground font-mono">
            <span>Page {page} of {totalPages}</span>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2 text-xs"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 px-2 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Dialog Modals */}
      <BulkAssignDialog
        open={bulkAssignOpen}
        onOpenChange={setBulkAssignOpen}
        selectedIds={selectedIds}
        onComplete={() => setSelectedIds([])}
      />

      <BulkPriorityDialog
        open={bulkPriorityOpen}
        onOpenChange={setBulkPriorityOpen}
        selectedIds={selectedIds}
        onComplete={() => setSelectedIds([])}
      />

      <WorkOrderDeleteDialog
        open={Boolean(deletingWo)}
        onOpenChange={(open) => !open && setDeletingWo(null)}
        workOrder={deletingWo}
      />

      <WorkOrderDuplicateDialog
        open={Boolean(duplicatingWo)}
        onOpenChange={(open) => !open && setDuplicatingWo(null)}
        workOrder={duplicatingWo}
        onSuccess={(clone) => router.push(`/prototype/work-orders/${clone.id}`)}
      />

      <StatusTransitionDialog
        open={Boolean(transitionWo)}
        onOpenChange={(open) => !open && setTransitionWo(null)}
        workOrder={transitionWo}
        targetStatus={targetStatus}
      />

      <TechnicianCompletionDialog
        open={Boolean(completionWo)}
        onOpenChange={(open) => !open && setCompletionWo(null)}
        workOrder={completionWo}
      />

      <SupervisorReviewDialog
        open={Boolean(reviewWo)}
        onOpenChange={(open) => !open && setReviewWo(null)}
        workOrder={reviewWo}
      />
    </div>
  );
}
