/**
 * @file usePasswordFlow.ts
 * @description Hooks for forgot-password, reset-password, and change-password flows.
 * Field names and DTO shapes follow the spec exactly.
 */
"use client";

import { useState } from "react";
import { customInstance, ApiError, getErrorMessage } from "@/lib/api/client";

// ─── Forgot password ──────────────────────────────────────────────────────────

export function useForgotPassword() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const sendResetEmail = async (email: string) => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await customInstance("/api/v1/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? getErrorMessage(err)
          : "Could not send reset email. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return { sendResetEmail, isLoading, error, success };
}

// ─── Reset password ───────────────────────────────────────────────────────────

export function useResetPassword() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetPassword = async (token: string, newPassword: string) => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await customInstance("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
      });
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? getErrorMessage(err)
          : "Could not reset password. The link may have expired."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return { resetPassword, isLoading, error, success };
}

// ─── Change password ──────────────────────────────────────────────────────────

export function useChangePassword() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ) => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);
    try {
      await customInstance("/api/v1/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? getErrorMessage(err)
          : "Could not change password. Please verify your current password."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return { changePassword, isLoading, error, success };
}
