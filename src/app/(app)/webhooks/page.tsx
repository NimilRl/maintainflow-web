"use client";

import React, { Suspense, useState, useMemo } from "react";
import { Webhook, Plus, Trash2, ChevronDown, ChevronRight, Copy, CheckCircle, AlertTriangle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PageShell, PageHeader, Toolbar, EmptyState, DataTable, ColumnDef, ToolbarFilterConfig } from "@/components/shared";
import { ErrorState } from "@/components/states/ErrorState";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  useWebhooksControllerCreateWebhook,
  useWebhooksControllerGetDeliveryLogs,
  getWebhooksControllerListWebhooksQueryKey,
} from "@/lib/api/generated/webhooks/webhooks";
import { handleApiError } from "@/lib/api/handleApiError";
import { unwrapArray } from "@/lib/api/unwrap";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import {
  useWebhooks,
  COMMON_WEBHOOK_EVENTS,
  webhookSchema,
  type WebhookFormValues,
  type WebhookResponseDto,
  type WebhookDeliveryLogDto,
} from "@/features/webhooks";

function extractLogs(raw: unknown): WebhookDeliveryLogDto[] {
  return unwrapArray<WebhookDeliveryLogDto>(raw);
}

/* ─── Secret reveal panel ─────────────────────────────────── */

interface SecretPanelProps {
  secret: string;
  onDismiss: () => void;
}

function SecretPanel({ secret, onDismiss }: SecretPanelProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <div className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Save your signing secret now</p>
          <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
            This secret is shown <strong>only once</strong> and cannot be retrieved later. Copy it and store it securely.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <code className="flex-1 min-w-0 truncate rounded bg-amber-100 dark:bg-amber-900/30 border border-amber-300/50 px-3 py-1.5 text-xs font-mono text-amber-900 dark:text-amber-200">
          {secret}
        </code>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 shrink-0 border-amber-400 hover:bg-amber-100"
          onClick={handleCopy}
        >
          {copied ? <CheckCircle className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied!" : "Copy"}
        </Button>
      </div>
      <Button variant="ghost" size="sm" className="text-xs h-7" onClick={onDismiss}>
        I&rsquo;ve saved it — dismiss
      </Button>
    </div>
  );
}

/* ─── Create dialog ───────────────────────────────────────── */

interface CreateWebhookDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (secret: string) => void;
}

function CreateWebhookDialog({ open, onOpenChange, onCreated }: CreateWebhookDialogProps) {
  const queryClient = useQueryClient();
  const createMutation = useWebhooksControllerCreateWebhook();
  const queryKey = getWebhooksControllerListWebhooksQueryKey();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WebhookFormValues>({ resolver: zodResolver(webhookSchema) });

  const rawEvents = watch("events") || "";
  const selectedEvents = useMemo(
    () => rawEvents.split(/[\n,]+/).map((e) => e.trim()).filter(Boolean),
    [rawEvents]
  );

  function toggleEvent(ev: string) {
    let next: string[];
    if (selectedEvents.includes(ev)) {
      next = selectedEvents.filter((e) => e !== ev);
    } else {
      next = [...selectedEvents, ev];
    }
    setValue("events", next.join("\n"), { shouldValidate: true });
  }

  async function handleSave(values: WebhookFormValues) {
    try {
      const events = values.events
        .split(/[\n,]+/)
        .map((e) => e.trim())
        .filter(Boolean);
      const result = await createMutation.mutateAsync({
        data: {
          url: values.url,
          // API spec has events as string[][] — wrap each string in an array per generated type
          events: events as unknown as string[][],
          description: values.description || undefined,
        },
      });
      queryClient.invalidateQueries({ queryKey });
      const secret = (result as { data?: WebhookResponseDto })?.data?.secret
        ?? (result as unknown as WebhookResponseDto)?.secret
        ?? "";
      reset();
      onOpenChange(false);
      if (secret) onCreated(secret);
      else toast.success("Webhook created");
    } catch (err) {
      handleApiError(err);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New webhook</DialogTitle>
          <DialogDescription>
            Receive HTTP POST callbacks for selected events. A signing secret will be shown once after creation.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Callback URL <span className="text-danger">*</span></label>
            <Input
              {...register("url")}
              placeholder="https://your-service.example.com/webhooks"
              className="h-9 text-sm"
              disabled={createMutation.isPending}
              type="url"
            />
            {errors.url && <p className="text-xs text-danger">{errors.url.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Events <span className="text-danger">*</span></label>
            <p className="text-[10px] text-muted-foreground">Select from common events below or type custom event names (one per line or comma-separated).</p>
            <Textarea
              {...register("events")}
              placeholder={COMMON_WEBHOOK_EVENTS.join("\n")}
              className="text-xs font-mono min-h-[80px] resize-none"
              disabled={createMutation.isPending}
            />
            {errors.events && <p className="text-xs text-danger">{errors.events.message}</p>}
            <div className="flex flex-wrap gap-1 mt-1">
              {COMMON_WEBHOOK_EVENTS.map((ev) => {
                const active = selectedEvents.includes(ev);
                return (
                  <Badge
                    key={ev}
                    variant={active ? "default" : "outline"}
                    className={`text-[10px] cursor-pointer font-mono transition-colors select-none ${
                      active ? "bg-primary text-primary-foreground hover:bg-primary/90" : "hover:bg-muted"
                    }`}
                    onClick={() => toggleEvent(ev)}
                  >
                    {active ? `✓ ${ev}` : `+ ${ev}`}
                  </Badge>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Description</label>
            <Input
              {...register("description")}
              placeholder="e.g. Notify Slack on WO changes"
              className="h-9 text-sm"
              disabled={createMutation.isPending}
              maxLength={500}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create webhook"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Delivery log row ────────────────────────────────────── */

function statusColor(code: number | null | undefined): string {
  if (!code) return "text-muted-foreground";
  if (code >= 200 && code < 300) return "text-success";
  if (code >= 400) return "text-danger";
  return "text-warning";
}

interface DeliveryLogsProps {
  webhookId: string;
}

function DeliveryLogs({ webhookId }: DeliveryLogsProps) {
  const logsQuery = useWebhooksControllerGetDeliveryLogs(webhookId);
  const logs = extractLogs(logsQuery.data);

  if (logsQuery.isLoading) return <Skeleton className="h-8 w-full mt-1" />;
  if (logs.length === 0) return <p className="text-[10px] text-muted-foreground px-1 mt-1">No deliveries yet.</p>;

  return (
    <div className="space-y-0.5 mt-1 max-h-48 overflow-y-auto">
      {logs.map((log) => (
        <div key={log.id} className="flex items-start gap-3 text-[10px] px-1 py-0.5 rounded hover:bg-muted/30">
          <span className="font-mono text-muted-foreground shrink-0 w-36 truncate">
            {new Date(log.createdAt).toLocaleString()}
          </span>
          <span className="font-medium truncate flex-1">{log.eventType}</span>
          <span className={`font-mono shrink-0 ${statusColor(log.statusCode)}`}>
            {log.statusCode ?? "—"}
          </span>
          {log.durationMs != null && (
            <span className="text-muted-foreground shrink-0">{log.durationMs}ms</span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ─── Webhook row ─────────────────────────────────────────── */

interface WebhookRowProps {
  webhook: WebhookResponseDto;
  canManage: boolean;
  onDelete: () => void;
  isDeleting: boolean;
}

function WebhookRow({ webhook, canManage, onDelete, isDeleting }: WebhookRowProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="flex items-start gap-3 px-4 py-3">
        <button
          className="mt-0.5 text-muted-foreground hover:text-foreground"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "Collapse" : "Expand"}
        >
          {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium font-mono truncate">{webhook.url}</p>
            <Badge
              variant={webhook.isActive ? "default" : "secondary"}
              className="text-[10px] h-4 shrink-0"
            >
              {webhook.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          {webhook.description && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{webhook.description}</p>
          )}
          <div className="flex flex-wrap gap-1 mt-1.5">
            {webhook.events.map((ev) => (
              <Badge key={ev} variant="outline" className="text-[10px] h-4 font-mono">{ev}</Badge>
            ))}
          </div>
        </div>
        {canManage && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-danger hover:text-danger shrink-0"
            onClick={onDelete}
            disabled={isDeleting}
            title="Delete webhook"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      {expanded && (
        <div className="border-t border-border/60 px-4 pb-3 pt-2">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1">
            Delivery log
          </p>
          <DeliveryLogs webhookId={webhook.id} />
        </div>
      )}
    </div>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

function WebhooksContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });
  const {
    webhooks,
    isLoading,
    isError,
    error,
    refetch,
    deleteWebhook,
    isDeleting,
  } = useWebhooks();

  // SECURITY: revealed secret is kept only in component state — never persisted to storage or logs
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deletingWebhook, setDeletingWebhook] = useState<WebhookResponseDto | null>(null);

  function handleCreated(secret: string) {
    // secret lives only in this transient state; dismissed by user action
    setRevealedSecret(secret);
    toast.success("Webhook created — save your signing secret now");
  }

  function handleDelete(webhook: WebhookResponseDto) {
    setDeletingWebhook(webhook);
  }

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredWebhooks = useMemo(() => {
    return webhooks.filter((w) => {
      if (statusFilter === "active" && !w.isActive) return false;
      if (statusFilter === "inactive" && w.isActive) return false;
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        return (
          w.url.toLowerCase().includes(q) ||
          Boolean(w.description?.toLowerCase().includes(q)) ||
          w.events.some((ev) => ev.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [webhooks, statusFilter, searchQuery]);

  const filterConfigs: ToolbarFilterConfig[] = [
    {
      id: "status",
      label: "Status",
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { label: "All statuses", value: "all" },
        { label: "Active", value: "active" },
        { label: "Inactive", value: "inactive" },
      ],
    },
  ];

  const columns = useMemo<ColumnDef<WebhookResponseDto>[]>(
    () => [
      {
        id: "url",
        header: "Webhook URL",
        sortable: true,
        cell: (w) => (
          <div className="space-y-0.5 min-w-[220px]">
            <p className="text-xs font-mono font-medium text-foreground truncate">{w.url}</p>
            {w.description && (
              <p className="text-[11px] text-muted-foreground truncate max-w-[360px]">{w.description}</p>
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (w) => (
          <Badge
            variant={w.isActive ? "default" : "secondary"}
            className="text-[10px] h-4 font-normal"
          >
            {w.isActive ? "Active" : "Inactive"}
          </Badge>
        ),
      },
      {
        id: "events",
        header: "Subscribed events",
        cell: (w) => (
          <div className="flex flex-wrap gap-1 max-w-[320px]">
            {w.events.slice(0, 3).map((ev) => (
              <Badge key={ev} variant="outline" className="text-[10px] h-4 font-mono">
                {ev}
              </Badge>
            ))}
            {w.events.length > 3 && (
              <span className="text-[10px] text-muted-foreground self-center">
                +{w.events.length - 3} more
              </span>
            )}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <PageShell>
      <PageHeader
        title="Webhooks"
        subtitle="Push event notifications to external services via HTTP callbacks."
        primaryAction={
          canManage
            ? {
                label: "New webhook",
                onClick: () => setCreateDialogOpen(true),
              }
            : undefined
        }
      />

      {/* Toolbar */}
      <Toolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search webhooks by URL, event, or description…"
        filters={filterConfigs}
        hasActiveFilters={Boolean(searchQuery || statusFilter !== "all")}
        onResetAll={() => {
          setSearchQuery("");
          setStatusFilter("all");
        }}
      />

      {/* One-time secret reveal panel — dismissed by user, never persisted */}
      {revealedSecret && (
        <SecretPanel
          secret={revealedSecret}
          onDismiss={() => setRevealedSecret(null)}
        />
      )}

      {isError ? (
        <ErrorState
          title="Failed to load webhooks"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : !isLoading && webhooks.length === 0 ? (
        <EmptyState
          icon={Webhook}
          title="No webhooks configured"
          description="Create a webhook to push event notifications to external services."
          actionLabel={canManage ? "New webhook" : undefined}
          onAction={canManage ? () => setCreateDialogOpen(true) : undefined}
        />
      ) : !isLoading && filteredWebhooks.length === 0 ? (
        <EmptyState
          isFiltered
          title="No results"
          description="No webhooks match your search or filter criteria."
          actionLabel="Clear filters"
          onAction={() => {
            setSearchQuery("");
            setStatusFilter("all");
          }}
        />
      ) : (
        <DataTable
          data={filteredWebhooks}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(w) => w.id}
          actions={(w) =>
            canManage ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-danger hover:text-danger cursor-pointer"
                onClick={() => handleDelete(w)}
                disabled={isDeleting}
                aria-label={`Delete webhook ${w.url}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null
          }
        />
      )}

      <CreateWebhookDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={handleCreated}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingWebhook)}
        onOpenChange={(open) => {
          if (!open) setDeletingWebhook(null);
        }}
        title="Delete Webhook"
        description={
          <span>
            Are you sure you want to delete the webhook for{" "}
            <strong className="font-semibold text-foreground">
              {deletingWebhook?.url}
            </strong>
            ? This action cannot be undone.
          </span>
        }
        confirmText="Delete webhook"
        onConfirm={async () => {
          if (deletingWebhook) {
            await deleteWebhook(deletingWebhook.id);
            setDeletingWebhook(null);
          }
        }}
        isLoading={isDeleting}
      />
    </PageShell>
  );
}

export default function WebhooksPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-3">
          <Skeleton className="h-8 w-40" />
          {[1, 2].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
        </PageShell>
      }
    >
      <WebhooksContent />
    </Suspense>
  );
}
