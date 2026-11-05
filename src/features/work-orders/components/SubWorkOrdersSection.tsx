/**
 * @file SubWorkOrdersSection.tsx
 * @description Real API-powered Sub-Work Orders component for Work Order Detail.
 * Features:
 *   - Fetches sub-work orders via GET /api/v1/work-orders/{id}/sub-work-orders
 *   - Creates sub-work orders via POST /api/v1/work-orders/{id}/sub-work-orders
 *   - Displays hierarchy, status, priority, estimated duration, and due date
 *   - Seamless navigation to sub-work order details
 * Replaces previous PlaceholderSection. Zero mock data.
 */
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Layers,
  Plus,
  ArrowRight,
  Calendar,
  Clock,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormSelect } from "@/components/shared/FormSelect";
import { DatePicker } from "@/components/shared/DatePicker";
import { WorkOrderStatusBadge } from "./WorkOrderStatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import {
  useWorkOrdersControllerListSubWorkOrders,
  useWorkOrdersControllerCreateSubWorkOrder,
  getWorkOrdersControllerListSubWorkOrdersQueryKey,
  getWorkOrdersControllerFindOneQueryKey,
  getWorkOrdersControllerFindAllQueryKey,
} from "@/lib/api/generated/work-orders/work-orders";
import type {
  CreateWorkOrderDto,
  WorkOrdersControllerListSubWorkOrders200Item,
} from "@/lib/api/generated/model";
import { unwrapArray } from "@/lib/api/unwrap";
import {
  formatEstimatedDuration,
  type Priority,
  type WorkOrderStatus,
} from "../types";

export interface SubWorkOrdersSectionProps {
  parentWorkOrderId: string;
  readOnly?: boolean;
}

const PRIORITY_OPTIONS = [
  { value: "none", label: "None" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const WORK_TYPE_OPTIONS = [
  { value: "corrective", label: "Corrective" },
  { value: "preventive", label: "Preventive" },
  { value: "inspection", label: "Inspection" },
  { value: "emergency", label: "Emergency" },
  { value: "other", label: "Other" },
];

export function SubWorkOrdersSection({
  parentWorkOrderId,
  readOnly = false,
}: SubWorkOrdersSectionProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // Sub-work order form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("none");
  const [workType, setWorkType] = useState<string>("corrective");
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [estHours, setEstHours] = useState<number | undefined>(undefined);
  const [estMinutes, setEstMinutes] = useState<number | undefined>(undefined);
  const [titleError, setTitleError] = useState("");

  const queryKey = getWorkOrdersControllerListSubWorkOrdersQueryKey(parentWorkOrderId);

  // ─── Query sub-work orders ─────────────────────────────────
  const subOrdersQuery = useWorkOrdersControllerListSubWorkOrders(
    parentWorkOrderId,
    {
      query: {
        enabled: Boolean(parentWorkOrderId),
      },
    }
  );

  const subWorkOrders = unwrapArray<WorkOrdersControllerListSubWorkOrders200Item>(
    subOrdersQuery.data
  );

  // ─── Create sub-work order mutation ─────────────────────────
  const createMutation = useWorkOrdersControllerCreateSubWorkOrder({
    mutation: {
      onSuccess: () => {
        toast.success("Sub-work order created successfully");
        queryClient.invalidateQueries({ queryKey });
        queryClient.invalidateQueries({
          queryKey: getWorkOrdersControllerFindOneQueryKey(parentWorkOrderId),
        });
        queryClient.invalidateQueries({
          queryKey: getWorkOrdersControllerFindAllQueryKey(),
        });
        resetForm();
        setCreateDialogOpen(false);
      },
      onError: (err: unknown) => {
        const msg =
          err instanceof Error ? err.message : "Failed to create sub-work order";
        toast.error(msg);
      },
    },
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPriority("none");
    setWorkType("corrective");
    setDueDate(null);
    setEstHours(undefined);
    setEstMinutes(undefined);
    setTitleError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError("Title is required");
      return;
    }
    setTitleError("");

    const payload: CreateWorkOrderDto = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority: priority as CreateWorkOrderDto["priority"],
      workType: workType as CreateWorkOrderDto["workType"],
      dueDate: dueDate || undefined,
      estimatedHours: typeof estHours === "number" && !isNaN(estHours) ? estHours : undefined,
      estimatedMinutes: typeof estMinutes === "number" && !isNaN(estMinutes) ? estMinutes : undefined,
    };

    try {
      await createMutation.mutateAsync({
        id: parentWorkOrderId,
        data: payload,
      });
    } catch {
      // Error handled by hook onError callback
    }
  };

  return (
    <Card className="border border-border shadow-xs">
      <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <span>Sub–Work Orders ({subWorkOrders.length})</span>
          </CardTitle>

          {!readOnly && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs font-medium cursor-pointer"
              onClick={() => {
                resetForm();
                setCreateDialogOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Sub–WO</span>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-3">
        {subOrdersQuery.isLoading ? (
          <div className="space-y-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-14 rounded-lg bg-muted/40 animate-pulse border border-border"
              />
            ))}
          </div>
        ) : subOrdersQuery.isError ? (
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Failed to load sub-work orders:{" "}
              {subOrdersQuery.error instanceof Error
                ? subOrdersQuery.error.message
                : "Server error"}
            </span>
          </div>
        ) : subWorkOrders.length > 0 ? (
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
            {subWorkOrders.map((sub) => {
              const formattedEst = formatEstimatedDuration(
                sub.estimatedHours,
                sub.estimatedMinutes
              );

              return (
                <div
                  key={sub.id}
                  className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-muted/30 transition-colors group cursor-pointer"
                  onClick={() => sub.id && router.push(`/work-orders/${sub.id}`)}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono tabular-nums text-muted-foreground font-semibold">
                        {sub.woNumber}
                      </span>
                      <WorkOrderStatusBadge
                        status={(sub.status as WorkOrderStatus) || "open"}
                      />
                      <PriorityBadge
                        priority={(sub.priority as Priority) || "none"}
                      />
                      {sub.workType && (
                        <span className="capitalize px-1.5 py-0.5 rounded bg-muted text-[10px] text-muted-foreground">
                          {sub.workType}
                        </span>
                      )}
                    </div>

                    <p className="font-medium text-foreground truncate max-w-sm sm:max-w-md">
                      {sub.title}
                    </p>

                    <div className="flex items-center gap-3 text-muted-foreground text-[11px] flex-wrap">
                      {formattedEst && (
                        <span className="flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3 h-3" />
                          {formattedEst}
                        </span>
                      )}
                      {sub.dueDate && (
                        <span className="flex items-center gap-1 font-mono tabular-nums">
                          <Calendar className="w-3 h-3" />
                          Due {format(new Date(sub.dueDate), "MMM d, yyyy")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 text-muted-foreground group-hover:text-primary transition-colors">
                    <span className="hidden sm:inline text-xs font-medium">View</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground space-y-2">
            <Layers className="w-6 h-6 mx-auto text-muted-foreground/40" />
            <div>
              <p className="font-medium text-foreground">No sub-work orders recorded</p>
              <p className="text-muted-foreground mt-0.5">
                Break complex jobs down into modular tasks assigned to specific technicians.
              </p>
            </div>
            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1.5 mt-1"
                onClick={() => {
                  resetForm();
                  setCreateDialogOpen(true);
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create sub-work order</span>
              </Button>
            )}
          </div>
        )}
      </CardContent>

      {/* ── Dialog: Create Sub-Work Order ─────────────────── */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Sub–Work Order</DialogTitle>
            <DialogDescription>
              Create a child work order linked directly to this parent assignment.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 py-1">
            <div className="space-y-1">
              <label htmlFor="sub-title" className="text-xs font-medium">
                Title <span className="text-destructive">*</span>
              </label>
              <Input
                id="sub-title"
                placeholder="e.g. Disassemble pump housing and inspect impeller"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (titleError) setTitleError("");
                }}
                className="h-8 text-xs"
                aria-invalid={!!titleError}
              />
              {titleError && (
                <p className="text-[11px] text-destructive font-medium">{titleError}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="sub-desc" className="text-xs font-medium">
                Description (optional)
              </label>
              <Textarea
                id="sub-desc"
                rows={2}
                placeholder="Specific instructions or technician notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormSelect
                id="sub-priority"
                label="Priority"
                value={priority}
                onValueChange={(val) => setPriority(val as Priority)}
                options={PRIORITY_OPTIONS}
              />
              <FormSelect
                id="sub-worktype"
                label="Work Type"
                value={workType}
                onValueChange={setWorkType}
                options={WORK_TYPE_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <DatePicker
                id="sub-duedate"
                label="Due Date"
                value={dueDate}
                onChange={setDueDate}
                clearable
              />

              <div className="space-y-1">
                <label className="text-xs font-medium block">
                  Est. Duration (hrs / mins)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    placeholder="0 hrs"
                    className="font-mono tabular-nums h-8 text-xs"
                    value={estHours ?? ""}
                    onChange={(e) => {
                      const v = e.target.value === "" ? undefined : parseInt(e.target.value, 10);
                      setEstHours(v);
                    }}
                  />
                  <Input
                    type="number"
                    min={0}
                    max={59}
                    step={1}
                    placeholder="0 mins"
                    className="font-mono tabular-nums h-8 text-xs"
                    value={estMinutes ?? ""}
                    onChange={(e) => {
                      const v = e.target.value === "" ? undefined : parseInt(e.target.value, 10);
                      setEstMinutes(v);
                    }}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={createMutation.isPending}
                className="gap-1.5"
              >
                {createMutation.isPending && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>{createMutation.isPending ? "Creating…" : "Create Sub–WO"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default SubWorkOrdersSection;

