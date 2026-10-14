"use client";

import { usePublicWorkRequestsControllerCreate } from "@/lib/api/generated/public-work-requests/public-work-requests";
import type {
  CreatePublicWorkRequestDto,
  PublicWorkRequestResponseDto,
} from "@/lib/api/generated/model";
import { unwrapData } from "@/lib/api/unwrap";

export interface SubmitWorkRequestResult {
  trackingCode: string;
}

export function usePublicWorkRequest() {
  const mutation = usePublicWorkRequestsControllerCreate();

  const submitWorkRequest = async (
    dto: CreatePublicWorkRequestDto
  ): Promise<SubmitWorkRequestResult> => {
    const response = await mutation.mutateAsync({ data: dto });
    const data = unwrapData<PublicWorkRequestResponseDto>(response);
    return { trackingCode: data.trackingCode };
  };

  return {
    submitWorkRequest,
    isSubmitting: mutation.isPending,
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error,
    reset: mutation.reset,
  };
}

export default usePublicWorkRequest;
