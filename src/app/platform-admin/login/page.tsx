'use client';

/**
 * @file page.tsx
 * @description Secure dual-step login for MaintainFlow Platform Super Admins.
 * Supports primary credentials, TOTP 6-digit codes, and emergency recovery codes.
 */
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Lock, Mail, KeyRound, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { useFounderAuthStore } from '@/features/platform-admin/stores/founderAuthStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function PlatformAdminLoginPage() {
  const router = useRouter();
  const { login, verifyMfa, cancelMfa, mfaPending, isLoading } = useFounderAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [isRecoveryCode, setIsRecoveryCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please provide your admin email and password.');
      return;
    }

    try {
      const res = await login(email, password);
      if (res.mfaRequired) {
        // Form will transition to TOTP view
        return;
      }

      if (res.warning === 'MFA_ENROLLMENT_REQUIRED') {
        router.push('/platform-admin/mfa-setup');
      } else {
        router.push('/platform-admin');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify your credentials.');
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!totpCode.trim()) {
      setError(isRecoveryCode ? 'Please enter a recovery code.' : 'Please enter the 6-digit code.');
      return;
    }

    try {
      await verifyMfa(totpCode.trim(), isRecoveryCode);
      router.push('/platform-admin');
    } catch (err: any) {
      setError(err?.message || 'Invalid verification code. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] flex flex-col justify-center items-center p-4 selection:bg-indigo-500 selection:text-white">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-red-600/10 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md bg-[#0c1222] border border-slate-800/90 rounded-2xl shadow-2xl p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-950/80 border border-indigo-700/50 mb-3 text-indigo-400">
            {mfaPending ? <KeyRound className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6 text-red-400" />}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            {mfaPending ? 'Two-Factor Authentication' : 'MaintainFlow Control Plane'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {mfaPending
              ? 'Enter the 6-digit TOTP code from your authenticator app.'
              : 'Restricted to Platform Administrators & Founders only.'}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-3 bg-red-950/70 border border-red-800/80 rounded-lg flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Email + Password */}
        {!mfaPending ? (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div>
              <Label className="text-xs text-slate-300 font-medium">Administrator Email</Label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@maintainflow.com"
                  autoComplete="username"
                  className="pl-9 bg-[#090d16] border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs text-slate-300 font-medium">Password</Label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  className="pl-9 bg-[#090d16] border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-indigo-500"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
            >
              {isLoading ? 'Authenticating...' : 'Sign In to Control Plane'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </form>
        ) : (
          /* Step 2: MFA Verification */
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            <div>
              <Label className="text-xs text-slate-300 font-medium">
                {isRecoveryCode ? 'Emergency Recovery Code' : '6-Digit Authenticator Code'}
              </Label>
              <div className="relative mt-1">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <Input
                  type="text"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder={isRecoveryCode ? 'XXXX-XXXX-XXXX-XXXX' : '123456'}
                  maxLength={isRecoveryCode ? 25 : 6}
                  autoFocus
                  className="pl-9 font-mono tracking-widest text-center text-lg bg-[#090d16] border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsRecoveryCode(!isRecoveryCode);
                  setTotpCode('');
                  setError(null);
                }}
                className="text-indigo-400 hover:text-indigo-300 underline font-medium"
              >
                {isRecoveryCode ? 'Use 6-digit TOTP app code' : 'Use backup recovery code'}
              </button>

              <button
                type="button"
                onClick={() => {
                  cancelMfa();
                  setError(null);
                }}
                className="text-slate-400 hover:text-slate-200 flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" /> Back
              </button>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
            >
              {isLoading ? 'Verifying...' : 'Verify & Continue'}
            </Button>
          </form>
        )}

        {/* Security watermark footer */}
        <div className="mt-8 pt-4 border-t border-slate-800/80 text-center">
          <p className="text-[11px] font-mono text-slate-400">
            MaintainFlow CMMS SaaS Platform Security Protocol
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Audit logging enabled for all authentication sessions.
          </p>
        </div>
      </div>
    </div>
  );
}

