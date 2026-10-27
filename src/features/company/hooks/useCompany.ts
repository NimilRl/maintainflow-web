"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useCompanyControllerGetProfile,
  useCompanyControllerUpdateProfile,
  getCompanyControllerGetProfileQueryKey,
} from "@/lib/api/generated/company/company";
import type { UpdateCompanyDto, CompanyControllerGetProfile200 } from "@/lib/api/generated/model";
import { unwrapData } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";

export function useCompany() {
  const queryClient = useQueryClient();

  const query = useCompanyControllerGetProfile();
  const updateMutation = useCompanyControllerUpdateProfile();

  const updateProfile = async (dto: UpdateCompanyDto) => {
    try {
      const result = await updateMutation.mutateAsync({ data: dto });
      await queryClient.invalidateQueries({
        queryKey: getCompanyControllerGetProfileQueryKey(),
      });
      toast.success("Company profile updated");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  return {
    profile: unwrapData<CompanyControllerGetProfile200 | null>(query.data, null),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    updateProfile,
    isUpdating: updateMutation.isPending,
  };
}

export default useCompany;
