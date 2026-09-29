/**
 * @file useUsers.ts
 * @description Custom hook for Teams & Users operations.
 * Integrates generated query hooks with custom invite mutation, automatic cache invalidation,
 * and user-facing notifications. Follows rules.md: strictly typed, zero 'any'.
 */
"use client";

import { useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useUsersControllerFindAll,
  useUsersControllerGetRoles,
  getUsersControllerFindAllQueryKey,
  getUsersControllerInviteUrl,
} from "@/lib/api/generated/users/users";
import { useSitesControllerFindAll } from "@/lib/api/generated/sites/sites";
import { customInstance } from "@/lib/api/client";
import { unwrapArray } from "@/lib/api/unwrap";
import type { User, Role, InviteUserPayload } from "../types";

export interface UserSiteOption {
  id: string;
  name: string;
}

export function useUsers() {
  const queryClient = useQueryClient();

  // List users query
  const usersQuery = useUsersControllerFindAll({
    query: {
      placeholderData: (previousData) => previousData,
    },
  });

  // Available system/custom roles query
  const rolesQuery = useUsersControllerGetRoles();

  // Available sites query
  const sitesQuery = useSitesControllerFindAll();

  // Extract typed arrays using centralized unwrapArray helper
  const users = unwrapArray<User>(usersQuery.data);
  const roles = unwrapArray<Role>(rolesQuery.data);
  const sites = unwrapArray<UserSiteOption>(sitesQuery.data);

  // Invite user mutation
  const inviteMutation = useMutation({
    mutationFn: async (payload: InviteUserPayload) => {
      return customInstance<{ user: User; inviteToken?: string }>(
        getUsersControllerInviteUrl(),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getUsersControllerFindAllQueryKey(),
      });
      toast.success("Invitation sent successfully");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error ? err.message : "Failed to send invitation";
      toast.error(message);
    },
  });

  const inviteUser = async (payload: InviteUserPayload) => {
    return inviteMutation.mutateAsync(payload);
  };

  return {
    users,
    roles,
    sites,
    isLoading: usersQuery.isLoading,
    isFetching: usersQuery.isFetching,
    isError: usersQuery.isError,
    error: usersQuery.error,
    refetch: usersQuery.refetch,
    inviteUser,
    isInviting: inviteMutation.isPending,
    isLoadingRoles: rolesQuery.isLoading,
    isLoadingSites: sitesQuery.isLoading,
  };
}

export default useUsers;
