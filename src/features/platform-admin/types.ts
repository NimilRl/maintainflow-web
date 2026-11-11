export interface PlatformAdmin {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'super_admin' | 'support_agent' | 'billing_admin';
  isActive: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface FounderAuthResponse {
  mfaRequired: boolean;
  tempToken?: string;
  accessToken?: string;
  refreshToken?: string;
  admin?: PlatformAdmin;
  message?: string;
  warning?: string;
}

export interface DashboardKpis {
  overview: {
    totalCompanies: number;
    activeSubscriptions: number;
    activeTrials: number;
    expiredTrials: number;
    pastDue: number;
    cancelled: number;
    suspended: number;
    mrrDollars: string;
    arrDollars: string;
    calculatedAt: string;
  };
  recentCompanies: Array<{
    id: string;
    name: string;
    slug: string;
    plan: string;
    tier: string;
    status: string;
    userCount: number;
    siteCount: number;
    assetCount: number;
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    targetEntity: string;
    targetId: string | null;
    actor: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export interface CompanyListItem {
  id: string;
  name: string;
  slug: string;
  subscription: {
    id: string;
    status: string;
    interval: string;
    tier: string;
    planName: string;
    trialEndsAt: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
  } | null;
  counts: {
    users: number;
    sites: number;
    assets: number;
    meters: number;
  };
  createdAt: string;
}

export interface CompanyDossier {
  company: {
    id: string;
    name: string;
    slug: string;
    brandColor: string | null;
    defaultTimezone: string;
    defaultLocale: string;
    createdAt: string;
    counts: {
      users: number;
      sites: number;
      assets: number;
      meters: number;
      workOrders: number;
      parts: number;
    };
  };
  subscription: {
    id: string;
    status: string;
    interval: string;
    trialStartsAt: string;
    trialEndsAt: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    plan: {
      id: string;
      tier: string;
      name: string;
      description: string | null;
      monthlyPriceCts: number;
      annualPriceCts: number;
      includedUsers: number;
      includedSites: number;
      includedAssets: number;
      includedMeters: number;
      storageQuotaMb: number;
    };
    featureOverrides: Array<{
      id: string;
      featureKey: string;
      isEnabled: boolean;
      quotaOverride: number | null;
      expiresAt: string | null;
      reason: string | null;
      createdAt: string;
    }>;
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
  auditLogs: Array<{
    id: string;
    action: string;
    actor: string;
    reason: string | null;
    createdAt: string;
    newValues?: any;
  }>;
}

