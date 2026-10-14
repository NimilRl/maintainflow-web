import { z } from "zod";
import {
  EscalationTargetEnum,
  EscalationConditionDtoField,
  EscalationConditionDtoOp,
} from "@/lib/api/generated/model";
import type {
  EscalationRulesControllerFindAll200Item,
  CreateEscalationRuleDto,
  UpdateEscalationRuleDto,
  EscalationConditionDto,
  EscalationConditionDtoValue,
} from "@/lib/api/generated/model";

export type {
  EscalationRulesControllerFindAll200Item,
  CreateEscalationRuleDto,
  UpdateEscalationRuleDto,
  EscalationConditionDto,
  EscalationConditionDtoValue,
};

export {
  EscalationTargetEnum,
  EscalationConditionDtoField,
  EscalationConditionDtoOp,
};

export const FIELD_LABELS: Record<string, string> = {
  priority: "Priority",
  status: "Status",
  age_hours: "Age (hours)",
  overdue: "Overdue",
  unassigned: "Unassigned",
};

export const OP_LABELS: Record<string, string> = {
  eq: "=",
  in: "in",
  gte: ">=",
};

export const conditionSchema = z.object({
  field: z.enum(["priority", "status", "age_hours", "overdue", "unassigned"] as const),
  op: z.enum(["eq", "in", "gte"] as const),
  value: z.string().min(1, "Value required"),
});

export const ruleSchema = z
  .object({
    appliesTo: z.enum(["work_order", "purchase_order"] as const),
    conditions: z.array(conditionSchema).min(1, "At least one condition required"),
    escalateToUserId: z.string().optional(),
    escalateToRoleId: z.string().optional(),
    isActive: z.boolean(),
  })
  .refine(
    (v) => Boolean(v.escalateToUserId?.trim() || v.escalateToRoleId?.trim()),
    {
      message: "At least one of User ID or Role ID is required",
      path: ["escalateToUserId"],
    }
  );

export type RuleFormValues = z.infer<typeof ruleSchema>;
