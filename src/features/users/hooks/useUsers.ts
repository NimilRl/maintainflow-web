"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useUsersControllerFindAll,
  useUsersControllerInvite,
  useUsersControllerSuspend,
  useUsersControllerReactivate,
  useUsersControllerDeleteUser,
  useUsersControllerResendInvite,
  useUsersControllerDeleteInvite,
  getUsersControllerFindAllQueryKey,
} from "@/lib/api/generated/users/users";
import { useRolesControllerGetRoles } from "@/lib/api/generated/roles/roles";
import { useSitesControllerFindAll } from "@/lib/api/generated/sites/sites";
import { useCanFetchSites, useActiveSiteOnly } from "@/features/sites/hooks/useSitesAccess";
import { normaliseList, unwrapArray } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";
import type { InviteUserDto } from "@/lib/api/generated/model";
import type { User, Role } from "../types";

export interface UserSiteOption {
  id: string;
  name: string;
}

export function useUsers(params?: {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}) {
  const queryClient = useQueryClient();

  const usersQuery = useUsersControllerFindAll(params ?? {});
  const rolesQuery = useRolesControllerGetRoles();
  const canFetchSites = useCanFetchSites();
  const activeSites = useActiveSiteOnly();
  const sitesQuery = useSitesControllerFindAll(undefined, { query: { enabled: canFetchSites } });

  const userList = normaliseList<User>(usersQuery.data, {
    page: params?.page,
    pageSize: params?.pageSize,
  });
  const roles = unwrapArray<Role>(rolesQuery.data);
  const sites = canFetchSites
    ? unwrapArray<UserSiteOption>(sitesQuery.data)
    : (activeSites as UserSiteOption[]); // no sites.read: active site only

  const invalidateUsers = () =>
    queryClient.invalidateQueries({ queryKey: getUsersControllerFindAllQueryKey() });

  // ─── Invite ────────────────────────────────────────────────
  const inviteMutation = useUsersControllerInvite({
    mutation: {
      onSuccess: async () => {
        await invalidateUsers();
        toast.success("Invitation sent");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  // ─── Suspend ───────────────────────────────────────────────
  const suspendMutation = useUsersControllerSuspend({
    mutation: {
      onSuccess: async () => {
        await invalidateUsers();
        toast.success("User suspended");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  // ─── Reactivate ────────────────────────────────────────────
  const reactivateMutation = useUsersControllerReactivate({
    mutation: {
      onSuccess: async () => {
        await invalidateUsers();
        toast.success("User reactivated");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  // ─── Delete (soft) ─────────────────────────────────────────
  const deleteMutation = useUsersControllerDeleteUser({
    mutation: {
      onSuccess: async () => {
        await invalidateUsers();
        toast.success("User removed");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  // ─── Resend invite ─────────────────────────────────────────
  const resendInviteMutation = useUsersControllerResendInvite({
    mutation: {
      onSuccess: () => toast.success("Invitation resent"),
      onError: (err: unknown) => handleApiError(err),
    },
  });

  // ─── Cancel (delete) invite ────────────────────────────────
  const cancelInviteMutation = useUsersControllerDeleteInvite({
    mutation: {
      onSuccess: async () => {
        await invalidateUsers();
        toast.success("Invitation cancelled");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  return {
    users: userList.items,
    total: userList.total,
    page: userList.page,
    pageSize: userList.pageSize,
    hasNextPage: userList.hasNextPage,
    roles,
    sites,
    isLoading: usersQuery.isLoading,
    isFetching: usersQuery.isFetching,
    isError: usersQuery.isError,
    error: usersQuery.error,
    refetch: usersQuery.refetch,
    isLoadingRoles: rolesQuery.isLoading,
    isLoadingSites: canFetchSites && sitesQuery.isLoading,

    inviteUser: (dto: InviteUserDto) => inviteMutation.mutateAsync({ data: dto }),
    isInviting: inviteMutation.isPending,

    suspendUser: (id: string) => suspendMutation.mutateAsync({ id }),
    isSuspending: suspendMutation.isPending,

    reactivateUser: (id: string) => reactivateMutation.mutateAsync({ id }),
    isReactivating: reactivateMutation.isPending,

    deleteUser: (id: string) => deleteMutation.mutateAsync({ id }),
    isDeleting: deleteMutation.isPending,

    resendInvite: (id: string) => resendInviteMutation.mutateAsync({ id }),
    isResending: resendInviteMutation.isPending,

    cancelInvite: (id: string) => cancelInviteMutation.mutateAsync({ id }),
    isCancellingInvite: cancelInviteMutation.isPending,
  };
}

export default useUsers;
