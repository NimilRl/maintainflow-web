/**
 * @file page.tsx
 * @description Direct route for Organization Subscription & Billing Settings.
 */
"use client";

import React from "react";
import { PageShell, PageHeader } from "@/components/shared";
import { BillingSettingsTab } from "@/features/settings";

export default function SettingsBillingPage() {
  return (
    <PageShell>
      <PageHeader
        title="Subscription & Billing"
        subtitle="Manage your commercial plan, monitor resource limits, and update billing methods."
      />
      <BillingSettingsTab />
    </PageShell>
  );
}

