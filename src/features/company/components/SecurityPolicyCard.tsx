/**
 * @file SecurityPolicyCard.tsx
 * @description Organization security policy overview, SSO status, and administrative quick-links.
 */
"use client";

import React from "react";
import Link from "next/link";
import { Shield, KeyRound, History, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CompanyControllerGetProfile200 } from "../types";

interface SecurityPolicyCardProps {
  profile: CompanyControllerGetProfile200 | null;
}

export function SecurityPolicyCard({ profile }: SecurityPolicyCardProps) {
  const isSSO = !!profile?.ssoEnabled;

  return (
    <Card className="rounded-xl border border-border shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary shrink-0" />
          <CardTitle className="text-sm font-semibold">Security & Access Policy</CardTitle>
        </div>
        <CardDescription className="text-xs">
          Authentication rules, single sign-on federation, and audit logging compliance across your workspace.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 pt-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* SSO Federation Status */}
          <div className="rounded-lg border border-border bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-primary" />
                Single Sign-On (SSO / SAML 2.0)
              </span>
              <Badge
                variant="outline"
                className={
                  isSSO
                    ? "bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/30 text-[10px]"
                    : "bg-muted text-muted-foreground text-[10px]"
                }
              >
                {isSSO ? "Active" : "Standard Auth"}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isSSO
                ? "Enterprise identity provider connection active. Team members log in through your corporate SSO portal."
                : "Standard email and password authentication active. Multi-factor authentication can be enforced per user session."}
            </p>
          </div>

          {/* Active Sessions & Audit Trail Quick Links */}
          <div className="rounded-lg border border-border bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-primary" />
                Compliance & Governance
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Maintain an immutable record of all organization changes, role promotions, and user security events.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Link
                href="/audit-log"
                className="text-[11px] font-medium text-primary hover:underline flex items-center gap-1"
              >
                <span>System Audit Logs</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
              <span className="text-muted-foreground/40">·</span>
              <Link
                href="/security"
                className="text-[11px] font-medium text-primary hover:underline flex items-center gap-1"
              >
                <span>Session Security</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

