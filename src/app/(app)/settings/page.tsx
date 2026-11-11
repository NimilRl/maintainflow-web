/**
 * @file page.tsx
 * @description Central Settings Hub for MaintainFlow.
 * Composes Organization Settings (General, Features & Labels, Teammates, Customizations & Security, Billing)
 * and Personal Account Preferences inside the standardized PageShell.
 */
"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Building2, Sliders, Users, Shield, User, CreditCard } from "lucide-react";
import { PageShell, PageHeader } from "@/components/shared";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  GeneralSettingsTab,
  FeaturesSettingsTab,
  TeammatesSettingsTab,
  CustomizationsSettingsTab,
  AccountSettingsTab,
  BillingSettingsTab,
  type SettingsTabKey,
} from "@/features/settings";

function SettingsContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as SettingsTabKey) || "general";
  const [activeTab, setActiveTab] = useState<SettingsTabKey>(initialTab);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as SettingsTabKey;
    if (tabParam && ["general", "features", "teammates", "customizations", "billing", "account"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  return (
    <PageShell>
      <PageHeader
        title="Settings"
        subtitle="Manage your organization profile, feature modules, teammate access, billing & subscriptions, and personal account preferences."
      />

      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as SettingsTabKey)}
        className="w-full space-y-6"
      >
        <div className="w-full overflow-x-auto pb-1">
          <TabsList className="h-10 p-1 bg-muted/60 border border-border/80 rounded-xl inline-flex w-auto min-w-full sm:min-w-0">
            <TabsTrigger
              value="general"
              className="gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Building2 className="w-3.5 h-3.5" />
              General
            </TabsTrigger>

            <TabsTrigger
              value="features"
              className="gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Sliders className="w-3.5 h-3.5" />
              Features &amp; Labels
            </TabsTrigger>

            <TabsTrigger
              value="teammates"
              className="gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Users className="w-3.5 h-3.5" />
              Teammates
            </TabsTrigger>

            <TabsTrigger
              value="customizations"
              className="gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <Shield className="w-3.5 h-3.5" />
              Customizations &amp; Security
            </TabsTrigger>

            <TabsTrigger
              value="billing"
              className="gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Billing &amp; Plans
            </TabsTrigger>

            <TabsTrigger
              value="account"
              className="gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
            >
              <User className="w-3.5 h-3.5" />
              My Account
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="general" className="mt-0 outline-none">
          <GeneralSettingsTab />
        </TabsContent>

        <TabsContent value="features" className="mt-0 outline-none">
          <FeaturesSettingsTab />
        </TabsContent>

        <TabsContent value="teammates" className="mt-0 outline-none">
          <TeammatesSettingsTab />
        </TabsContent>

        <TabsContent value="customizations" className="mt-0 outline-none">
          <CustomizationsSettingsTab />
        </TabsContent>

        <TabsContent value="billing" className="mt-0 outline-none">
          <BillingSettingsTab />
        </TabsContent>

        <TabsContent value="account" className="mt-0 outline-none">
          <AccountSettingsTab />
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-96 rounded-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </PageShell>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
