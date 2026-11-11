'use client';

/**
 * @file page.tsx
 * @description Company 360-Degree Executive Dossier & SaaS Controls.
 * Allows platform administrators to inspect live usage, manage subscriptions,
 * issue feature overrides, and extend customer trials.
 */
import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Calendar,
  CreditCard,
  Gauge,
  ShieldAlert,
  Clock,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  ExternalLink,
  Sliders,
  ChevronRight,
} from 'lucide-react';
import { founderFetch } from '@/features/platform-admin/api/founderClient';
import { CompanyDossier } from '@/features/platform-admin/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function CompanyDossierPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const companyId = resolvedParams.id;
  const router = useRouter();

  const [dossier, setDossier] = useState<CompanyDossier | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Feature Override Modal State
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideFeatureKey, setOverrideFeatureKey] = useState('analytics_advanced');
  const [overrideIsEnabled, setOverrideIsEnabled] = useState(true);
  const [overrideQuota, setOverrideQuota] = useState<string>('');
  const [overrideExpiresAt, setOverrideExpiresAt] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [submittingOverride, setSubmittingOverride] = useState(false);

  // Extend Trial Modal State
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [trialDays, setTrialDays] = useState<number>(14);
  const [trialReason, setTrialReason] = useState<string>('Founder customer support extension');
  const [submittingTrial, setSubmittingTrial] = useState(false);

  const fetchDossier = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await founderFetch<CompanyDossier>(`/founder/management/companies/${companyId}`);
      setDossier(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load company dossier');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchDossier();
  }, [fetchDossier]);

  const handleCreateOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReason.trim()) {
      alert('A business reason is strictly required for discretionary overrides.');
      return;
    }

    setSubmittingOverride(true);
    try {
      await founderFetch(`/founder/management/companies/${companyId}/overrides`, {
        method: 'POST',
        body: {
          featureKey: overrideFeatureKey,
          isEnabled: overrideIsEnabled,
          quotaOverride: overrideQuota ? parseInt(overrideQuota, 10) : undefined,
          expiresAt: overrideExpiresAt ? new Date(overrideExpiresAt).toISOString() : undefined,
          reason: overrideReason.trim(),
        },
      });
      setShowOverrideModal(false);
      setOverrideReason('');
      setOverrideQuota('');
      setOverrideExpiresAt('');
      await fetchDossier();
    } catch (err: any) {
      alert(err?.message || 'Failed to create feature override');
    } finally {
      setSubmittingOverride(false);
    }
  };

  const handleDeleteOverride = async (overrideId: string) => {
    if (!confirm('Are you sure you want to revoke this feature override?')) return;
    try {
      await founderFetch(`/founder/management/companies/${companyId}/overrides/${overrideId}`, {
        method: 'DELETE',
      });
      await fetchDossier();
    } catch (err: any) {
      alert(err?.message || 'Failed to remove override');
    }
  };

  const handleExtendTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trialReason.trim()) {
      alert('A business reason is strictly required for extending customer trials.');
      return;
    }

    setSubmittingTrial(true);
    try {
      await founderFetch(`/founder/management/companies/${companyId}/extend-trial`, {
        method: 'POST',
        body: {
          days: trialDays,
          reason: trialReason.trim(),
        },
      });
      setShowTrialModal(false);
      await fetchDossier();
    } catch (err: any) {
      alert(err?.message || 'Failed to extend trial');
    } finally {
      setSubmittingTrial(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-400">
        <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-3" />
        <p className="text-xs uppercase tracking-wider font-mono">Loading 360° Company Dossier...</p>
      </div>
    );
  }

  if (error || !dossier) {
    return (
      <div className="p-8 bg-red-950/40 border border-red-800/80 rounded-2xl text-red-200">
        <h2 className="font-semibold text-base mb-1">Company Dossier Error</h2>
        <p className="text-xs text-red-300 mb-4">{error || 'Unable to retrieve company records.'}</p>
        <div className="flex items-center gap-3">
          <Link href="/platform-admin/companies">
            <Button variant="outline" size="sm" className="border-slate-700">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Companies
            </Button>
          </Link>
          <Button onClick={fetchDossier} size="sm" variant="outline" className="border-red-800">
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  const { company, subscription, entitlements, auditLogs } = dossier;
  const quotas = entitlements?.quotas || {};
  const features = entitlements?.features || {};
  const overrides = subscription?.featureOverrides || [];

  return (
    <div className="space-y-8">
      {/* Breadcrumb / Back Link */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/platform-admin/companies" className="hover:text-slate-200 flex items-center gap-1">
          <ChevronRight className="w-3 h-3 rotate-180" /> Back to Companies
        </Link>
        <span>/</span>
        <span className="text-slate-200 font-medium">{company.name}</span>
      </div>

      {/* ─── DOSSIER HEADER ────────────────────────────────────────────────── */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-white">{company.name}</h1>
            <Badge
              variant="outline"
              className={`text-xs font-mono uppercase ${
                entitlements?.planTier === 'enterprise'
                  ? 'bg-purple-950/70 border-purple-800 text-purple-300'
                  : entitlements?.planTier === 'pro'
                  ? 'bg-indigo-950/70 border-indigo-800 text-indigo-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {entitlements?.planTier || 'Starter'} Tier
            </Badge>

            <Badge
              variant="outline"
              className={`text-xs font-mono capitalize ${
                entitlements?.status === 'active'
                  ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                  : entitlements?.status === 'trialing'
                  ? 'bg-blue-950/60 border-blue-800 text-blue-300'
                  : entitlements?.status === 'expired'
                  ? 'bg-red-950/60 border-red-800 text-red-300'
                  : 'bg-amber-950/60 border-amber-800 text-amber-300'
              }`}
            >
              {entitlements?.status}
            </Badge>

            {entitlements?.isReadOnly && (
              <Badge variant="outline" className="text-xs font-mono bg-red-950/70 border-red-800 text-red-300">
                READ-ONLY ENFORCED
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-400 font-mono">
            <span>Slug: <strong className="text-slate-200">{company.slug}</strong></span>
            <span>•</span>
            <span>ID: <strong className="text-slate-300">{company.id}</strong></span>
            <span>•</span>
            <span>Created: {new Date(company.createdAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <Button
            onClick={() => setShowTrialModal(true)}
            variant="outline"
            size="sm"
            className="border-amber-700/80 bg-amber-950/30 hover:bg-amber-900/40 text-amber-300 text-xs gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" /> Extend Trial (+14d)
          </Button>

          <Button
            onClick={() => setShowOverrideModal(true)}
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs gap-1.5 shadow-sm"
          >
            <Sliders className="w-3.5 h-3.5" /> Issue Feature Override
          </Button>
        </div>
      </div>

      {/* ─── RESOURCE QUOTA METERS ────────────────────────────────────────── */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
          <Gauge className="w-4 h-4 text-indigo-400" /> Real-time Quota Consumption vs Plan Limits
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(quotas).map(([key, q]) => {
            const pct = q.limit > 0 ? Math.min(Math.round((q.used / q.limit) * 100), 100) : 0;
            const isNearLimit = pct >= 80;
            const isOverLimit = pct >= 100;

            return (
              <div key={key} className="bg-[#080d1a] border border-slate-800/80 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400 capitalize font-medium">{key}</span>
                  <span className="font-mono text-slate-300">
                    <strong>{q.used}</strong> / {q.limit > 99999 ? '∞' : q.limit}
                  </span>
                </div>

                <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isOverLimit ? 'bg-red-500' : isNearLimit ? 'bg-amber-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 font-mono">
                  <span>{pct}% utilized</span>
                  <span>{q.remaining > 99999 ? 'Unlimited' : `${q.remaining} remaining`}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── ACTIVE FEATURE OVERRIDES ─────────────────────────────────────── */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" /> Discretionary Feature Overrides
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Exceptions granted to this tenant outside of their standard plan tier.
            </p>
          </div>

          <Button
            onClick={() => setShowOverrideModal(true)}
            variant="outline"
            size="sm"
            className="border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-200 text-xs gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Override
          </Button>
        </div>

        {overrides.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center border border-dashed border-slate-800 rounded-xl">
            No active discretionary feature overrides. Standard {entitlements?.planName || 'Starter'} plan limits apply.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#080d1a] text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Feature Key</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Quota Override</th>
                  <th className="py-2.5 px-3">Expires At</th>
                  <th className="py-2.5 px-3">Business Reason</th>
                  <th className="py-2.5 px-3 text-right">Revoke</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {overrides.map((ov) => (
                  <tr key={ov.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3 font-mono text-slate-200 font-semibold">{ov.featureKey}</td>
                    <td className="py-3 px-3">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-mono ${
                          ov.isEnabled
                            ? 'bg-emerald-950/60 border-emerald-800 text-emerald-300'
                            : 'bg-red-950/60 border-red-800 text-red-300'
                        }`}
                      >
                        {ov.isEnabled ? 'Force Enabled' : 'Force Disabled'}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-300">
                      {ov.quotaOverride !== null ? ov.quotaOverride : 'No quota change'}
                    </td>
                    <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">
                      {ov.expiresAt ? new Date(ov.expiresAt).toLocaleDateString() : 'Permanent'}
                    </td>
                    <td className="py-3 px-3 text-slate-300 text-[11px] italic">"{ov.reason}"</td>
                    <td className="py-3 px-3 text-right">
                      <Button
                        onClick={() => handleDeleteOverride(ov.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300 hover:bg-red-950/30 p-1 h-7 w-7"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── LIVE ENTITLEMENTS MATRIX ──────────────────────────────────────── */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
          Effective Entitlements Matrix (Calculated in Memory)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {Object.entries(features).map(([key, f]) => (
            <div
              key={key}
              className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                f.enabled
                  ? 'bg-[#080d1a] border-slate-800/80 text-slate-200'
                  : 'bg-slate-900/40 border-slate-800/40 text-slate-400'
              }`}
            >
              <div>
                <div className="font-mono font-medium text-slate-200">{key}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Source: <span className="font-mono text-indigo-300">{f.source}</span>
                  {f.quotaLimit !== null && ` • Limit: ${f.quotaLimit}`}
                </div>
              </div>

              {f.enabled ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <span className="text-[10px] font-mono text-slate-400 uppercase">Disabled</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ─── AUDIT TRAIL FOR THIS COMPANY ─────────────────────────────────── */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
          Tenant Administrative Audit Log
        </h2>

        <div className="space-y-2">
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No audit records recorded for this tenant yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 bg-[#080d1a] border border-slate-800/70 rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-indigo-300 font-semibold">{log.action}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{log.actor}</span>
                  </div>
                  {log.reason && <p className="text-slate-400 text-[11px] italic mt-0.5">"{log.reason}"</p>}
                </div>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ─── MODAL: ISSUE FEATURE OVERRIDE ─────────────────────────────────── */}
      {showOverrideModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0c1222] border border-slate-800 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Create Discretionary Feature Override</h3>
            <p className="text-xs text-slate-400">
              Overrides bypass the default tier matrix and take immediate effect in memory cache.
            </p>

            <form onSubmit={handleCreateOverride} className="space-y-3">
              <div>
                <Label className="text-xs text-slate-300">Feature Key</Label>
                <select
                  value={overrideFeatureKey}
                  onChange={(e) => setOverrideFeatureKey(e.target.value)}
                  className="w-full mt-1 h-9 px-3 text-xs bg-[#090d16] border border-slate-800 rounded-md text-slate-200"
                >
                  <option value="analytics_advanced">analytics_advanced</option>
                  <option value="export_reports">export_reports</option>
                  <option value="custom_roles">custom_roles</option>
                  <option value="api_access">api_access</option>
                  <option value="multi_site">multi_site</option>
                  <option value="audit_logs_advanced">audit_logs_advanced</option>
                  <option value="work_orders">work_orders</option>
                  <option value="asset_management">asset_management</option>
                  <option value="preventive_maintenance">preventive_maintenance</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="overrideEnabled"
                  checked={overrideIsEnabled}
                  onChange={(e) => setOverrideIsEnabled(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-indigo-600"
                />
                <Label htmlFor="overrideEnabled" className="text-xs text-slate-200 cursor-pointer">
                  Force Feature Status to Enabled
                </Label>
              </div>

              <div>
                <Label className="text-xs text-slate-300">Quota Limit Override (Optional)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 50 (leave empty to retain plan quota)"
                  value={overrideQuota}
                  onChange={(e) => setOverrideQuota(e.target.value)}
                  className="mt-1 bg-[#090d16] border-slate-800 text-xs text-slate-200"
                />
              </div>

              <div>
                <Label className="text-xs text-slate-300">Expiration Date (Optional)</Label>
                <Input
                  type="date"
                  value={overrideExpiresAt}
                  onChange={(e) => setOverrideExpiresAt(e.target.value)}
                  className="mt-1 bg-[#090d16] border-slate-800 text-xs text-slate-200"
                />
              </div>

              <div>
                <Label className="text-xs text-slate-300">
                  Business Justification Reason <span className="text-red-400">*</span>
                </Label>
                <Input
                  type="text"
                  placeholder="e.g. Granted by Founder for enterprise pilot evaluation"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  required
                  className="mt-1 bg-[#090d16] border-slate-800 text-xs text-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowOverrideModal(false)}
                  className="text-slate-400 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingOverride}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs"
                >
                  {submittingOverride ? 'Saving...' : 'Apply Feature Override'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: EXTEND TRIAL ─────────────────────────────────────────── */}
      {showTrialModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0c1222] border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Extend Customer Trial Period</h3>
            <p className="text-xs text-slate-400">
              Extends the customer's full-featured evaluation window and resets the read-only countdown.
            </p>

            <form onSubmit={handleExtendTrial} className="space-y-3">
              <div>
                <Label className="text-xs text-slate-300">Extension Days</Label>
                <select
                  value={trialDays}
                  onChange={(e) => setTrialDays(parseInt(e.target.value, 10))}
                  className="w-full mt-1 h-9 px-3 text-xs bg-[#090d16] border border-slate-800 rounded-md text-slate-200"
                >
                  <option value={7}>+7 Days</option>
                  <option value={14}>+14 Days (Standard)</option>
                  <option value={30}>+30 Days</option>
                  <option value={60}>+60 Days (Enterprise Pilot)</option>
                </select>
              </div>

              <div>
                <Label className="text-xs text-slate-300">
                  Business Justification Reason <span className="text-red-400">*</span>
                </Label>
                <Input
                  type="text"
                  placeholder="e.g. Sales engineering requested 14 additional days"
                  value={trialReason}
                  onChange={(e) => setTrialReason(e.target.value)}
                  required
                  className="mt-1 bg-[#090d16] border-slate-800 text-xs text-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTrialModal(false)}
                  className="text-slate-400 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingTrial}
                  className="bg-amber-600 hover:bg-amber-500 text-white text-xs"
                >
                  {submittingTrial ? 'Extending...' : 'Extend Trial Now'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

