/**
 * @file layout.tsx
 * @description Layout for authenticated application routes.
 * Protects inner routes with AuthGuard and wraps them in persistent AppShell.
 */
import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "@/features/auth";

export interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
