"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, CheckCircle2, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAssetDowntime } from "../hooks/useAssets";
import type { AssetsControllerLogDowntime201 } from "@/lib/api/generated/model";

const logSchema = z.object({
  reason: z.string().max(255).optional(),
  notes: z.string().optional(),
});

const endSchema = z.object({
  notes: z.string().optional(),
  downtimeCost: z.string().optional(),
});

type LogValues = z.infer<typeof logSchema>;
type EndValues = z.infer<typeof endSchema>;

interface AssetDowntimePanelProps {
  assetId: string;
}

export function AssetDowntimePanel({ assetId }: AssetDowntimePanelProps) {
  const { logDowntime, isLogging, endDowntime, isEnding } = useAssetDowntime(assetId);
  const [activeDowntime, setActiveDowntime] = useState<AssetsControllerLogDowntime201 | null>(null);

  const logForm = useForm<LogValues>({
    resolver: zodResolver(logSchema),
    defaultValues: { reason: "", notes: "" },
  });

  const endForm = useForm<EndValues>({
    resolver: zodResolver(endSchema),
    defaultValues: { notes: "", downtimeCost: "" },
  });

  async function handleLog(values: LogValues) {
    const result = await logDowntime({
      reason: values.reason || undefined,
      notes: values.notes || undefined,
      statusTo: "offline_unplanned" as never,
    });
    const data = (result as { data?: AssetsControllerLogDowntime201 })?.data ?? result as AssetsControllerLogDowntime201;
    if (data?.id) {
      setActiveDowntime(data);
      logForm.reset();
    }
  }

  async function handleEnd(values: EndValues) {
    if (!activeDowntime?.id) return;
    const cost = values.downtimeCost ? parseFloat(values.downtimeCost) : undefined;
    await endDowntime(activeDowntime.id, {
      notes: values.notes || undefined,
      downtimeCost: cost,
    });
    setActiveDowntime(null);
    endForm.reset();
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xs font-semibold text-muted-foreground">Downtime</h3>

      {activeDowntime ? (
        /* End active downtime */
        <div className="rounded-lg border border-warning/30 bg-warning/5 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-warning shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold">Downtime in progress</p>
              {activeDowntime.reason && (
                <p className="text-[11px] text-muted-foreground truncate">{activeDowntime.reason}</p>
              )}
            </div>
          </div>

          <form onSubmit={endForm.handleSubmit(handleEnd)} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Resolution notes</label>
              <Textarea
                {...endForm.register("notes")}
                placeholder="What resolved the issue?"
                className="text-xs min-h-[64px] resize-none"
              />
              {endForm.formState.errors.notes && (
                <p className="text-xs text-danger">{endForm.formState.errors.notes.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Downtime cost ($)</label>
              <Input
                {...endForm.register("downtimeCost")}
                type="number"
                min={0}
                step={0.01}
                placeholder="0.00"
                className="h-8 text-xs"
              />
              {endForm.formState.errors.downtimeCost && (
                <p className="text-xs text-danger">{endForm.formState.errors.downtimeCost.message}</p>
              )}
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="submit" size="sm" disabled={isEnding} className="gap-1.5 h-7 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isEnding ? "Ending…" : "End downtime"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground"
                onClick={() => setActiveDowntime(null)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      ) : (
        /* Log new downtime */
        <form onSubmit={logForm.handleSubmit(handleLog)} className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Reason</label>
            <Input
              {...logForm.register("reason")}
              placeholder="e.g. Bearing failure"
              className="h-8 text-xs"
              maxLength={255}
            />
            {logForm.formState.errors.reason && (
              <p className="text-xs text-danger">{logForm.formState.errors.reason.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Notes</label>
            <Textarea
              {...logForm.register("notes")}
              placeholder="Additional details…"
              className="text-xs min-h-[64px] resize-none"
            />
            {logForm.formState.errors.notes && (
              <p className="text-xs text-danger">{logForm.formState.errors.notes.message}</p>
            )}
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={isLogging}
            className="gap-1.5 h-7 text-xs border-warning/40 text-warning hover:bg-warning/10 hover:text-warning"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {isLogging ? "Logging…" : "Log downtime"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default AssetDowntimePanel;
