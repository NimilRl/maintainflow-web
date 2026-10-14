"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useRolesControllerGetRoles,
  useRolesControllerCreateRole,
  useRolesControllerUpdateRole,
  useRolesControllerDeleteRole,
  getRolesControllerGetRolesQueryKey,
} from "@/lib/api/generated/roles/roles";
import type { CreateRoleDto, UpdateRoleDto, RoleResponseDto } from "@/lib/api/generated/model";
import { handleApiError } from "@/lib/api/handleApiError";

function extractRoles(raw: unknown): RoleResponseDto[] {
  if (!raw) return [];
  const r = raw as { data?: RoleResponseDto[]; status?: number };
  if (r.status === 200 && Array.isArray(r.data)) return r.data;
  return [];
}

export function useRoles() {
  const queryClient = useQueryClient();
  const query = useRolesControllerGetRoles();
  const createMutation = useRolesControllerCreateRole();
  const updateMutation = useRolesControllerUpdateRole();
  const deleteMutation = useRolesControllerDeleteRole();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getRolesControllerGetRolesQueryKey() });

  const createRole = async (dto: CreateRoleDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: dto });
      await invalidate();
      toast.success("Role created");
      return result;
    } catch (err) {
      handleApiError(err);
      throw err;
    }
  };

  const updateRole = async (id: string, dto: UpdateRoleDto) => {
    try {
      const result = await updateMutation.mutateAsync({ id, data: dto });
      await invalidate();
      toast.success("Role updated");
      return result;
    } catch (err) {
      handleApiError(err);
      throw err;
    }
  };

  const deleteRole = async (id: string) => {
    try {
      await deleteMutation.mutateAsync({ id });
      await invalidate();
      toast.success("Role deleted");
    } catch (err) {
      handleApiError(err);
      throw err;
    }
  };

  return {
    roles: extractRoles(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createRole,
    isCreating: createMutation.isPending,
    updateRole,
    isUpdating: updateMutation.isPending,
    deleteRole,
    isDeleting: deleteMutation.isPending,
  };
}

export default useRoles;
