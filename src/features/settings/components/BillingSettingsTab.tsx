/**
 * @file BillingSettingsTab.tsx
 * @description Customer-facing SaaS Subscription & Billing management tab.
 * Displays trial countdown, real usage meters vs plan quotas, plan upgrade matrix,
 * Stripe Checkout integration, and Stripe Customer Portal access.
 */
"use client";

import React, { useState, useEffect } from "react";
import {
  CreditCard,
  Check,
  AlertTriangle,
  Clock,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Gauge,
  ArrowRight,
  RefreshCw,
  Building2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { customInstance } from "@/lib/api/client";
import { useAuthStore } from "@/stores/authStore";

interface BillingData {
  subscription: {
    id: string;
    status: string;
    interval: string;
    trialEndsAt: string | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    plan: {
      id: string;
      tier: string;
      name: string;
      monthlyPriceCts: number;
      annualPriceCts: number;
    } | null;
  } | null;
  entitlements: {
    tenantId: string;
    planTier: string;
    planName: string;
    status: string;
    isTrial: boolean;
    trialEndsAt: string | null;
    trialDaysRemaining: number | null;
    isReadOnly: boolean;
    features: Record<string, { enabled: boolean; quotaLimit: number | null; source: string }>;
    quotas: Record<string, { used: number; limit: number; remaining: number }>;
  };
}

export function BillingSettingsTab() {
  const { user } = useAuthStore();
  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [billingInterval, setBillingInterval] = useState<"monthly" | "annual">("annual");

  const fetchSubscription = async () => {
    setLoading(true);
    try {
      const res = await customInstance<BillingData>({
        url: "/api/v1/billing/subscription",
        method: "GET",
      });
      setData(res);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load subscription details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, []);

  const handleCheckout = async (tier: "starter" | "professional") => {
    setCheckoutLoading(tier);
    try {
      const res = await customInstance<{ url: string; sessionId: string }>({
        url: "/api/v1/billing/checkout-session",
        method: "POST",
        data: {
          tier,
          interval: billingInterval,
        },
      });

      if (res?.url) {
        window.location.href = res.url;
      } else {
        toast.info("Stripe Checkout simulation completed. Subscription updated.");
        await fetchSubscription();
      }
    } catch (err: any) {
      toast.error(err?.message || "Unable to start checkout session.");
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handlePortal = async () => {
    setPortalLoading(true);
    try {
      const res = await customInstance<{ url: string }>({
        url: "/api/v1/billing/portal-session",
        method: "POST",
        data: {
          returnUrl: window.location.href,
        },
      });

      if (res?.url) {
        window.location.href = res.url;
      } else {
        toast.info("Portal session initialized.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Unable to open billing portal.");
    } finally {
      setPortalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-muted-foreground">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-3" />
        <p className="text-xs uppercase tracking-wider font-mono">Loading Subscription & Quotas...</p>
      </div>
    );
  }

  const entitlements = data?.entitlements;
  const currentTier = entitlements?.planTier || "starter";
  const quotas = entitlements?.quotas || {};
  const isTrial = entitlements?.isTrial;
  const daysLeft = entitlements?.trialDaysRemaining ?? 0;
  const isReadOnly = entitlements?.isReadOnly;

  return (
    <div className="space-y-8 max-w-5xl">
      {/* ─── TRIAL / READ-ONLY BANNER ─────────────────────────────────────── */}
      {isTrial && !isReadOnly && (
        <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                14-Day Free Evaluation Active — <span className="text-indigo-600 dark:text-indigo-400">{daysLeft} days remaining</span>
              </p>
              <p className="text-xs text-muted-foreground">
                You have full access to all MaintainFlow Professional features during your trial period.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => handleCheckout("professional")}
            disabled={!!checkoutLoading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Activate Pro Plan
          </Button>
        </div>
      )}

      {isReadOnly && (
        <div className="p-4 rounded-xl border border-red-500/40 bg-red-50/50 dark:bg-red-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                Evaluation Period Expired — Read-Only Mode
              </p>
              <p className="text-xs text-muted-foreground">
                Your maintenance data and work orders are safe. Upgrade to an active plan to resume creating and modifying records.
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => handleCheckout("starter")}
            disabled={!!checkoutLoading}
            className="bg-red-600 hover:bg-red-500 text-white text-xs shrink-0"
          >
            Upgrade Now to Restore Edits
          </Button>
        </div>
      )}

      {/* ─── CURRENT PLAN & PORTAL CARD ────────────────────────────────────── */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              {entitlements?.planName || "Starter Plan"}
            </h2>
            <Badge
              variant="outline"
              className={`text-xs font-mono uppercase ${
                currentTier === "enterprise"
                  ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30"
                  : currentTier === "pro"
                  ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {currentTier} Tier
            </Badge>

            <Badge
              variant="outline"
              className={`text-xs font-mono capitalize ${
                entitlements?.status === "active"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
              }`}
            >
              {entitlements?.status || "Active"}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground mt-1">
            Commercial maintenance management platform subscription. Billed via Stripe.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePortal}
            disabled={portalLoading}
            className="text-xs gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5" />
            {portalLoading ? "Opening Portal..." : "Manage Payment & Invoices"}
            <ExternalLink className="w-3 h-3 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {/* ─── LIVE RESOURCE QUOTAS ─────────────────────────────────────────── */}
      <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
          <Gauge className="w-4 h-4 text-primary" /> Resource Consumption vs Plan Limits
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(quotas).map(([key, q]) => {
            const pct = q.limit > 0 ? Math.min(Math.round((q.used / q.limit) * 100), 100) : 0;
            const isNearLimit = pct >= 80;
            const isAtLimit = pct >= 100;

            return (
              <div key={key} className="p-4 rounded-xl border border-border/80 bg-muted/30">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground capitalize font-medium">{key}</span>
                  <span className="font-mono text-foreground font-semibold">
                    {q.used} / {q.limit > 99999 ? "∞" : q.limit}
                  </span>
                </div>

                <div className="w-full h-2 bg-muted rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isAtLimit ? "bg-red-500" : isNearLimit ? "bg-amber-500" : "bg-primary"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 font-mono">
                  <span>{pct}% used</span>
                  <span>{q.remaining > 99999 ? "Unlimited" : `${q.remaining} left`}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── PLAN COMPARISON & UPGRADE MATRIX ─────────────────────────────── */}
      <div className="space-y-6 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-foreground">Available Commercial Plans</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Scale your maintenance operations with transparent, predictable pricing.
            </p>
          </div>

          {/* Monthly / Annual Toggle */}
          <div className="flex items-center p-1 bg-muted rounded-xl border border-border self-start">
            <button
              onClick={() => setBillingInterval("monthly")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                billingInterval === "monthly"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingInterval("annual")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                billingInterval === "annual"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Annual</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                Save 17%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* STARTER TIER */}
          <div
            className={`p-6 rounded-2xl border flex flex-col justify-between ${
              currentTier === "starter"
                ? "border-primary/50 bg-primary/5 shadow-md relative"
                : "border-border bg-card"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-base font-bold text-foreground">Starter</h4>
                {currentTier === "starter" && (
                  <Badge variant="outline" className="text-[10px] font-mono text-primary border-primary/30">
                    Current Plan
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Essential CMMS workflow for single-facility maintenance teams.
              </p>

              <div className="mb-6">
                <span className="text-3xl font-extrabold text-foreground">
                  {billingInterval === "annual" ? "$990" : "$99"}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {billingInterval === "annual" ? "/year" : "/month"}
                </span>
              </div>

              <ul className="space-y-2 text-xs text-muted-foreground mb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Up to <strong>10 active team users</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Up to <strong>2 operating sites</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Up to <strong>500 tracked assets</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Up to <strong>50 IoT / manual meters</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Work orders, parts &amp; inventory</span>
                </li>
              </ul>
            </div>

            <Button
              variant={currentTier === "starter" ? "outline" : "default"}
              size="sm"
              disabled={currentTier === "starter" || checkoutLoading === "starter"}
              onClick={() => handleCheckout("starter")}
              className="w-full text-xs font-semibold"
            >
              {currentTier === "starter"
                ? "Active Plan"
                : checkoutLoading === "starter"
                ? "Connecting to Stripe..."
                : "Choose Starter"}
            </Button>
          </div>

          {/* PROFESSIONAL TIER (RECOMMENDED) */}
          <div
            className={`p-6 rounded-2xl border-2 flex flex-col justify-between relative ${
              currentTier === "pro"
                ? "border-indigo-500 bg-indigo-500/5 shadow-lg"
                : "border-indigo-500/80 bg-card shadow-md"
            }`}
          >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-600 text-white shadow-xs">
              Most Popular
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-base font-bold text-foreground">Professional</h4>
                {currentTier === "pro" && (
                  <Badge variant="outline" className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 border-indigo-500/30">
                    Current Plan
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Advanced PM scheduling, multi-site architecture, and custom roles.
              </p>

              <div className="mb-6">
                <span className="text-3xl font-extrabold text-foreground">
                  {billingInterval === "annual" ? "$2,990" : "$299"}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {billingInterval === "annual" ? "/year" : "/month"}
                </span>
              </div>

              <ul className="space-y-2 text-xs text-muted-foreground mb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Up to <strong>50 active team users</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Up to <strong>10 operating sites</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Up to <strong>5,000 tracked assets</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Up to <strong>500 IoT meters</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Advanced Analytics &amp; PM Schedules</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Custom RBAC &amp; Priority Support</span>
                </li>
              </ul>
            </div>

            <Button
              size="sm"
              disabled={currentTier === "pro" || checkoutLoading === "professional"}
              onClick={() => handleCheckout("professional")}
              className="w-full text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {currentTier === "pro"
                ? "Active Plan"
                : checkoutLoading === "professional"
                ? "Connecting to Stripe..."
                : "Upgrade to Professional"}
            </Button>
          </div>

          {/* ENTERPRISE TIER */}
          <div className="p-6 rounded-2xl border border-border bg-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-base font-bold text-foreground">Enterprise</h4>
                {currentTier === "enterprise" && (
                  <Badge variant="outline" className="text-[10px] font-mono text-purple-600 dark:text-purple-400 border-purple-500/30">
                    Current Plan
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Unlimited scale, dedicated database isolation, and custom SLA.
              </p>

              <div className="mb-6">
                <span className="text-3xl font-extrabold text-foreground">Custom</span>
                <span className="text-xs text-muted-foreground font-mono"> / contract</span>
              </div>

              <ul className="space-y-2 text-xs text-muted-foreground mb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span><strong>Unlimited</strong> users &amp; multi-site facilities</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span><strong>50,000+ assets</strong> with high throughput</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>Optional <strong>Dedicated Database</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>Custom SAML SSO &amp; 99.9% Uptime SLA</span>
                </li>
              </ul>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.location.href = "mailto:sales@maintainflow.com?subject=Enterprise%20Inquiry";
              }}
              className="w-full text-xs font-semibold"
            >
              Contact Enterprise Sales
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

