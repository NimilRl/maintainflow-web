'use client';

/**
 * @file page.tsx
 * @description Founder Overview & SaaS KPI Command Center.
 * Displays real-time MRR, ARR, trial conversions, active tenants, and audit activity.
 */
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  DollarSign,
  TrendingUp,
  Clock,
  ShieldCheck,
  ArrowUpRight,
  RefreshCw,
  Users,
  Layers,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { founderFetch } from '@/features/platform-admin/api/founderClient';
import { DashboardKpis } from '@/features/platform-admin/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PlatformAdminOverviewPage() {
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchKpis = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await founderFetch<DashboardKpis>('/founder/management/kpis');
      setKpis(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch platform metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKpis();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-400">
        <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-3" />
        <p className="text-xs uppercase tracking-wider font-mono">Aggregating SaaS Business Metrics...</p>
      </div>
    );
  }

  if (error || !kpis) {
    return (
      <div className="p-6 bg-red-950/40 border border-red-800/80 rounded-2xl text-red-200">
        <h2 className="font-semibold text-base mb-1">Metrics Aggregation Error</h2>
        <p className="text-xs text-red-300 mb-4">{error || 'Unable to connect to platform control plane.'}</p>
        <Button onClick={fetchKpis} variant="outline" size="sm" className="border-red-700 bg-red-900/30 text-white">
          <RefreshCw className="w-3.5 h-3.5 mr-2" /> Retry Connection
        </Button>
      </div>
    );
  }

  const { overview, recentCompanies, recentAuditLogs } = kpis;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Platform Command Center</h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time financial and operational metrics across all MaintainFlow customer tenants.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="outline" className="font-mono text-xs border-slate-700 bg-slate-900/80 text-slate-300 px-3 py-1">
            Updated: {new Date(overview.calculatedAt).toLocaleTimeString()}
          </Badge>
          <Button
            onClick={fetchKpis}
            variant="outline"
            size="sm"
            className="border-slate-700 bg-slate-800/60 hover:bg-slate-700 text-slate-200 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
          </Button>
        </div>
      </div>

      {/* ─── METRIC STAT CARDS ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* MRR */}
        <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Monthly Recurring Rev</span>
            <div className="p-2 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tracking-tight">{overview.mrrDollars}</div>
            <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-mono">
              <TrendingUp className="w-3 h-3" /> Recurring Run-Rate
            </p>
          </div>
        </div>

        {/* ARR */}
        <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Annualized Run-Rate</span>
            <div className="p-2 rounded-lg bg-indigo-950/60 border border-indigo-800/60 text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tracking-tight">{overview.arrDollars}</div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              ARR based on MRR × 12
            </p>
          </div>
        </div>

        {/* Total Companies & Active Subscriptions */}
        <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Companies</span>
            <div className="p-2 rounded-lg bg-blue-950/60 border border-blue-800/60 text-blue-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tracking-tight">{overview.totalCompanies}</div>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span className="text-slate-300 font-semibold">{overview.activeSubscriptions}</span> active paying subs
            </p>
          </div>
        </div>

        {/* Active Trials vs Expired */}
        <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Trial Pipeline</span>
            <div className="p-2 rounded-lg bg-amber-950/60 border border-amber-800/60 text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tracking-tight">{overview.activeTrials}</div>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              <span className="text-slate-300 font-semibold">{overview.expiredTrials}</span> expired (read-only)
            </p>
          </div>
        </div>
      </div>

      {/* ─── TWO COLUMN LAYOUT: RECENT COMPANIES & RECENT AUDIT LOGS ───────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Companies (2 cols) */}
        <div className="lg:col-span-2 bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Recent Customer Accounts</h2>
              <p className="text-xs text-slate-400">Latest companies onboarded to MaintainFlow</p>
            </div>
            <Link
              href="/platform-admin/companies"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              View All ({overview.totalCompanies}) <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Company</th>
                  <th className="py-2.5 px-3">Plan Tier</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Usage</th>
                  <th className="py-2.5 px-3">Created</th>
                  <th className="py-2.5 px-3 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentCompanies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-200">{c.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{c.slug}</div>
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-mono uppercase ${
                          c.tier === 'enterprise'
                            ? 'bg-purple-950/70 border-purple-800 text-purple-300'
                            : c.tier === 'pro'
                            ? 'bg-indigo-950/70 border-indigo-800 text-indigo-300'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        {c.tier}
                      </Badge>
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-mono capitalize ${
                          c.status === 'active'
                            ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                            : c.status === 'trialing'
                            ? 'bg-blue-950/60 border-blue-800 text-blue-300'
                            : c.status === 'expired'
                            ? 'bg-red-950/60 border-red-800 text-red-300'
                            : 'bg-amber-950/60 border-amber-800 text-amber-300'
                        }`}
                      >
                        {c.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-slate-300 font-mono text-[11px]">
                      {c.userCount}u / {c.siteCount}s / {c.assetCount}a
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-[11px]">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        href={`/platform-admin/companies/${c.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded font-medium text-[11px] transition"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Audit Logs (1 col) */}
        <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Platform Audit Log</h2>
              <p className="text-xs text-slate-400">Founder & admin actions</p>
            </div>
            <Link
              href="/platform-admin/audit-logs"
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              All Logs <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto">
            {recentAuditLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No platform audit events recorded.</p>
            ) : (
              recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-[#080d1a] border border-slate-800/70 rounded-xl space-y-1 hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-indigo-300">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 flex items-center gap-2">
                    <span className="text-slate-400">Target:</span>
                    <span className="font-mono text-slate-200">{log.targetEntity}</span>
                    {log.actor && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                        {log.actor}
                      </span>
                    )}
                  </div>
                  {log.reason && (
                    <p className="text-[10px] text-slate-400 italic line-clamp-1">"{log.reason}"</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

