/**
 * @file CompanyOverviewCard.tsx
 * @description Hero card displaying company identity, subscription plan badge, workspace slug, and metadata.
 */
"use client";

import React, { useState } from "react";
import { Building2, Copy, Check, ShieldCheck, Sparkles, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CompanyControllerGetProfile200 } from "../types";

interface CompanyOverviewCardProps {
  profile: CompanyControllerGetProfile200 | null;
}

export function CompanyOverviewCard({ profile }: CompanyOverviewCardProps) {
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const copyToClipboard = async (text: string, type: "slug" | "id") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "slug") {
        setCopiedSlug(true);
        setTimeout(() => setCopiedSlug(false), 2000);
      } else {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 2000);
      }
    } catch {
      // Ignore copy error
    }
  };

  const planStr = String(profile?.plan || "starter").toLowerCase();
  const planName = (profile?.plan || "starter").toUpperCase();
  const planVariant =
    planStr === "enterprise"
      ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30"
      : planStr === "professional" || planStr === "pro"
        ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30"
        : "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/30";

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-xs transition-all">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
        <div className="flex items-center gap-4 min-w-0">
          {/* Avatar / Logo Thumbnail */}
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20 overflow-hidden shadow-2xs">
            {profile?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.logoUrl}
                alt={profile.name || "Company Logo"}
                className="h-full w-full object-cover"
                onError={(e) => {
                  // Fallback to building icon if image fails
                  e.currentTarget.style.display = "none";
                  e.currentTarget.parentElement?.classList.add("fallback-icon");
                }}
              />
            ) : (
              <Building2 className="h-7 w-7" />
            )}
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-foreground tracking-tight truncate">
                {profile?.name || "Organization Settings"}
              </h2>
              <Badge variant="outline" className={`text-[10px] font-semibold tracking-wider ${planVariant}`}>
                <Sparkles className="w-3 h-3 mr-1 text-primary" />
                {planName} PLAN
              </Badge>
              {profile?.ssoEnabled ? (
                <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/30">
                  <ShieldCheck className="w-3 h-3 mr-1" />
                  SSO ACTIVE
                </Badge>
              ) : null}
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              {profile?.slug && (
                <div className="flex items-center gap-1 font-mono bg-muted/50 px-2 py-0.5 rounded border border-border/40">
                  <span className="text-muted-foreground/70">slug:</span>
                  <span className="text-foreground font-medium">{profile.slug}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(profile.slug!, "slug")}
                    className="ml-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Copy organization slug"
                    aria-label="Copy slug"
                  >
                    {copiedSlug ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              )}

              {profile?.id && (
                <div className="hidden md:flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                  <span>ID: {profile.id.slice(0, 13)}…</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(profile.id!, "id")}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Copy Workspace ID"
                    aria-label="Copy Workspace ID"
                  >
                    {copiedId ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Metadata Stats */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="text-right text-xs text-muted-foreground">
            {profile?.createdAt && (
              <p>Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</p>
            )}
            <p className="text-[11px] text-muted-foreground/70">
              Workspace Environment: <strong className="font-medium text-foreground">Production</strong>
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
          <span>Multi-Site Facility Management Enabled</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
          <span>Realtime Webhook Outbox Dispatch Active</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
          <span>Audited Role-Based Access Control</span>
        </div>
      </div>
    </div>
  );
}
