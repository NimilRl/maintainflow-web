import React from 'react';
import { FounderLayout } from '@/features/platform-admin/components/FounderLayout';

export const metadata = {
  title: 'MaintainFlow — Platform Admin & Control Plane',
  description: 'Executive Multi-Tenant SaaS Management and Founder Control Plane',
};

export default function PlatformAdminLayout({ children }: { children: React.ReactNode }) {
  return <FounderLayout>{children}</FounderLayout>;
}

