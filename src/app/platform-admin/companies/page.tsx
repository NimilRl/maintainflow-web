'use client';

/**
 * @file page.tsx
 * @description Searchable and filterable customer company directory.
 * Gives platform administrators immediate access to any tenant's dossier and controls.
 */
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  Search,
  Filter,
  RefreshCw,
  Users,
  Layers,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { founderFetch } from '@/features/platform-admin/api/founderClient';
import { CompanyListItem } from '@/features/platform-admin/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function PlatformAdminCompaniesPage() {
  const [companies, setCompanies] = useState<CompanyListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await founderFetch<{
        items?: CompanyListItem[];
        companies?: CompanyListItem[];
        total: number;
        page: number;
        limit: number;
      }>(
        '/founder/management/companies',
        {
          params: {
            page,
            limit,
            search: search.trim() || undefined,
            tier: tierFilter || undefined,
            status: statusFilter || undefined,
          },
        }
      );
      setCompanies(data.companies || data.items || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch companies');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, tierFilter, statusFilter]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const totalPages = Math.ceil(total / limit) || 1;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchCompanies();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Customer Companies & Tenants</h1>
          <p className="text-xs text-slate-400 mt-1">
            Directory of all {total} onboarded companies with real usage, subscriptions, and override controls.
          </p>
        </div>

        <Button
          onClick={() => fetchCompanies()}
          variant="outline"
          size="sm"
          className="self-start border-slate-700 bg-slate-800/60 hover:bg-slate-700 text-slate-200 text-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh List
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name or slug..."
            className="pl-9 bg-[#090d16] border-slate-800 text-slate-100 placeholder:text-slate-600 text-xs"
          />
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* Tier Filter */}
          <select
            value={tierFilter}
            onChange={(e) => {
              setTierFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 text-xs bg-[#090d16] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Plan Tiers</option>
            <option value="starter">Starter</option>
            <option value="pro">Professional</option>
            <option value="enterprise">Enterprise</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 text-xs bg-[#090d16] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="trialing">Trialing</option>
            <option value="expired">Expired</option>
            <option value="past_due">Past Due</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Table Content */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-3" />
            <p className="text-xs uppercase tracking-wider font-mono">Querying Tenants Database...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-300">
            <p className="text-sm font-semibold mb-2">Error Loading Companies</p>
            <p className="text-xs text-red-400 mb-4">{error}</p>
            <Button onClick={() => fetchCompanies()} size="sm" variant="outline" className="border-red-800">
              Try Again
            </Button>
          </div>
        ) : companies.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Building2 className="w-10 h-10 mx-auto mb-3 text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No Companies Found</p>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your search criteria or filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#080d1a] text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">Plan Tier</th>
                  <th className="py-3 px-4">Subscription Status</th>
                  <th className="py-3 px-4">Resource Counts</th>
                  <th className="py-3 px-4">Stripe Customer</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {companies.map((c) => {
                  const sub = c.subscription;
                  return (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200">{c.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{c.slug}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-mono uppercase ${
                            sub?.tier === 'enterprise'
                              ? 'bg-purple-950/70 border-purple-800 text-purple-300'
                              : sub?.tier === 'pro'
                              ? 'bg-indigo-950/70 border-indigo-800 text-indigo-300'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          {sub?.tier || 'starter'}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4">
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

                      <td className="py-3.5 px-4">
                        <div className="text-slate-300 font-mono text-[11px]">
                          {c.counts.users} users • {c.counts.sites} sites
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {c.counts.assets} assets • {c.counts.meters} meters
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                        {sub?.stripeCustomerId ? (
                          <span className="text-indigo-400">{sub.stripeCustomerId.substring(0, 14)}...</span>
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/platform-admin/companies/${c.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 rounded-lg font-medium text-xs border border-indigo-500/30 transition"
                        >
                          360 Dossier
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#080d1a] flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} companies
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="border-slate-800 bg-[#0c1222] text-slate-300 disabled:opacity-40 h-8 px-2"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-2 font-mono text-xs text-slate-300">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="border-slate-800 bg-[#0c1222] text-slate-300 disabled:opacity-40 h-8 px-2"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

