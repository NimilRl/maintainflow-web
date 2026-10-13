/**
 * @file page.tsx
 * @description Public invite-acceptance page. Reads inviteToken from ?token=
 * query param and submits to POST /users/accept-invite with { inviteToken, password }.
 */
"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft } from "lucide-react";
import { acceptInviteSchema, AcceptInviteFormValues } from "@/features/auth/types";
import { useAcceptInvite } from "@/features/auth/hooks/useAcceptInvite";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/states/ErrorState";

function AcceptInviteForm() {
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("token") ?? "";
  const { acceptInvite, isLoading, error, success } = useAcceptInvite();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AcceptInviteFormValues>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { inviteToken },
  });

  const onSubmit = async (values: AcceptInviteFormValues) => {
    await acceptInvite(values.inviteToken, values.password);
  };

  if (success) {
    return (
      <div className="rounded-md border border-border/60 bg-muted/40 p-4 text-center text-sm">
        <p className="font-medium text-foreground">Account activated</p>
        <p className="text-xs text-muted-foreground mt-1">Redirecting to sign in…</p>
      </div>
    );
  }

  const hasToken = !!inviteToken;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {!hasToken && (
        <ErrorState
          title="Invalid link"
          message="No invite token found. Please use the link from your invitation email."
          className="p-3 text-xs"
        />
      )}
      {error && <ErrorState title="Error" message={error} className="p-3 text-xs" />}

      <input type="hidden" {...register("inviteToken")} />

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-xs font-medium text-foreground/90">
          Choose a password
        </label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          {...register("password")}
          aria-invalid={!!errors.password}
          className="h-9 px-3 text-sm bg-background border-border/80"
        />
        {errors.password && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.password.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading || !hasToken}
        className="flex items-center justify-center gap-2 w-full h-9 px-4 rounded-md bg-primary hover:bg-primary/95 text-primary-foreground text-sm font-medium transition-colors disabled:opacity-50"
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          "Activate account"
        )}
      </button>
    </form>
  );
}

export default function AcceptInvitePage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border border-border/80 bg-card/95 backdrop-blur-md p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground font-black text-base shadow-xs mb-1">
            M
          </div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            You&apos;re invited to MaintainFlow
          </h1>
          <p className="text-xs text-muted-foreground">
            Set a password to activate your account.
          </p>
        </div>
        <Suspense fallback={<div className="h-20 animate-pulse rounded bg-muted" />}>
          <AcceptInviteForm />
        </Suspense>
        <div className="mt-6 pt-4 border-t border-border/60 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            Already have an account? Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
