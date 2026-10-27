"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useEscalationRulesControllerFindAll,
  useEscalationRulesControllerCreate,
  useEscalationRulesControllerUpdate,
  useEscalationRulesControllerRemove,
  getEscalationRulesControllerFindAllQueryKey,
} from "@/lib/api/generated/escalation-rules/escalation-rules";
import { handleApiError } from "@/lib/api/handleApiError";
import type {
  EscalationRulesControllerFindAll200Item,
  CreateEscalationRuleDto,
  UpdateEscalationRuleDto,
} from "../types";
import { unwrapArray } from "@/lib/api/unwrap";

// The API answers { data: T[], request_id } (no `status` field): read it with the shared helper.
function extractRules(raw: unknown): EscalationRulesControllerFindAll200Item[] {
  return unwrapArray<EscalationRulesControllerFindAll200Item>(raw);
}

export function useEscalationRules() {
  const queryClient = useQueryClient();
  const queryKey = getEscalationRulesControllerFindAllQueryKey();

  const listQuery = useEscalationRulesControllerFindAll();
  const createMutation = useEscalationRulesControllerCreate();
  const updateMutation = useEscalationRulesControllerUpdate();
  const removeMutation = useEscalationRulesControllerRemove();

  const rules = extractRules(listQuery.data);

  async function createRule(dto: CreateEscalationRuleDto): Promise<boolean> {
    try {
      await createMutation.mutateAsync({ data: dto });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Rule created");
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  }

  async function updateRule(id: string, dto: UpdateEscalationRuleDto): Promise<boolean> {
    try {
      await updateMutation.mutateAsync({ id, data: dto });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Rule updated");
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  }

  async function deleteRule(id: string): Promise<boolean> {
    try {
      await removeMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey });
      toast.success("Rule deleted");
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  }

  async function toggleRule(id: string, currentActive: boolean): Promise<boolean> {
    try {
      await updateMutation.mutateAsync({ id, data: { isActive: !currentActive } });
      queryClient.invalidateQueries({ queryKey });
      toast.success(currentActive ? "Rule deactivated" : "Rule activated");
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  }

  return {
    rules,
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    createRule,
    isCreating: createMutation.isPending,
    updateRule,
    isUpdating: updateMutation.isPending,
    deleteRule,
    isDeleting: removeMutation.isPending,
    toggleRule,
    isSubmitting: createMutation.isPending || updateMutation.isPending,
  };
}
