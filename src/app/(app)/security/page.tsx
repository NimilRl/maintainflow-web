"use client";

import React, { Suspense, useState } from "react";
import { Shield, Monitor, Trash2, LogOut, KeyRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";
import {
  useAuthControllerGetSessions,
  useAuthControllerRevokeSession,
  useAuthControllerLogoutAll,
  useAuthControllerChangePassword,
} from "@/lib/api/generated/auth/auth";
import { useAuthStore } from "@/stores/authStore";
import { useQueryClient } from "@tanstack/react-query";
import { getAuthControllerGetSessionsQueryKey } from "@/lib/api/generated/auth/auth";
import { handleApiError } from "@/lib/api/handleApiError";
import type { SessionResponseDto } from "@/lib/api/generated/model";
import { cn } from "@/lib/utils";

/* ─── Schemas ─────────────────────────────────────────────── */

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password required"),
    newPassword: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

/* ─── Change password dialog ──────────────────────────────── */

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
  const changePasswordMutation = useAuthControllerChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function handleChange(values: ChangePasswordValues) {
    try {
      await changePasswordMutation.mutateAsync({
        data: { currentPassword: values.currentPassword, newPassword: values.newPassword },
      });
      toast.success("Password changed — all other sessions revoked");
      reset();
      onOpenChange(false);
    } catch (err) {
      handleApiError(err);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Changing your password will revoke all other active sessions.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleChange)} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Current password <span className="text-danger">*</span></label>
            <Input
              {...register("currentPassword")}
              type="password"
              autoComplete="current-password"
              className="h-9 text-sm"
              disabled={changePasswordMutation.isPending}
            />
            {errors.currentPassword && <p className="text-xs text-danger">{errors.currentPassword.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">New password <span className="text-danger">*</span></label>
            <Input
              {...register("newPassword")}
              type="password"
              autoComplete="new-password"
              className="h-9 text-sm"
              disabled={changePasswordMutation.isPending}
            />
            {errors.newPassword && <p className="text-xs text-danger">{errors.newPassword.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Confirm new password <span className="text-danger">*</span></label>
            <Input
              {...register("confirmPassword")}
              type="password"
              autoComplete="new-password"
              className="h-9 text-sm"
              disabled={changePasswordMutation.isPending}
            />
            {errors.confirmPassword && <p className="text-xs text-danger">{errors.confirmPassword.message}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={changePasswordMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={changePasswordMutation.isPending}>
              {changePasswordMutation.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function SecurityContent() {
  const queryClient = useQueryClient();
  const { logout } = useAuthStore();

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const sessionsQuery = useAuthControllerGetSessions();
  const revokeSessionMutation = useAuthControllerRevokeSession();
  const logoutAllMutation = useAuthControllerLogoutAll();

  const sessions: SessionResponseDto[] = (() => {
    const raw = sessionsQuery.data as { data?: SessionResponseDto[]; status?: number } | undefined;
    if (raw?.status === 200 && Array.isArray(raw.data)) return raw.data;
    return [];
  })();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getAuthControllerGetSessionsQueryKey() });

  async function handleRevokeSession(id: string) {
    try {
      await revokeSessionMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Session revoked");
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleLogoutAll() {
    if (!confirm("Revoke all sessions? You will be logged out immediately.")) return;
    try {
      await logoutAllMutation.mutateAsync();
      toast.success("All sessions revoked");
      logout();
    } catch (err) {
      handleApiError(err);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Security</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage your password and active sessions.
        </p>
      </div>

      {/* Password section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Password</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => setChangePasswordOpen(true)}
          >
            Change password
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Changing your password will immediately revoke all other active sessions.
        </p>
      </section>

      {/* Sessions section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Active sessions</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5 text-danger border-danger/30 hover:bg-danger/10"
            onClick={handleLogoutAll}
            disabled={logoutAllMutation.isPending}
          >
            <LogOut className="h-3.5 w-3.5" />
            {logoutAllMutation.isPending ? "Revoking…" : "Revoke all"}
          </Button>
        </div>

        {sessionsQuery.isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-16 w-full rounded-lg" />)}
          </div>
        ) : sessionsQuery.isError ? (
          <ErrorState
            title="Failed to load sessions"
            message={(sessionsQuery.error as unknown as Error)?.message ?? "An error occurred"}
            onRetry={() => sessionsQuery.refetch()}
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No active sessions"
            description="You don't have any active sessions."
          />
        ) : (
          <div className="divide-y divide-border/60 rounded-lg border border-border bg-card overflow-hidden">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center gap-3 px-4 py-3"
              >
                <Monitor className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs font-medium truncate">
                      {session.userAgent ?? "Unknown device"}
                    </p>
                    {session.isCurrent && (
                      <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border bg-success/10 text-success border-success/30">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground font-mono flex-wrap">
                    {session.ip && <span>{session.ip}</span>}
                    {session.createdAt && (
                      <span>
                        Started{" "}
                        {format(new Date(session.createdAt as unknown as string), "MMM d, yyyy HH:mm")}
                      </span>
                    )}
                    {session.expiresAt && (
                      <span>
                        Expires{" "}
                        {format(new Date(session.expiresAt as unknown as string), "MMM d, yyyy")}
                      </span>
                    )}
                  </div>
                </div>
                {!session.isCurrent && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "h-7 w-7 text-danger hover:text-danger shrink-0",
                      revokeSessionMutation.isPending && "opacity-50 pointer-events-none"
                    )}
                    onClick={() => handleRevokeSession(session.id)}
                    aria-label="Revoke session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <ChangePasswordDialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
    </div>
  );
}

export default function SecurityPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-3xl mx-auto">
          <Skeleton className="h-8 w-40" />
          <div className="space-y-2">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-16 w-full rounded-lg" />)}
          </div>
        </div>
      }
    >
      <SecurityContent />
    </Suspense>
  );
}
