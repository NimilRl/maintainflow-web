"use client";

import React, { Suspense, useState } from "react";
import { ShoppingCart, Plus, Send, Check, X, PackageCheck, Trash2 } from "lucide-react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { useProcurement } from "@/features/procurement/hooks/useProcurement";
import { useVendors } from "@/features/vendors/hooks/useVendors";
import { useParts } from "@/features/parts/hooks/useParts";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useAuthStore } from "@/stores/authStore";
import { canManageInventory } from "@/lib/permissions";
import type { CreatePurchaseOrderDto, ReceivePurchaseOrderDto } from "@/lib/api/generated/model";

/* ─── Schemas ─────────────────────────────────────────────── */

const itemSchema = z.object({
  partId: z.string().min(1, "Part required"),
  quantityOrdered: z
    .string()
    .min(1, "Qty required")
    .refine((v) => parseFloat(v) > 0, "Must be > 0"),
  unitCost: z
    .string()
    .min(1, "Cost required")
    .refine((v) => parseFloat(v) >= 0, "Must be ≥ 0"),
  notes: z.string().optional(),
});

const createSchema = z.object({
  vendorId: z.string().min(1, "Vendor required"),
  poNumber: z.string().optional(),
  notes: z.string().optional(),
  expectedDate: z.string().optional(),
  items: z.array(itemSchema).min(1, "At least one item required"),
});

const receiveSchema = z.object({
  locationId: z.string().min(1, "Location required"),
  notes: z.string().optional(),
});

type CreateValues = z.infer<typeof createSchema>;
type ReceiveValues = z.infer<typeof receiveSchema>;

/* ─── PO type ─────────────────────────────────────────────── */

type PurchaseOrder = {
  id?: string;
  poNumber?: string;
  status?: string;
  vendorId?: string;
  notes?: string | null;
  expectedDate?: string | null;
  createdAt?: string;
  items?: { id?: string; partId?: string; quantityOrdered?: number; unitCost?: number }[];
  vendor?: { id?: string; name?: string } | null;
};

/* ─── Status badge ────────────────────────────────────────── */

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  pending_approval: "bg-warning/10 text-warning border-warning/30",
  approved: "bg-info/10 text-info border-info/30",
  partially_received: "bg-primary/10 text-primary border-primary/30",
  received: "bg-success/10 text-success border-success/30",
  cancelled: "bg-danger/10 text-danger border-danger/30",
};

function StatusBadge({ status }: { status?: string }) {
  if (!status) return null;
  const label = status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border capitalize ${STATUS_COLORS[status] ?? ""}`}>
      {label}
    </span>
  );
}

/* ─── Create PO dialog ─────────────────────────────────────── */

interface CreatePODialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  vendors: { id: string; name: string }[];
  parts: { id: string; name: string }[];
  onSubmit: (dto: CreatePurchaseOrderDto) => Promise<void>;
  isSubmitting: boolean;
}

function CreatePODialog({ open, onOpenChange, vendors, parts, onSubmit, isSubmitting }: CreatePODialogProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { vendorId: "", poNumber: "", notes: "", expectedDate: "", items: [{ partId: "", quantityOrdered: "", unitCost: "", notes: "" }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const vendorVal = watch("vendorId");

  async function handleCreate(values: CreateValues) {
    await onSubmit({
      vendorId: values.vendorId,
      poNumber: values.poNumber || undefined,
      notes: values.notes || undefined,
      expectedDate: values.expectedDate || undefined,
      items: values.items.map((item) => ({
        partId: item.partId,
        quantityOrdered: parseFloat(item.quantityOrdered),
        unitCost: parseFloat(item.unitCost),
        notes: item.notes || undefined,
      })),
    });
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New purchase order</DialogTitle>
          <DialogDescription>Create a draft PO to order parts from a vendor.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleCreate)} className="space-y-4 pt-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Vendor <span className="text-danger">*</span></label>
              <FormSelect
                value={vendorVal}
                onValueChange={(v) => setValue("vendorId", v)}
                options={vendors.map((v) => ({ value: v.id, label: v.name }))}
                placeholder="Select vendor…"
                disabled={isSubmitting}
              />
              {errors.vendorId && <p className="text-xs text-danger">{errors.vendorId.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">PO number</label>
              <Input {...register("poNumber")} placeholder="Auto-generated if blank" disabled={isSubmitting} className="h-9 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Expected date</label>
              <Input {...register("expectedDate")} type="date" disabled={isSubmitting} className="h-9 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Notes</label>
              <Input {...register("notes")} placeholder="Order instructions…" disabled={isSubmitting} className="h-9 text-sm" />
            </div>
          </div>

          {/* Line items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold">Line items</label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 text-xs gap-1"
                onClick={() => append({ partId: "", quantityOrdered: "", unitCost: "", notes: "" })}
              >
                <Plus className="h-3 w-3" /> Add item
              </Button>
            </div>
            {errors.items?.root && <p className="text-xs text-danger">{errors.items.root.message}</p>}
            <div className="space-y-2">
              {fields.map((field, idx) => (
                <div key={field.id} className="grid grid-cols-[1fr_80px_80px_auto] gap-2 items-end">
                  <div>
                    {idx === 0 && <label className="text-[10px] text-muted-foreground">Part</label>}
                    <select
                      {...register(`items.${idx}.partId`)}
                      disabled={isSubmitting}
                      className="w-full h-8 rounded-md border border-border bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Select part…</option>
                      {parts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    {errors.items?.[idx]?.partId && <p className="text-[10px] text-danger">{errors.items[idx]?.partId?.message}</p>}
                  </div>
                  <div>
                    {idx === 0 && <label className="text-[10px] text-muted-foreground">Qty</label>}
                    <Input {...register(`items.${idx}.quantityOrdered`)} type="number" min={0.0001} step="any" placeholder="0" className="h-8 text-xs" disabled={isSubmitting} />
                    {errors.items?.[idx]?.quantityOrdered && <p className="text-[10px] text-danger">{errors.items[idx]?.quantityOrdered?.message}</p>}
                  </div>
                  <div>
                    {idx === 0 && <label className="text-[10px] text-muted-foreground">Unit cost</label>}
                    <Input {...register(`items.${idx}.unitCost`)} type="number" min={0} step="0.01" placeholder="0.00" className="h-8 text-xs" disabled={isSubmitting} />
                    {errors.items?.[idx]?.unitCost && <p className="text-[10px] text-danger">{errors.items[idx]?.unitCost?.message}</p>}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-danger hover:text-danger"
                    onClick={() => remove(idx)}
                    disabled={fields.length === 1 || isSubmitting}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create PO"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Receive dialog ──────────────────────────────────────── */

interface ReceivePODialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  po: PurchaseOrder | null;
  locations: { id: string; name: string }[];
  onSubmit: (id: string, dto: ReceivePurchaseOrderDto) => Promise<void>;
  isSubmitting: boolean;
}

function ReceivePODialog({ open, onOpenChange, po, locations, onSubmit, isSubmitting }: ReceivePODialogProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ReceiveValues>({
    resolver: zodResolver(receiveSchema),
    defaultValues: { locationId: "", notes: "" },
  });

  const locationVal = watch("locationId");

  async function handleReceive(values: ReceiveValues) {
    if (!po?.id) return;
    await onSubmit(po.id, {
      locationId: values.locationId,
      notes: values.notes || undefined,
      items: (po.items ?? []).map((item) => ({
        itemId: item.id ?? "",
        quantityReceived: item.quantityOrdered ?? 0,
      })),
    });
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Receive PO{po?.poNumber ? ` — ${po.poNumber}` : ""}</DialogTitle>
          <DialogDescription>Confirm receipt and stock the parts.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleReceive)} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Destination location <span className="text-danger">*</span></label>
            <FormSelect
              value={locationVal}
              onValueChange={(v) => setValue("locationId", v)}
              options={locations.map((l) => ({ value: l.id, label: l.name }))}
              placeholder="Select location…"
              disabled={isSubmitting}
            />
            {errors.locationId && <p className="text-xs text-danger">{errors.locationId.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Notes</label>
            <Textarea {...register("notes")} placeholder="Delivery or carrier notes…" className="min-h-[60px] resize-none text-sm" disabled={isSubmitting} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
              <PackageCheck className="h-3.5 w-3.5" />
              {isSubmitting ? "Receiving…" : "Receive"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Skeleton ─────────────────────────────────────────────── */

function POSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
    </div>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function PurchaseOrdersContent() {
  const { user } = useAuthStore();
  const canManage = canManageInventory({ role: user?.role ?? "viewer" as never });

  const {
    purchaseOrders,
    isLoading,
    isError,
    error,
    refetch,
    createPurchaseOrder,
    isCreating,
    submitPurchaseOrder,
    approvePurchaseOrder,
    cancelPurchaseOrder,
    receivePurchaseOrder,
    isReceiving,
  } = useProcurement();

  const { vendors } = useVendors();
  const { parts } = useParts();
  const { locations } = useLocations();

  const [createOpen, setCreateOpen] = useState(false);
  const [receiveTarget, setReceiveTarget] = useState<PurchaseOrder | null>(null);

  const poList = purchaseOrders as PurchaseOrder[];

  async function handleCreate(dto: CreatePurchaseOrderDto) {
    await createPurchaseOrder(dto);
    setCreateOpen(false);
  }

  async function handleReceive(id: string, dto: ReceivePurchaseOrderDto) {
    await receivePurchaseOrder(id, dto);
    setReceiveTarget(null);
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Purchase orders</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Manage procurement from vendors and track deliveries.</p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New PO
          </Button>
        )}
      </div>

      {isError ? (
        <ErrorState
          title="Failed to load purchase orders"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <POSkeleton />
      ) : poList.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No purchase orders"
          description="Create a PO to order parts from vendors and track deliveries."
          actionLabel={canManage ? "New PO" : undefined}
          onAction={canManage ? () => setCreateOpen(true) : undefined}
        />
      ) : (
        <div className="space-y-2">
          {poList.map((po) => (
            <div
              key={po.id}
              className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-border bg-card px-4 py-3"
            >
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold font-mono">{po.poNumber ?? po.id?.slice(0, 8)}</p>
                  <StatusBadge status={po.status} />
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  {po.vendor?.name && <span>{po.vendor.name}</span>}
                  {po.items && <span>{po.items.length} item{po.items.length !== 1 ? "s" : ""}</span>}
                  {po.expectedDate && <span>Due {format(new Date(po.expectedDate), "MMM d, yyyy")}</span>}
                  {po.createdAt && <span className="font-mono text-[10px]">{format(new Date(po.createdAt), "MMM d")}</span>}
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-1 flex-wrap">
                  {po.status === "draft" && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => submitPurchaseOrder(po.id!)}
                      >
                        <Send className="h-3 w-3" /> Submit
                      </Button>
                    </>
                  )}
                  {po.status === "pending_approval" && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1 text-success border-success/30 hover:bg-success/10"
                        onClick={() => approvePurchaseOrder(po.id!)}
                      >
                        <Check className="h-3 w-3" /> Approve
                      </Button>
                    </>
                  )}
                  {(po.status === "approved" || po.status === "partially_received") && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1 text-primary border-primary/30 hover:bg-primary/10"
                      onClick={() => setReceiveTarget(po)}
                    >
                      <PackageCheck className="h-3 w-3" /> Receive
                    </Button>
                  )}
                  {(po.status === "draft" || po.status === "pending_approval") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 text-danger hover:text-danger"
                      onClick={() => {
                        if (confirm(`Cancel PO "${po.poNumber ?? po.id}"?`)) cancelPurchaseOrder(po.id!);
                      }}
                    >
                      <X className="h-3 w-3" /> Cancel
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <CreatePODialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        vendors={vendors.map((v) => ({ id: (v as { id: string }).id, name: (v as { name: string }).name }))}
        parts={parts.map((p) => ({ id: p.id, name: p.name }))}
        onSubmit={handleCreate}
        isSubmitting={isCreating}
      />

      <ReceivePODialog
        open={!!receiveTarget}
        onOpenChange={(v) => !v && setReceiveTarget(null)}
        po={receiveTarget}
        locations={locations.map((l) => ({ id: l.id, name: l.name }))}
        onSubmit={handleReceive}
        isSubmitting={isReceiving}
      />
    </div>
  );
}

export default function PurchaseOrdersPage() {
  return (
    <Suspense fallback={<div className="space-y-2 max-w-5xl mx-auto"><Skeleton className="h-8 w-48" /><POSkeleton /></div>}>
      <PurchaseOrdersContent />
    </Suspense>
  );
}
