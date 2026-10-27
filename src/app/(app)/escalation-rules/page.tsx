"use client";

import React, { Suspense, useState } from "react";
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
import { EmptyState } from "@/components/states/EmptyState";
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

/* ─── Rule card ───────────────────────────────────────────── */

interface RuleCardProps {
  rule: EscalationRulesControllerFindAll200Item;
  userLabel: string;
  roleLabel: string;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
  isToggling: boolean;
}

function conditionSummary(rule: EscalationRulesControllerFindAll200Item): string {
  const conditions = (rule.condition ?? []).map((c) => {
    const raw = c as { field?: string; op?: string; value?: unknown };
    return `${FIELD_LABELS[raw.field ?? ""] ?? raw.field} ${OP_LABELS[raw.op ?? ""] ?? raw.op} ${raw.value}`;
  });
  return conditions.join(" AND ");
}

function RuleCard({ rule, userLabel, roleLabel, canManage, onEdit, onDelete, onToggle, isToggling }: RuleCardProps) {
  return (
    <div className={`rounded-lg border bg-card overflow-hidden ${rule.isActive ? "border-border" : "border-border/40 opacity-60"}`}>
      <div className="flex items-start gap-3 px-4 py-3">
        <Bell className={`h-4 w-4 shrink-0 mt-0.5 ${rule.isActive ? "text-primary" : "text-muted-foreground"}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-[10px] h-4 font-medium">
              {rule.appliesTo === "work_order" ? "Work order" : "Purchase order"}
            </Badge>
            <Badge
              variant={rule.isActive ? "default" : "secondary"}
              className="text-[10px] h-4"
            >
              {rule.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            {conditionSummary(rule) || "No conditions defined"}
          </p>
          <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
            {rule.escalateToUserId && <span>User: <span className="font-medium text-foreground">{userLabel}</span></span>}
            {rule.escalateToRoleId && <span>Role: <span className="font-medium text-foreground">{roleLabel}</span></span>}
          </div>
        </div>
        {canManage && (
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={onToggle}
              disabled={isToggling}
              title={rule.isActive ? "Deactivate" : "Activate"}
            >
              {rule.isActive
                ? <ToggleRight className="h-4 w-4 text-primary" />
                : <ToggleLeft className="h-4 w-4" />
              }
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={onEdit}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-danger hover:text-danger"
              onClick={onDelete}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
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
  const userOptions = buildUserOptions(targetUsers);
  const roleOptions = buildRoleOptions(targetRoles);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<EscalationRulesControllerFindAll200Item | null>(null);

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

  const handleDelete = async (rule: EscalationRulesControllerFindAll200Item) => {
    if (!confirm(`Delete this escalation rule? This cannot be undone.`)) return;
    if (rule.id) await deleteRule(rule.id);
  };

  const handleToggle = async (rule: EscalationRulesControllerFindAll200Item) => {
    if (!rule.id) return;
    await toggleRule(rule.id, Boolean(rule.isActive));
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Escalation rules</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automatically notify users or roles when work orders or purchase orders match defined conditions.
          </p>
        </div>
        {canManage && (
          <Button size="sm" className="gap-1.5 shrink-0" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            New rule
          </Button>
        )}
      </div>

      {isError ? (
        <ErrorState
          title="Failed to load escalation rules"
          message={(error as unknown as Error)?.message ?? "An error occurred"}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
        </div>
      ) : rules.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No escalation rules"
          description="Create rules to automatically notify teams when work orders exceed thresholds."
          actionLabel={canManage ? "New rule" : undefined}
          onAction={canManage ? handleOpenCreate : undefined}
        />
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              userLabel={targetLabel(userOptions, rule.escalateToUserId)}
              roleLabel={targetLabel(roleOptions, rule.escalateToRoleId)}
              canManage={canManage}
              onEdit={() => handleOpenEdit(rule)}
              onDelete={() => handleDelete(rule)}
              onToggle={() => handleToggle(rule)}
              isToggling={isSubmitting}
            />
          ))}
        </div>
      )}

      <RuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        rule={editingRule}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}

export default function EscalationRulesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 max-w-3xl mx-auto">
          <Skeleton className="h-8 w-48" />
          {[1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full rounded-lg" />)}
        </div>
      }
    >
      <EscalationRulesContent />
    </Suspense>
  );
}
