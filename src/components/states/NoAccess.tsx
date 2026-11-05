/**
 * @file NoAccess.tsx
 * @description Shared informational no-access screen (lock icon, no CTA per rules.md section 4).
 * It renders no data hooks, so nothing it replaces can fetch.
 */
import React from "react";
import { Lock } from "lucide-react";
import { PageShell } from "@/components/shared";
import { EmptyState } from "@/components/states/EmptyState";

export function NoAccess({ title, description }: { title: string; description: string }) {
  return (
    <PageShell>
      <EmptyState icon={Lock} title={title} description={description} />
    </PageShell>
  );
}

export default NoAccess;
