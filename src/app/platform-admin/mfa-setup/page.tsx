'use client';

/**
 * @file page.tsx
 * @description MFA Enrollment & TOTP Setup for MaintainFlow Platform Admins.
 * Provides QR code, secret key, 8 recovery codes, and 6-digit verification confirmation.
 */
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Copy,
  Check,
  Download,
  KeyRound,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useFounderAuthStore } from '@/features/platform-admin/stores/founderAuthStore';
import { QRCodeSvg } from '@/features/platform-admin/components/QRCodeSvg';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function PlatformAdminMfaSetupPage() {
  const router = useRouter();
  const { setupMfa, confirmMfa, admin } = useFounderAuthStore();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [secret, setSecret] = useState('');
  const [otpauthUrl, setOtpauthUrl] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSetup = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await setupMfa();
      setSecret(data.secret || '');
      setOtpauthUrl(data.otpAuthUrl || data.otpauthUrl || '');
      setQrCodeDataUrl(data.qrCodeDataUrl || '');
      setRecoveryCodes(data.recoveryCodes || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to initiate MFA setup. Please ensure you are logged in.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSetup();
  }, []);

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  const handleCopyCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  };

  const handleDownloadCodes = () => {
    const content = [
      'MaintainFlow Platform Admin — Emergency Recovery Codes',
      `Account: ${admin?.email || 'Platform Admin'}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      'Keep these single-use recovery codes in a secure vault (e.g. password manager).',
      'Each code can only be used once to access the MaintainFlow Control Plane.',
      '',
      ...recoveryCodes.map((c, i) => `[${i + 1}] ${c}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maintainflow-recovery-codes-${admin?.email || 'admin'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode.trim()) {
      setError('Please enter the 6-digit code from your authenticator app.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await confirmMfa(verificationCode.trim(), secret, recoveryCodes);
      router.push('/platform-admin');
    } catch (err: any) {
      setError(err?.message || 'Verification failed. Please check the code and ensure your clock is synchronized.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-slate-300">
        <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium uppercase tracking-wider text-slate-400">
          Generating Cryptographic TOTP Secret...
        </p>
      </div>
    );
  }

  if (error && !secret) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center p-4 text-slate-300">
        <div className="max-w-md w-full bg-[#0c1222] border border-red-800/80 rounded-2xl p-6 text-center shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-red-950/80 border border-red-700/50 flex items-center justify-center mx-auto mb-4 text-red-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">MFA Setup Failed</h2>
          <p className="text-xs text-red-300 mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <Button
              onClick={fetchSetup}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => router.push('/platform-admin/login')}
              className="border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-200 text-xs"
            >
              Return to Login
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b14] py-12 px-4 selection:bg-indigo-500 selection:text-white">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-950/80 border border-indigo-700/50 mb-3 text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Set Up Two-Factor Authentication (TOTP)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Mandatory security baseline for MaintainFlow Platform Super Admins.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-950/70 border border-red-800/80 rounded-xl flex items-start gap-3 text-sm text-red-200">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Setup Error</p>
              <p className="text-xs text-red-300 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {/* Step 1: Scan QR Code */}
          <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-400 font-bold text-xs flex items-center justify-center">
                1
              </span>
              <h2 className="text-base font-semibold text-white">Scan QR Code or Enter Secret</h2>
            </div>
            <p className="text-xs text-slate-400 mb-6">
              Scan this code in Google Authenticator, 1Password, Apple Passwords, or Authy.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-6 justify-center bg-[#080d1a] p-6 rounded-xl border border-slate-800/80">
              <div className="shrink-0 bg-white p-2 rounded-lg shadow-md flex items-center justify-center min-w-[176px] min-h-[176px]">
                {qrCodeDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrCodeDataUrl}
                    alt="TOTP QR Code"
                    width={160}
                    height={160}
                    className="rounded"
                  />
                ) : (
                  <QRCodeSvg value={otpauthUrl || ''} size={160} />
                )}
              </div>

              <div className="flex-1 w-full space-y-3">
                <Label className="text-xs text-slate-400 uppercase tracking-wider font-mono">
                  Manual Entry Secret Key
                </Label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 p-2.5 bg-[#050810] border border-slate-800 rounded font-mono text-sm text-indigo-300 tracking-wider break-all select-all">
                    {secret}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopySecret}
                    className="shrink-0 border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-200 text-xs"
                  >
                    {copiedSecret ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Account: <span className="text-slate-300">{admin?.email}</span> (MaintainFlow Platform)
                </p>
              </div>
            </div>
          </div>

          {/* Step 2: Emergency Recovery Codes */}
          <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-400 font-bold text-xs flex items-center justify-center">
                  2
                </span>
                <h2 className="text-base font-semibold text-white">Save Emergency Recovery Codes</h2>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyCodes}
                  className="border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-200 text-xs gap-1.5"
                >
                  {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCodes ? 'Copied' : 'Copy All'}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadCodes}
                  className="border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-200 text-xs gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .txt</span>
                </Button>
              </div>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Each recovery code can only be used once if you lose access to your authenticator device.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#080d1a] p-4 rounded-xl border border-slate-800/80">
              {recoveryCodes.map((code, idx) => (
                <div
                  key={idx}
                  className="p-2 bg-[#050810] border border-slate-800/80 rounded text-center font-mono text-xs text-slate-300"
                >
                  {code}
                </div>
              ))}
            </div>
          </div>

          {/* Step 3: Confirmation Code Verification */}
          <div className="bg-[#0c1222] border border-slate-800/90 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-400 font-bold text-xs flex items-center justify-center">
                3
              </span>
              <h2 className="text-base font-semibold text-white">Confirm & Activate</h2>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Enter the 6-digit code currently shown in your authenticator app to finalize enrollment.
            </p>

            <form onSubmit={handleConfirm} className="space-y-4">
              <div className="max-w-xs">
                <Label className="text-xs text-slate-300 font-medium">6-Digit Code</Label>
                <div className="relative mt-1">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <Input
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="123456"
                    maxLength={6}
                    autoFocus
                    className="pl-9 font-mono tracking-widest text-center text-lg bg-[#090d16] border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium gap-2"
                >
                  {submitting ? 'Verifying & Activating...' : 'Activate Two-Factor Authentication'}
                  <ArrowRight className="w-4 h-4" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={fetchSetup}
                  disabled={loading || submitting}
                  className="text-slate-400 hover:text-slate-200 text-xs gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Regenerate Secret
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

