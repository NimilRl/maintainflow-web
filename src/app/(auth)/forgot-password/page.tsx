/**
 * @file page.tsx
 * @description Forgot-password page. Submits email to POST /auth/forgot-password.
 * Always shows success to prevent user enumeration (mirrors backend behaviour).
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft } from "lucide-react";
import { forgotPasswordSchema, ForgotPasswordFormValues } from "@/features/auth/types";
import { useForgotPassword } from "@/features/auth/hooks/usePasswordFlow";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/states/ErrorState";

export default function ForgotPasswordPage() {
  const { sendResetEmail, isLoading, error, success } = useForgotPassword();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    await sendResetEmail(values.email);
    setSubmitted(true);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border border-border/80 bg-card/95 backdrop-blur-md p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground font-black text-base shadow-xs mb-1">
            M
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            Reset your password
          </h1>
          <p className="text-xs text-muted-foreground">
            Enter your email and we&apos;ll send a reset link.
          </p>
        </div>

        {(submitted && success) ? (
          <div className="rounded-md border border-border/60 bg-muted/40 p-4 text-center text-sm text-foreground">
            <p className="font-medium">Check your inbox</p>
            <p className="text-xs text-muted-foreground mt-1">
              If an account exists for that email, a reset link has been sent.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <ErrorState title="Error" message={error} className="p-3 text-xs" />
            )}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-foreground/90">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                {...register("email")}
                aria-invalid={!!errors.email}
                className="h-9 px-3 text-sm bg-background border-border/80"
              />
              {errors.email && (
                <p className="text-[11px] text-destructive font-medium">{errors.email.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center justify-center gap-2 w-full h-9 px-4 rounded-md bg-primary hover:bg-primary/95 text-primary-foreground text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send reset link"}
            </button>
          </form>
        )}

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
