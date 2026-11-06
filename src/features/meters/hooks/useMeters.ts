"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  useMetersControllerFindAll,
  useMetersControllerFindOne,
  useMetersControllerCreate,
  useMetersControllerSubmitReading,
  getMetersControllerFindAllQueryKey,
  metersControllerUpdate,
  metersControllerRemove,
} from "@/lib/api/generated/meters/meters";
import type {
  CreateMeterDto,
  UpdateMeterDto,
  SubmitMeterReadingDto,
  MetersControllerFindAllParams,
} from "@/lib/api/generated/model";
import { normaliseList, unwrapData } from "@/lib/api/unwrap";
import { handleApiError } from "@/lib/api/handleApiError";
import type { Meter, SubmitReadingResponse } from "../types";

export function useMeters(params?: MetersControllerFindAllParams) {
  const queryClient = useQueryClient();

  const query = useMetersControllerFindAll(params);
  const createMutation = useMetersControllerCreate();
  const submitReadingMutation = useMetersControllerSubmitReading();

  const meterList = normaliseList<Meter>(query.data);

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: getMetersControllerFindAllQueryKey(),
    });
    queryClient.invalidateQueries({ queryKey: ["/api/v1/meters"] });
  };

  const createMeter = async (dto: CreateMeterDto) => {
    try {
      const result = await createMutation.mutateAsync({ data: dto });
      await invalidate();
      toast.success("Meter created successfully");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const updateMeter = async (id: string, dto: UpdateMeterDto) => {
    try {
      const result = await metersControllerUpdate(id, dto);
      await invalidate();
      queryClient.invalidateQueries({ queryKey: [`/api/v1/meters/${id}`] });
      toast.success("Meter updated successfully");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const deleteMeter = async (id: string) => {
    try {
      const result = await metersControllerRemove(id);
      await invalidate();
      toast.success("Meter deleted successfully");
      return result;
    } catch (err: unknown) {
      handleApiError(err);
      throw err;
    }
  };

  const submitReading = async (id: string, dto: SubmitMeterReadingDto): Promise<SubmitReadingResponse> => {
    try {
      const result = (await submitReadingMutation.mutateAsync({
        id,
        data: dto,
      })) as unknown as SubmitReadingResponse;

      await invalidate();

      if (result.triggeredWorkOrder) {
        // Condition-based PM work order was generated!
        queryClient.invalidateQueries({ queryKey: ["/api/v1/work-orders"] });
        queryClient.invalidateQueries({ queryKey: ["/api/v1/analytics"] });
        toast.success(
          `Reading saved! ⚡ Condition met: generated PM Work Order ${result.triggeredWorkOrder.woNumber}`,
          {
            description: result.triggeredWorkOrder.title,
            duration: 8000,
          }
        );
      } else {
        toast.success("Meter reading recorded successfully");
      }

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
    updateMeter,
    deleteMeter,
    submitReading,
    isSubmittingReading: submitReadingMutation.isPending,
  };
}

export function useMeter(id: string) {
  const query = useMetersControllerFindOne(id);
  return {
    meter: unwrapData<Meter>(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export default useMeters;
