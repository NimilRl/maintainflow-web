/**
 * @file page.tsx
 * @description Work Order detail page — real data from GET /api/v1/work-orders/{id}.
 * Status actions, time tracking, costs, and deferred placeholders for Comments/Sub-WOs/Attachments.
 * 4 states: loading/error/not-found/success per rules.md §4.
 */
"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { format, isPast, isToday } from "date-fns";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Tag,
  Wrench,
  User,
  Clock,
  AlertTriangle,
  Layers,
  Paperclip,
  Package,
  PenLine,
  ClipboardList,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states/ErrorState";
import { PageShell } from "@/components/shared";
import { WorkOrderStatusBadge } from "@/features/work-orders/components/WorkOrderStatusBadge";
import { PriorityBadge } from "@/features/work-orders/components/PriorityBadge";
import { StatusActions } from "@/features/work-orders/components/StatusActions";
import { TimeLogSection } from "@/features/work-orders/components/TimeLogSection";
import { CostSection } from "@/features/work-orders/components/CostSection";
import { CommentsSection } from "@/features/work-orders/components/CommentsSection";
import { useWorkOrderDetail } from "@/features/work-orders/hooks/useWorkOrderDetail";
import { ProcedureChecklist } from "@/features/work-orders/components/ProcedureChecklist";
import { SignWorkOrderDialog } from "@/features/work-orders/components/SignWorkOrderDialog";
import { CompleteWorkOrderDialog } from "@/features/work-orders/components/CompleteWorkOrderDialog";
import { WorkOrderEditDialog } from "@/features/work-orders/components/WorkOrderEditDialog";
import { WorkOrderAttachmentsSection } from "@/features/work-orders/components/WorkOrderAttachmentsSection";
import { SubWorkOrdersSection } from "@/features/work-orders/components/SubWorkOrdersSection";
import { formatEstimatedDuration } from "@/features/work-orders/types";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useWorkOrdersControllerRemove, getWorkOrdersControllerFindAllQueryKey } from "@/lib/api/generated/work-orders/work-orders";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type { InspectionResult } from "@/lib/api/generated/model";
import { cn } from "@/lib/utils";

/** Format a date string with overdue detection for active WOs. */
function formatDetailDate(
  dateStr: string | null | undefined,
  status?: string
) {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr);
    const isOverdue =
      isPast(date) &&
      !isToday(date) &&
      status !== "complete" &&
      status !== "cancelled";

    return (
      <span
        className={cn(
          "font-mono tabular-nums text-sm",
          isOverdue && "text-danger font-medium"
        )}
      >
        {format(date, "MMM d, yyyy 'at' h:mm a")}
        {isOverdue && (
          <span className="ml-1.5 text-xs">
            <AlertTriangle className="inline h-3 w-3 -mt-0.5" /> Overdue
          </span>
        )}
      </span>
    );
  } catch {
    return null;
  }
}

function DetailSkeleton() {
  return (
    <PageShell className="space-y-6">
      <div className="flex items-center gap-2">
        <Skeleton className="h-3.5 w-20" />
        <span className="text-muted-foreground/40 text-xs">/</span>
        <Skeleton className="h-3.5 w-16" />
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-8 rounded" />
        <Skeleton className="h-6 w-48" />
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </PageShell>
  );
}

/** Info row component for the detail sidebar. */
function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="space-y-0.5 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="text-sm">{children}</div>
      </div>
    </div>
  );
}



export default function WorkOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const [signOpen, setSignOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [completeDialogOpen, setCompleteDialogOpen] = React.useState(false);

  const queryClient = useQueryClient();
  const deleteMutation = useWorkOrdersControllerRemove();

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ id });
      await queryClient.invalidateQueries({
        queryKey: getWorkOrdersControllerFindAllQueryKey(),
      });
      toast.success("Work order deleted successfully");
      router.push("/work-orders");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete work order";
      toast.error(msg);
    }
  };

  const {
    workOrder,
    isLoading,
    isError,
    error,
    refetch,
    changeStatus,
    isChangingStatus,
    startTimer,
    stopTimer,
    isTimerLoading,
    addManualTime,
    isAddingTime,
    addCost,
    isAddingCost,
    procedures,
    isLoadingProcedures,
    patchProcedureItem,
    isPatchingProcedure,
    signWorkOrder,
    isSigning,
  } = useWorkOrderDetail(id);

  // ─── Loading state ─────────────────────────────────────────
  if (isLoading) {
    return <DetailSkeleton />;
  }

  // ─── Error state ───────────────────────────────────────────
  if (isError) {
    return (
      <PageShell>
        <Button
          variant="ghost"
          size="sm"
          className="mb-4 gap-1.5"
          onClick={() => router.push("/work-orders")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Work Orders
        </Button>
        <ErrorState
          title="Failed to load work order"
          message={
            error instanceof Error
              ? error.message
              : "An unexpected error occurred"
          }
          onRetry={() => refetch()}
        />
      </PageShell>
    );
  }

  // ─── Not found ─────────────────────────────────────────────
  if (!workOrder) {
    return (
      <PageShell>
        <Button
          variant="ghost"
          size="sm"
          className="mb-4 gap-1.5"
          onClick={() => router.push("/work-orders")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Work Orders
        </Button>
        <ErrorState
          title="Work order not found"
          message="This work order may have been deleted or you don't have access."
          onRetry={() => refetch()}
        />
      </PageShell>
    );
  }

  // ─── Success state ─────────────────────────────────────────
  const wo = workOrder;
  const isTerminal = wo.status === "complete" || wo.status === "cancelled";

  return (
    <PageShell className="space-y-4">
      {/* Breadcrumb Hierarchy Navigation */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              href="/work-orders"
              onClick={(e) => {
                e.preventDefault();
                router.push("/work-orders");
              }}
            >
              Work Orders
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>
              {wo.woNumber || "Work Order Detail"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Back + title bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/work-orders")}
            aria-label="Back to work orders"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono tabular-nums text-sm text-muted-foreground">
                {wo.woNumber}
              </span>
              <WorkOrderStatusBadge status={wo.status} />
              <PriorityBadge priority={wo.priority} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">
              {wo.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
            className="gap-1.5 cursor-pointer font-medium"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteConfirmOpen(true)}
            className="gap-1.5 text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {/* Status actions */}
      <Card>
        <CardContent className="py-4">
          <StatusActions
            currentStatus={wo.status}
            onChangeStatus={(target) => {
              if (target === "complete") {
                setCompleteDialogOpen(true);
              } else {
                changeStatus(target);
              }
            }}
            isChanging={isChangingStatus}
          />
        </CardContent>
      </Card>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column — main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                Description
              </CardTitle>
            </CardHeader>
            <CardContent>
              {wo.description ? (
                <p className="text-sm whitespace-pre-wrap">{wo.description}</p>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No description provided
                </p>
              )}
            </CardContent>
          </Card>

          {/* Time tracking */}
          <TimeLogSection
            timeLogs={Array.isArray(wo.timeLogs) ? wo.timeLogs : []}
            onAddManualTime={addManualTime}
            onStartTimer={() => startTimer()}
            onStopTimer={(notes) => stopTimer(notes)}
            isAddingTime={isAddingTime}
            isTimerLoading={isTimerLoading}
            readOnly={isTerminal}
            estimatedHours={wo.estimatedHours}
            estimatedMinutes={wo.estimatedMinutes}
          />

          {/* Costs */}
          <CostSection
            workOrderId={wo.id}
            costs={Array.isArray(wo.costs) ? wo.costs : []}
            onAddCost={addCost}
            isAddingCost={isAddingCost}
            readOnly={isTerminal}
          />

          {/* Activity & Comments feed */}
          <CommentsSection workOrderId={wo.id} />

          {/* Procedure Checklist */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <ClipboardList className="h-4 w-4" />
                  Procedures
                </CardTitle>
                {!isTerminal && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 text-xs"
                    onClick={() => setSignOpen(true)}
                  >
                    <PenLine className="h-3 w-3" />
                    Sign off
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingProcedures ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-12 rounded-lg bg-muted animate-pulse" />
                  ))}
                </div>
              ) : (
                <ProcedureChecklist
                  items={Array.isArray(procedures) ? (procedures as Parameters<typeof ProcedureChecklist>[0]["items"]) : []}
                  readOnly={isTerminal}
                  isPending={isPatchingProcedure}
                  onToggle={(itemId, checked) =>
                    patchProcedureItem(itemId, { isChecked: checked })
                  }
                  onSetResult={(itemId, result) =>
                    patchProcedureItem(itemId, { result: result as InspectionResult })
                  }
                  onSetNotes={(itemId, notes) =>
                    patchProcedureItem(itemId, { notes })
                  }
                />
              )}
            </CardContent>
          </Card>

          {/* Attachments and Sub-Work Orders powered by Real APIs */}
          <WorkOrderAttachmentsSection
            workOrderId={wo.id}
            readOnly={isTerminal}
          />

          <SubWorkOrdersSection
            parentWorkOrderId={wo.id}
            readOnly={isTerminal}
          />

          {/* Sign work order dialog */}
          <SignWorkOrderDialog
            open={signOpen}
            onOpenChange={setSignOpen}
            onSign={(dto) => {
              signWorkOrder(dto);
              setSignOpen(false);
            }}
            isSigning={isSigning}
          />
        </div>

        {/* Right column — details sidebar */}
        <div className="space-y-6">
          {/* Core info card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={Wrench} label="Work type">
                <span className="capitalize">{wo.workType}</span>
              </InfoRow>

              <InfoRow icon={CalendarDays} label="Due date">
                {wo.dueDate ? (
                  formatDetailDate(wo.dueDate, wo.status)
                ) : (
                  <span className="text-muted-foreground">Not set</span>
                )}
              </InfoRow>

              <InfoRow icon={CalendarDays} label="Start date">
                {wo.startDate ? (
                  formatDetailDate(wo.startDate)
                ) : (
                  <span className="text-muted-foreground">Not set</span>
                )}
              </InfoRow>

              {wo.startedAt && (
                <InfoRow icon={Clock} label="Started at">
                  {formatDetailDate(wo.startedAt)}
                </InfoRow>
              )}

              {wo.completedAt && (
                <InfoRow icon={Clock} label="Completed at">
                  {formatDetailDate(wo.completedAt)}
                </InfoRow>
              )}

              {formatEstimatedDuration(wo.estimatedHours, wo.estimatedMinutes) && (
                <InfoRow icon={Clock} label="Estimated duration">
                  <span className="font-mono tabular-nums">
                    {formatEstimatedDuration(wo.estimatedHours, wo.estimatedMinutes)}
                  </span>
                </InfoRow>
              )}

              <Separator className="my-2" />

              <InfoRow icon={MapPin} label="Location">
                {wo.location?.name ?? (
                  <span className="text-muted-foreground">Unassigned</span>
                )}
              </InfoRow>

              <InfoRow icon={Tag} label="Category">
                {wo.category ? (
                  <span className="flex items-center gap-1.5">
                    {wo.category.color && (
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: wo.category.color }}
                      />
                    )}
                    {wo.category.name}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Uncategorized</span>
                )}
              </InfoRow>

              <InfoRow icon={Package} label="Assets">
                {Array.isArray(wo.assets) && wo.assets.length > 0 ? (
                  <div className="space-y-1">
                    {wo.assets.map((a) => (
                      <div
                        key={a.assetId}
                        className="text-sm flex items-center gap-1.5"
                      >
                        {a.asset?.name ?? "Unknown asset"}
                        {a.asset?.assetTag && (
                          <span className="font-mono tabular-nums text-xs text-muted-foreground">
                            ({a.asset.assetTag})
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">None</span>
                )}
              </InfoRow>
            </CardContent>
          </Card>

          {/* People card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">People</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={User} label="Created by">
                {wo.creator
                  ? `${wo.creator.firstName} ${wo.creator.lastName}`
                  : "Unknown"}
              </InfoRow>

              <InfoRow icon={User} label="Assignees">
                {Array.isArray(wo.assignees) && wo.assignees.length > 0 ? (
                  <div className="space-y-1">
                    {wo.assignees.map((a) => (
                      <div key={a.userId} className="text-sm">
                        {a.user
                          ? `${a.user.firstName} ${a.user.lastName}`
                          : a.userId}
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground">Unassigned</span>
                )}
              </InfoRow>
            </CardContent>
          </Card>

          {/* Timestamps card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">
                Timestamps
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={Clock} label="Created">
                {formatDetailDate(wo.createdAt)}
              </InfoRow>
              <InfoRow icon={Clock} label="Updated">
                {formatDetailDate(wo.updatedAt)}
              </InfoRow>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Work Order Dialog */}
      <WorkOrderEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        workOrder={wo}
      />

      {/* Complete Work Order Dialog with Automatic Parts Deduction */}
      <CompleteWorkOrderDialog
        open={completeDialogOpen}
        onOpenChange={setCompleteDialogOpen}
        workOrder={wo}
        onComplete={async ({ notes, parts }) => {
          await changeStatus("complete", undefined, notes, parts);
        }}
        isCompleting={isChangingStatus}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete Work Order"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {wo.woNumber ? `${wo.woNumber} - ` : ""}
              {wo.title}
            </strong>
            ? This action will archive this work order.
          </span>
        }
        confirmText="Delete work order"
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
      />
    </PageShell>
  );
}
