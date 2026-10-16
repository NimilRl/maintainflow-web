"use client";

import React, { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, Pencil, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormSelect } from "@/components/shared/FormSelect";
import { ErrorState } from "@/components/states/ErrorState";
import { EmptyState } from "@/components/states/EmptyState";
import { useWoTemplates } from "@/features/work-order-templates/hooks/useWoTemplates";
import { useAuthStore } from "@/stores/authStore";
import { canManageWorkOrders } from "@/lib/permissions";
import type { CreateWoTemplateDto, UpdateWoTemplateDto } from "@/lib/api/generated/model";

/* ─── Schema ──────────────────────────────────────────────── */

const schema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  defaultTitle: z.string().max(255).optional(),
  defaultDescription: z.string().optional(),
  defaultPriority: z.enum(["none", "low", "medium", "high"]).optional(),
});

type FormValues = z.infer<typeof schema>;

/* ─── Template form ───────────────────────────────────────── */

interface TemplateFormProps {
  defaultValues?: Partial<FormValues>;
  onSubmit: (values: FormValues) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
  submitLabel: string;
  serverError?: string | null;
}

function TemplateForm({ defaultValues, onSubmit, onCancel, isSubmitting, submitLabel, serverError }: TemplateFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    mode: "onBlur",
    resolver: zodResolver(schema),
    defaultValues: { name: "", defaultTitle: "", defaultDescription: "", defaultPriority: "none", ...defaultValues },
  });

  const priorityVal = watch("defaultPriority") ?? "none";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive flex items-start justify-between gap-2"
        >
          <span>{serverError}</span>
        </div>
      )}
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Template name <span className="text-danger">*</span></label>
        <Input {...register("name")} placeholder="e.g. Quarterly HVAC Inspection" disabled={isSubmitting} />
        {errors.name && <p className="text-xs text-danger">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Default title</label>
        <Input {...register("defaultTitle")} placeholder="Title pre-filled on new WO" disabled={isSubmitting} maxLength={255} />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Default description</label>
        <Textarea {...register("defaultDescription")} placeholder="Description copied to new WO" className="min-h-[80px] resize-none text-sm" disabled={isSubmitting} />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Default priority</label>
        <FormSelect
          value={priorityVal}
          onValueChange={(v) => setValue("defaultPriority", v as FormValues["defaultPriority"])}
          options={[
            { value: "none", label: "None" },
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
          ]}
          disabled={isSubmitting}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/* ─── Skeleton ────────────────────────────────────────────── */

function TemplatesSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
    </div>
  );
}

/* ─── Priority badge ──────────────────────────────────────── */

function PriorityBadge({ priority }: { priority?: string | null }) {
  if (!priority || priority === "none") return null;
  const colorMap: Record<string, string> = {
    low: "bg-info/10 text-info border-info/30",
    medium: "bg-warning/10 text-warning border-warning/30",
    high: "bg-danger/10 text-danger border-danger/30",
  };
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border capitalize ${colorMap[priority] ?? ""}`}>
      {priority}
    </span>
  );
}

/* ─── Main content ─────────────────────────────────────────── */

type WoTemplate = {
  id?: string;
  name?: string;
  defaultTitle?: string | null;
  defaultDescription?: string | null;
  defaultPriority?: string | null;
  procedures?: unknown[];
};

function TemplatesContent() {
  const router = useRouter();
  const { user } = useAuthStore();
  const canManage = canManageWorkOrders({ role: user?.role ?? "viewer" as never });

  const { templates, isLoading, isError, error, refetch, createTemplate, isCreating, updateTemplate, isUpdating, deleteTemplate, isDeleting } =
    useWoTemplates();

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<WoTemplate | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<WoTemplate | null>(null);

  async function handleCreate(values: FormValues) {
    try {
      setCreateError(null);
      const dto: CreateWoTemplateDto = {
        name: values.name.trim(),
        defaultTitle: values.defaultTitle?.trim() || undefined,
        defaultDescription: values.defaultDescription?.trim() || undefined,
        defaultPriority: values.defaultPriority !== "none" ? values.defaultPriority as never : undefined,
      };
      await createTemplate(dto);
      setCreateOpen(false);
      setCreateError(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "An unexpected server error occurred. Please try again.";
      setCreateError(message);
    }
  }

  async function handleUpdate(values: FormValues) {
    if (!editTarget?.id) return;
    try {
      setUpdateError(null);
      const dto: UpdateWoTemplateDto = {
        name: values.name.trim(),
        defaultTitle: values.defaultTitle?.trim() || undefined,
        defaultDescription: values.defaultDescription?.trim() || undefined,
        defaultPriority: values.defaultPriority !== "none" ? values.defaultPriority as never : undefined,
      };
      await updateTemplate(editTarget.id, dto);
      setEditTarget(null);
      setUpdateError(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to update template. Please try again.";
      setUpdateError(message);
    }
  }

  const tplList = templates as WoTemplate[];

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Breadcrumb Hierarchy Navigation */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              href="/work-orders"
              onClick={(e) => {
                e.preventDefault();
                router.push("/work-orders");
              }}
            >
              Work Orders
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Templates</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Work order templates</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Templates pre-fill new work orders with default fields and checklists.
          </p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New template
          </Button>
        )}
      </div>

      {/* States */}
      {isError ? (
        <ErrorState
          title="Failed to load templates"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <TemplatesSkeleton />
      ) : tplList.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No templates yet"
          description="Create templates to speed up work order creation with pre-filled fields and checklists."
          actionLabel={canManage ? "New template" : undefined}
          onAction={canManage ? () => setCreateOpen(true) : undefined}
        />
      ) : (
        <div className="space-y-2">
          {tplList.map((tpl) => (
            <div
              key={tpl.id}
              className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 gap-3 group"
            >
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold truncate">{tpl.name}</p>
                  <PriorityBadge priority={tpl.defaultPriority} />
                  {Array.isArray(tpl.procedures) && tpl.procedures.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                      {tpl.procedures.length} step{tpl.procedures.length !== 1 ? "s" : ""}
                    </Badge>
                  )}
                </div>
                {tpl.defaultTitle && (
                  <p className="text-xs text-muted-foreground truncate">Default title: {tpl.defaultTitle}</p>
                )}
              </div>
              {canManage && (
                <div className="flex items-center gap-1 opacity-70 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label={`Edit ${tpl.name}`}
                    onClick={() => setEditTarget(tpl)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive/80 hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                    aria-label={`Delete ${tpl.name}`}
                    onClick={() => setDeletingTemplate(tpl)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setCreateError(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New template</DialogTitle>
            <DialogDescription>Create a work order template with default fields.</DialogDescription>
          </DialogHeader>
          <TemplateForm
            onSubmit={handleCreate}
            onCancel={() => {
              setCreateOpen(false);
              setCreateError(null);
            }}
            isSubmitting={isCreating}
            submitLabel="Create template"
            serverError={createError}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog
        open={!!editTarget}
        onOpenChange={(v) => {
          if (!v) {
            setEditTarget(null);
            setUpdateError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit template</DialogTitle>
            <DialogDescription>Update the default fields for this template.</DialogDescription>
          </DialogHeader>
          <TemplateForm
            defaultValues={{
              name: editTarget?.name ?? "",
              defaultTitle: editTarget?.defaultTitle ?? "",
              defaultDescription: editTarget?.defaultDescription ?? "",
              defaultPriority: (editTarget?.defaultPriority as FormValues["defaultPriority"]) ?? "none",
            }}
            onSubmit={handleUpdate}
            onCancel={() => {
              setEditTarget(null);
              setUpdateError(null);
            }}
            isSubmitting={isUpdating}
            submitLabel="Save changes"
            serverError={updateError}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTemplate)}
        onOpenChange={(open) => {
          if (!open) setDeletingTemplate(null);
        }}
        title="Delete Template"
        description={
          <span>
            Are you sure you want to delete{" "}
            <strong className="font-semibold text-foreground">
              {deletingTemplate?.name}
            </strong>
            ? This action cannot be undone.
          </span>
        }
        confirmText="Delete template"
        onConfirm={async () => {
          if (deletingTemplate?.id) {
            await deleteTemplate(deletingTemplate.id);
            setDeletingTemplate(null);
          }
        }}
        isLoading={isDeleting}
      />
    </div>
  );
}

export default function WoTemplatesPage() {
  return (
    <Suspense fallback={<div className="space-y-2 max-w-4xl mx-auto"><Skeleton className="h-8 w-48" /><TemplatesSkeleton /></div>}>
      <TemplatesContent />
    </Suspense>
  );
}
