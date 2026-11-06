"use client";

import React, { Suspense, useState, useMemo } from "react";
import { Gauge, Plus, Zap, Boxes, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PageShell, PageHeader, EmptyState } from "@/components/shared";
import { ErrorState } from "@/components/states/ErrorState";
import { useMeters } from "@/features/meters/hooks/useMeters";
import { useSiteStore } from "@/stores/siteStore";
import type { Meter } from "@/features/meters/types";
import type { CreateMeterDto, UpdateMeterDto } from "@/lib/api/generated/model";
import {
  MeterCard,
  CreateMeterDialog,
  EditMeterDialog,
  LinkEquipmentDialog,
  SubmitReadingDialog,
  DeleteMeterDialog,
} from "@/features/meters/components";

function MetersSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((n) => (
        <Skeleton key={n} className="h-32 w-full rounded-xl" />
      ))}
    </div>
  );
}

function MetersContent() {
  const { activeSiteId } = useSiteStore();
  const {
    meters,
    isLoading,
    isError,
    error,
    refetch,
    createMeter,
    isCreating,
    updateMeter,
    deleteMeter,
    submitReading,
    isSubmittingReading,
  } = useMeters();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTriggerOnly, setFilterTriggerOnly] = useState(false);

  // Dialog States
  const [createOpen, setCreateOpen] = useState(false);
  const [editingMeter, setEditingMeter] = useState<Meter | null>(null);
  const [readingMeter, setReadingMeter] = useState<Meter | null>(null);
  const [linkingMeter, setLinkingMeter] = useState<Meter | null>(null);
  const [deletingMeter, setDeletingMeter] = useState<Meter | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Filtered meters
  const filteredMeters = useMemo(() => {
    return meters.filter((m) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.unitOfMeasure.toLowerCase().includes(q) ||
        (m.asset?.name && m.asset.name.toLowerCase().includes(q)) ||
        (m.asset?.assetTag && m.asset.assetTag.toLowerCase().includes(q));

      const matchesTrigger = !filterTriggerOnly || Boolean(m.triggerEnabled);

      return matchesSearch && matchesTrigger;
    });
  }, [meters, searchQuery, filterTriggerOnly]);

  // Counts for summary
  const totalMeters = meters.length;
  const pmTriggerCount = meters.filter((m) => m.triggerEnabled).length;
  const boundEquipmentCount = meters.filter((m) => m.assetId || m.asset).length;

  const handleCreate = async (dto: CreateMeterDto) => {
    await createMeter(dto);
    setCreateOpen(false);
  };

  const handleUpdate = async (id: string, dto: UpdateMeterDto) => {
    setIsUpdating(true);
    try {
      await updateMeter(id, dto);
      setEditingMeter(null);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveEquipmentLink = async (meterId: string, assetId: string | null) => {
    setIsUpdating(true);
    try {
      await updateMeter(meterId, { assetId });
      setLinkingMeter(null);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      await deleteMeter(id);
      setDeletingMeter(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageShell>
      {/* Header */}
      <PageHeader
        title="Meters & Condition Monitoring"
        subtitle="Track equipment runtime hours, sensor readings, and configure condition-based PM triggers."
        primaryAction={{
          label: "New Meter",
          onClick: () => setCreateOpen(true),
        }}
      />

      {/* KPI Stats / Summary Row */}
      {totalMeters > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="rounded-xl border border-border bg-card p-3.5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Gauge className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{totalMeters}</p>
              <p className="text-xs text-muted-foreground">Active Meters</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{pmTriggerCount}</p>
              <p className="text-xs text-muted-foreground">Condition PM Triggers</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{boundEquipmentCount}</p>
              <p className="text-xs text-muted-foreground">Bound to Equipment</p>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter Bar */}
      {totalMeters > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search meters, equipment, or units..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setFilterTriggerOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                filterTriggerOnly
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300"
                  : "bg-card border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <span>PM Triggers Only ({pmTriggerCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* States & Meter Cards */}
      {isError ? (
        <ErrorState
          title="Failed to load meters"
          message={(error as unknown as Error)?.message ?? "An error occurred while fetching meters."}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <MetersSkeleton />
      ) : meters.length === 0 ? (
        <EmptyState
          icon={Gauge}
          title="No meters yet"
          description="Register meters to track equipment operating hours, sensor telemetry, and trigger automated condition-based maintenance."
          actionLabel="Create First Meter"
          onAction={() => setCreateOpen(true)}
        />
      ) : filteredMeters.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">No meters match your search</p>
          <p className="text-xs text-muted-foreground">
            Try adjusting your search query or removing the PM trigger filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMeters.map((meter) => (
            <MeterCard
              key={meter.id}
              meter={meter}
              onSubmitReading={(m) => setReadingMeter(m)}
              onEdit={(m) => setEditingMeter(m)}
              onDelete={(m) => setDeletingMeter(m)}
              onLinkEquipment={(m) => setLinkingMeter(m)}
              onUnlinkEquipment={(m) => handleSaveEquipmentLink(m.id, null)}
            />
          ))}
        </div>
      )}

      {/* Create Meter Dialog */}
      <CreateMeterDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        siteId={activeSiteId ?? ""}
        onSubmit={handleCreate}
        isSubmitting={isCreating}
      />

      {/* Edit Meter Dialog */}
      <EditMeterDialog
        open={Boolean(editingMeter)}
        onOpenChange={(open) => !open && setEditingMeter(null)}
        meter={editingMeter}
        onSubmit={handleUpdate}
        isSubmitting={isUpdating}
      />

      {/* Quick Link Equipment Dialog */}
      <LinkEquipmentDialog
        open={Boolean(linkingMeter)}
        onOpenChange={(open) => !open && setLinkingMeter(null)}
        meter={linkingMeter}
        onSave={handleSaveEquipmentLink}
        isSubmitting={isUpdating}
      />

      {/* Submit Reading Dialog */}
      <SubmitReadingDialog
        open={Boolean(readingMeter)}
        onOpenChange={(open) => !open && setReadingMeter(null)}
        meter={readingMeter}
        onSubmit={async (val) => {
          if (!readingMeter) return;
          return await submitReading(readingMeter.id, {
            value: val,
            source: "MANUAL",
          });
        }}
        isSubmitting={isSubmittingReading}
      />

      {/* Delete Meter Dialog */}
      <DeleteMeterDialog
        open={Boolean(deletingMeter)}
        onOpenChange={(open) => !open && setDeletingMeter(null)}
        meter={deletingMeter}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
      />
    </PageShell>
  );
}

export default function MetersPage() {
  return (
    <Suspense
      fallback={
        <PageShell>
          <Skeleton className="h-8 w-48 mb-4" />
          <MetersSkeleton />
        </PageShell>
      }
    >
      <MetersContent />
    </Suspense>
  );
}