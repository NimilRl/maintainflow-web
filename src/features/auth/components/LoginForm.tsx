/**
 * @file LoginForm.tsx
 * @description Authentication login form. Collects email, password, and optional
 * company slug. When an email belongs to multiple tenants, intercepts HTTP 409
 * and displays the WorkspacePickerModal to let the user choose their workspace.
 */
"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Loader2 } from "lucide-react";
import { loginSchema, LoginFormValues } from "../types";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/states/ErrorState";
import { WorkspacePickerModal } from "./WorkspacePickerModal";
import { getKnownWorkspaces, type KnownWorkspace } from "../utils/workspaceStorage";

export interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => Promise<void> | void;
  isLoading?: boolean;
}

export function LoginForm({ onSubmit, isLoading = false }: LoginFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [knownWorkspaces, setKnownWorkspaces] = useState<KnownWorkspace[]>([]);
  const [pendingValues, setPendingValues] = useState<{ email: string; password: string } | null>(null);
  const [isSelectingWorkspace, setIsSelectingWorkspace] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "admin@demo.com",
      password: "",
      companySlug: "",
    },
  });

  const isBusy = isLoading || isSubmitting || isSelectingWorkspace;

  const handleFormSubmit = async (values: LoginFormValues) => {
    try {
      setSubmitError(null);
      await onSubmit(values);
    } catch (err: unknown) {
      // Intercept 409 TENANT_REQUIRED (multiple organizations for this email)
      const isTenantRequired =
        (err as { status?: number })?.status === 409 ||
        (err as { code?: string })?.code === "TENANT_REQUIRED" ||
        (err instanceof Error &&
          (err.message.includes("TENANT_REQUIRED") ||
            err.message.includes("Multiple accounts match") ||
            err.message.includes("No workspace selected") ||
            err.message.includes("409")));

      if (isTenantRequired) {
        setPendingValues({ email: values.email, password: values.password });
        setKnownWorkspaces(getKnownWorkspaces(values.email));
        setIsWorkspaceModalOpen(true);
        return;
      }

      if (err instanceof Error) {
        if (
          (err as { status?: number })?.status === 401 ||
          err.message.includes("session has expired")
        ) {
          setSubmitError("Invalid email or password. Please try again.");
        } else {
          setSubmitError(err.message);
        }
      } else {
        setSubmitError("Invalid email or password. Please try again.");
      }
    }
  };

  const handleSelectWorkspace = async (slug: string) => {
    if (!pendingValues) return;
    setIsSelectingWorkspace(true);
    try {
      await onSubmit({
        email: pendingValues.email,
        password: pendingValues.password,
        companySlug: slug,
      });
      setIsWorkspaceModalOpen(false);
    } finally {
      setIsSelectingWorkspace(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 w-full">
        {submitError && (
          <ErrorState
            title="Authentication Failed"
            message={submitError}
            className="p-3 text-xs"
          />
        )}

        <div className="space-y-1.5 text-left">
          <label
            htmlFor="email"
            className="text-xs font-medium text-foreground/90 select-none"
          >
            Email address
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            {...register("email")}
            aria-invalid={!!errors.email}
            className={`h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary ${
              errors.email ? "border-destructive focus-visible:ring-destructive" : ""
            }`}
          />
          {errors.email && (
            <p className="text-[11px] text-destructive font-medium">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5 text-left">
          <label
            htmlFor="password"
            className="text-xs font-medium text-foreground/90 select-none"
          >
            Password
          </label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            {...register("password")}
            aria-invalid={!!errors.password}
            className={`h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary ${
              errors.password ? "border-destructive focus-visible:ring-destructive" : ""
            }`}
          />
          {errors.password && (
            <p className="text-[11px] text-destructive font-medium">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-1.5 text-left">
          <label
            htmlFor="companySlug"
            className="text-xs font-medium text-foreground/90 select-none"
          >
            Company{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </label>
          <Input
            id="companySlug"
            type="text"
            autoComplete="organization"
            placeholder="acme-industrial"
            {...register("companySlug")}
            className="h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
          />
          <p className="text-[11px] text-muted-foreground">
            Only required if multiple tenants share your email address.
          </p>
        </div>

        <motion.button
          type="submit"
          disabled={isBusy}
          whileTap={shouldReduceMotion ? {} : { scale: 0.985 }}
          transition={{ duration: 0.15 }}
          className="flex items-center justify-center gap-2 w-full h-9 px-4 mt-2 rounded-md bg-primary hover:bg-primary/95 text-primary-foreground text-sm font-medium transition-colors shadow-xs disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
        >
          {isBusy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign in to workspace</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-80" />
            </>
          )}
        </motion.button>
      </form>

      <WorkspacePickerModal
        isOpen={isWorkspaceModalOpen}
        onOpenChange={setIsWorkspaceModalOpen}
        email={pendingValues?.email || ""}
        knownWorkspaces={knownWorkspaces}
        onSelectWorkspace={handleSelectWorkspace}
        isLoading={isSelectingWorkspace}
      />
    </>
  );
}

export default LoginForm;
