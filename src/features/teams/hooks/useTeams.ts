"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useTeamsControllerFindAll,
  useTeamsControllerCreate,
  useTeamsControllerUpdate,
  useTeamsControllerRemove,
  getTeamsControllerFindAllQueryKey,
} from "@/lib/api/generated/teams/teams";
import { handleApiError } from "@/lib/api/handleApiError";
import { normaliseList } from "@/lib/api/unwrap";
import type { CreateTeamDto, UpdateTeamDto } from "@/lib/api/generated/model";

export interface Team {
  id: string;
  name: string;
  siteId?: string;
  members?: Array<{ id: string; firstName: string; lastName: string; email: string }>;
  createdAt?: string;
  updatedAt?: string;
}

export function useTeams(params?: { siteId?: string; page?: number; pageSize?: number }) {
  const queryClient = useQueryClient();
  const listKey = getTeamsControllerFindAllQueryKey();

  const query = useTeamsControllerFindAll();
  const teamList = normaliseList<Team>(query.data, {
    page: params?.page,
    pageSize: params?.pageSize,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: listKey });

  const createMutation = useTeamsControllerCreate({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Team created");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const updateMutation = useTeamsControllerUpdate({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Team updated");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  const removeMutation = useTeamsControllerRemove({
    mutation: {
      onSuccess: async () => {
        await invalidate();
        toast.success("Team deleted");
      },
      onError: (err: unknown) => handleApiError(err),
    },
  });

  return {
    teams: teamList.items,
    total: teamList.total,
    page: teamList.page,
    pageSize: teamList.pageSize,
    hasNextPage: teamList.hasNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,

    createTeam: (dto: CreateTeamDto) =>
      createMutation.mutateAsync({ data: dto }),
    isCreating: createMutation.isPending,

    updateTeam: (id: string, dto: UpdateTeamDto) =>
      updateMutation.mutateAsync({ id, data: dto }),
    isUpdating: updateMutation.isPending,

    deleteTeam: (id: string) => removeMutation.mutateAsync({ id }),
    isDeleting: removeMutation.isPending,
  };
}

export default useTeams;
