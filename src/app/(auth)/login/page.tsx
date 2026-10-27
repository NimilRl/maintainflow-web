/**
 * @file page.tsx
 * @description Authentication login route page.
 * Composes LoginBackground and LoginForm with useLogin hook for real backend authentication.
 */
"use client";

import React from "react";
import Link from "next/link";
import { LoginForm, LoginBackground, useLogin } from "@/features/auth";
import { LoginFormValues } from "@/features/auth/types";

export default function LoginPage() {
  const { login, isLoading } = useLogin();

  const handleLogin = async (values: LoginFormValues) => {
    await login(values);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      {/* Subtle ambient animated mesh background */}
      <LoginBackground />

      {/* Crisp centered login card */}
      <div className="relative w-full max-w-sm rounded-lg border border-border/80 bg-card/95 backdrop-blur-md px-4 py-6 sm:px-6 sm:py-8 shadow-xs">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground font-black text-base shadow-xs mb-1">
            M
          </div>
          <div className="space-y-0.5">
            <h1 className="text-lg font-bold tracking-tight text-foreground">
              Sign in to MaintainFlow
            </h1>
            <p className="text-xs text-muted-foreground">
              Computerized Maintenance Management System
            </p>
          </div>
        </div>

        {/* Login form with live backend submission */}
        <LoginForm onSubmit={handleLogin} isLoading={isLoading} />

        {/* Sign up & demo credentials indicator */}
        <div className="mt-6 pt-4 border-t border-border/60 text-center space-y-2.5">
          <p className="text-xs text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-primary hover:underline transition-colors"
            >
              Sign up
            </Link>
          </p>
          <div className="flex items-center justify-center gap-3 text-[11px] text-muted-foreground">
            <Link
              href="/forgot-password"
              className="hover:text-foreground transition-colors hover:underline"
            >
              Forgot password?
            </Link>
            <span aria-hidden="true">•</span>
            <span className="font-mono text-[10px]">
              Demo: <span className="text-foreground">admin@demo.com</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
