/**
 * @file page.tsx
 * @description Security & Session Management: Active device sessions, password changes, and token revocation.
 */
"use client";

import React, { Suspense, useState, useMemo } from "react";
import {
  Shield,
  Monitor,
  Smartphone,
  Tablet,
  Server,
  Trash2,
  LogOut,
  KeyRound,
  CheckCircle2,
  Clock,
  Globe,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorState } from "@/components/states/ErrorState";
import { PageShell, PageHeader, Toolbar, EmptyState, DataTable, ColumnDef } from "@/components/shared";
import {
  useAuthControllerGetSessions,
  useAuthControllerRevokeSession,
  useAuthControllerLogoutAll,
  useAuthControllerChangePassword,
  getAuthControllerGetSessionsQueryKey,
} from "@/lib/api/generated/auth/auth";
import { useAuthStore } from "@/stores/authStore";
import { useQueryClient } from "@tanstack/react-query";
import { handleApiError } from "@/lib/api/handleApiError";
import { unwrapArray } from "@/lib/api/unwrap";
import type { SessionResponseDto } from "@/lib/api/generated/model";

/* ─── Device & User-Agent Parser ──────────────────────────── */

interface ParsedUA {
  browser: string;
  os: string;
  type: "desktop" | "mobile" | "tablet" | "server";
}

function parseUserAgent(ua?: string | null): ParsedUA {
  if (!ua) {
    return { browser: "Unknown Browser", os: "Unknown Device", type: "desktop" };
  }
  const low = ua.toLowerCase();
  if (low === "node" || low.includes("axios") || low.includes("postman") || low.includes("curl")) {
    return { browser: "API / Automated Client", os: "Automated Script", type: "server" };
  }

  let browser = "Web Browser";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("Chrome/") && !ua.includes("Edg/")) browser = "Google Chrome";
  else if (ua.includes("Safari/") && !ua.includes("Chrome")) browser = "Apple Safari";
  else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("Opera/") || ua.includes("OPR/")) browser = "Opera";

  let os = "Desktop";
  let type: "desktop" | "mobile" | "tablet" | "server" = "desktop";

  if (ua.includes("Windows NT 10")) os = "Windows 10/11";
  else if (ua.includes("Windows NT")) os = "Windows";
  else if (ua.includes("Mac OS X")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";
  else if (ua.includes("Android")) {
    os = "Android";
    type = "mobile";
  } else if (ua.includes("iPhone")) {
    os = "iOS (iPhone)";
    type = "mobile";
  } else if (ua.includes("iPad")) {
    os = "iPadOS";
    type = "tablet";
  }

  return { browser, os, type };
}

function DeviceIcon({ type, className = "h-4 w-4" }: { type: ParsedUA["type"]; className?: string }) {
  switch (type) {
    case "mobile":
      return <Smartphone className={className} />;
    case "tablet":
      return <Tablet className={className} />;
    case "server":
      return <Server className={className} />;
    default:
      return <Monitor className={className} />;
  }
}

/* ─── Change Password Schema ──────────────────────────────── */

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

/* ─── Change Password Dialog ──────────────────────────────── */

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess?: () => void;
}

function ChangePasswordDialog({ open, onOpenChange, onSuccess }: ChangePasswordDialogProps) {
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
      toast.success("Password changed successfully — all other sessions revoked");
      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      handleApiError(err);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-primary" />
            <span>Change password</span>
          </DialogTitle>
          <DialogDescription>
            Updating your password will immediately revoke all other active sessions across your devices.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleChange)} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Current password <span className="text-destructive">*</span></label>
            <Input
              {...register("currentPassword")}
              type="password"
              autoComplete="current-password"
              className="h-9 text-sm"
              disabled={changePasswordMutation.isPending}
            />
            {errors.currentPassword && <p className="text-xs text-destructive">{errors.currentPassword.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">New password <span className="text-destructive">*</span></label>
            <Input
              {...register("newPassword")}
              type="password"
              autoComplete="new-password"
              className="h-9 text-sm"
              disabled={changePasswordMutation.isPending}
            />
            {errors.newPassword && <p className="text-xs text-destructive">{errors.newPassword.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Confirm new password <span className="text-destructive">*</span></label>
            <Input
              {...register("confirmPassword")}
              type="password"
              autoComplete="new-password"
              className="h-9 text-sm"
              disabled={changePasswordMutation.isPending}
            />
            {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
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
              {changePasswordMutation.isPending ? "Updating…" : "Update password"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Main Content ─────────────────────────────────────────── */

function SecurityContent() {
  const queryClient = useQueryClient();
  const { logout } = useAuthStore();

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [sessionToRevoke, setSessionToRevoke] = useState<SessionResponseDto | null>(null);
  const [revokeAllOpen, setRevokeAllOpen] = useState(false);

  const sessionsQuery = useAuthControllerGetSessions();
  const revokeSessionMutation = useAuthControllerRevokeSession();
  const logoutAllMutation = useAuthControllerLogoutAll();

  // Safely unwrap session array from API
  const sessions = useMemo(
    () => unwrapArray<SessionResponseDto>(sessionsQuery.data),
    [sessionsQuery.data]
  );

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getAuthControllerGetSessionsQueryKey() });

  const currentSession = useMemo(() => sessions.find((s) => s.isCurrent), [sessions]);
  const otherSessions = useMemo(() => sessions.filter((s) => !s.isCurrent), [sessions]);

  // Execute single session revocation
  async function confirmRevokeSingle() {
    if (!sessionToRevoke) return;
    try {
      await revokeSessionMutation.mutateAsync({ id: sessionToRevoke.id });
      await invalidate();
      toast.success("Session revoked successfully");
      setSessionToRevoke(null);
    } catch (err) {
      handleApiError(err);
    }
  }

  // Execute revoke all other sessions
  async function confirmRevokeAll() {
    try {
      await logoutAllMutation.mutateAsync();
      toast.success("All other sessions revoked");
      setRevokeAllOpen(false);
      await invalidate();
    } catch (err) {
      handleApiError(err);
    }
  }

  const [searchQuery, setSearchQuery] = useState("");

  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions;
    const q = searchQuery.toLowerCase().trim();
    return sessions.filter((s) => {
      const parsed = parseUserAgent(s.userAgent);
      return (
        parsed.browser.toLowerCase().includes(q) ||
        parsed.os.toLowerCase().includes(q) ||
        (s.userAgent?.toLowerCase().includes(q) ?? false) ||
        (s.ip?.toLowerCase().includes(q) ?? false) ||
        s.id.toLowerCase().includes(q)
      );
    });
  }, [sessions, searchQuery]);

  const columns = useMemo<ColumnDef<SessionResponseDto>[]>(
    () => [
      {
        id: "device",
        header: "Device / Browser",
        sortable: true,
        cell: (session) => {
          const parsed = parseUserAgent(session.userAgent);
          return (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground shrink-0 border border-border/50">
                <DeviceIcon type={parsed.type} className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-foreground text-xs truncate">
                    {parsed.browser}
                  </span>
                  <span className="text-[11px] text-muted-foreground font-medium">on {parsed.os}</span>
                  {session.isCurrent && (
                    <Badge variant="outline" className="text-[10px] h-4 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-semibold gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      This Device
                    </Badge>
                  )}
                </div>
                {session.userAgent && (
                  <p className="font-mono text-[10px] text-muted-foreground/75 truncate max-w-[340px]">
                    {session.userAgent}
                  </p>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "ip",
        header: "IP Address",
        cell: (session) => (
          <div className="flex items-center gap-1.5">
            <Globe className="h-3 w-3 text-muted-foreground/60 shrink-0" />
            <span className="font-mono text-xs text-foreground font-medium">
              {session.ip || "—"}
            </span>
          </div>
        ),
      },
      {
        id: "started",
        header: "Authenticated At",
        cell: (session) => (
          <div className="space-y-0.5">
            <span className="font-mono text-xs text-foreground block">
              {session.createdAt
                ? format(new Date(session.createdAt as unknown as string), "MMM d, yyyy HH:mm")
                : "—"}
            </span>
            <span className="text-[10px] text-muted-foreground block">
              Expires:{" "}
              {session.expiresAt
                ? format(new Date(session.expiresAt as unknown as string), "MMM d, yyyy")
                : "—"}
            </span>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <PageShell className="space-y-5 pb-12">
      <PageHeader
        title="Security & Sessions"
        subtitle="Manage authentication credentials, password security, and active device sessions."
        primaryAction={{
          label: "Change password",
          icon: KeyRound,
          onClick: () => setChangePasswordOpen(true),
        }}
        actions={
          otherSessions.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-4 rounded-lg text-xs font-semibold text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5 cursor-pointer"
              onClick={() => setRevokeAllOpen(true)}
              disabled={logoutAllMutation.isPending}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{logoutAllMutation.isPending ? "Revoking…" : `Revoke other sessions (${otherSessions.length})`}</span>
            </Button>
          ) : undefined
        }
      />

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Total Active Sessions</span>
            <Shield className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-1.5">{sessions.length}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {otherSessions.length > 0
              ? `${otherSessions.length} concurrent session(s) active`
              : "Single active session"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Current Device</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-sm font-semibold text-foreground mt-2 truncate">
            {currentSession
              ? `${parseUserAgent(currentSession.userAgent).browser} on ${parseUserAgent(currentSession.userAgent).os}`
              : "Active Web Client"}
          </p>
          <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
            IP: {currentSession?.ip || "127.0.0.1"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Account Protection</span>
            <Lock className="w-4 h-4 text-primary" />
          </div>
          <p className="text-sm font-semibold text-foreground mt-2">Password Protected</p>
          <button
            type="button"
            onClick={() => setChangePasswordOpen(true)}
            className="text-[11px] text-primary hover:underline font-medium mt-0.5 inline-block cursor-pointer"
          >
            Update password →
          </button>
        </div>
      </div>

      {/* Current Session Spotlight Card */}
      {currentSession && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                <DeviceIcon type={parseUserAgent(currentSession.userAgent).type} className="h-6 w-6" />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {parseUserAgent(currentSession.userAgent).browser} on {parseUserAgent(currentSession.userAgent).os}
                  </h3>
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-semibold text-[10px] gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Current Session
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  <span className="font-mono">IP: {currentSession.ip || "127.0.0.1"}</span>
                  <span>·</span>
                  <span>
                    Started:{" "}
                    {currentSession.createdAt
                      ? format(new Date(currentSession.createdAt as unknown as string), "MMM d, yyyy h:mm a")
                      : "Recently"}
                  </span>
                </div>
              </div>
            </div>

            <Badge variant="secondary" className="text-[10px] font-mono shrink-0">
              ID: {currentSession.id.slice(0, 10)}…
            </Badge>
          </div>
        </div>
      )}

      {/* Search Toolbar */}
      <Toolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter sessions by browser, operating system, or IP address…"
        hasActiveFilters={Boolean(searchQuery)}
        onResetAll={() => setSearchQuery("")}
      />

      {/* Active Sessions List / Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary" />
            <span>Active Device Sessions ({sessions.length})</span>
          </h3>
        </div>

        {sessionsQuery.isError ? (
          <ErrorState
            title="Failed to load sessions"
            message={(sessionsQuery.error as unknown as Error)?.message ?? "An error occurred while fetching device sessions"}
            onRetry={() => sessionsQuery.refetch()}
          />
        ) : !sessionsQuery.isLoading && sessions.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No active sessions found"
            description="You don't have any recorded device sessions. Please re-authenticate."
          />
        ) : !sessionsQuery.isLoading && filteredSessions.length === 0 ? (
          <EmptyState
            isFiltered
            title="No sessions match your search"
            description="No active sessions match the specified filter query."
            actionLabel="Clear filter"
            onAction={() => setSearchQuery("")}
          />
        ) : (
          <DataTable
            data={filteredSessions}
            columns={columns}
            isLoading={sessionsQuery.isLoading}
            keyExtractor={(s) => s.id}
            actions={(session) =>
              !session.isCurrent ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive shrink-0 gap-1.5 cursor-pointer"
                  onClick={() => setSessionToRevoke(session)}
                  disabled={revokeSessionMutation.isPending}
                  title="Revoke session"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Revoke</span>
                </Button>
              ) : null
            }
          />
        )}
      </div>

      {/* Change Password Modal */}
      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
        onSuccess={invalidate}
      />

      {/* Confirm Single Session Revocation */}
      <ConfirmDialog
        isOpen={!!sessionToRevoke}
        onOpenChange={(open) => !open && setSessionToRevoke(null)}
        title="Revoke device session?"
        description={
          sessionToRevoke ? (
            <div className="space-y-2 text-xs">
              <p>
                Are you sure you want to revoke this session? The device will be immediately logged out and will require new authentication credentials.
              </p>
              <div className="p-2.5 rounded bg-muted/50 border border-border/60 font-mono text-[11px] space-y-1">
                <p><strong>Device:</strong> {parseUserAgent(sessionToRevoke.userAgent).browser} on {parseUserAgent(sessionToRevoke.userAgent).os}</p>
                <p><strong>IP:</strong> {sessionToRevoke.ip || "127.0.0.1"}</p>
              </div>
            </div>
          ) : ""
        }
        confirmText="Revoke session"
        cancelText="Keep session"
        variant="destructive"
        isLoading={revokeSessionMutation.isPending}
        onConfirm={confirmRevokeSingle}
      />

      {/* Confirm Revoke All Other Sessions */}
      <ConfirmDialog
        isOpen={revokeAllOpen}
        onOpenChange={setRevokeAllOpen}
        title={`Revoke all other ${otherSessions.length} session(s)?`}
        description="This will terminate all concurrent logins across other browsers, phones, and workstations. Your current session will remain active."
        confirmText="Revoke all other sessions"
        cancelText="Cancel"
        variant="destructive"
        isLoading={logoutAllMutation.isPending}
        onConfirm={confirmRevokeAll}
      />
    </PageShell>
  );
}

export default function SecurityPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-4">
          <Skeleton className="h-8 w-40" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <div className="space-y-2">
            {[1, 2, 3].map((n) => <Skeleton key={n} className="h-16 w-full rounded-lg" />)}
          </div>
        </PageShell>
      }
    >
      <SecurityContent />
    </Suspense>
  );
}
