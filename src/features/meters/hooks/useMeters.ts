"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useMetersControllerFindAll,
  useMetersControllerFindOne,
  useMetersControllerCreate,
  useMetersControllerSubmitReading,
  getMetersControllerFindAllQueryKey,
} from "@/lib/api/generated/meters/meters";
import type {
  CreateMeterDto,
  SubmitMeterReadingDto,
  MetersControllerFindAllParams,
} from "@/lib/api/generated/model";
import { normaliseList, unwrapData } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";

export function useMeters(params?: MetersControllerFindAllParams) {
  const queryClient = useQueryClient();

  const query = useMetersControllerFindAll(params);
  const createMutation = useMetersControllerCreate();
  const submitReadingMutation = useMetersControllerSubmitReading();

  const meterList = normaliseList(query.data);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getMetersControllerFindAllQueryKey(),
    });

  const createMeter = async (dto: CreateMeterDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: dto });
      await invalidate();
      toast.success("Meter created");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const submitReading = async (id: string, dto: SubmitMeterReadingDto) => {
    try {
      const result = await submitReadingMutation.mutateAsync({ id, data: dto });
      await invalidate();
      toast.success("Meter reading submitted");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  return {
    meters: meterList.items,
    total: meterList.total,
    page: meterList.page,
    pageSize: meterList.pageSize,
    hasNextPage: meterList.hasNextPage,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createMeter,
    isCreating: createMutation.isPending,
    submitReading,
    isSubmittingReading: submitReadingMutation.isPending,
  };
}

export function useMeter(id: string) {
  const query = useMetersControllerFindOne(id);
  return {
    meter: unwrapData(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useMeters;
