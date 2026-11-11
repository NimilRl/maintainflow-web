'use client';

/**
 * @file page.tsx
 * @description Platform Admin Profile & Security Configuration.
 * Displays TOTP MFA enrollment status, cryptographic session metadata, and Tailscale runtime info.
 */
import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  Radio,
  Server,
  Lock,
  KeyRound,
  ExternalLink,
  CheckCircle2,
  Terminal,
} from 'lucide-react';
import { useFounderAuthStore } from '@/features/platform-admin/stores/founderAuthStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PlatformAdminSettingsPage() {
  const { admin } = useFounderAuthStore();

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Administrator Security & Diagnostics</h1>
        <p className="text-xs text-slate-400 mt-1">
          Root administrator security baselines, TOTP MFA configuration, and platform network diagnostics.
        </p>
      </div>

      {/* Admin Profile & MFA */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl space-y-6">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
          <Lock className="w-4 h-4 text-indigo-400" /> Administrator Identity & Credentials
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#080d1a] p-4 rounded-xl border border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-400 text-[11px] block">Full Name</span>
            <span className="text-slate-200 font-semibold text-sm">
              {admin?.firstName} {admin?.lastName}
            </span>
          </div>
          <div>
            <span className="text-slate-400 text-[11px] block">Admin Email</span>
            <span className="text-slate-200 font-mono">{admin?.email}</span>
          </div>
          <div>
            <span className="text-slate-400 text-[11px] block">Platform Role</span>
            <Badge variant="outline" className="font-mono text-[10px] uppercase bg-indigo-950 text-indigo-300 border-indigo-800 mt-1">
              {admin?.role?.replace('_', ' ')}
            </Badge>
          </div>
          <div>
            <span className="text-slate-400 text-[11px] block">Account Status</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1 mt-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Active Root Account
            </span>
          </div>
        </div>

        {/* MFA Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-800/80 bg-[#080d1a]">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${admin?.mfaEnabled ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800' : 'bg-red-950/80 text-red-400 border border-red-800'}`}>
              {admin?.mfaEnabled ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Two-Factor Authentication (TOTP MFA)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {admin?.mfaEnabled
                  ? 'Your account is secured with RFC 6238 time-based one-time password tokens.'
                  : 'Action Required: Enroll an authenticator app immediately to satisfy security baselines.'}
              </p>
            </div>
          </div>

          <Link href="/platform-admin/mfa-setup">
            <Button
              size="sm"
              className={
                admin?.mfaEnabled
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs border border-slate-700'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white text-xs'
              }
            >
              <KeyRound className="w-3.5 h-3.5 mr-1.5" />
              {admin?.mfaEnabled ? 'Reconfigure MFA' : 'Enroll MFA Now'}
            </Button>
          </Link>
        </div>
      </div>

      {/* Network & Deployment Diagnostics */}
      <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
          <Server className="w-4 h-4 text-indigo-400" /> Platform Infrastructure Diagnostics
        </h2>

        <div className="space-y-3 text-xs">
          <div className="p-3 bg-[#080d1a] border border-slate-800/80 rounded-xl flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-200">Current Deployment Mode (Configuration A)</p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Local Windows PC hosted with Tailscale private mesh networking.
              </p>
            </div>
            <Badge variant="outline" className="font-mono text-emerald-400 border-emerald-800/60 bg-emerald-950/40">
              <Radio className="w-3 h-3 mr-1 animate-pulse" /> Active (Tailscale)
            </Badge>
          </div>

          <div className="p-3 bg-[#080d1a] border border-slate-800/80 rounded-xl flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-200">Admin Portal Route</p>
              <p className="text-slate-400 text-[11px] font-mono mt-0.5">
                Path-based: /platform-admin (Future domain: admin.maintainflow.com)
              </p>
            </div>
            <span className="font-mono text-slate-400 text-[11px]">ADMIN_PORTAL_MODE=path</span>
          </div>

          <div className="p-3 bg-[#080d1a] border border-slate-800/80 rounded-xl flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-200">Stripe Webhook Listener</p>
              <p className="text-slate-400 text-[11px] font-mono mt-0.5">
                stripe listen --forward-to localhost:3000/api/v1/billing/webhooks/stripe
              </p>
            </div>
            <Badge variant="outline" className="font-mono text-indigo-400 border-indigo-800/60 bg-indigo-950/40">
              Test Mode Ready
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

