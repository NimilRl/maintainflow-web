"use client";

import React, { Suspense, useEffect } from "react";
import { Building2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import { PageShell, PageHeader } from "@/components/shared";
import {
  useCompanyControllerGetProfile,
  useCompanyControllerUpdateProfile,
  getCompanyControllerGetProfileQueryKey,
} from "@/lib/api/generated/company/company";
import { useQueryClient } from "@tanstack/react-query";
import { handleApiError } from "@/lib/api/handleApiError";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import type { CompanyControllerGetProfile200 } from "@/lib/api/generated/model";

/* ─── Schema ──────────────────────────────────────────────── */

const companySchema = z.object({
  name: z.string().max(255).optional(),
  logoUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  brandColor: z
    .string()
    .max(20)
    .regex(/^#[0-9A-Fa-f]{3,8}$/, "Must be a CSS hex color (e.g. #FF5500)")
    .optional()
    .or(z.literal("")),
  defaultTimezone: z.string().max(50).optional(),
  defaultLocale: z.string().max(10).optional(),
});

type CompanyFormValues = z.infer<typeof companySchema>;

/* ─── Content ─────────────────────────────────────────────── */

function CompanySettingsContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });
  const queryClient = useQueryClient();

  const profileQuery = useCompanyControllerGetProfile();
  const updateMutation = useCompanyControllerUpdateProfile();

  const profile: CompanyControllerGetProfile200 | null = (() => {
    const raw = profileQuery.data as { data?: CompanyControllerGetProfile200; status?: number } | undefined;
    if (raw?.status === 200 && raw.data) return raw.data;
    return null;
  })();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: "",
      logoUrl: "",
      brandColor: "",
      defaultTimezone: "",
      defaultLocale: "",
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name ?? "",
        logoUrl: profile.logoUrl ?? "",
        brandColor: profile.brandColor ?? "",
        defaultTimezone: profile.defaultTimezone ?? "",
        defaultLocale: profile.defaultLocale ?? "",
      });
    }
  }, [profile, reset]);

  async function handleSave(values: CompanyFormValues) {
    try {
      await updateMutation.mutateAsync({
        data: {
          name: values.name || undefined,
          logoUrl: values.logoUrl || undefined,
          brandColor: values.brandColor || undefined,
          defaultTimezone: values.defaultTimezone || undefined,
          defaultLocale: values.defaultLocale || undefined,
        },
      });
      queryClient.invalidateQueries({ queryKey: getCompanyControllerGetProfileQueryKey() });
      toast.success("Company settings saved");
    } catch (err) {
      handleApiError(err);
    }
  }

  if (profileQuery.isLoading) {
    return (
      <PageShell className="space-y-3">
        <Skeleton className="h-8 w-56" />
        {[1, 2, 3, 4, 5].map((n) => <Skeleton key={n} className="h-10 w-full rounded-md" />)}
      </PageShell>
    );
  }

  if (profileQuery.isError) {
    return (
      <ErrorState
        title="Failed to load company settings"
        message={(profileQuery.error as unknown as Error)?.message ?? "An error occurred"}
        onRetry={() => profileQuery.refetch()}
      />
    );
  }

  if (!canManage) {
    return (
      <PageShell>
        <PageHeader
          title="Company settings"
          subtitle="Organisation name, branding, and locale defaults."
        />
        <EmptyState
          icon={Building2}
          title="Access restricted"
          description="Only owners and admins can edit company settings."
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title="Company"
        subtitle="Organisation name, branding, and locale defaults."
        primaryAction={
          canManage
            ? {
                label: updateMutation.isPending ? "Saving…" : "Save changes",
                onClick: () => {
                  handleSubmit(handleSave)();
                },
                disabled: updateMutation.isPending || !isDirty,
              }
            : undefined
        }
      />

      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6">
        {profile && (
          <div className="flex items-center gap-3.5 pb-4 border-b border-border/60">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 ring-1 ring-primary/20">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-semibold text-foreground truncate">{profile.name}</h2>
                {profile.plan && (
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border bg-primary/10 text-primary border-primary/30 uppercase">
                    {String(profile.plan)}
                  </span>
                )}
              </div>
              {profile.slug && (
                <p className="font-mono text-xs text-muted-foreground">/{profile.slug}</p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(handleSave)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Company name</label>
              <Input
                {...register("name")}
                placeholder="Acme Facilities Inc."
                className="h-9 text-sm"
                disabled={updateMutation.isPending}
                maxLength={255}
              />
              {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Brand color</label>
              <div className="relative">
                <Input
                  {...register("brandColor")}
                  placeholder="#FF5500"
                  className="h-9 text-sm pr-10"
                  disabled={updateMutation.isPending}
                  maxLength={20}
                />
              </div>
              {errors.brandColor && <p className="text-xs text-danger">{errors.brandColor.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Logo URL</label>
            <Input
              {...register("logoUrl")}
              placeholder="https://cdn.example.com/logo.png"
              className="h-9 text-sm"
              disabled={updateMutation.isPending}
              type="url"
            />
            {errors.logoUrl && <p className="text-xs text-danger">{errors.logoUrl.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Default timezone</label>
              <Input
                {...register("defaultTimezone")}
                placeholder="America/New_York"
                className="h-9 text-sm"
                disabled={updateMutation.isPending}
                maxLength={50}
              />
              {errors.defaultTimezone && <p className="text-xs text-danger">{errors.defaultTimezone.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Default locale</label>
              <Input
                {...register("defaultLocale")}
                placeholder="en-US"
                className="h-9 text-sm"
                disabled={updateMutation.isPending}
                maxLength={10}
              />
              {errors.defaultLocale && <p className="text-xs text-danger">{errors.defaultLocale.message}</p>}
            </div>
          </div>
        </form>
      </div>
    </PageShell>
  );
}

export default function CompanySettingsPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-3">
          <Skeleton className="h-8 w-56" />
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-10 w-full rounded-md" />)}
        </PageShell>
      }
    >
      <CompanySettingsContent />
    </Suspense>
  );
}
