"use client";

import React, { Suspense, useState } from "react";
import { Gauge, Plus, Activity } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { FormSelect } from "@/components/shared/FormSelect";
import { ErrorState } from "@/components/states/ErrorState";
import { EmptyState } from "@/components/states/EmptyState";
import { useMeters } from "@/features/meters/hooks/useMeters";
import { useSiteStore } from "@/stores/siteStore";
import { useAuthStore } from "@/stores/authStore";
import { canManageWorkOrders } from "@/lib/permissions";
import { MeterType } from "@/lib/api/generated/model";
import type { CreateMeterDto } from "@/lib/api/generated/model";

/* ─── Schemas ─────────────────────────────────────────────── */

const createSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  unitOfMeasure: z.string().min(1, "Unit is required").max(50),
  type: z.enum(["MANUAL", "AUTOMATED"]),
  frequency: z.string().max(100).optional(),
  isCumulative: z.boolean().optional(),
});

const readingSchema = z.object({
  value: z
    .string()
    .min(1, "Value is required")
    .refine((v) => !isNaN(parseFloat(v)), "Must be a valid number"),
});

type CreateValues = z.infer<typeof createSchema>;
type ReadingValues = z.infer<typeof readingSchema>;

/* ─── Skeletons ───────────────────────────────────────────── */

function MetersSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
    </div>
  );
}

/* ─── Create meter dialog ─────────────────────────────────── */

interface CreateMeterDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  siteId: string;
  onSubmit: (dto: CreateMeterDto) => Promise<void>;
  isSubmitting: boolean;
}

function CreateMeterDialog({ open, onOpenChange, siteId, onSubmit, isSubmitting }: CreateMeterDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: "", unitOfMeasure: "", type: "MANUAL", isCumulative: false },
  });

  const typeVal = watch("type");

  async function handleCreate(values: CreateValues) {
    await onSubmit({
      name: values.name,
      unitOfMeasure: values.unitOfMeasure,
      type: values.type as typeof MeterType[keyof typeof MeterType],
      siteId,
      frequency: values.frequency || undefined,
      isCumulative: values.isCumulative,
    });
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New meter</DialogTitle>
          <DialogDescription>Create a meter to track equipment readings.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleCreate)} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Name <span className="text-danger">*</span></label>
            <Input {...register("name")} placeholder="e.g. Compressor Hours" disabled={isSubmitting} />
            {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Unit <span className="text-danger">*</span></label>
              <Input {...register("unitOfMeasure")} placeholder="e.g. hours, PSI" disabled={isSubmitting} maxLength={50} />
              {errors.unitOfMeasure && <p className="text-xs text-danger">{errors.unitOfMeasure.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Type</label>
              <FormSelect
                value={typeVal}
                onValueChange={(v) => setValue("type", v as "MANUAL" | "AUTOMATED")}
                options={[
                  { value: "MANUAL", label: "Manual" },
                  { value: "AUTOMATED", label: "Automated" },
                ]}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Frequency</label>
            <Input {...register("frequency")} placeholder="e.g. daily, weekly" disabled={isSubmitting} maxLength={100} />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isCumulative"
              {...register("isCumulative")}
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border"
            />
            <label htmlFor="isCumulative" className="text-xs">
              Cumulative (readings cannot decrease)
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create meter"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Submit reading dialog ────────────────────────────────── */

interface SubmitReadingDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  meterName: string;
  unit: string;
  onSubmit: (value: number) => Promise<void>;
  isSubmitting: boolean;
}

function SubmitReadingDialog({ open, onOpenChange, meterName, unit, onSubmit, isSubmitting }: SubmitReadingDialogProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ReadingValues>({
    resolver: zodResolver(readingSchema),
  });

  async function handleReading(values: ReadingValues) {
    await onSubmit(parseFloat(values.value));
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Submit reading</DialogTitle>
          <DialogDescription>{meterName}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleReading)} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">
              Value <span className="text-muted-foreground ml-1 font-normal">({unit})</span>
            </label>
            <Input
              {...register("value")}
              type="number"
              step="any"
              placeholder="0.0"
              className="text-lg h-11 font-mono tabular-nums"
              autoFocus
              disabled={isSubmitting}
            />
            {errors.value && <p className="text-xs text-danger">{errors.value.message}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
              <Activity className="h-3.5 w-3.5" />
              {isSubmitting ? "Submitting…" : "Submit"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function MetersContent() {
  const { activeSiteId } = useSiteStore();
  const user = useAuthStore((s) => s.user);
  // Creating meters is a management action; viewers and operators still see readings and can submit them.
  const canManage = canManageWorkOrders({
    role: user?.role ?? ("viewer" as never),
    accountType: user?.accountType,
  });
  const { meters, isLoading, isError, error, refetch, createMeter, isCreating, submitReading, isSubmittingReading } =
    useMeters();

  const [createOpen, setCreateOpen] = useState(false);
  const [readingTarget, setReadingTarget] = useState<{ id: string; name: string; unit: string } | null>(null);

  async function handleCreate(dto: CreateMeterDto) {
    await createMeter(dto);
    setCreateOpen(false);
  }

  async function handleReading(value: number) {
    if (!readingTarget) return;
    await submitReading(readingTarget.id, { value, source: "MANUAL" as never });
    setReadingTarget(null);
  }

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Meters</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track equipment readings, hours, and sensor data.
          </p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New meter
          </Button>
        )}
      </div>

      {/* States */}
      {isError ? (
        <ErrorState
          title="Failed to load meters"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <MetersSkeleton />
      ) : meters.length === 0 ? (
        <EmptyState
          icon={Gauge}
          title="No meters yet"
          description={
            canManage
              ? "Create a meter to start tracking equipment readings and condition data."
              : "No meters have been created yet."
          }
          actionLabel={canManage ? "New meter" : undefined}
          onAction={canManage ? () => setCreateOpen(true) : undefined}
        />
      ) : (
        <div className="space-y-2">
          {meters.map((meter) => {
            const m = meter as { id: string; name: string; unitOfMeasure: string; type: string; frequency?: string; isCumulative?: boolean };
            return (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 gap-3"
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold truncate">{m.name}</p>
                    <Badge variant="outline" className="text-[10px] h-4 font-mono px-1.5">
                      {m.unitOfMeasure}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px] h-4 capitalize px-1.5">
                      {m.type?.toLowerCase()}
                    </Badge>
                    {m.isCumulative && (
                      <Badge variant="outline" className="text-[10px] h-4 px-1.5">cumulative</Badge>
                    )}
                  </div>
                  {m.frequency && (
                    <p className="text-xs text-muted-foreground">Every {m.frequency}</p>
                  )}
                </div>
                {m.type !== "AUTOMATED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 shrink-0 h-8 text-xs"
                    onClick={() => setReadingTarget({ id: m.id, name: m.name, unit: m.unitOfMeasure })}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    Submit reading
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create dialog */}
      <CreateMeterDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        siteId={activeSiteId ?? ""}
        onSubmit={handleCreate}
        isSubmitting={isCreating}
      />

      {/* Submit reading dialog */}
      <SubmitReadingDialog
        open={!!readingTarget}
        onOpenChange={(v) => !v && setReadingTarget(null)}
        meterName={readingTarget?.name ?? ""}
        unit={readingTarget?.unit ?? ""}
        onSubmit={handleReading}
        isSubmitting={isSubmittingReading}
      />
    </div>
  );
}

export default function MetersPage() {
  return (
    <Suspense fallback={<div className="space-y-2 max-w-4xl mx-auto"><Skeleton className="h-8 w-48" /><MetersSkeleton /></div>}>
      <MetersContent />
    </Suspense>
  );
}
