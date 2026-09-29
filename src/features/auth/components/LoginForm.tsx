/**
 * @file LoginForm.tsx
 * @description Authentication login form component with Calm Precision styling and micro-interactions.
 * Uses React Hook Form + Zod schema validation. Button includes press micro-interaction.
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

export interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => Promise<void> | void;
  isLoading?: boolean;
}

export function LoginForm({ onSubmit, isLoading = false }: LoginFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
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
    },
  });

  const isBusy = isLoading || isSubmitting;

  const handleFormSubmit = async (values: LoginFormValues) => {
    try {
      setSubmitError(null);
      await onSubmit(values);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Failed to sign in. Please verify your credentials.");
      }
    }
  };

  return (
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
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="text-xs font-medium text-foreground/90 select-none"
          >
            Password
          </label>
        </div>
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
  );
}

export default LoginForm;
