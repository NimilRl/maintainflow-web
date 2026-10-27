/**
 * @file SignupForm.tsx
 * @description Registration form for creating a new company organization and admin user.
 * Captures email, password, name, organization name, and optional facility name / timezone.
 * Uses react-hook-form + zodResolver with design token styles and smooth micro-interactions.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Loader2, Building, User, Mail, Lock, Globe } from "lucide-react";
import { signupSchema, SignupFormValues } from "../types";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/states/ErrorState";

export interface SignupFormProps {
  onSubmit: (values: SignupFormValues) => Promise<void> | void;
  isLoading?: boolean;
}

export function SignupForm({ onSubmit, isLoading = false }: SignupFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const userTimezone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    mode: "onBlur",
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      companyName: "",
      siteName: "Main Facility",
      timezone: userTimezone,
    },
  });

  const isBusy = isLoading || isSubmitting;

  const handleFormSubmit = async (values: SignupFormValues) => {
    try {
      setSubmitError(null);
      await onSubmit(values);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Failed to create account. Please verify your details.");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-3.5 w-full">
      {submitError && (
        <ErrorState
          title="Registration Issue"
          message={submitError}
          className="p-3 text-xs"
        />
      )}

      {/* Name Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="space-y-1">
          <label
            htmlFor="firstName"
            className="text-xs font-medium text-foreground/90 select-none flex items-center gap-1.5"
          >
            <User className="w-3.5 h-3.5 text-muted-foreground opacity-80" />
            First name <span className="text-destructive">*</span>
          </label>
          <Input
            id="firstName"
            type="text"
            autoComplete="given-name"
            placeholder="Jane"
            {...register("firstName")}
            aria-invalid={!!errors.firstName}
            className={`h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary ${
              errors.firstName ? "border-destructive focus-visible:ring-destructive" : ""
            }`}
          />
          {errors.firstName && (
            <p className="text-[11px] text-destructive font-medium">{errors.firstName.message}</p>
          )}
        </div>

        <div className="space-y-1">
          <label
            htmlFor="lastName"
            className="text-xs font-medium text-foreground/90 select-none"
          >
            Last name <span className="text-destructive">*</span>
          </label>
          <Input
            id="lastName"
            type="text"
            autoComplete="family-name"
            placeholder="Doe"
            {...register("lastName")}
            aria-invalid={!!errors.lastName}
            className={`h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary ${
              errors.lastName ? "border-destructive focus-visible:ring-destructive" : ""
            }`}
          />
          {errors.lastName && (
            <p className="text-[11px] text-destructive font-medium">{errors.lastName.message}</p>
          )}
        </div>
      </div>

      {/* Work Email */}
      <div className="space-y-1 text-left">
        <label
          htmlFor="email"
          className="text-xs font-medium text-foreground/90 select-none flex items-center gap-1.5"
        >
          <Mail className="w-3.5 h-3.5 text-muted-foreground opacity-80" />
          Work email <span className="text-destructive">*</span>
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="jane@acme-corp.com"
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

      {/* Password */}
      <div className="space-y-1 text-left">
        <label
          htmlFor="password"
          className="text-xs font-medium text-foreground/90 select-none flex items-center gap-1.5"
        >
          <Lock className="w-3.5 h-3.5 text-muted-foreground opacity-80" />
          Password <span className="text-destructive">*</span>
        </label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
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

      {/* Organization Name */}
      <div className="space-y-1 text-left">
        <label
          htmlFor="companyName"
          className="text-xs font-medium text-foreground/90 select-none flex items-center gap-1.5"
        >
          <Building className="w-3.5 h-3.5 text-muted-foreground opacity-80" />
          Company / Organization name <span className="text-destructive">*</span>
        </label>
        <Input
          id="companyName"
          type="text"
          autoComplete="organization"
          placeholder="Acme Industrial Manufacturing"
          {...register("companyName")}
          aria-invalid={!!errors.companyName}
          className={`h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary ${
            errors.companyName ? "border-destructive focus-visible:ring-destructive" : ""
          }`}
        />
        {errors.companyName && (
          <p className="text-[11px] text-destructive font-medium">{errors.companyName.message}</p>
        )}
      </div>

      {/* Initial Facility (Optional) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        <div className="space-y-1">
          <label
            htmlFor="siteName"
            className="text-xs font-medium text-foreground/90 select-none"
          >
            First Facility / Site <span className="text-muted-foreground font-normal">(optional)</span>
          </label>
          <Input
            id="siteName"
            type="text"
            placeholder="Main Facility"
            {...register("siteName")}
            className="h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="timezone"
            className="text-xs font-medium text-foreground/90 select-none flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5 text-muted-foreground opacity-80" />
            Timezone
          </label>
          <Input
            id="timezone"
            type="text"
            placeholder="America/New_York"
            {...register("timezone")}
            className="h-9 px-3 text-sm bg-background border-border/80 transition-colors focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Submit Button */}
      <motion.button
        type="submit"
        disabled={isBusy}
        whileTap={shouldReduceMotion ? {} : { scale: 0.985 }}
        transition={{ duration: 0.15 }}
        className="flex items-center justify-center gap-2 w-full h-9 px-4 mt-3 rounded-md bg-primary hover:bg-primary/95 text-primary-foreground text-sm font-medium transition-colors shadow-xs disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
      >
        {isBusy ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Creating organization...</span>
          </>
        ) : (
          <>
            <span>Create organization</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-80" />
          </>
        )}
      </motion.button>

      {/* Terms Notice */}
      <p className="text-[11px] text-muted-foreground text-center pt-1 leading-relaxed">
        By continuing, you agree to MaintainFlow&apos;s Terms of Service and Privacy Policy.
      </p>

      {/* Link to Login */}
      <div className="pt-2 text-center border-t border-border/60">
        <p className="text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </form>
  );
}

export default SignupForm;
