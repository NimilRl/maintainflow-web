/**
 * @file CustomizationsSettingsTab.tsx
 * @description Organization branding customization, session security policies, and integrations.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Clock, Lock, ArrowUpRight, ShieldCheck, Webhook, History } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";

export function CustomizationsSettingsTab() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const [sessionTimeout, setSessionTimeout] = useState("24h");
  const [emailFooter, setEmailFooter] = useState("Powered by MaintainFlow CMMS");

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Security & customization policies updated");
  };

  return (
    <div className="space-y-6">
      {/* Email Branding Card */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Outbound Email Branding</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Customize how system notification emails look when dispatched to technicians and vendors.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Custom Email Footer Note</label>
            <input
              type="text"
              value={emailFooter}
              onChange={(e) => setEmailFooter(e.target.value)}
              disabled={!canManage}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          <div className="p-3.5 rounded-xl border border-border/80 bg-muted/20 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-foreground block">Email Template Preview</span>
              <span className="text-[11px] text-muted-foreground">Includes company logo &amp; primary brand swatch</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info("Sample preview email sent to your inbox")}
              className="h-8 text-xs cursor-pointer"
            >
              Send test email
            </Button>
          </div>
        </div>
      </div>

      {/* Security Policies & Session Timeout */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Session Policies &amp; Inactivity Timeout</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Force automatic sign-out after periods of idle inactivity on web and desktop clients.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSecurity} className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" />
              Inactivity Session Timeout
            </label>
            <Select value={sessionTimeout} onValueChange={(val) => setSessionTimeout(val ?? "24h")} disabled={!canManage}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Select timeout" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15m" className="text-xs">15 minutes</SelectItem>
                <SelectItem value="30m" className="text-xs">30 minutes</SelectItem>
                <SelectItem value="1h" className="text-xs">1 hour</SelectItem>
                <SelectItem value="4h" className="text-xs">4 hours</SelectItem>
                <SelectItem value="24h" className="text-xs">24 hours (Recommended)</SelectItem>
                <SelectItem value="never" className="text-xs">Never (Not recommended)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="p-3.5 rounded-xl border border-border/80 bg-muted/20 flex items-center justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-foreground">Enterprise SSO / SAML 2.0</span>
                <Badge variant="secondary" className="text-[10px] h-4 text-amber-600 dark:text-amber-400 gap-1">
                  <Lock className="w-2.5 h-2.5" />
                  ENTERPRISE
                </Badge>
              </div>
              <span className="text-[11px] text-muted-foreground block truncate">
                Connect Okta, Azure AD, or PingIdentity for centralized identity management.
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info("Contact support to unlock Enterprise SSO")}
              className="h-8 text-xs shrink-0 cursor-pointer ml-2"
            >
              Inquire
            </Button>
          </div>

          {canManage && (
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" size="sm" className="h-9 rounded-full px-5 text-xs">
                Save policies
              </Button>
            </div>
          )}
        </form>
      </div>

      {/* Direct Integration & Developer Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <Webhook className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground">Webhooks</h4>
              <p className="text-[11px] text-muted-foreground">HTTP push callbacks</p>
            </div>
          </div>
          <Link
            href="/webhooks"
            aria-label="Open Webhooks"
            className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground">Security &amp; Sessions</h4>
              <p className="text-[11px] text-muted-foreground">Active device tokens</p>
            </div>
          </div>
          <Link
            href="/security"
            aria-label="Open Security"
            className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground">Audit Log</h4>
              <p className="text-[11px] text-muted-foreground">Immutable audit records</p>
            </div>
          </div>
          <Link
            href="/audit-log"
            aria-label="Open Audit Log"
            className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default CustomizationsSettingsTab;
