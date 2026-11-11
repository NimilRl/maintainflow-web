/**
 * @file GeneralInfoCard.tsx
 * @description Organization name, unique workspace slug, and primary account identifiers.
 */
"use client";

import React, { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { Building2, Copy, Check, Info } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CompanyFormValues, CompanyControllerGetProfile200 } from "../types";

interface GeneralInfoCardProps {
  form: UseFormReturn<CompanyFormValues>;
  profile: CompanyControllerGetProfile200 | null;
  disabled?: boolean;
}

export function GeneralInfoCard({ form, profile, disabled = false }: GeneralInfoCardProps) {
  const { register, watch, formState: { errors } } = form;
  const currentName = watch("name") || "";
  const [copiedSlug, setCopiedSlug] = useState(false);

  const copySlug = async () => {
    if (!profile?.slug) return;
    try {
      await navigator.clipboard.writeText(profile.slug);
      setCopiedSlug(true);
      setTimeout(() => setCopiedSlug(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <Card className="rounded-xl border border-border shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary shrink-0" />
          <CardTitle className="text-sm font-semibold">General Information</CardTitle>
        </div>
        <CardDescription className="text-xs">
          Configure the public business name and unique identifier for your organization.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 pt-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Company Name */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="companyName" className="text-xs font-medium">
                Organization Name <span className="text-destructive">*</span>
              </Label>
              <span className="text-[10px] text-muted-foreground font-mono">
                {currentName.length}/255
              </span>
            </div>
            <Input
              id="companyName"
              {...register("name")}
              placeholder="e.g. Acme Industrial Facilities Ltd."
              className="h-9 text-xs sm:text-sm"
              disabled={disabled}
              maxLength={255}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-xs text-destructive mt-1">{errors.name.message}</p>
            )}
            <p className="text-[11px] text-muted-foreground">
              Displayed across work order reports, technician portals, and automated email alerts.
            </p>
          </div>

          {/* Workspace Slug */}
          <div className="space-y-1.5">
            <Label htmlFor="companySlug" className="text-xs font-medium">
              Workspace Identifier (Slug)
            </Label>
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono select-none">
                  /
                </span>
                <Input
                  id="companySlug"
                  value={profile?.slug || ""}
                  readOnly
                  disabled
                  className="h-9 pl-6 text-xs sm:text-sm font-mono bg-muted/40 cursor-default"
                />
              </div>
              <button
                type="button"
                onClick={copySlug}
                disabled={!profile?.slug}
                className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                title="Copy organization slug"
              >
                {copiedSlug ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-600" />
                    <span className="text-green-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex items-start gap-1.5 text-[11px] text-muted-foreground mt-1">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-muted-foreground/80" />
              <span>
                Team members can provide this slug during login to resolve workspace routing.
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

