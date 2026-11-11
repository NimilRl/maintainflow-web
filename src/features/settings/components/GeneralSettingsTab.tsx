/**
 * @file GeneralSettingsTab.tsx
 * @description Organization profile, regional preferences, and quick data export hub.
 * Integrates with the live Company API to read and update tenant branding and locale.
 */
"use client";

import React, { useEffect, useState } from "react";
import { Building2, Download, Save, Globe, Clock, DollarSign, Calendar, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCompany } from "@/features/company/hooks/useCompany";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import { useSiteStore, type Site } from "@/stores/siteStore";
import { unwrapArray } from "@/lib/api/unwrap";
import { cn } from "@/lib/utils";
import { CreateFacilityDialog } from "@/features/sites";
import { ExportDialog } from "./ExportDialog";
import { ExportJobHistoryTable } from "./ExportJobHistoryTable";
import type { ExportDataset } from "../hooks/useDataExports";

const generalSettingsSchema = z.object({
  name: z.string().min(1, "Organization name is required").max(255),
  logoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  brandColor: z
    .string()
    .max(20)
    .regex(/^#[0-9A-Fa-f]{3,8}$/, "Must be a CSS hex color (e.g. #00B074)")
    .optional()
    .or(z.literal("")),
  defaultTimezone: z.string().max(50).optional(),
  defaultLocale: z.string().max(10).optional(),
});

type GeneralSettingsFormValues = z.infer<typeof generalSettingsSchema>;

const EXPORT_DATASETS: {
  id: ExportDataset;
  label: string;
  description: string;
}[] = [
  {
    id: "work-orders",
    label: "Work Orders",
    description: "Tasks, priorities, technicians, dates, and cost ledgers",
  },
  {
    id: "assets",
    label: "Assets & Equipment",
    description: "Equipment tags, models, serial numbers, and hierarchy",
  },
  {
    id: "locations",
    label: "Locations & Buildings",
    description: "Facility hierarchy, buildings, rooms, and addresses",
  },
  {
    id: "parts",
    label: "Parts & Inventory",
    description: "SKUs, unit costs, stock on hand, and storage locations",
  },
  {
    id: "vendors",
    label: "Vendors & Suppliers",
    description: "Contractors, suppliers, contact details, and emails",
  },
  {
    id: "meters",
    label: "Meters & Gauges",
    description: "Meter units, frequencies, and latest sensor readings",
  },
];

const TIMEZONES = [
  { value: "America/New_York", label: "America/New_York (EST, UTC-5)" },
  { value: "America/Chicago", label: "America/Chicago (CST, UTC-6)" },
  { value: "America/Denver", label: "America/Denver (MST, UTC-7)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PST, UTC-8)" },
  { value: "America/Toronto", label: "America/Toronto (EST, UTC-5)" },
  { value: "Europe/London", label: "Europe/London (GMT, UTC+0)" },
  { value: "Europe/Paris", label: "Europe/Paris (CET, UTC+1)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST, UTC+4)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT, UTC+8)" },
];

export function GeneralSettingsTab() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });
  const { profile, isLoading, updateProfile, isUpdating } = useCompany();
  const { sites, activeSiteId, setActiveSiteId } = useSiteStore();
  const safeSites = unwrapArray<Site>(sites);
  const [createFacilityOpen, setCreateFacilityOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<GeneralSettingsFormValues>({
    resolver: zodResolver(generalSettingsSchema),
    defaultValues: {
      name: "",
      logoUrl: "",
      brandColor: "",
      defaultTimezone: "America/New_York",
      defaultLocale: "en",
    },
  });

  const currentBrandColor = watch("brandColor");

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name ?? "",
        logoUrl: profile.logoUrl ?? "",
        brandColor: profile.brandColor ?? "",
        defaultTimezone: profile.defaultTimezone ?? "America/New_York",
        defaultLocale: profile.defaultLocale ?? "en",
      });
    }
  }, [profile, reset]);

  async function onSubmit(values: GeneralSettingsFormValues) {
    try {
      await updateProfile({
        name: values.name.trim(),
        logoUrl: values.logoUrl?.trim() || undefined,
        brandColor: values.brandColor?.trim() || undefined,
        defaultTimezone: values.defaultTimezone || undefined,
        defaultLocale: values.defaultLocale || undefined,
      });
    } catch {
      // Error handled in hook
    }
  }

  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<(typeof EXPORT_DATASETS)[0] | null>(null);

  function handleOpenExport(item: (typeof EXPORT_DATASETS)[0]) {
    setSelectedDataset(item);
    setExportDialogOpen(true);
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Organization Identity Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-foreground">
                  {profile?.name || "Organization Profile"}
                </h3>
                <Badge variant="outline" className="text-[10px] font-semibold tracking-wide border-primary/40 text-primary bg-primary/5">
                  PREMIUM PLAN
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                MaintainFlow SaaS &bull; Organization ID: <span className="font-mono text-foreground font-medium">{profile?.id ?? "tenant-default"}</span>
              </p>
            </div>
          </div>

          {canManage && (
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit(onSubmit)}
              disabled={isUpdating || !isDirty}
              className="gap-1.5 rounded-full px-4 h-9 self-start sm:self-auto"
            >
              <Save className="w-3.5 h-3.5" />
              {isUpdating ? "Saving…" : "Save changes"}
            </Button>
          )}
        </div>

        {/* Profile Inputs */}
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Organization Name <span className="text-destructive">*</span>
            </label>
            <Input
              {...register("name")}
              placeholder="e.g. Acme Industrial Corp"
              disabled={!canManage || isUpdating}
              className="h-9 text-xs"
            />
            {errors.name && (
              <p className="text-[11px] text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Logo URL</label>
            <Input
              {...register("logoUrl")}
              placeholder="https://example.com/logo.png"
              disabled={!canManage || isUpdating}
              className="h-9 text-xs"
            />
            {errors.logoUrl && (
              <p className="text-[11px] text-destructive">{errors.logoUrl.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Brand Accent Color
            </label>
            <div className="flex items-center gap-2">
              <span
                className="w-8 h-8 rounded-lg border border-border shrink-0 shadow-xs"
                style={{ backgroundColor: currentBrandColor || "var(--primary)" }}
              />
              <Input
                {...register("brandColor")}
                placeholder="#00B074"
                disabled={!canManage || isUpdating}
                className="h-9 text-xs font-mono"
              />
            </div>
            {errors.brandColor && (
              <p className="text-[11px] text-destructive">{errors.brandColor.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Default Timezone
            </label>
            <Select
              value={watch("defaultTimezone") || "America/New_York"}
              onValueChange={(val) => setValue("defaultTimezone", val ?? "America/New_York", { shouldDirty: true })}
              disabled={!canManage || isUpdating}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz.value} value={tz.value} className="text-xs">
                    {tz.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </form>
      </div>

      {/* Regional & System Defaults */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">System Defaults &amp; Localization</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Global formats applied to work orders, meters, and maintenance schedules.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-muted/20">
            <Globe className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground block">Language</span>
              <span className="text-xs font-semibold text-foreground block truncate">English (Default)</span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-muted/20">
            <DollarSign className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground block">Currency</span>
              <span className="text-xs font-semibold text-foreground block truncate">CAD (Canadian Dollar)</span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-muted/20">
            <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground block">Date Format</span>
              <span className="text-xs font-semibold text-foreground block truncate">MM/DD/YYYY &bull; 12h</span>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-border/70 bg-muted/20">
            <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground block">First Day of Week</span>
              <span className="text-xs font-semibold text-foreground block truncate">Monday</span>
            </div>
          </div>
        </div>
      </div>

      {/* Operating Facilities (Sites) */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Operating Facilities (Sites)</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Physical operating sites where your assets, locations, and work orders reside.
            </p>
          </div>
          {canManage && (
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateFacilityOpen(true)}
              className="gap-1.5 text-xs shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Facility
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
          {safeSites.length === 0 ? (
            <div className="p-4 rounded-xl border border-border/60 bg-muted/20 text-xs text-muted-foreground col-span-full">
              Main Facility (Default)
            </div>
          ) : (
            safeSites.map((site) => (
              <div
                key={site.id}
                className={cn(
                  "p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2",
                  site.id === activeSiteId
                    ? "bg-primary/5 border-primary/40 ring-1 ring-primary/20 shadow-xs"
                    : "bg-muted/20 border-border/70 hover:bg-muted/40"
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-xs font-semibold text-foreground truncate block">
                      {site.name}
                    </span>
                    {site.id === activeSiteId && (
                      <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30 shrink-0">
                        Active
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Globe className="w-3 h-3 shrink-0" />
                    <span className="truncate">{site.timezone || "America/Detroit"}</span>
                  </div>
                </div>

                {site.id !== activeSiteId && (
                  <button
                    type="button"
                    onClick={() => setActiveSiteId(site.id)}
                    className="text-[11px] text-primary hover:underline text-left cursor-pointer font-medium"
                  >
                    Switch to this facility &rarr;
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <CreateFacilityDialog
        open={createFacilityOpen}
        onOpenChange={setCreateFacilityOpen}
      />

      {/* Quick Data Export Center */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Data Export Center</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Download complete CSV dumps of your maintenance records for audits, compliance, and backups.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
          {EXPORT_DATASETS.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted/40 transition-colors"
            >
              <div className="min-w-0 pr-2">
                <span className="text-xs font-semibold text-foreground block truncate">{item.label}</span>
                <span className="text-[11px] text-muted-foreground block truncate">{item.description}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs shrink-0 cursor-pointer"
                onClick={() => handleOpenExport(item)}
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </Button>
            </div>
          ))}
        </div>

        {/* Background Export Job History */}
        <ExportJobHistoryTable />
      </div>

      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        dataset={selectedDataset}
      />
    </div>
  );
}

export default GeneralSettingsTab;
