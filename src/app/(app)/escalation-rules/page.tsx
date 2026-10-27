"use client";

import React, { Suspense, useState, useMemo } from "react";
import { Bell, Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUsers } from "@/features/users/hooks/useUsers";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageShell, PageHeader, EmptyState, Toolbar, DataTable, ColumnDef, ToolbarFilterConfig } from "@/components/shared";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorState } from "@/components/states/ErrorState";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";
import {
  useEscalationRules,
  FIELD_LABELS,
  OP_LABELS,
  ruleSchema,
  EscalationTargetEnum,
  EscalationConditionDtoField,
  EscalationConditionDtoOp,
  type RuleFormValues,
  type EscalationRulesControllerFindAll200Item,
  type EscalationConditionDtoValue,
  EscalationTargetPicker,
  buildUserOptions,
  buildRoleOptions,
  targetLabel,
} from "@/features/escalation-rules";

/** The picker loads one page of users (API max); more than that is flagged, never silently cut. */
const TARGET_PAGE_SIZE = 100;

/* ─── Condition row in form ───────────────────────────────── */

interface ConditionRowProps {
  index: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  register: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  errors: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setValue: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  watch: any;
  onRemove: () => void;
  disabled: boolean;
}

function ConditionRow({ index, register, errors, setValue, watch, onRemove, disabled }: ConditionRowProps) {
  const field = watch(`conditions.${index}.field`);
  const op = watch(`conditions.${index}.op`);

  return (
    <div className="grid grid-cols-[1fr_80px_1fr_auto] gap-2 items-start">
      <div>
        <Select
          value={field ?? ""}
          onValueChange={(v) => setValue(`conditions.${index}.field`, v)}
          disabled={disabled}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue placeholder="Field" />
          </SelectTrigger>
          <SelectContent>
            {Object.values(EscalationConditionDtoField).map((f) => (
              <SelectItem key={f} value={f} className="text-xs">{FIELD_LABELS[f] ?? f}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.conditions?.[index]?.field && (
          <p className="text-xs text-danger mt-0.5">{errors.conditions[index].field.message}</p>
        )}
      </div>
      <div>
        <Select
          value={op ?? ""}
          onValueChange={(v) => setValue(`conditions.${index}.op`, v)}
          disabled={disabled}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue placeholder="Op" />
          </SelectTrigger>
          <SelectContent>
            {Object.values(EscalationConditionDtoOp).map((o) => (
              <SelectItem key={o} value={o} className="text-xs">{OP_LABELS[o] ?? o}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Input
          {...register(`conditions.${index}.value`)}
          placeholder="e.g. high, 48, open"
          className="h-8 text-xs"
          disabled={disabled}
        />
        {errors.conditions?.[index]?.value && (
          <p className="text-xs text-danger mt-0.5">{errors.conditions[index].value.message}</p>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-danger hover:text-danger mt-0"
        onClick={onRemove}
        disabled={disabled}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

/* ─── Rule dialog ─────────────────────────────────────────── */

interface RuleDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  rule: EscalationRulesControllerFindAll200Item | null;
  onSubmit: (values: RuleFormValues) => Promise<void>;
  isSubmitting: boolean;
}

function RuleDialog({ open, onOpenChange, rule, onSubmit, isSubmitting }: RuleDialogProps) {
  const defaultCondition = { field: "priority" as const, op: "eq" as const, value: "" };

  const ruleConditions = (rule?.condition ?? []).map((c) => {
    const raw = c as { field?: string; op?: string; value?: unknown };
    return {
      field: (raw.field ?? "priority") as "priority" | "status" | "age_hours" | "overdue" | "unassigned",
      op: (raw.op ?? "eq") as "eq" | "in" | "gte",
      value: String(raw.value ?? ""),
    };
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RuleFormValues>({
    resolver: zodResolver(ruleSchema),
    defaultValues: rule
      ? {
          appliesTo: (rule.appliesTo as "work_order" | "purchase_order") ?? "work_order",
          conditions: ruleConditions.length ? ruleConditions : [defaultCondition],
          escalateToUserId: rule.escalateToUserId ?? "",
          escalateToRoleId: rule.escalateToRoleId ?? "",
          isActive: rule.isActive ?? true,
        }
      : {
          appliesTo: "work_order",
          conditions: [defaultCondition],
          escalateToUserId: "",
          escalateToRoleId: "",
          isActive: true,
        },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "conditions" });
  const appliesToVal = watch("appliesTo");

  // Who can be notified: users and roles (the API has no team target for escalation rules).
  const usersQuery = useUsers({ pageSize: TARGET_PAGE_SIZE });
  const rolesQuery = useRoles();
  const userId = watch("escalateToUserId") ?? "";
  const roleId = watch("escalateToRoleId") ?? "";
  const userOptions = buildUserOptions(usersQuery.users, userId);
  const roleOptions = buildRoleOptions(rolesQuery.roles, roleId);

  async function handleSave(values: RuleFormValues) {
    await onSubmit(values);
    reset();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{rule ? "Edit rule" : "New escalation rule"}</DialogTitle>
          <DialogDescription>
            Define conditions that trigger notifications when a work order or purchase order matches.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleSave)} className="space-y-4 pt-1">
          {/* Applies to */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Applies to <span className="text-danger">*</span></label>
            <Select
              value={appliesToVal}
              onValueChange={(v) => setValue("appliesTo", v as "work_order" | "purchase_order")}
              disabled={isSubmitting}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="work_order">Work order</SelectItem>
                <SelectItem value="purchase_order">Purchase order</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Conditions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium">Conditions <span className="text-danger">*</span></label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 text-xs gap-1"
                onClick={() => append(defaultCondition)}
                disabled={isSubmitting}
              >
                <Plus className="h-3 w-3" />
                Add
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground">All conditions must be true to trigger the rule.</p>
            <div className="space-y-2">
              {fields.map((field, index) => (
                <ConditionRow
                  key={field.id}
                  index={index}
                  register={register}
                  errors={errors}
                  setValue={setValue}
                  watch={watch}
                  onRemove={() => remove(index)}
                  disabled={isSubmitting}
                />
              ))}
            </div>
            {typeof errors.conditions?.message === "string" && (
              <p className="text-xs text-danger">{errors.conditions.message}</p>
            )}
          </div>

          {/* Notify */}
          <div className="space-y-3">
            <label className="text-xs font-medium">Notify <span className="text-danger">*</span></label>
            <p className="text-[10px] text-muted-foreground">Choose a user, a role, or both.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <EscalationTargetPicker
                id="escalate-to-user"
                label="User"
                placeholder="Select a user"
                searchPlaceholder="Search users…"
                emptyText="No users found."
                options={userOptions}
                value={userId}
                onChange={(v) => setValue("escalateToUserId", v, { shouldValidate: true, shouldDirty: true })}
                isLoading={usersQuery.isLoading}
                isError={usersQuery.isError}
                onRetry={() => usersQuery.refetch()}
                disabled={isSubmitting}
                truncatedNote={
                  usersQuery.total > usersQuery.users.length
                    ? `Showing the first ${usersQuery.users.length} of ${usersQuery.total} users.`
                    : undefined
                }
              />
              <EscalationTargetPicker
                id="escalate-to-role"
                label="Role"
                placeholder="Select a role"
                searchPlaceholder="Search roles…"
                emptyText="No roles found."
                options={roleOptions}
                value={roleId}
                onChange={(v) => setValue("escalateToRoleId", v, { shouldValidate: true, shouldDirty: true })}
                isLoading={rolesQuery.isLoading}
                isError={rolesQuery.isError}
                onRetry={() => rolesQuery.refetch()}
                disabled={isSubmitting}
              />
            </div>
            {errors.escalateToUserId && (
              <p className="text-xs text-danger">{errors.escalateToUserId.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : rule ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Helpers ─────────────────────────────────────────────── */

function conditionSummary(rule: EscalationRulesControllerFindAll200Item): string {
  const conditions = (rule.condition ?? []).map((c) => {
    const raw = c as { field?: string; op?: string; value?: unknown };
    return `${FIELD_LABELS[raw.field ?? ""] ?? raw.field} ${OP_LABELS[raw.op ?? ""] ?? raw.op} ${raw.value}`;
  });
  return conditions.join(" AND ");
}

/* ─── Main content ─────────────────────────────────────────── */

function EscalationRulesContent() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const {
    rules,
    isLoading,
    isError,
    error,
    refetch,
    createRule,
    updateRule,
    deleteRule,
    toggleRule,
    isSubmitting,
  } = useEscalationRules();

  // Names for the "notify" targets shown on each card (same cached queries as the dialog pickers).
  const { users: targetUsers } = useUsers({ pageSize: TARGET_PAGE_SIZE });
  const { roles: targetRoles } = useRoles();
  const userOptions = useMemo(() => buildUserOptions(targetUsers), [targetUsers]);
  const roleOptions = useMemo(() => buildRoleOptions(targetRoles), [targetRoles]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<EscalationRulesControllerFindAll200Item | null>(null);
  const [deletingRule, setDeletingRule] = useState<EscalationRulesControllerFindAll200Item | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [targetFilter, setTargetFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      if (targetFilter !== "all" && r.appliesTo !== targetFilter) return false;
      if (statusFilter === "active" && !r.isActive) return false;
      if (statusFilter === "inactive" && r.isActive) return false;
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase().trim();
        const summary = conditionSummary(r).toLowerCase();
        const userMatch = r.escalateToUserId?.toLowerCase().includes(q);
        const roleMatch = r.escalateToRoleId?.toLowerCase().includes(q);
        const targetMatch = (r.appliesTo === "work_order" ? "work order" : "purchase order").includes(q);
        return summary.includes(q) || Boolean(userMatch) || Boolean(roleMatch) || targetMatch;
      }
      return true;
    });
  }, [rules, targetFilter, statusFilter, searchQuery]);

  const filterConfigs: ToolbarFilterConfig[] = [
    {
      id: "target",
      label: "Applies to",
      value: targetFilter,
      onChange: setTargetFilter,
      options: [
        { label: "All targets", value: "all" },
        { label: "Work orders", value: "work_order" },
        { label: "Purchase orders", value: "purchase_order" },
      ],
    },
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

  const columns = useMemo<ColumnDef<EscalationRulesControllerFindAll200Item>[]>(
    () => [
      {
        id: "appliesTo",
        header: "Target entity",
        sortable: true,
        cell: (r) => (
          <div className="flex items-center gap-2">
            <Bell className={`h-4 w-4 shrink-0 ${r.isActive ? "text-primary" : "text-muted-foreground"}`} />
            <Badge variant="outline" className="text-[11px] h-5 font-medium">
              {r.appliesTo === "work_order" ? "Work order" : "Purchase order"}
            </Badge>
          </div>
        ),
      },
      {
        id: "condition",
        header: "Conditions",
        cell: (r) => (
          <div className="min-w-[180px] max-w-[420px]">
            <p className="text-xs font-mono text-foreground truncate">
              {conditionSummary(r) || "No conditions defined"}
            </p>
          </div>
        ),
      },
      {
        id: "escalateTo",
        header: "Escalate to",
        cell: (r) => (
          <div className="space-y-0.5 text-xs text-muted-foreground">
            {r.escalateToUserId && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase font-semibold text-muted-foreground/80">User</span>
                <span className="text-[11px] font-medium text-foreground">{targetLabel(userOptions, r.escalateToUserId)}</span>
              </div>
            )}
            {r.escalateToRoleId && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase font-semibold text-muted-foreground/80">Role</span>
                <span className="text-[11px] font-medium text-foreground">{targetLabel(roleOptions, r.escalateToRoleId)}</span>
              </div>
            )}
            {!r.escalateToUserId && !r.escalateToRoleId && (
              <span className="text-[11px] italic text-muted-foreground">None specified</span>
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: (r) => (
          <Badge
            variant={r.isActive ? "default" : "secondary"}
            className="text-[10px] h-4 font-normal"
          >
            {r.isActive ? "Active" : "Inactive"}
          </Badge>
        ),
      },
    ],
    [userOptions, roleOptions]
  );

  const handleOpenCreate = () => {
    setEditingRule(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (rule: EscalationRulesControllerFindAll200Item) => {
    setEditingRule(rule);
    setDialogOpen(true);
  };

  const handleSubmit = async (values: RuleFormValues) => {
    const dto = {
      appliesTo: values.appliesTo as typeof EscalationTargetEnum[keyof typeof EscalationTargetEnum],
      condition: values.conditions.map((c) => ({
        field: c.field as typeof EscalationConditionDtoField[keyof typeof EscalationConditionDtoField],
        op: c.op as typeof EscalationConditionDtoOp[keyof typeof EscalationConditionDtoOp],
        value: c.value as unknown as EscalationConditionDtoValue,
      })),
      escalateToUserId: values.escalateToUserId?.trim() || undefined,
      escalateToRoleId: values.escalateToRoleId?.trim() || undefined,
      isActive: values.isActive,
    };

    let success = false;
    if (editingRule?.id) {
      success = await updateRule(editingRule.id, dto);
    } else {
      success = await createRule(dto);
    }
    if (success) {
      setDialogOpen(false);
    }
  };

  const handleDelete = (rule: EscalationRulesControllerFindAll200Item) => {
    setDeletingRule(rule);
  };

  const handleToggle = async (rule: EscalationRulesControllerFindAll200Item) => {
    if (!rule.id) return;
    await toggleRule(rule.id, Boolean(rule.isActive));
  };

  return (
    <PageShell>
      <PageHeader
        title="Escalation rules"
        subtitle="Automatically notify users or roles when work orders or purchase orders match defined conditions."
        primaryAction={
          canManage
            ? {
                label: "New rule",
                onClick: handleOpenCreate,
              }
            : undefined
        }
      />

      {/* Toolbar */}
      <Toolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search escalation rules by condition, user, role…"
        filters={filterConfigs}
        hasActiveFilters={Boolean(searchQuery || targetFilter !== "all" || statusFilter !== "all")}
        onResetAll={() => {
          setSearchQuery("");
          setTargetFilter("all");
          setStatusFilter("all");
        }}
      />

      {isError ? (
        <ErrorState
          title="Failed to load escalation rules"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : !isLoading && rules.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No escalation rules"
          description="Create rules to automatically notify teams when work orders or purchase orders exceed thresholds."
          actionLabel={canManage ? "New rule" : undefined}
          onAction={canManage ? handleOpenCreate : undefined}
        />
      ) : !isLoading && filteredRules.length === 0 ? (
        <EmptyState
          isFiltered
          title="No results"
          description="No escalation rules match your search or filter criteria."
          actionLabel="Clear filters"
          onAction={() => {
            setSearchQuery("");
            setTargetFilter("all");
            setStatusFilter("all");
          }}
        />
      ) : (
        <DataTable
          data={filteredRules}
          columns={columns}
          isLoading={isLoading}
          keyExtractor={(r) => r.id ?? Math.random().toString()}
          actions={(r) =>
            canManage ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => handleToggle(r)}
                  disabled={isSubmitting}
                  title={r.isActive ? "Deactivate" : "Activate"}
                  aria-label={r.isActive ? "Deactivate rule" : "Activate rule"}
                >
                  {r.isActive ? (
                    <ToggleRight className="h-4 w-4 text-primary" />
                  ) : (
                    <ToggleLeft className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => handleOpenEdit(r)}
                  title="Edit rule"
                  aria-label="Edit rule"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-danger hover:text-danger cursor-pointer"
                  onClick={() => handleDelete(r)}
                  title="Delete rule"
                  aria-label="Delete rule"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null
          }
        />
      )}

      <RuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        rule={editingRule}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingRule)}
        onOpenChange={(open) => {
          if (!open) setDeletingRule(null);
        }}
        title="Delete Escalation Rule"
        description="Are you sure you want to delete this escalation rule? This cannot be undone."
        confirmText="Delete rule"
        onConfirm={async () => {
          if (deletingRule?.id) {
            await deleteRule(deletingRule.id);
            setDeletingRule(null);
          }
        }}
        isLoading={isSubmitting}
      />
    </PageShell>
  );
}

export default function EscalationRulesPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="space-y-3">
          <Skeleton className="h-8 w-48" />
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
        </PageShell>
      }
    >
      <EscalationRulesContent />
    </Suspense>
  );
}
