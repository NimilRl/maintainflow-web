"use client";

import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  attachmentsControllerUpload,
  attachmentsControllerGetDownloadUrl,
  attachmentsControllerGetAttachments,
  attachmentsControllerDeleteAttachment,
  getAttachmentsControllerGetAttachmentsQueryKey,
} from "@/lib/api/generated/attachments/attachments";
import { handleApiError } from "@/lib/api/handleApiError";
import { unwrapArray, unwrapData } from "@/lib/api/unwrap";

export type AttachmentOwnerType = "asset" | "work_order" | "part";

export interface Attachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  ownerType: string;
  ownerId: string;
  createdAt: string;
  /** Presigned / relative download URL when the list already includes one */
  downloadUrl?: string;
  uploader?: { id: string; firstName: string; lastName: string } | null;
  uploadedBy?: { id: string; firstName: string; lastName: string } | string | null;
}

// ─── Client-side validation (the server enforces the same rules) ──────────────

export const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;

export const ALLOWED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

/** Value for <input accept>: the allowed types (phones then offer camera and photo library). */
export const ATTACHMENT_ACCEPT = ALLOWED_ATTACHMENT_TYPES.join(",");

/** Returns a friendly rejection message, or null when the file is acceptable. */
export function validateAttachmentFile(file: File): string | null {
  if (!(ALLOWED_ATTACHMENT_TYPES as readonly string[]).includes(file.type)) {
    return `${file.name}: this file type isn't supported. Use a photo, video, PDF or Word document.`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `${file.name} is larger than 50 MB.`;
  }
  if (file.size === 0) {
    return `${file.name} is empty.`;
  }
  return null;
}

export function useAttachments(
  ownerType: string,
  ownerId: string,
  options: { enabled?: boolean } = {}
) {
  const queryClient = useQueryClient();
  const enabled = (options.enabled ?? true) && !!ownerType && !!ownerId;

  const listKey = getAttachmentsControllerGetAttachmentsQueryKey(ownerType, ownerId);

  const listQuery = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await attachmentsControllerGetAttachments(ownerType, ownerId);
      return unwrapArray<Attachment>(res);
    },
    enabled,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: listKey });

  // ─── Multipart upload: POST /attachments/:ownerType/:ownerId, FormData field "file" ───
  // Works with both storage drivers. customInstance gives auth, X-Site-Id and 401 refresh handling.
  // fetch() exposes no upload progress, so callers show an indeterminate state.
  const uploadFile = async (file: File): Promise<void> => {
    await attachmentsControllerUpload(ownerType, ownerId, { file });
    await invalidate();
  };

  // ─── Get download URL (absolute, or relative like /uploads/<file> served via the /uploads rewrite) ───
  const getDownloadUrl = async (attachmentId: string): Promise<string> => {
    const res = await attachmentsControllerGetDownloadUrl(attachmentId);
    const data = unwrapData<{ downloadUrl: string }>(res);
    return data.downloadUrl;
  };

  const deleteMutation = useMutation({
    mutationFn: (attachmentId: string) => attachmentsControllerDeleteAttachment(attachmentId),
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

    uploadFile,
    getDownloadUrl,

    deleteAttachment: (id: string) => deleteMutation.mutateAsync(id),
    isDeleting: deleteMutation.isPending,
  };
}

export default useAttachments;
