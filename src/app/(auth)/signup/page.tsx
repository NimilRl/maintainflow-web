/**
 * @file page.tsx
 * @description Organization registration & admin user signup route.
 * Connects SignupForm to the real backend POST /api/v1/auth/signup via useSignup.
 */
"use client";

import React from "react";
import Link from "next/link";
import { SignupForm, LoginBackground, useSignup } from "@/features/auth";
import type { SignupFormValues } from "@/features/auth/types";

export default function SignupPage() {
  const { signup, isLoading } = useSignup();

  const handleSignup = async (values: SignupFormValues) => {
    await signup(values);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
      {/* Subtle ambient animated mesh background */}
      <LoginBackground />

      {/* Crisp centered signup card */}
      <div className="relative w-full max-w-md rounded-lg border border-border/80 bg-card/95 backdrop-blur-md px-4 py-6 sm:px-6 sm:py-8 shadow-xs">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <Link
            href="/login"
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground font-black text-base shadow-xs mb-1 hover:opacity-90 transition-opacity"
            aria-label="MaintainFlow Home"
          >
            M
          </Link>
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Create your organization
            </h1>
            <p className="text-xs text-muted-foreground">
              Start managing assets, work orders, and maintenance workflows
            </p>
          </div>
        </div>

        {/* Signup form with live backend submission */}
        <SignupForm onSubmit={handleSignup} isLoading={isLoading} />
      </div>
    </div>
  );
}
