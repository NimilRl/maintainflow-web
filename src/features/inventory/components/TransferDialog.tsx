"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { TransferInventoryDto } from "@/lib/api/generated/model";

const schema = z.object({
  partId: z.string().min(1, "Part is required"),
  fromLocationId: z.string().min(1, "Source location is required"),
  toLocationId: z.string().min(1, "Destination location is required"),
  quantity: z
    .string()
    .min(1, "Quantity is required")
    .refine((v) => parseFloat(v) > 0, "Quantity must be greater than 0"),
  notes: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  parts: { id: string; name: string }[];
  locations: { id: string; name: string }[];
  onSubmit: (dto: TransferInventoryDto) => Promise<void>;
  isSubmitting: boolean;
}

export function TransferDialog({ open, onOpenChange, parts, locations, onSubmit, isSubmitting }: TransferDialogProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { partId: "", fromLocationId: "", toLocationId: "", quantity: "", notes: "" },
  });

  async function handleTransfer(values: FormValues) {
    await onSubmit({
      partId: values.partId,
      fromLocationId: values.fromLocationId,
      toLocationId: values.toLocationId,
      quantity: parseFloat(values.quantity),
      notes: values.notes || undefined,
    });
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer inventory</DialogTitle>
          <DialogDescription>Move stock between locations.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleTransfer)} className="space-y-4 pt-1">
          {/* Part select */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Part <span className="text-danger">*</span></label>
            <select
              {...register("partId")}
              disabled={isSubmitting}
              className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select a part…</option>
              {parts.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {errors.partId && <p className="text-xs text-danger">{errors.partId.message}</p>}
          </div>

          {/* From / To locations */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">From location <span className="text-danger">*</span></label>
              <select
                {...register("fromLocationId")}
                disabled={isSubmitting}
                className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select…</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
              {errors.fromLocationId && <p className="text-xs text-danger">{errors.fromLocationId.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">To location <span className="text-danger">*</span></label>
              <select
                {...register("toLocationId")}
                disabled={isSubmitting}
                className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select…</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
              {errors.toLocationId && <p className="text-xs text-danger">{errors.toLocationId.message}</p>}
            </div>
          </div>

          {/* Quantity */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Quantity <span className="text-danger">*</span></label>
            <Input
              {...register("quantity")}
              type="number"
              min={0.01}
              step="any"
              placeholder="e.g. 10"
              className="h-9 text-sm"
              disabled={isSubmitting}
            />
            {errors.quantity && <p className="text-xs text-danger">{errors.quantity.message}</p>}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Notes</label>
            <Textarea
              {...register("notes")}
              placeholder="Reason for transfer…"
              className="text-sm min-h-[60px] resize-none"
              disabled={isSubmitting}
              maxLength={1000}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              {isSubmitting ? "Transferring…" : "Transfer"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default TransferDialog;
