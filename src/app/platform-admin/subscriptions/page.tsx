'use client';

/**
 * @file page.tsx
 * @description Subscriptions & Recurring Revenue Ledger for MaintainFlow Platform Admins.
 * Tracks subscription statuses, Stripe customer mappings, billing intervals, and revenue runs.
 */
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  DollarSign,
  Calendar,
  Search,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { founderFetch } from '@/features/platform-admin/api/founderClient';
import { CompanyListItem } from '@/features/platform-admin/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PlatformAdminSubscriptionsPage() {
  const [companies, setCompanies] = useState<CompanyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await founderFetch<{
        items?: CompanyListItem[];
        companies?: CompanyListItem[];
        total: number;
      }>(
        '/founder/management/companies',
        {
          params: {
            page: 1,
            limit: 100,
            status: statusFilter || undefined,
          },
        }
      );
      setCompanies(data.companies || data.items || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load subscription ledger');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Subscriptions & Revenue Ledger</h1>
          <p className="text-xs text-slate-400 mt-1">
            Global ledger of all tenant subscription plans, billing intervals, and Stripe integration IDs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-xs bg-[#0c1222] border border-slate-800 rounded-md text-slate-200"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Paying</option>
            <option value="trialing">Trialing</option>
            <option value="expired">Expired</option>
            <option value="past_due">Past Due</option>
          </select>

          <Button
            onClick={() => fetchSubscriptions()}
            variant="outline"
            size="sm"
            className="border-slate-700 bg-slate-800/60 hover:bg-slate-700 text-slate-200 text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-3" />
            <p className="text-xs uppercase tracking-wider font-mono">Loading Subscription Ledger...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-300">
            <p className="text-sm font-semibold mb-2">Error Loading Ledger</p>
            <p className="text-xs text-red-400 mb-4">{error}</p>
            <Button onClick={() => fetchSubscriptions()} size="sm" variant="outline" className="border-red-800">
              Retry
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#080d1a] text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Plan / Tier</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Interval</th>
                  <th className="py-3 px-4">Stripe Customer ID</th>
                  <th className="py-3 px-4">Trial Expiration</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {companies.map((c) => {
                  const sub = c.subscription;
                  return (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-200">{c.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{c.slug}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-200">{sub?.planName || 'Standard Starter'}</div>
                        <div className="text-[10px] text-indigo-400 font-mono uppercase">{sub?.tier || 'starter'}</div>
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-mono capitalize ${
                            sub?.status === 'active'
                              ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                              : sub?.status === 'trialing'
                              ? 'bg-blue-950/60 border-blue-800 text-blue-300'
                              : sub?.status === 'expired'
                              ? 'bg-red-950/60 border-red-800 text-red-300'
                              : 'bg-amber-950/60 border-amber-800 text-amber-300'
                          }`}
                        >
                          {sub?.status || 'Active'}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-300 uppercase">
                        {sub?.interval || 'month'}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                        {sub?.stripeCustomerId ? (
                          <span className="text-indigo-300 select-all">{sub.stripeCustomerId}</span>
                        ) : (
                          <span className="text-slate-400">Manual / Internal</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                        {sub?.trialEndsAt ? new Date(sub.trialEndsAt).toLocaleDateString() : 'N/A'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/platform-admin/companies/${c.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded font-medium text-xs border border-indigo-500/30 transition"
                        >
                          Dossier
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

