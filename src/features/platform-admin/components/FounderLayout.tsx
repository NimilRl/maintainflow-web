'use client';

/**
 * @file FounderLayout.tsx
 * @description Master executive shell for the MaintainFlow Platform Admin / Founder Portal.
 * Visually distinct dark-navy theme with strict route-level authentication guards.
 */
import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Settings,
  LogOut,
  Radio,
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react';
import { useFounderAuthStore } from '../stores/founderAuthStore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const FounderLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, isAuthenticated, isLoading, mfaWarning, initAuth, logout } = useFounderAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const isLoginPage =
    pathname === '/platform-admin/login' ||
    pathname === '/platform-admin/login/' ||
    pathname?.startsWith('/platform-admin/login');

  const isStandalonePage =
    isLoginPage ||
    pathname === '/platform-admin/mfa-setup' ||
    pathname === '/platform-admin/mfa-setup/' ||
    pathname?.startsWith('/platform-admin/mfa-setup');

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isLoginPage) {
      if (typeof window !== 'undefined') {
        window.location.replace('/platform-admin/login');
      }
    }
  }, [isLoading, isAuthenticated, isLoginPage, router]);

  // If on login/mfa-setup, render full-bleed auth canvas
  if (isStandalonePage) {
    return <div className="min-h-screen bg-[#070b14] text-slate-100">{children}</div>;
  }

  // Loading splash
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-slate-300">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium tracking-wide text-slate-400 uppercase">
          Initializing Platform Control Plane...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-slate-300">
        <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-xs font-mono uppercase tracking-widest text-slate-400">
          Redirecting to Administrator Sign In...
        </p>
      </div>
    );
  }

  const navItems = [
    { label: 'Overview', href: '/platform-admin', icon: LayoutDashboard },
    { label: 'Companies', href: '/platform-admin/companies', icon: Building2 },
    { label: 'Subscriptions', href: '/platform-admin/subscriptions', icon: CreditCard },
    { label: 'Platform Audit', href: '/platform-admin/audit-logs', icon: ShieldCheck },
    { label: 'Admin Security', href: '/platform-admin/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col md:flex-row antialiased selection:bg-indigo-500 selection:text-white">
      {/* ─── SIDEBAR NAVIGATION ────────────────────────────────────────────── */}
      <aside className="w-full md:w-64 bg-[#0c1222] border-r border-slate-800/80 flex flex-col shrink-0">
        {/* Brand Banner */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
              MaintainFlow
            </span>
            <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-widest bg-red-950/60 border-red-800/80 text-red-300">
              Root Access
            </Badge>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
            <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
            <span>Tailscale & Dev Mode</span>
          </div>
        </div>

        {/* Main Nav Items */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/platform-admin'
                ? pathname === '/platform-admin'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Shortcut to Customer App */}
        <div className="px-3 py-2">
          <Link
            href="/dashboard"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 rounded-lg border border-slate-800"
          >
            <span>Customer CMMS</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </Link>
        </div>

        {/* Admin Identity & Profile Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-[#090e1c]">
          <div className="flex items-center justify-between mb-2">
            <div className="truncate mr-2">
              <p className="text-xs font-semibold text-slate-200 truncate">
                {admin?.firstName} {admin?.lastName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{admin?.email}</p>
            </div>
            <Badge className="text-[10px] font-mono uppercase bg-indigo-950 text-indigo-300 border-indigo-800">
              {admin?.role?.replace('_', ' ') || 'Admin'}
            </Badge>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800/50">
            {admin?.mfaEnabled ? (
              <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono">
                <ShieldCheck className="w-3.5 h-3.5" /> MFA Active
              </span>
            ) : (
              <Link
                href="/platform-admin/mfa-setup"
                className="flex items-center gap-1.5 text-[11px] text-amber-400 hover:underline font-mono"
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Set Up MFA
              </Link>
            )}

            <button
              onClick={() => logout()}
              title="Sign Out"
              className="text-slate-400 hover:text-red-400 p-1 rounded hover:bg-slate-800/60 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── MAIN CONTENT VIEWPORT ────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Urgent MFA Banner */}
        {mfaWarning && (
          <div className="bg-amber-950/80 border-b border-amber-800/80 px-6 py-2.5 flex items-center justify-between text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Action Required:</strong> Two-Factor Authentication (TOTP MFA) is not yet active on this account.
              </span>
            </div>
            <Link
              href="/platform-admin/mfa-setup"
              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded text-xs transition"
            >
              Enroll Now
            </Link>
          </div>
        )}

        <div className="p-6 md:p-8 flex-1 max-w-7xl w-full mx-auto">{children}</div>
      </main>
    </div>
  );
};

