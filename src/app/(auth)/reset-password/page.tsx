/**
 * @file page.tsx
 * @description Reset-password page. Reads token from ?token= query param and
 * submits to POST /auth/reset-password with { token, newPassword }.
 */
"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft } from "lucide-react";
import { resetPasswordSchema, ResetPasswordFormValues } from "@/features/auth/types";
import { useResetPassword } from "@/features/auth/hooks/usePasswordFlow";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/states/ErrorState";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") ?? "";
  const { resetPassword, isLoading, error, success } = useResetPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    await resetPassword(values.token, values.newPassword);
    if (!error) {
      setTimeout(() => router.push("/login"), 2000);
    }
  };

  if (success) {
    return (
      <div className="rounded-md border border-border/60 bg-muted/40 p-4 text-center text-sm">
        <p className="font-medium text-foreground">Password updated</p>
        <p className="text-xs text-muted-foreground mt-1">Redirecting to sign in…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {!token && (
        <ErrorState
          title="Invalid link"
          message="No reset token found. Please use the link from your email."
          className="p-3 text-xs"
        />
      )}
      {error && <ErrorState title="Error" message={error} className="p-3 text-xs" />}

      <input type="hidden" {...register("token")} />

      <div className="space-y-1.5">
        <label htmlFor="newPassword" className="text-xs font-medium text-foreground/90">
          New password
        </label>
        <Input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          {...register("newPassword")}
          aria-invalid={!!errors.newPassword}
          className="h-9 px-3 text-sm bg-background border-border/80"
        />
        {errors.newPassword && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.newPassword.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading || !token}
        className="flex items-center justify-center gap-2 w-full h-9 px-4 rounded-md bg-primary hover:bg-primary/95 text-primary-foreground text-sm font-medium transition-colors disabled:opacity-50"
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Set new password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border border-border/80 bg-card/95 backdrop-blur-md p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground font-black text-base shadow-xs mb-1">
            M
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            Set a new password
          </h1>
        </div>
        <Suspense fallback={<div className="h-20 animate-pulse rounded bg-muted" />}>
          <ResetPasswordForm />
        </Suspense>
        <div className="mt-6 pt-4 border-t border-border/60 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
