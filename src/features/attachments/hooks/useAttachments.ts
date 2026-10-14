"use client";

import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  attachmentsControllerGetPresignedUrl,
  attachmentsControllerConfirmUpload,
  attachmentsControllerGetDownloadUrl,
  attachmentsControllerGetAttachments,
  attachmentsControllerDeleteAttachment,
  getAttachmentsControllerGetAttachmentsQueryKey,
} from "@/lib/api/generated/attachments/attachments";
import { handleApiError } from "@/lib/api/handleApiError";
import { unwrapArray, unwrapData } from "@/lib/api/unwrap";
import type {
  GetPresignedUrlDto,
  GetPresignedUrlDtoOwnerType,
  ConfirmAttachmentDtoOwnerType,
  PresignedUrlResponseDto,
} from "@/lib/api/generated/model";

export type AttachmentOwnerType = GetPresignedUrlDtoOwnerType;

export interface Attachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  key: string;
  ownerType: string;
  ownerId: string;
  createdAt: string;
  uploadedBy?: { id: string; firstName: string; lastName: string } | null;
}

export interface UploadFileInput {
  file: File;
  ownerType: AttachmentOwnerType;
  ownerId: string;
}

export function useAttachments(ownerType: string, ownerId: string) {
  const queryClient = useQueryClient();

  const listKey = getAttachmentsControllerGetAttachmentsQueryKey(ownerType, ownerId);

  const listQuery = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await attachmentsControllerGetAttachments(ownerType, ownerId);
      return unwrapArray<Attachment>(res);
    },
    enabled: !!ownerType && !!ownerId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: listKey });

  // ─── 3-step presigned upload ──────────────────────────────────
  const uploadMutation = useMutation({
    mutationFn: async ({ file, ownerType: ot, ownerId: oid }: UploadFileInput) => {
      // Step 1: get presigned URL
      const dto: GetPresignedUrlDto = {
        fileName: file.name,
        fileType: file.type as GetPresignedUrlDto["fileType"],
        size: file.size,
        ownerType: ot,
        ownerId: oid,
      };
      const presignedRes = await attachmentsControllerGetPresignedUrl(dto);
      const presigned = unwrapData<PresignedUrlResponseDto>(presignedRes);

      // Step 2: PUT file directly to S3 using headers from response
      const putRes = await fetch(presigned.uploadUrl, {
        method: presigned.method ?? "PUT",
        headers: {
          "Content-Type": file.type,
          ...((presigned.headers as Record<string, string>) ?? {}),
        },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`S3 upload failed: ${putRes.status} ${putRes.statusText}`);
      }

      // Step 3: confirm upload with backend
      const confirmRes = await attachmentsControllerConfirmUpload({
        key: presigned.key,
        ownerType: ot as unknown as ConfirmAttachmentDtoOwnerType,
        ownerId: oid,
        fileName: file.name,
        fileType: file.type as GetPresignedUrlDto["fileType"],
        fileSizeBytes: file.size,
      });
      return confirmRes;
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("File uploaded");
    },
    onError: (err: unknown) => handleApiError(err),
  });

  // ─── Get signed download URL ──────────────────────────────────
  const getDownloadUrl = async (attachmentId: string): Promise<string> => {
    const res = await attachmentsControllerGetDownloadUrl(attachmentId);
    const data = unwrapData<{ downloadUrl: string }>(res);
    return data.downloadUrl;
  };

  // ─── Delete attachment ────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (attachmentId: string) =>
      attachmentsControllerDeleteAttachment(attachmentId),
    onSuccess: async () => {
      await invalidate();
      toast.success("Attachment deleted");
    },
    onError: (err: unknown) => handleApiError(err),
  });

  return {
    attachments: listQuery.data ?? [],
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,

    uploadFile: (input: UploadFileInput) => uploadMutation.mutateAsync(input),
    isUploading: uploadMutation.isPending,

    getDownloadUrl,

    deleteAttachment: (id: string) => deleteMutation.mutate(id),
    isDeleting: deleteMutation.isPending,
  };
}

export default useAttachments;
