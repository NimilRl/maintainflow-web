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
      <div className="space-y-3 max-w-2xl mx-auto">
        <Skeleton className="h-8 w-56" />
        {[1, 2, 3, 4, 5].map((n) => <Skeleton key={n} className="h-10 w-full rounded-md" />)}
      </div>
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
      <EmptyState
        icon={Building2}
        title="Access restricted"
        description="Only owners and admins can edit company settings."
      />
    );
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Company settings</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Organisation name, branding, and locale defaults.
        </p>
      </div>

      {profile && (
        <div className="rounded-lg border border-border bg-card px-4 py-2.5 flex items-center gap-3">
          <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="text-xs">
            <span className="font-medium">{profile.name}</span>
            {profile.plan && <span className="text-muted-foreground ml-2">Plan: {String(profile.plan)}</span>}
            {profile.slug && <span className="font-mono text-muted-foreground ml-2">/{profile.slug}</span>}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(handleSave)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Company name</label>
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
            <label className="text-xs font-medium">Brand color</label>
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
          <label className="text-xs font-medium">Logo URL</label>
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
            <label className="text-xs font-medium">Default timezone</label>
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
            <label className="text-xs font-medium">Default locale</label>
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

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            size="sm"
            disabled={updateMutation.isPending || !isDirty}
          >
            {updateMutation.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function CompanySettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 max-w-2xl mx-auto">
          <Skeleton className="h-8 w-56" />
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-10 w-full rounded-md" />)}
        </div>
      }
    >
      <CompanySettingsContent />
    </Suspense>
  );
}
