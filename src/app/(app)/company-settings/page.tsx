/**
 * @file page.tsx
 * @description Company Settings page: Organization name, branding, logo, and locale defaults.
 */
"use client";

import React, { Suspense, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Save, Undo2, Lock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageShell, PageHeader } from "@/components/shared";
import { ErrorState } from "@/components/states/ErrorState";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import {
  useCompany,
  CompanyOverviewCard,
  GeneralInfoCard,
  BrandingCard,
  LocaleDefaultsCard,
  SecurityPolicyCard,
  companySchema,
  type CompanyFormValues,
} from "@/features/company";

function CompanySettingsContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const { profile, isLoading, isError, error, refetch, updateProfile, isUpdating } = useCompany();

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: "",
      logoUrl: "",
      brandColor: "#2563EB",
      defaultTimezone: "UTC",
      defaultLocale: "en-US",
    },
  });

  const {
    handleSubmit,
    reset,
    formState: { isDirty },
  } = form;

  // Sync profile into form when loaded
  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name ?? "",
        logoUrl: profile.logoUrl ?? "",
        brandColor: profile.brandColor ?? "#2563EB",
        defaultTimezone: profile.defaultTimezone ?? "UTC",
        defaultLocale: profile.defaultLocale ?? "en-US",
      });
    }
  }, [profile, reset]);

  // Keyboard shortcut: Ctrl/Cmd + S
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (canManage && isDirty && !isUpdating) {
          handleSubmit(handleSave)();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canManage, isDirty, isUpdating, handleSubmit]);

  const handleDiscard = () => {
    if (profile) {
      reset({
        name: profile.name ?? "",
        logoUrl: profile.logoUrl ?? "",
        brandColor: profile.brandColor ?? "#2563EB",
        defaultTimezone: profile.defaultTimezone ?? "UTC",
        defaultLocale: profile.defaultLocale ?? "en-US",
      });
    }
  };

  const handleSave = async (values: CompanyFormValues) => {
    try {
      await updateProfile({
        name: values.name.trim(),
        logoUrl: values.logoUrl?.trim() || undefined,
        brandColor: values.brandColor?.trim() || undefined,
        defaultTimezone: values.defaultTimezone.trim(),
        defaultLocale: values.defaultLocale.trim(),
      });
      reset(values);
    } catch {
      // Handled by useCompany toast / handleApiError
    }
  };

  if (isLoading) {
    return (
      <PageShell className="space-y-4">
        <div className="flex items-center justify-between pb-2">
          <Skeleton className="h-8 w-60" />
          <Skeleton className="h-9 w-28" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </PageShell>
    );
  }

  if (isError) {
    return (
      <PageShell>
        <ErrorState
          title="Failed to load company profile"
          message={(error as unknown as Error)?.message ?? "An unexpected error occurred while fetching company data"}
          onRetry={() => refetch()}
        />
      </PageShell>
    );
  }

  return (
    <PageShell className="space-y-5 pb-12">
      {/* Top Header */}
      <PageHeader
        title="Company"
        subtitle="Organisation name, branding, and locale defaults."
        primaryAction={
          canManage
            ? {
                label: isUpdating ? "Saving changes…" : "Save changes",
                onClick: handleSubmit(handleSave),
                disabled: isUpdating || !isDirty,
                icon: Save,
              }
            : undefined
        }
      />

      {/* Read-Only Banner for non-administrative roles */}
      {!canManage && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <Lock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">Viewing Company Settings (Read-Only)</p>
            <p className="text-muted-foreground">
              Only workspace Owners and Admins have permission to modify organization branding, identifiers, and regional defaults.
            </p>
          </div>
        </div>
      )}

      {/* Floating Unsaved Changes Sticky Notification */}
      {canManage && isDirty && (
        <div className="sticky top-14 z-30 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-primary/30 bg-primary/10 backdrop-blur-md shadow-md text-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 text-foreground font-medium">
            <AlertCircle className="w-4 h-4 text-primary shrink-0" />
            <span>You have unsaved changes to organization configuration</span>
            <span className="hidden sm:inline text-muted-foreground">(Press Ctrl+S to save)</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDiscard}
              disabled={isUpdating}
              className="h-7 text-xs gap-1 border-border/80 hover:bg-card cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Discard</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit(handleSave)}
              disabled={isUpdating}
              className="h-7 text-xs gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isUpdating ? "Saving…" : "Save changes"}</span>
            </Button>
          </div>
        </div>
      )}

      {/* Hero Overview */}
      <CompanyOverviewCard profile={profile} />

      {/* Form Cards */}
      <form onSubmit={handleSubmit(handleSave)} className="space-y-5">
        {/* Section 1: General Info */}
        <GeneralInfoCard form={form} profile={profile} disabled={!canManage || isUpdating} />

        {/* Section 2: Branding & Identity */}
        <BrandingCard form={form} disabled={!canManage || isUpdating} />

        {/* Section 3: Locale & Regional Defaults */}
        <LocaleDefaultsCard form={form} disabled={!canManage || isUpdating} />

        {/* Section 4: Security & Access Policy Overview */}
        <SecurityPolicyCard profile={profile} />

        {/* Bottom Save Action for convenience */}
        {canManage && (
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDiscard}
              disabled={!isDirty || isUpdating}
              className="cursor-pointer"
            >
              Discard changes
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || isUpdating}
              className="gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isUpdating ? "Saving changes…" : "Save changes"}</span>
            </Button>
          </div>
        )}
      </form>
    </PageShell>
  );
}

export default function CompanySettingsPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-4">
          <Skeleton className="h-8 w-60" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </PageShell>
      }
    >
      <CompanySettingsContent />
    </Suspense>
  );
}
